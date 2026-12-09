import { CROP_MAP, WATER_SPEED_MULTIPLIER } from '../data/crops';
import {
  ANIMAL_MAP,
  createEmptyGoods,
  createEmptyStructuresBag,
  createEmptyTreeSaplings,
  RECIPE_MAP,
  TREE_MAP,
} from '../data/farmExtras';
import {
  CropId,
  FarmerConfig,
  FarmSizeOption,
  GameSaveState,
  SaveSlotSummary,
  TileData,
} from '../types/game';

export const DEFAULT_WORLD_SIZE: FarmSizeOption = 24;
export const SAVE_SLOT_COUNT = 4;

const LEGACY_SAVE_KEY = 'sunny_acres_farmville_save_v1';
const SLOT_KEY_PREFIX = 'sunny_acres_slot_v2_';
const ACTIVE_SLOT_KEY = 'sunny_acres_active_slot_v2';
const AUTOSAVE_ENABLED_KEY = 'sunny_acres_autosave_enabled_v1';

export const FARM_SIZE_OPTIONS: Array<{
  size: FarmSizeOption;
  label: string;
  subtitle: string;
}> = [
  { size: 24, label: 'Classic (24×24)', subtitle: '576 tiles · Cozy classic homestead' },
  { size: 36, label: 'Grand Ranch (36×36)', subtitle: '1,296 tiles · 2.25× wider farmland' },
  { size: 48, label: 'Mega Estate (48×48)', subtitle: '2,304 tiles · Huge 4× sprawling empire!' },
];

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

export function normalizeWorldSize(size?: number): FarmSizeOption {
  if (size === 36 || size === 48) return size;
  return 24;
}

export function createInitialWorld(size: FarmSizeOption = DEFAULT_WORLD_SIZE): TileData[][] {
  const grid: TileData[][] = [];
  for (let y = 0; y < size; y++) {
    const row: TileData[] = [];
    for (let x = 0; x < size; x++) {
      row.push({
        x,
        y,
        kind: 'grass',
        crop: null,
      });
    }
    grid.push(row);
  }

  // Red Barn footprint (x=3..4, y=3..4)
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

  // Scenic farm pond near bottom-right corner
  const pondStart = size - 6;
  for (let y = pondStart; y <= pondStart + 2; y++) {
    for (let x = pondStart; x <= pondStart + 3; x++) {
      if (grid[y]?.[x]) {
        grid[y][x].kind = 'water';
      }
    }
  }

  // Starter 3x3 plowed garden right next to the farmer
  for (let y = 9; y <= 11; y++) {
    for (let x = 9; x <= 11; x++) {
      grid[y][x].kind = 'plowed';
    }
  }

  // Decorative perimeter trees spaced neatly around any farm size
  for (let i = 1; i < size - 1; i += 5) {
    if (grid[1]?.[i]?.kind === 'grass') grid[1][i].decor = 'tree';
    if (grid[size - 2]?.[i]?.kind === 'grass') grid[size - 2][i].decor = 'tree';
    if (grid[i]?.[1]?.kind === 'grass') grid[i][1].decor = 'tree';
    if (grid[i]?.[size - 2]?.kind === 'grass') grid[i][size - 2].decor = 'tree';
  }

  const hayCoords: Array<[number, number]> = [
    [2, 4],
    [2, 5],
    [5, 3],
    [5, 4],
  ];
  for (const [hx, hy] of hayCoords) {
    if (grid[hy]?.[hx]?.kind === 'grass') {
      grid[hy][hx].decor = 'hay';
    }
  }

  // Scattered wildflowers scaled across the meadow
  for (let y = 4; y < size - 3; y += 5) {
    for (let x = 4; x < size - 3; x += 6) {
      const fx = x + ((y * 3) % 3);
      const fy = y + ((x * 2) % 3);
      if (grid[fy]?.[fx]?.kind === 'grass' && !grid[fy][fx].decor) {
        grid[fy][fx].decor = 'flower';
      }
    }
  }

  return grid;
}

