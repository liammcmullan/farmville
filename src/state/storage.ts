import { CROP_MAP, WATER_SPEED_MULTIPLIER } from '../data/crops';
import {
  ANIMAL_MAP,
  createEmptyGoods,
  createEmptyStructuresBag,
  createEmptyTreeSaplings,
  RECIPE_MAP,
  TREE_MAP,
} from '../data/farmExtras';
import { CropId, FarmerConfig, GameSaveState, TileData } from '../types/game';

export const WORLD_SIZE = 24;
const SAVE_KEY = 'sunny_acres_farmville_save_v1';

export const DEFAULT_FARMER: FarmerConfig = {
  name: 'Sunny',
  farmName: 'Sunny Acres',
  skinTone: '#f1c29b',
  hairStyle: 'short',
  hairColor: '#5c3a21',
  hat: 'straw',
  shirtColor: '#dc2626',
  overallsColor: '#2563eb',
};

export function createEmptyInventory(): Record<CropId, number> {
  return {
    carrot: 0,
    tomato: 0,
    corn: 0,
    strawberry: 0,
    blueberry: 0,
    pumpkin: 0,
    watermelon: 0,
  };
}

export function createInitialWorld(): TileData[][] {
  const grid: TileData[][] = [];
  for (let y = 0; y < WORLD_SIZE; y++) {
    const row: TileData[] = [];
    for (let x = 0; x < WORLD_SIZE; x++) {
      row.push({
        x,
        y,
        kind: 'grass',
        crop: null,
      });
    }
    grid.push(row);
  }

  // Red Barn footprint (top-left of inner meadow: x=3..4, y=3..4)
  for (let y = 3; y <= 4; y++) {
    for (let x = 3; x <= 4; x++) {
      grid[y][x].kind = 'barn';
    }
  }

  // Market Stand footprint (x=7..8, y=3)
  grid[3][7].kind = 'market';
  grid[3][8].kind = 'market';

  // Cobblestone path connecting Barn, Market, and Starter Garden
  for (let x = 3; x <= 11; x++) {
    grid[5][x].kind = 'path';
  }
  for (let y = 4; y <= 11; y++) {
    if (grid[y][6].kind === 'grass') {
      grid[y][6].kind = 'path';
    }
  }

  // Scenic farm pond in bottom-right corner
  for (let y = 18; y <= 20; y++) {
    for (let x = 18; x <= 21; x++) {
      grid[y][x].kind = 'water';
    }
  }

  // Starter 3x3 plowed garden right next to the farmer
  for (let y = 9; y <= 11; y++) {
    for (let x = 9; x <= 11; x++) {
      grid[y][x].kind = 'plowed';
    }
  }

  // Decorative perimeter trees, hay bales, and wildflowers (deterministic)
  const treeCoords: Array<[number, number]> = [
    [1, 1], [1, 5], [1, 10], [1, 16], [1, 21],
    [5, 1], [11, 1], [16, 1], [21, 1],
    [22, 4], [22, 9], [22, 14], [22, 22],
    [4, 22], [10, 22], [15, 22],
    [2, 13], [19, 3], [20, 6],
  ];
  for (const [tx, ty] of treeCoords) {
    if (grid[ty]?.[tx]?.kind === 'grass') {
      grid[ty][tx].decor = 'tree';
    }
  }

  const hayCoords: Array<[number, number]> = [
    [2, 4], [2, 5], [5, 3], [5, 4],
  ];
  for (const [hx, hy] of hayCoords) {
    if (grid[hy]?.[hx]?.kind === 'grass') {
      grid[hy][hx].decor = 'hay';
    }
  }

  const flowerCoords: Array<[number, number]> = [
    [9, 4], [10, 4], [12, 6], [14, 8], [7, 14], [16, 17], [17, 20], [5, 18], [13, 19],
  ];
  for (const [fx, fy] of flowerCoords) {
    if (grid[fy]?.[fx]?.kind === 'grass' && !grid[fy][fx].decor) {
      grid[fy][fx].decor = 'flower';
    }
  }

  return grid;
}

export function createNewGameState(farmer: FarmerConfig): GameSaveState {
  const seeds = createEmptyInventory();
  // Start with 6 starter Carrot seeds so the player can plant immediately
  seeds.carrot = 6;

  const world = createInitialWorld();
  const tiles: GameSaveState['tiles'] = [];
  for (let y = 0; y < WORLD_SIZE; y++) {
    for (let x = 0; x < WORLD_SIZE; x++) {
      const t = world[y][x];
      if (t.kind === 'plowed' || t.crop) {
        tiles.push({ x: t.x, y: t.y, kind: t.kind, crop: t.crop });
      }
    }
  }

  return {
    version: 1,
    farmer,
    coins: 50,
    xp: 0,
    totalHarvested: 0,
    totalEarned: 0,
    seeds,
    harvest: createEmptyInventory(),
    treeSaplings: createEmptyTreeSaplings(),
    structuresBag: createEmptyStructuresBag(),
    structures: [],
    goods: createEmptyGoods(),
    animals: [],
    tractorLevel: 1,
    masteryCounts: {},
    tiles,
    farmerPos: { x: 8, y: 10 },
    savedAt: Date.now(),
  };
}

export function hasSavedGame(): boolean {
  try {
    return Boolean(localStorage.getItem(SAVE_KEY));
  } catch {
    return false;
  }
}

