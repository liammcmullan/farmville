import {
  AnimalDef,
  AnimalId,
  GoodId,
  StructureDef,
  StructureId,
  TreeDef,
  TreeId,
} from '../types/game';

export const ANIMALS: AnimalDef[] = [
  {
    id: 'chicken',
    name: 'Farm Chicken',
    emoji: '🐔',
    cost: 120,
    productId: 'egg',
    productName: 'Fresh Eggs',
    productEmoji: '🥚',
    sellPrice: 45,
    produceSeconds: 35,
    xp: 8,
    description: 'Cheerful free-range hen that lays fresh farm eggs regularly.',
  },
  {
    id: 'sheep',
    name: 'Fluffy Sheep',
    emoji: '🐑',
    cost: 260,
    productId: 'wool',
    productName: 'Soft Wool',
    productEmoji: '🧶',
    sellPrice: 95,
    produceSeconds: 55,
    xp: 15,
    description: 'Grows plush country wool ready for shearing and trading.',
  },
  {
    id: 'cow',
    name: 'Dairy Cow',
    emoji: '🐄',
    cost: 450,
    productId: 'milk',
    productName: 'Creamy Milk',
    productEmoji: '🥛',
    sellPrice: 165,
    produceSeconds: 75,
    xp: 24,
    description: 'Classic spotted dairy cow producing rich jugs of milk.',
  },
  {
    id: 'pig',
    name: 'Truffle Pig',
    emoji: '🐷',
    cost: 720,
    productId: 'truffle',
    productName: 'Black Truffles',
    productEmoji: '🍄',
    sellPrice: 275,
    produceSeconds: 95,
    xp: 36,
    description: 'Sniffs out rare gourmet truffles worth top coin at the Barn!',
  },
];

export const TREES: TreeDef[] = [
  {
    id: 'apple',
    name: 'Apple Tree',
    emoji: '🍎',
    cost: 220,
    productId: 'apple',
    productName: 'Crisp Apples',
    productEmoji: '🍎',
    sellPrice: 70,
    growSeconds: 50,
    xp: 14,
    description: 'Permanent orchard tree that regrows crisp red apples forever (never withers!).',
  },
  {
    id: 'orange',
    name: 'Orange Tree',
    emoji: '🍊',
    cost: 380,
    productId: 'orange',
    productName: 'Sweet Oranges',
    productEmoji: '🍊',
    sellPrice: 125,
    growSeconds: 70,
    xp: 22,
    description: 'Sun-kissed citrus tree bursting with sweet golden oranges.',
  },
  {
    id: 'cherry',
    name: 'Cherry Tree',
    emoji: '🍒',
    cost: 600,
    productId: 'cherry',
    productName: 'Ruby Cherries',
    productEmoji: '🍒',
    sellPrice: 210,
    growSeconds: 90,
    xp: 34,
    description: 'Blossoms pink before yielding prized baskets of ruby cherries.',
  },
];

export const ANIMAL_MAP: Record<AnimalId, AnimalDef> = ANIMALS.reduce(
  (acc, a) => {
    acc[a.id] = a;
    return acc;
  },
  {} as Record<AnimalId, AnimalDef>,
);

export const TREE_MAP: Record<TreeId, TreeDef> = TREES.reduce(
  (acc, t) => {
    acc[t.id] = t;
    return acc;
  },
  {} as Record<TreeId, TreeDef>,
);

export interface GoodMeta {
  id: GoodId;
  name: string;
  emoji: string;
  sellPrice: number;
  source: 'animal' | 'tree';
}

export const GOODS: GoodMeta[] = [
  ...ANIMALS.map((a) => ({
    id: a.productId,
    name: a.productName,
    emoji: a.productEmoji,
    sellPrice: a.sellPrice,
    source: 'animal' as const,
  })),
  ...TREES.map((t) => ({
    id: t.productId,
    name: t.productName,
    emoji: t.productEmoji,
    sellPrice: t.sellPrice,
    source: 'tree' as const,
  })),
];

export const GOOD_MAP: Record<GoodId, GoodMeta> = GOODS.reduce(
  (acc, g) => {
    acc[g.id] = g;
    return acc;
  },
  {} as Record<GoodId, GoodMeta>,
);

export const STRUCTURES: StructureDef[] = [
  {
    id: 'fence',
    name: 'Wooden Fence',
    emoji: '🪵',
    cost: 15,
    width: 1,
    height: 1,
    boostLabel: 'Contains animals',
    description: 'Build custom pens of any shape — animals will not walk past fence posts. Click a placed fence to remove it.',
  },
  {
    id: 'gate',
    name: 'Wooden Gate',
    emoji: '🚪',
    cost: 30,
    width: 1,
    height: 1,
    boostLabel: 'Click to open/close',
    description: 'Auto-connects to Wooden Fences! Click anytime to swing open or shut — keeps animals inside when closed.',
  },
  {
    id: 'coop',
    name: 'Chicken Coop',
    emoji: '🐔',
    cost: 300,
    width: 2,
    height: 2,
    boostLabel: '+35% Egg speed',
    description: 'Cozy 2×2 hen house with a fenced run. Keeps Chickens nearby, boosts egg laying by 35%, and lets you collect all ready eggs in one click!',
  },
  {
    id: 'pasture',
    name: 'Livestock Pasture',
    emoji: '🐄',
    cost: 400,
    width: 4,
    height: 4,
    boostLabel: '+25% Livestock speed',
    description: 'Spacious 4×4 pre-fenced paddock with a water trough and hay feeder. Holds Cows, Sheep, and Pigs inside and boosts production by 25%!',
  },
  {
    id: 'sprinkler',
    name: 'Brass Sprinkler',
    emoji: '💦',
    cost: 180,
    width: 1,
    height: 1,
    boostLabel: '3×3 Auto-Water',
    description: 'Automatically waters all crops in a 3×3 radius for permanent 1.65× growth speed! Click with Sprinkler tool to pick up.',
  },
  {
    id: 'scarecrow',
    name: 'Farm Scarecrow',
    emoji: '🎃',
    cost: 220,
    width: 1,
    height: 1,
    boostLabel: '5×5 Anti-Wither & Crows',
    description: 'Protects a 5×5 area from crop withering AND scares away pesky crows! Click with Scarecrow tool to pick up.',
  },
];

export const STRUCTURE_MAP: Record<StructureId, StructureDef> = STRUCTURES.reduce(
  (acc, s) => {
    acc[s.id] = s;
    return acc;
  },
  {} as Record<StructureId, StructureDef>,
);

export const COOP_SPEED_MULTIPLIER = 1.35;
export const PASTURE_SPEED_MULTIPLIER = 1.25;

export function createEmptyTreeSaplings(): Record<TreeId, number> {
  return { apple: 0, orange: 0, cherry: 0 };
}

export function createEmptyStructuresBag(): Record<StructureId, number> {
  return { fence: 0, gate: 0, coop: 0, pasture: 0, sprinkler: 0, scarecrow: 0 };
}

export function createEmptyGoods(): Record<GoodId, number> {
  return {
    egg: 0,
    wool: 0,
    milk: 0,
    truffle: 0,
    apple: 0,
    orange: 0,
    cherry: 0,
  };
}
