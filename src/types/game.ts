export type CropId =
  | 'carrot'
  | 'tomato'
  | 'corn'
  | 'strawberry'
  | 'blueberry'
  | 'pumpkin'
  | 'watermelon';

export type CropCategory = 'vegetable' | 'fruit';

export type AnimalId = 'chicken' | 'sheep' | 'cow' | 'pig';
export type TreeId = 'apple' | 'orange' | 'cherry';
export type GoodId = 'egg' | 'wool' | 'milk' | 'truffle' | 'apple' | 'orange' | 'cherry';
export type StructureId = 'fence' | 'gate' | 'coop' | 'pasture' | 'sprinkler' | 'scarecrow';
export type SoilFertility = 'rich' | 'normal' | 'tired';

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

export interface FarmerConfig {
  name: string;
  farmName: string;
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

export interface GameSaveState {
  version: number;
  farmer: FarmerConfig;
  coins: number;
  xp: number;
  totalHarvested: number;
  totalEarned: number;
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
