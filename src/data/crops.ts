import { CropDef, CropId } from '../types/game';

export const CROPS: CropDef[] = [
  {
    id: 'carrot',
    name: 'Carrot',
    plural: 'Carrots',
    category: 'vegetable',
    emoji: '🥕',
    seedCost: 10,
    sellPrice: 25,
    growSeconds: 60,
    witherSeconds: 300,
    xp: 5,
    description: 'Crisp, fast-growing starter vegetable. Perfect for building your farm fortune.',
    accentColor: '#f97316',
    starter: true,
  },
  {
    id: 'tomato',
    name: 'Tomato',
    plural: 'Tomatoes',
    category: 'vegetable',
    emoji: '🍅',
    seedCost: 25,
    sellPrice: 60,
    growSeconds: 105,
    witherSeconds: 420,
    xp: 10,
    description: 'Sun-ripened vine tomatoes that fetch a hearty price at the farmstand.',
    accentColor: '#ef4444',
  },
  {
    id: 'corn',
    name: 'Sweet Corn',
    plural: 'Sweet Corn',
    category: 'vegetable',
    emoji: '🌽',
    seedCost: 45,
    sellPrice: 105,
    growSeconds: 150,
    witherSeconds: 540,
    xp: 16,
    description: 'Tall golden stalks swaying in the country breeze.',
    accentColor: '#eab308',
  },
  {
    id: 'strawberry',
    name: 'Strawberry',
    plural: 'Strawberries',
    category: 'fruit',
    emoji: '🍓',
    seedCost: 60,
    sellPrice: 145,
    growSeconds: 180,
    witherSeconds: 600,
    xp: 22,
    description: 'Juicy ruby berries prized by every pie baker in the valley.',
    accentColor: '#e11d48',
  },
  {
    id: 'blueberry',
    name: 'Blueberry',
    plural: 'Blueberries',
    category: 'fruit',
    emoji: '🫐',
    seedCost: 90,
    sellPrice: 215,
    growSeconds: 240,
    witherSeconds: 720,
    xp: 30,
    description: 'Lush bushes bursting with sweet indigo fruit.',
    accentColor: '#4f46e5',
  },
  {
    id: 'pumpkin',
    name: 'Pumpkin',
    plural: 'Pumpkins',
    category: 'vegetable',
    emoji: '🎃',
    seedCost: 130,
    sellPrice: 310,
    growSeconds: 300,
    witherSeconds: 900,
    xp: 42,
    description: 'Prize-winning ribbed orange pumpkins on sprawling vines.',
    accentColor: '#ea580c',
  },
  {
    id: 'watermelon',
    name: 'Watermelon',
    plural: 'Watermelons',
    category: 'fruit',
    emoji: '🍉',
    seedCost: 180,
    sellPrice: 440,
    growSeconds: 360,
    witherSeconds: 1080,
    xp: 60,
    description: 'The crown jewel of summer fruit — massive harvests and huge profits!',
    accentColor: '#16a34a',
  },
];

export const CROP_MAP: Record<CropId, CropDef> = CROPS.reduce(
  (acc, crop) => {
    acc[crop.id] = crop;
    return acc;
  },
  {} as Record<CropId, CropDef>,
);

export const PLOW_COST = 5;
export const WATER_SPEED_MULTIPLIER = 1.65;

export function isCropWithered(crop: { cropId: CropId; progress: number; ripeElapsed?: number }): boolean {
  if (crop.progress < 1) return false;
  const def = CROP_MAP[crop.cropId];
  return (crop.ripeElapsed ?? 0) >= def.witherSeconds;
}

export function getWitherRemainingSeconds(crop: {
  cropId: CropId;
  progress: number;
  ripeElapsed?: number;
}): number {
  const def = CROP_MAP[crop.cropId];
  return Math.max(0, Math.ceil(def.witherSeconds - (crop.ripeElapsed ?? 0)));
}

export function getGrowthStage(progress: number): 0 | 1 | 2 | 3 {
  if (progress >= 1) return 3;
  if (progress >= 0.62) return 2;
  if (progress >= 0.25) return 1;
  return 0;
}

export function getStageLabel(progress: number, withered = false): string {
  if (withered) return 'Withered';
  if (progress >= 1) return 'Ready to Harvest!';
  if (progress >= 0.62) return 'Growing Strong';
  if (progress >= 0.25) return 'Sprouting';
  return 'Planted Seeds';
}

export function getLevelFromXp(xp: number): { level: number; current: number; needed: number } {
  let level = 1;
  let remaining = xp;
  let needed = 50;
  while (remaining >= needed) {
    remaining -= needed;
    level += 1;
    needed = Math.round(50 * Math.pow(1.35, level - 1));
  }
  return { level, current: remaining, needed };
}
