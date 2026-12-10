export type CropId =
  | 'carrot'
  | 'lettuce'
  | 'tomato'
  | 'potato'
  | 'corn'
  | 'strawberry'
  | 'pepper'
  | 'blueberry'
  | 'broccoli'
  | 'pumpkin'
  | 'eggplant'
  | 'watermelon';

export type CropCategory = 'vegetable' | 'fruit';

export type AnimalId = 'chicken' | 'sheep' | 'cow' | 'pig' | 'dog';
export type TreeId = 'apple' | 'orange' | 'cherry';
export type GoodId =
  | 'egg'
  | 'wool'
  | 'milk'
  | 'truffle'
  | 'apple'
  | 'orange'
  | 'cherry'
  | 'cheese'
  | 'truffle_brie'
  | 'cornbread'
  | 'strawberry_pie'
  | 'pumpkin_pie'
  | 'apple_cider'
  | 'blueberry_jam'
  | 'cherry_preserves'
  | 'wool_scarf'
  | 'country_quilt'
  | 'berry_sweater'
  | 'strawberry_lemonade';

export type ArtisanBuildingId = 'creamery' | 'bakery' | 'press' | 'loom';

export type DecorStructureId =
  | 'cobble_path'
  | 'flowerbed'
  | 'bench'
  | 'lantern'
  | 'silo'
  | 'windmill';

export type StructureId =
  | 'fence'
  | 'gate'
  | 'coop'
  | 'pasture'
  | 'sprinkler'
  | 'scarecrow'
  | 'well'
  | ArtisanBuildingId
  | DecorStructureId;

export type RecipeId =
  | 'cheese'
  | 'truffle_brie'
  | 'cornbread'
  | 'strawberry_pie'
  | 'pumpkin_pie'
  | 'apple_cider'
  | 'blueberry_jam'
  | 'cherry_preserves'
  | 'wool_scarf'
  | 'country_quilt'
  | 'berry_sweater'
  | 'strawberry_lemonade';

export interface RecipeIngredient {
  itemType: 'crop' | 'good';
  id: CropId | GoodId;
  qty: number;
}

export interface ArtisanRecipe {
  id: RecipeId;
  building: ArtisanBuildingId;
  name: string;
  emoji: string;
  ingredients: RecipeIngredient[];
  craftSeconds: number;
  sellPrice: number;
  xp: number;
}

export interface CraftingJob {
  recipeId: RecipeId;
  /** Progress from 0 to 1 */
  progress: number;
}
export type SoilFertility = 'rich' | 'normal' | 'tired';
export type TractorLevel = 1 | 2 | 3;

export interface MarketBulletin {
  title: string;
  boomingIds: Array<CropId | GoodId>;
  surplusId: CropId | GoodId;
  expiresAt: number;
}

export type RibbonTier = 'none' | 'bronze' | 'silver' | 'gold';
export type WeatherType = 'sunny' | 'rain' | 'heatwave';
export type SeasonType = 'spring' | 'summer' | 'autumn';

export interface WeatherState {
  season: SeasonType;
  /** Number of weather cycles completed in this season (0..2); advances season on 3 */
  seasonCycle: number;
  current: WeatherType;
  forecast: [WeatherType, WeatherType];
  cycleEndsAt: number;
}

export interface OrderRequirement {
  itemType: 'crop' | 'good';
  id: CropId | GoodId;
  qty: number;
}

export interface TownOrder {
  id: number;
  customer: string;
  customerEmoji: string;
  requirements: OrderRequirement[];
  rewardCoins: number;
  rewardXp: number;
  expiresAt: number;
}

export interface BirdEntity {
  uid: number;
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  state: 'flying_in' | 'pecking' | 'fleeing';
  wingPhase: number;
  peckTimer: number;
  facingLeft: boolean;
}

export interface StructureDef {
  id: StructureId;
  name: string;
  emoji: string;
  cost: number;
  width: number;
  height: number;
  boostLabel: string;
  description: string;
}

export interface PlacedStructure {
  uid: number;
  type: StructureId;
  x: number;
  y: number;
  /** Used by 'gate' structures: true = open (animals can pass), false = closed */
  open?: boolean;
  /** Active crafting job for artisan buildings (creamery, bakery, press) */
  crafting?: CraftingJob | null;
}