export function createNewGameState(
  farmer: FarmerConfig,
  worldSize: FarmSizeOption = DEFAULT_WORLD_SIZE,
): GameSaveState {
  const seeds = createEmptyInventory();
  seeds.carrot = 6;

  const world = createInitialWorld(worldSize);
  const tiles = serializeWorldTiles(world);

  return {
    version: 2,
    worldSize,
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

/** One-time transparent migration from legacy single-save key into Slot 1 */
export function migrateLegacySaveIfNeeded(): void {
  try {
    const legacy = localStorage.getItem(LEGACY_SAVE_KEY);
    const slot1 = localStorage.getItem(`${SLOT_KEY_PREFIX}1`);
    if (legacy && !slot1) {
      localStorage.setItem(`${SLOT_KEY_PREFIX}1`, legacy);
      localStorage.setItem(ACTIVE_SLOT_KEY, '1');
    }
  } catch {
    // ignore storage errors
  }
}

export function getActiveSlotId(): number {
  migrateLegacySaveIfNeeded();
  try {
    const raw = Number(localStorage.getItem(ACTIVE_SLOT_KEY));
    if (raw >= 1 && raw <= SAVE_SLOT_COUNT) return raw;
  } catch {
    // ignore
  }
  return 1;
}

export function setActiveSlotId(slotId: number): void {
  try {
    localStorage.setItem(ACTIVE_SLOT_KEY, String(slotId));
  } catch {
    // ignore
  }
}

export function getAutosaveEnabled(): boolean {
  try {
    const raw = localStorage.getItem(AUTOSAVE_ENABLED_KEY);
    return raw === null ? true : raw === '1';
  } catch {
    return true;
  }
}

export function setAutosaveEnabled(enabled: boolean): void {
  try {
    localStorage.setItem(AUTOSAVE_ENABLED_KEY, enabled ? '1' : '0');
  } catch {
    // ignore
  }
}

function hydrateSaveMetadata(parsed: GameSaveState): GameSaveState {
  parsed.worldSize = normalizeWorldSize(parsed.worldSize);
  parsed.treeSaplings = { ...createEmptyTreeSaplings(), ...(parsed.treeSaplings || {}) };
  parsed.structuresBag = { ...createEmptyStructuresBag(), ...(parsed.structuresBag || {}) };
  parsed.structures = Array.isArray(parsed.structures) ? parsed.structures : [];
  parsed.goods = { ...createEmptyGoods(), ...(parsed.goods || {}) };
  parsed.animals = Array.isArray(parsed.animals) ? parsed.animals : [];
  parsed.orders = Array.isArray(parsed.orders) ? parsed.orders : [];
  parsed.tractorLevel =
    parsed.tractorLevel === 2 || parsed.tractorLevel === 3 ? parsed.tractorLevel : 1;
  parsed.masteryCounts =
    parsed.masteryCounts && typeof parsed.masteryCounts === 'object' ? parsed.masteryCounts : {};

  // Catch up crop growth, withering, orchard trees, animals, and artisan crafting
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
              tile.crop.progress = Math.min(
                1,
                tile.crop.progress + (elapsedSec * mult) / def.growSeconds,
              );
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
}

export function loadSlotState(slotId: number): GameSaveState | null {
  migrateLegacySaveIfNeeded();
  try {
    const raw = localStorage.getItem(`${SLOT_KEY_PREFIX}${slotId}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as GameSaveState;
    if (!parsed || !parsed.farmer) return null;
    return hydrateSaveMetadata(parsed);
  } catch {
    return null;
  }
}

export function saveSlotState(slotId: number, state: GameSaveState): void {
  try {
    const payload = JSON.stringify({ ...state, savedAt: Date.now() });
    localStorage.setItem(`${SLOT_KEY_PREFIX}${slotId}`, payload);
    setActiveSlotId(slotId);
  } catch {
    // Ignore storage quota errors
  }
}

export function deleteSlotState(slotId: number): void {
  try {
    localStorage.removeItem(`${SLOT_KEY_PREFIX}${slotId}`);
  } catch {
    // ignore
  }
}

export function listSaveSlots(): Array<SaveSlotSummary | null> {
  migrateLegacySaveIfNeeded();
  const list: Array<SaveSlotSummary | null> = [];
  for (let i = 1; i <= SAVE_SLOT_COUNT; i++) {
    try {
      const raw = localStorage.getItem(`${SLOT_KEY_PREFIX}${i}`);
      if (!raw) {
        list.push(null);
        continue;
      }
      const parsed = JSON.parse(raw) as GameSaveState;
      if (!parsed || !parsed.farmer) {
        list.push(null);
        continue;
      }
      list.push({
        slotId: i,
        farmName: parsed.farmer.farmName,
        farmerName: parsed.farmer.name,
        worldSize: normalizeWorldSize(parsed.worldSize),
        coins: parsed.coins || 0,
        xp: parsed.xp || 0,
        savedAt: parsed.savedAt || Date.now(),
      });
    } catch {
      list.push(null);
    }
  }
  return list;
}

export function hasAnySavedGame(): boolean {
  return listSaveSlots().some((s) => s !== null);
}

export function hydrateWorldFromSave(save: GameSaveState): TileData[][] {
  const size = normalizeWorldSize(save.worldSize);
  const grid = createInitialWorld(size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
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
  const size = grid.length;
  const tiles: GameSaveState['tiles'] = [];
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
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
