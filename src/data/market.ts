import { CROP_MAP, CROPS } from './crops';
import { GOOD_MAP, GOODS } from './farmExtras';
import { CropId, FarmSizeOption, GoodId, MarketBulletin } from '../types/game';

const BULLETIN_TITLES = [
  'County Harvest Festival',
  'Valley Farmers Market Boom',
  'Chef’s Weekend Special',
  'Country Fair Rush',
  'Homestead Trade Bulletin',
];

export const LAND_EXPANSIONS: Array<{
  fromSize: FarmSizeOption;
  toSize: FarmSizeOption;
  label: string;
  cost: number;
  tilesGain: number;
}> = [
  { fromSize: 24, toSize: 36, label: 'Grand Ranch (36×36)', cost: 1000, tilesGain: 720 },
  { fromSize: 36, toSize: 48, label: 'Mega Estate (48×48)', cost: 2200, tilesGain: 1008 },
  { fromSize: 48, toSize: 64, label: 'Frontier Valley (64×64)', cost: 4500, tilesGain: 1792 },
  { fromSize: 64, toSize: 96, label: 'Farming Kingdom (96×96)', cost: 9000, tilesGain: 5120 },
  { fromSize: 96, toSize: 128, label: 'Vast Continent (128×128)', cost: 18000, tilesGain: 7168 },
];

export function getNextLandExpansion(currentSize: FarmSizeOption) {
  return LAND_EXPANSIONS.find((e) => e.fromSize === currentSize) || null;
}

export const TRACTOR_UPGRADES = [
  {
    level: 2 as const,
    name: 'Farm Tractor (2×2)',
    emoji: '🚜',
    cost: 800,
    description:
      'Plow, plant, water, and harvest a 2×2 block of plots at once — plus +25% faster farmer walking speed!',
  },
  {
    level: 3 as const,
    name: 'Super Harvester (3×3)',
    emoji: '🌾',
    cost: 2200,
    description:
      'Massive 3×3 area-of-effect plowing, planting, watering, and harvesting — plus +40% faster walking speed!',
  },
];

export function generateMarketBulletin(): MarketBulletin {
  const allIds: Array<CropId | GoodId> = [
    ...CROPS.map((c) => c.id),
    ...GOODS.slice(0, 10).map((g) => g.id),
  ];

  const shuffled = [...allIds].sort(() => Math.random() - 0.5);
  const boomingIds = [shuffled[0], shuffled[1]];
  const surplusId = shuffled[2];

  return {
    title: BULLETIN_TITLES[Math.floor(Math.random() * BULLETIN_TITLES.length)],
    boomingIds,
    surplusId,
    expiresAt: Date.now() + 240_000, // 4 minutes per bulletin cycle
  };
}

export function getMarketMultiplier(
  id: CropId | GoodId,
  bulletin: MarketBulletin | null | undefined,
): number {
  if (!bulletin) return 1;
  if (bulletin.boomingIds.includes(id)) return 1.5;
  if (bulletin.surplusId === id) return 0.8;
  return 1;
}

export function getItemDisplayMeta(id: CropId | GoodId): { name: string; emoji: string } {
  if (id in CROP_MAP) {
    const c = CROP_MAP[id as CropId];
    return { name: c.plural, emoji: c.emoji };
  }
  const g = GOOD_MAP[id as GoodId];
  return { name: g.name, emoji: g.emoji };
}