export interface AnimalDef {
  id: AnimalId;
  name: string;
  emoji: string;
  cost: number;
  productId: GoodId;
  productName: string;
  productEmoji: string;
  sellPrice: number;
  produceSeconds: number;
  xp: number;
  description: string;
}

export interface TreeDef {
  id: TreeId;
  name: string;
  emoji: string;
  cost: number;
  productId: GoodId;
  productName: string;
  productEmoji: string;
  sellPrice: number;
  growSeconds: number;
  xp: number;
  description: string;
}

export interface AnimalEntity {
  uid: number;
  type: AnimalId;
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  facingLeft: boolean;
  walkCycle: number;
  idleTimer: number;
  /** Production progress from 0 to 1 */
  progress: number;
  /** Optional assigned Coop or Pasture structure UID */
  homeStructureUid?: number;
  /** True while a Chicken is tucked inside its Chicken Coop (roosting / sheltering from rain) */
  inCoop?: boolean;
  /** Countdown seconds before a roosting Chicken hops back out into the yard */
  roostTimer?: number;
  /** Temporary cheeky speech bubble shown above the animal */
  speechText?: string;
  speechTimer?: number;
  /** Brief jump bounce animation (petted or startled by Tractor Horn!) */
  hopAnim?: number;
}

export interface GopherEntity {
  uid: number;
  x: number;
  y: number;
  actionTimer: number;
  bobPhase: number;
}

export interface UfoEntity {
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  zapped: boolean;
  phase: number;
}

export interface OrchardTree {
  treeId: TreeId;
  /** Fruit regrow progress from 0 to 1 */
  progress: number;
}

export interface CropDef {
  id: CropId;
  name: string;
  plural: string;
  category: CropCategory;
  emoji: string;
  seedCost: number;
  sellPrice: number;
  /** Growth time in seconds (without watering boost) */
  growSeconds: number;
  /** Seconds a ripe crop can sit unharvested before withering */
  witherSeconds: number;
  xp: number;
  description: string;
  accentColor: string;
  starter?: boolean;
}

export type HatStyle = 'straw' | 'cap' | 'bonnet' | 'none';
export type HairStyle = 'short' | 'bob' | 'ponytail' | 'curly';
export type FarmerGender = 'boy' | 'girl';
export type FarmHandRole = 'waterer' | 'orchard' | 'livestock' | 'harvester';

export interface FarmHandDef {
  role: FarmHandRole;
  name: string;
  title: string;
  emoji: string;
  cost: number;
  description: string;
  appearance: FarmerConfig;
}

export interface FarmHandEntity {
  role: FarmHandRole;
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  facing: 'se' | 'sw' | 'ne' | 'nw';
  walkCycle: number;
  isMoving: boolean;
  actionAnim: number;
  /** Target entity or tile currently being walked toward */
  targetTile?: { x: number; y: number } | null;
  targetAnimalUid?: number | null;
  /** Number of chores done since last coffee/lemonade breather */
  choresDone: number;
  /** Seconds remaining on brief breather break */
  breakTimer: number;
  /** Idle scan cooldown */
  scanTimer: number;
  speechText?: string;
  speechTimer: number;
}

export interface FarmerConfig {
  name: string;
  farmName: string;
  gender?: FarmerGender;
  skinTone: string;
  hairStyle: HairStyle;
  hairColor: string;
  hat: HatStyle;
  shirtColor: string;
  overallsColor: string;
}

export type TileKind = 'grass' | 'plowed' | 'path' | 'water' | 'barn' | 'market';

export interface PlantedCrop {
  cropId: CropId;
  /** Progress from 0 to 1 */
  progress: number;
  /** Seconds elapsed while ripe (progress >= 1); withers once >= crop.witherSeconds */
  ripeElapsed?: number;
  watered: boolean;
  /** Zapped by a rare UFO into a Giant Golden Prize Crop (5x harvest yield!) */
  golden?: boolean;
  plantedAt: number;
}

export interface TileData {
  x: number;
  y: number;
  kind: TileKind;
  crop: PlantedCrop | null;
  tree?: OrchardTree | null;
  decor?: 'tree' | 'hay' | 'flower' | 'bush';
  /** Soil fertility affected by crop rotation */
  fertility?: SoilFertility;
  /** Last crop planted on this plot (used to compute rotation bonus) */
  lastCropId?: CropId;
}

