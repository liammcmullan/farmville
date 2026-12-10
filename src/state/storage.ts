import { createEmptyFarmStats } from '../data/achievements';
import { CROP_MAP, WATER_SPEED_MULTIPLIER } from '../data/crops';
import {
  ANIMAL_MAP,
  createEmptyGoods,
  createEmptyStructuresBag,
  createEmptyTreeSaplings,
  RECIPE_MAP,
  TREE_MAP,
} from '../data/farmExtras';
import { createInitialWeatherState } from '../data/weather';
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
  { size: 24, label: 'Classic (24×24)', subtitle: '576 tiles · Cozy homestead' },
  { size: 36, label: 'Grand Ranch (36×36)', subtitle: '1,296 tiles · 2.25× area' },
  { size: 48, label: 'Mega Estate (48×48)', subtitle: '2,304 tiles · 4× area + creek' },
  { size: 64, label: 'Frontier (64×64)', subtitle: '4,096 tiles · 7× valley' },
  { size: 96, label: 'Kingdom (96×96)', subtitle: '9,216 tiles · 16× expanse' },
  { size: 128, label: 'Continent (128×128)', subtitle: '16,384 tiles · 28× massive!' },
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
    lettuce: 0,
    tomato: 0,
    potato: 0,
    corn: 0,
    strawberry: 0,
    pepper: 0,
    blueberry: 0,
    broccoli: 0,
    pumpkin: 0,
    eggplant: 0,
    watermelon: 0,
  };
}

