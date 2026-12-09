export type CropId =
  | 'carrot'
  | 'tomato'
  | 'corn'
  | 'strawberry'
  | 'blueberry'
  | 'pumpkin'
  | 'watermelon';

export type CropCategory = 'vegetable' | 'fruit';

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
  decor?: 'tree' | 'hay' | 'flower' | 'bush';
}

export type ToolType = 'smart' | 'plow' | 'plant' | 'water' | 'harvest' | 'pan';

export interface QueuedAction {
  x: number;
  y: number;
  tool: ToolType;
  seedId?: CropId;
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
  /** Serialized non-default tiles (plowed, planted, etc.) */
  tiles: Array<{
    x: number;
    y: number;
    kind: TileKind;
    crop: PlantedCrop | null;
  }>;
  farmerPos: { x: number; y: number };
  savedAt: number;
}
