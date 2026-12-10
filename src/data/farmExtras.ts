import {
  AnimalDef,
  AnimalId,
  ArtisanRecipe,
  GoodId,
  RecipeId,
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
  {
    id: 'dog',
    name: 'Loyal Farm Dog',
    emoji: '🐕',
    cost: 350,
    productId: 'egg',
    productName: 'Farm Guardian',
    productEmoji: '🦴',
    sellPrice: 0,
    produceSeconds: 999999,
    xp: 5,
    description: 'Goodest boy on the farm! Automatically sprints over to chase away Pesky Crows AND sneaky PvP Gophers!',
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

export const ARTISAN_RECIPES: ArtisanRecipe[] = [
  {
    id: 'cheese',
    building: 'creamery',
    name: 'Artisan Cheese',
    emoji: '🧀',
    ingredients: [{ itemType: 'good', id: 'milk', qty: 2 }],
    craftSeconds: 30,
    sellPrice: 460,
    xp: 28,
  },
  {
    id: 'truffle_brie',
    building: 'creamery',
    name: 'Truffle Brie',
    emoji: '🧈',
    ingredients: [
      { itemType: 'good', id: 'milk', qty: 1 },
      { itemType: 'good', id: 'truffle', qty: 1 },
    ],
    craftSeconds: 45,
    sellPrice: 680,
    xp: 45,
  },
  {
    id: 'cornbread',
    building: 'bakery',
    name: 'Sweet Cornbread',
    emoji: '🍞',
    ingredients: [
      { itemType: 'crop', id: 'corn', qty: 2 },
      { itemType: 'good', id: 'egg', qty: 1 },
    ],
    craftSeconds: 30,
    sellPrice: 390,
    xp: 26,
  },
  {
    id: 'strawberry_pie',
    building: 'bakery',
    name: 'Strawberry Pie',
    emoji: '🥧',
    ingredients: [
      { itemType: 'crop', id: 'strawberry', qty: 2 },
      { itemType: 'good', id: 'egg', qty: 1 },
    ],
    craftSeconds: 40,
    sellPrice: 520,
    xp: 36,
  },
  {
    id: 'pumpkin_pie',
    building: 'bakery',
    name: 'Pumpkin Pie',
    emoji: '🥮',
    ingredients: [
      { itemType: 'crop', id: 'pumpkin', qty: 1 },
      { itemType: 'good', id: 'egg', qty: 2 },
    ],
    craftSeconds: 45,
    sellPrice: 620,
    xp: 44,
  },
  {
    id: 'apple_cider',
    building: 'press',
    name: 'Apple Cider',
    emoji: '🧃',
    ingredients: [{ itemType: 'good', id: 'apple', qty: 2 }],
    craftSeconds: 25,
    sellPrice: 240,
    xp: 20,
  },
  {
    id: 'blueberry_jam',
    building: 'press',
    name: 'Blueberry Jam',
    emoji: '🫙',
    ingredients: [{ itemType: 'crop', id: 'blueberry', qty: 2 }],
    craftSeconds: 40,
    sellPrice: 640,
    xp: 42,
  },
  {
    id: 'cherry_preserves',
    building: 'press',
    name: 'Cherry Preserves',
    emoji: '🍯',
    ingredients: [{ itemType: 'good', id: 'cherry', qty: 2 }],
    craftSeconds: 40,
    sellPrice: 660,
    xp: 45,
  },
  {
    id: 'strawberry_lemonade',
    building: 'press',
    name: 'Strawberry Lemonade',
    emoji: '🍹',
    ingredients: [{ itemType: 'crop', id: 'strawberry', qty: 2 }],
    craftSeconds: 20,
    sellPrice: 280,
    xp: 22,
  },
  {
    id: 'wool_scarf',
    building: 'loom',
    name: 'Cozy Wool Scarf',
    emoji: '🧣',
    ingredients: [{ itemType: 'good', id: 'wool', qty: 2 }],
    craftSeconds: 28,
    sellPrice: 290,
    xp: 24,
  },
  {
    id: 'country_quilt',
    building: 'loom',
    name: 'Country Quilt',
    emoji: '🛏️',
    ingredients: [{ itemType: 'good', id: 'wool', qty: 3 }],
    craftSeconds: 40,
    sellPrice: 480,
    xp: 36,
  },
  {
    id: 'berry_sweater',
    building: 'loom',
    name: 'Berry-Dyed Sweater',
    emoji: '🧥',
    ingredients: [
      { itemType: 'good', id: 'wool', qty: 2 },
      { itemType: 'crop', id: 'blueberry', qty: 1 },
    ],
    craftSeconds: 45,
    sellPrice: 620,
    xp: 46,
  },
];

export const RECIPE_MAP: Record<RecipeId, ArtisanRecipe> = ARTISAN_RECIPES.reduce(
  (acc, r) => {
    acc[r.id] = r;
    return acc;
  },
  {} as Record<RecipeId, ArtisanRecipe>,
);

export interface GoodMeta {
  id: GoodId;
  name: string;
  emoji: string;
  sellPrice: number;
  source: 'animal' | 'tree' | 'artisan';
}

export const GOODS: GoodMeta[] = [
  ...ANIMALS.filter((a) => a.id !== 'dog').map((a) => ({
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
  ...ARTISAN_RECIPES.map((r) => ({
    id: r.id as GoodId,
    name: r.name,
    emoji: r.emoji,
    sellPrice: r.sellPrice,
    source: 'artisan' as const,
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
  {
    id: 'well',
    name: 'Stone Water Well',
    emoji: '🪣',
    cost: 120,
    width: 1,
    height: 1,
    boostLabel: 'Refill Bucket (4/4)',
    description: 'A charming country stone well! Place next to your fields and click anytime to refill your Watering Bucket (4/4) without hiking to the pond.',
  },
  {
    id: 'creamery',
    name: 'Dairy Creamery',
    emoji: '🧀',
    cost: 500,
    width: 2,
    height: 2,
    boostLabel: 'Artisan Dairy Crafting',
    description: 'Turns Milk & Truffles into high-value Artisan Cheese (460 🪙) and Truffle Brie (680 🪙)!',
  },
  {
    id: 'bakery',
    name: 'Country Bakery',
    emoji: '🥧',
    cost: 650,
    width: 2,
    height: 2,
    boostLabel: 'Artisan Baking',
    description: 'Bakes Sweet Cornbread (390 🪙), Strawberry Pie (520 🪙), and Pumpkin Pie (620 🪙) from crops & eggs!',
  },
  {
    id: 'press',
    name: 'Cider & Jam Press',
    emoji: '🍯',
    cost: 550,
    width: 2,
    height: 2,
    boostLabel: 'Fruit Preserves & Cider',
    description: 'Presses Apples, Blueberries & Cherries into Apple Cider (240 🪙), Jam (640 🪙), and Preserves (660 🪙)!',
  },
  {
    id: 'loom',
    name: 'Wool Loom Workshop',
    emoji: '🧶',
    cost: 580,
    width: 2,
    height: 2,
    boostLabel: 'Artisan Wool Weaving',
    description: 'Weaves Soft Wool into Cozy Scarves (290 🪙), Country Quilts (480 🪙), and Berry-Dyed Sweaters (620 🪙)!',
  },
  {
    id: 'cobble_path',
    name: 'Cobblestone Path',
    emoji: '🪨',
    cost: 10,
    width: 1,
    height: 1,
    boostLabel: 'Walkable walkway',
    description: 'Pave rustic village walkways and plazas anywhere across your homestead. Click with Path tool to pick up.',
  },
  {
    id: 'flowerbed',
    name: 'Blooming Flowerbed',
    emoji: '🌺',
    cost: 40,
    width: 1,
    height: 1,
    boostLabel: 'Village charm',
    description: 'Timber-edged raised garden bed bursting with colorful swaying country flowers.',
  },
  {
    id: 'bench',
    name: 'Country Bench',
    emoji: '🪑',
    cost: 65,
    width: 1,
    height: 1,
    boostLabel: 'Cozy seating',
    description: 'Classic wooden park bench for a peaceful village square or creekside view.',
  },
  {
    id: 'lantern',
    name: 'Lantern Post',
    emoji: '🏮',
    cost: 85,
    width: 1,
    height: 1,
    boostLabel: 'Warm village glow',
    description: 'Wrought-iron country lamp post casting a soft golden lantern aura along your paths.',
  },
  {
    id: 'silo',
    name: 'Grain Silo',
    emoji: '🗼',
    cost: 320,
    width: 2,
    height: 2,
    boostLabel: '+5% Crop sell value',
    description: 'Classic red-and-silver grain silo! Each Silo boosts all harvested crop sell prices by +5% (stacks up to +20%).',
  },
  {
    id: 'windmill',
    name: 'Spinning Windmill',
    emoji: '🌬️',
    cost: 450,
    width: 2,
    height: 2,
    boostLabel: '5×5 +40% Artisan speed',
    description: 'Picturesque country windmill with rotating sails! Speeds up all nearby Creameries, Bakeries & Presses by 40%.',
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
export const MAX_STAMINA = 100;
export const MAX_WATER_BUCKET = 4;
export const EXHAUSTED_REST_SECONDS = 6;
export const LEMONADE_COST = 25;
export const LEMONADE_PACK_COST = 110;

export function createEmptyTreeSaplings(): Record<TreeId, number> {
  return { apple: 0, orange: 0, cherry: 0 };
}

export const WINDMILL_CRAFT_MULTIPLIER = 1.4;

export function createEmptyStructuresBag(): Record<StructureId, number> {
  return {
    fence: 0,
    gate: 0,
    coop: 0,
    pasture: 0,
    sprinkler: 0,
    scarecrow: 0,
    well: 0,
    creamery: 0,
    bakery: 0,
    press: 0,
    loom: 0,
    cobble_path: 0,
    flowerbed: 0,
    bench: 0,
    lantern: 0,
    silo: 0,
    windmill: 0,
  };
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
    cheese: 0,
    truffle_brie: 0,
    cornbread: 0,
    strawberry_pie: 0,
    pumpkin_pie: 0,
    apple_cider: 0,
    blueberry_jam: 0,
    cherry_preserves: 0,
    wool_scarf: 0,
    country_quilt: 0,
    berry_sweater: 0,
    strawberry_lemonade: 0,
  };
}