export function loadGameState(): GameSaveState | null {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as GameSaveState;
    if (!parsed || !parsed.farmer) return null;

    // Ensure new animal/tree/structure/order fields exist for older saves
    parsed.treeSaplings = { ...createEmptyTreeSaplings(), ...(parsed.treeSaplings || {}) };
    parsed.structuresBag = { ...createEmptyStructuresBag(), ...(parsed.structuresBag || {}) };
    parsed.structures = Array.isArray(parsed.structures) ? parsed.structures : [];
    parsed.goods = { ...createEmptyGoods(), ...(parsed.goods || {}) };
    parsed.animals = Array.isArray(parsed.animals) ? parsed.animals : [];
    parsed.orders = Array.isArray(parsed.orders) ? parsed.orders : [];
    parsed.tractorLevel = parsed.tractorLevel === 2 || parsed.tractorLevel === 3 ? parsed.tractorLevel : 1;
    parsed.masteryCounts = parsed.masteryCounts && typeof parsed.masteryCounts === 'object' ? parsed.masteryCounts : {};

    // Catch up crop growth, withering, orchard trees, and animals for elapsed offline time
    const elapsedSec = Math.max(0, (Date.now() - (parsed.savedAt || Date.now())) / 1000);
    if (elapsedSec > 0 && Array.isArray(parsed.tiles)) {
      for (const tile of parsed.tiles) {
        if (tile.crop) {
          const def = CROP_MAP[tile.crop.cropId];
          if (def) {
            if (tile.crop.progress < 1) {
              const mult = tile.crop.watered ? WATER_SPEED_MULTIPLIER : 1;
              const secToRipe = ((1 - tile.crop.progress) * def.growSeconds) / mult;
              if (elapsedSec >= secToRipe) {
                tile.crop.progress = 1;
                const leftover = elapsedSec - secToRipe;
                tile.crop.ripeElapsed = Math.min(
                  def.witherSeconds,
                  (tile.crop.ripeElapsed ?? 0) + leftover,
                );
              } else {
                tile.crop.progress = Math.min(1, tile.crop.progress + (elapsedSec * mult) / def.growSeconds);
              }
            } else {
              tile.crop.ripeElapsed = Math.min(
                def.witherSeconds,
                (tile.crop.ripeElapsed ?? 0) + elapsedSec,
              );
            }
          }
        }
        if (tile.tree && tile.tree.progress < 1) {
          const tDef = TREE_MAP[tile.tree.treeId];
          if (tDef) {
            tile.tree.progress = Math.min(1, tile.tree.progress + elapsedSec / tDef.growSeconds);
          }
        }
      }
    }
    if (elapsedSec > 0 && parsed.animals.length > 0) {
      for (const animal of parsed.animals) {
        const aDef = ANIMAL_MAP[animal.type];
        if (aDef && animal.progress < 1) {
          animal.progress = Math.min(1, animal.progress + elapsedSec / aDef.produceSeconds);
        }
      }
    }
    if (elapsedSec > 0 && parsed.structures.length > 0) {
      for (const st of parsed.structures) {
        if (st.crafting && st.crafting.progress < 1) {
          const rDef = RECIPE_MAP[st.crafting.recipeId];
          if (rDef) {
            st.crafting.progress = Math.min(1, st.crafting.progress + elapsedSec / rDef.craftSeconds);
          }
        }
      }
    }
    return parsed;
  } catch {
    return null;
  }
}

export function saveGameState(state: GameSaveState): void {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify({ ...state, savedAt: Date.now() }));
  } catch {
    // Ignore storage quota errors
  }
}

export function hydrateWorldFromSave(save: GameSaveState): TileData[][] {
  const grid = createInitialWorld();
  // Reset default plowed tiles first if save has explicit tile data
  for (let y = 0; y < WORLD_SIZE; y++) {
    for (let x = 0; x < WORLD_SIZE; x++) {
      if (grid[y][x].kind === 'plowed') {
        grid[y][x].kind = 'grass';
      }
    }
  }
  for (const savedTile of save.tiles) {
    const t = grid[savedTile.y]?.[savedTile.x];
    if (t && t.kind !== 'barn' && t.kind !== 'market' && t.kind !== 'water') {
      t.kind = savedTile.kind;
      t.crop = savedTile.crop ? { ...savedTile.crop } : null;
      t.tree = savedTile.tree ? { ...savedTile.tree } : null;
      t.fertility = savedTile.fertility;
      t.lastCropId = savedTile.lastCropId;
      if (t.kind === 'plowed' || t.tree) {
        t.decor = undefined;
      }
    }
  }
  return grid;
}

export function serializeWorldTiles(grid: TileData[][]): GameSaveState['tiles'] {
  const tiles: GameSaveState['tiles'] = [];
  for (let y = 0; y < WORLD_SIZE; y++) {
    for (let x = 0; x < WORLD_SIZE; x++) {
      const t = grid[y][x];
      if (t.kind === 'plowed' || t.crop || t.tree) {
        tiles.push({
          x: t.x,
          y: t.y,
          kind: t.kind,
          crop: t.crop ? { ...t.crop } : null,
          tree: t.tree ? { ...t.tree } : null,
          fertility: t.fertility,
          lastCropId: t.lastCropId,
        });
      }
    }
  }
  return tiles;
}