export type ToolType =
  | 'smart'
  | 'plow'
  | 'plant'
  | 'plantTree'
  | 'water'
  | 'harvest'
  | 'build'
  | 'herd'
  | 'pan';

export interface QueuedAction {
  x: number;
  y: number;
  tool: ToolType;
  seedId?: CropId;
  treeId?: TreeId;
  animalUid?: number;
  coopUid?: number;
}

export interface FarmerEntity {
  /** World grid coordinates (floating point during walking) */
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  facing: 'se' | 'sw' | 'ne' | 'nw';
  walkCycle: number;
  isMoving: boolean;
  actionAnim: number; // > 0 when performing plow/plant/water/harvest
  /** Current farmer energy (0..100) */
  stamina?: number;
  /** Seconds remaining while farmer catches their breath (exhausted) */
  exhaustedTimer?: number;
  /** Seconds remaining of Lemonade Refreshed Sprint (+25% walk speed) */
  refreshedTimer?: number;
}

export interface FloatingText {
  id: number;
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
}

export type FarmSizeOption = 24 | 36 | 48 | 64 | 96 | 128;

export interface SaveSlotSummary {
  slotId: number;
  farmName: string;
  farmerName: string;
  worldSize: FarmSizeOption;
  coins: number;
  xp: number;
  savedAt: number;
}

export interface FarmStats {
  crowsShooed: number;
  goldenHarvests: number;
  ordersCompleted: number;
  lemonadesSipped: number;
  animalsPetted: number;
  artisanCrafted: number;
  pvpPlayed: number;
  pvpWins: number;
}

export interface GameSaveState {
  version: number;
  /** Grid dimension (24 = Classic, 36 = Grand Ranch, 48 = Mega Estate) */
  worldSize?: FarmSizeOption;
  farmer: FarmerConfig;
  coins: number;
  xp: number;
  totalHarvested: number;
  totalEarned: number;
  /** Lifetime farm milestones & achievement counters */
  stats?: FarmStats;
  seeds: Record<CropId, number>;
  harvest: Record<CropId, number>;
  /** Owned tree saplings waiting to be planted */
  treeSaplings?: Record<TreeId, number>;
  /** Owned structures waiting to be placed */
  structuresBag?: Record<StructureId, number>;
  /** Placed fences, chicken coops, and livestock pastures */
  structures?: PlacedStructure[];
  /** Harvested animal products & orchard fruits in the Barn */
  goods?: Record<GoodId, number>;
  /** Roaming farm animals */
  animals?: Array<{
    uid: number;
    type: AnimalId;
    x: number;
    y: number;
    progress: number;
    homeStructureUid?: number;
  }>;
  /** Active timed Town Orders */
  orders?: TownOrder[];
  /** Consecutive Town Orders delivered on time (+10% bonus per streak, max +50%) */
  orderStreak?: number;
  /** Tractor upgrade level (1 = 1x1 hand, 2 = 2x2 Tractor, 3 = 3x3 Super Harvester) */
  tractorLevel?: TractorLevel;
  /** Lifetime harvested/crafted counts per crop or good ID for Mastery Ribbons */
  masteryCounts?: Record<string, number>;
  /** Active Dynamic Market Bulletin */
  marketBulletin?: MarketBulletin;
  /** Active Weather Forecast & Season state */
  weatherState?: WeatherState;
  /** Farmer current stamina (0..100) */
  stamina?: number;
  /** Country Lemonades in farmer's flask */
  lemonades?: number;
  /** Remaining waterings in the farmer's bucket (0..4) */
  waterBucket?: number;
  /** Hired late-game specialist Farm Hand roles */
  farmHands?: FarmHandRole[];
  /** Whether the player completed or dismissed the guided Farm Tutorial */
  tutorialDone?: boolean;
  /** Serialized non-default tiles (plowed, planted, orchard trees, fertility) */
  tiles: Array<{
    x: number;
    y: number;
    kind: TileKind;
    crop: PlantedCrop | null;
    tree?: OrchardTree | null;
    fertility?: SoilFertility;
    lastCropId?: CropId;
  }>;
  farmerPos: { x: number; y: number };
  savedAt: number;
}