export function normalizeWorldSize(size?: number): FarmSizeOption {
  if (size === 36 || size === 48 || size === 64 || size === 96 || size === 128) return size;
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

  // Scenic farm pond in the classic lower-right meadow (kept at consistent coords so expanding preserves everything!)
  for (let y = 18; y <= 20; y++) {
    for (let x = 18; x <= 21; x++) {
      if (grid[y]?.[x]) {
        grid[y][x].kind = 'water';
      }
    }
  }

  // Winding meadow creek with cobblestone bridges on Mega Estate (48x48+) and larger maps!
  if (size >= 48) {
    const creekX = 32;
    for (let y = 4; y < size - 4; y++) {
      const meander = Math.round(Math.sin(y * 0.22) * 2);
      const wx = creekX + meander;
      if (grid[y]?.[wx]?.kind === 'grass') {
        grid[y][wx].kind = 'water';
      }
      if (grid[y]?.[wx + 1]?.kind === 'grass') {
        grid[y][wx + 1].kind = 'water';
      }
    }
    // Crossable cobblestone bridges over the creek every 16 tiles
    for (let by = 12; by < size - 6; by += 16) {
      for (let bx = creekX - 3; bx <= creekX + 4; bx++) {
        if (grid[by]?.[bx]) {
          grid[by][bx].kind = 'path';
          grid[by][bx].decor = undefined;
        }
        if (grid[by + 1]?.[bx]) {
          grid[by + 1][bx].kind = 'path';
          grid[by + 1][bx].decor = undefined;
        }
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
  for (let i = 1; i < size - 1; i += 6) {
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
  for (let y = 4; y < size - 3; y += 6) {
    for (let x = 4; x < size - 3; x += 7) {
      const fx = x + ((y * 3) % 3);
      const fy = y + ((x * 2) % 3);
      if (grid[fy]?.[fx]?.kind === 'grass' && !grid[fy][fx].decor) {
        grid[fy][fx].decor = 'flower';
      }
    }
  }

  return grid;
}

/** Expand an existing grid in-place to a larger FarmSizeOption while preserving all existing tiles! */
export function expandExistingWorld(
  oldGrid: TileData[][],
  newSize: FarmSizeOption,
): TileData[][] {
  const oldSize = oldGrid.length;
  const fresh = createInitialWorld(newSize);
  // Copy every single existing tile verbatim so crops, trees, fertility, and cleared land stay untouched
  for (let y = 0; y < oldSize; y++) {
    for (let x = 0; x < oldSize; x++) {
      fresh[y][x] = {
        ...oldGrid[y][x],
        crop: oldGrid[y][x].crop ? { ...oldGrid[y][x].crop! } : null,
        tree: oldGrid[y][x].tree ? { ...oldGrid[y][x].tree! } : null,
      };
      // Clear old perimeter boundary trees along the former right/bottom edges so the new land opens up cleanly!
      if (
        (x === oldSize - 2 || y === oldSize - 2) &&
        fresh[y][x].decor === 'tree' &&
        !fresh[y][x].tree
      ) {
        fresh[y][x].decor = undefined;
      }
    }
  }
  return fresh;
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
    stats: createEmptyFarmStats(),
    seeds,
    harvest: createEmptyInventory(),
    treeSaplings: createEmptyTreeSaplings(),
    structuresBag: createEmptyStructuresBag(),
    structures: [],
    goods: createEmptyGoods(),
    animals: [],
    tractorLevel: 1,
    masteryCounts: {},
    weatherState: createInitialWeatherState(),
    stamina: 100,
    lemonades: 2,
    waterBucket: 4,
    farmHands: [],
    tiles,
    farmerPos: { x: 8, y: 10 },
    savedAt: Date.now(),
  };
}

/** One-time transparent migration from legacy single-save key into Slot 1 */
export function migrateLegacySaveIfNeeded(): void {
  try {
    const legacy = localStorage.getItem(LEGACY_SAVE_KEY);
    if (!legacy) return;
    const slot1 = localStorage.getItem(`${SLOT_KEY_PREFIX}1`);
    if (!slot1) {
      localStorage.setItem(`${SLOT_KEY_PREFIX}1`, legacy);
      localStorage.setItem(ACTIVE_SLOT_KEY, '1');
    }
    // Remove legacy key once migrated so deleting Slot 1 never resurrects it!
    localStorage.removeItem(LEGACY_SAVE_KEY);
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
  if (!parsed.weatherState || !parsed.weatherState.season) {
    parsed.weatherState = createInitialWeatherState();
  }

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
  const stamped: GameSaveState = { ...state, savedAt: Date.now() };
  try {
    localStorage.setItem(`${SLOT_KEY_PREFIX}${slotId}`, JSON.stringify(stamped));
    setActiveSlotId(slotId);
  } catch {
    // Ignore storage quota errors
  }
  // Background HomeLab cloud sync to devbox3
  if (typeof fetch !== 'undefined') {
    fetch(`/api/saves/${slotId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(stamped),
    }).catch(() => {});
  }
}

const recentlyDeletedSlots = new Map<number, number>();

export function deleteSlotState(slotId: number): void {
  recentlyDeletedSlots.set(slotId, Date.now());
  try {
    localStorage.removeItem(`${SLOT_KEY_PREFIX}${slotId}`);
    if (slotId === 1) {
      localStorage.removeItem(LEGACY_SAVE_KEY);
    }
  } catch {
    // ignore
  }
  if (typeof fetch !== 'undefined') {
    fetch(`/api/saves/${slotId}`, { method: 'DELETE', keepalive: true }).catch(() => {});
  }
}

/**
 * Bi-directional HomeLab sync across devices:
 * - Pulls any newer slot from devbox3 into localStorage
 * - Pushes any newer local slot up to devbox3
 */
export async function syncAllSlotsFromServer(): Promise<{
  ok: boolean;
  pulledSlots: number[];
  pushedSlots: number[];
}> {
  migrateLegacySaveIfNeeded();
  const pulledSlots: number[] = [];
  const pushedSlots: number[] = [];

  try {
    const res = await fetch('/api/saves', { cache: 'no-store' });
    if (!res.ok) return { ok: false, pulledSlots, pushedSlots };
    const data = (await res.json()) as { slots: Array<SaveSlotSummary | null> };
    const serverSlots = Array.isArray(data.slots) ? data.slots : [];

    for (let slotId = 1; slotId <= SAVE_SLOT_COUNT; slotId++) {
      const serverSummary = serverSlots[slotId - 1] || null;
      let localParsed: GameSaveState | null = null;
      try {
        const raw = localStorage.getItem(`${SLOT_KEY_PREFIX}${slotId}`);
        if (raw) localParsed = JSON.parse(raw) as GameSaveState;
      } catch {
        localParsed = null;
      }

      const deletedAt = recentlyDeletedSlots.get(slotId) || 0;
      if (deletedAt > 0 && Date.now() - deletedAt < 10_000) {
        continue;
      }

      const serverTs = serverSummary?.savedAt || 0;
      const localTs = localParsed?.savedAt || 0;

      if (serverSummary && serverTs > localTs) {
        // Server is newer — pull full save into localStorage
        const fullRes = await fetch(`/api/saves/${slotId}`, { cache: 'no-store' });
        if (fullRes.ok) {
          const fullState = (await fullRes.json()) as GameSaveState;
          if (fullState && fullState.farmer) {
            try {
              localStorage.setItem(`${SLOT_KEY_PREFIX}${slotId}`, JSON.stringify(fullState));
              pulledSlots.push(slotId);
            } catch {
              // ignore quota error
            }
          }
        }
      } else if (localParsed && localParsed.farmer && localTs > serverTs) {
        // Local is newer — push up to devbox3 so other devices get it
        const putRes = await fetch(`/api/saves/${slotId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(localParsed),
        });
        if (putRes.ok) {
          pushedSlots.push(slotId);
        }
      }
    }

    return { ok: true, pulledSlots, pushedSlots };
  } catch {
    return { ok: false, pulledSlots, pushedSlots };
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
