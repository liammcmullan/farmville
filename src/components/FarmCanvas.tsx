import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createEmptyFarmStats } from '../data/achievements';
import {
  CROP_MAP,
  getLevelFromXp,
  getStageLabel,
  getWitherRemainingSeconds,
  isCropWithered,
  PLOW_COST,
  WATER_SPEED_MULTIPLIER,
} from '../data/crops';
import {
  ANIMAL_MAP,
  ARTISAN_RECIPES,
  COOP_SPEED_MULTIPLIER,
  createEmptyGoods,
  createEmptyStructuresBag,
  createEmptyTreeSaplings,
  EXHAUSTED_REST_SECONDS,
  GOOD_MAP,
  LEMONADE_COST,
  LEMONADE_PACK_COST,
  MAX_STAMINA,
  MAX_WATER_BUCKET,
  PASTURE_SPEED_MULTIPLIER,
  RECIPE_MAP,
  STRUCTURE_MAP,
  TREE_MAP,
  WINDMILL_CRAFT_MULTIPLIER,
} from '../data/farmExtras';
import { FARM_HAND_MAP } from '../data/farmHands';
import {
  generateMarketBulletin,
  getItemDisplayMeta,
  getMarketMultiplier,
  getNextLandExpansion,
  TRACTOR_UPGRADES,
} from '../data/market';
import {
  getRibbonEmoji,
  getRibbonSellMultiplier,
  getRibbonSpeedMultiplier,
  getRibbonTier,
} from '../data/mastery';
import { canFulfillOrder, generateTownOrder } from '../data/orders';
import {
  advanceWeatherState,
  createInitialWeatherState,
  getSeasonSellMultiplier,
  SEASON_INFO,
  WEATHER_INFO,
} from '../data/weather';
import { Camera, gridToWorld, screenToGrid, worldToScreen } from '../engine/iso';
import { music } from '../engine/music';
import { pvpClient } from '../engine/pvpClient';
import { BuildPreview, renderFarmWorld } from '../engine/renderer';
import { sound } from '../engine/sound';
import {
  deleteSlotState,
  expandExistingWorld,
  hydrateWorldFromSave,
  listSaveSlots,
  loadSlotState,
  normalizeWorldSize,
  saveSlotState,
  serializeWorldTiles,
  syncAllSlotsFromServer,
} from '../state/storage';
import {
  AnimalEntity,
  AnimalId,
  BirdEntity,
  CropId,
  FarmerConfig,
  FarmerEntity,
  FarmHandEntity,
  FarmHandRole,
  FarmSizeOption,
  FarmStats,
  FloatingText,
  GameSaveState,
  GoodId,
  GopherEntity,
  Particle,
  PlacedStructure,
  QueuedAction,
  RecipeId,
  SoilFertility,
  StructureId,
  TileData,
  ToolType,
  TownOrder,
  TractorLevel,
  TreeId,
  UfoEntity,
  WeatherState,
} from '../types/game';
import { PrankType, PvpRoomState } from '../types/pvp';
import { CraftingModal } from './CraftingModal';
import { GameHud } from './GameHud';
import { MarketModal, MarketTab } from './MarketModal';
import { Minimap } from './Minimap';
import { OrderBoardModal } from './OrderBoardModal';
import { PRANK_CATALOG, PvpHudBar } from './PvpHudBar';
import { PvpResultsModal } from './PvpResultsModal';
import { RibbonsModal } from './RibbonsModal';
import { SaveSlotsModal } from './SaveSlotsModal';
import { StatsModal } from './StatsModal';
import { TUTORIAL_STEPS, TutorialOverlay } from './TutorialOverlay';
import { WeatherModal } from './WeatherModal';

interface FarmCanvasProps {
  activeSlotId: number;
  initialSave: GameSaveState;
  farmerConfig: FarmerConfig;
  autosaveEnabled: boolean;
  startTutorial?: boolean;
  /** True when launched from Main Menu Tutorial mode — never saves or autosaves! */
  tutorialSandbox?: boolean;
  onTutorialFinished?: () => void;
  pvpSession?: {
    room: PvpRoomState;
    clientId: string;
  };
  onToggleAutosave: () => void;
  onSwitchSlot: (slotId: number) => void;
  onSlotsMutated: () => void;
  onCustomizeFarmer: () => void;
  onAbout: () => void;
  onMainMenu: () => void;
}

type HoverTooltipInfo =
  | {
      kind: 'crop';
      screenX: number;
      screenY: number;
      cropId: CropId;
      progress: number;
      ripeElapsed: number;
      withered: boolean;
      watered: boolean;
      fertility: SoilFertility;
      protectedByScarecrow: boolean;
    }
  | {
      kind: 'tree';
      screenX: number;
      screenY: number;
      treeId: TreeId;
      progress: number;
    }
  | {
      kind: 'animal';
      screenX: number;
      screenY: number;
      animalUid: number;
      animalType: AnimalId;
      progress: number;
    };

function formatDuration(sec: number): string {
  const s = Math.max(0, Math.ceil(sec));
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return rem === 0 ? `${m}m` : `${m}m ${rem}s`;
}

function isOpenGrass(grid: TileData[][], x: number, y: number): boolean {
  const t = grid[y]?.[x];
  return Boolean(t && t.kind === 'grass' && !t.decor && !t.tree);
}

function tileHasStructure(structures: PlacedStructure[], x: number, y: number): PlacedStructure | null {
  for (const st of structures) {
    const def = STRUCTURE_MAP[st.type];
    if (x >= st.x && x < st.x + def.width && y >= st.y && y < st.y + def.height) {
      return st;
    }
  }
  return null;
}

function canPlaceStructureAt(
  grid: TileData[][],
  structures: PlacedStructure[],
  type: StructureId,
  gx: number,
  gy: number,
): boolean {
  const worldSize = grid.length;
  const def = STRUCTURE_MAP[type];
  for (let dy = 0; dy < def.height; dy++) {
    for (let dx = 0; dx < def.width; dx++) {
      const x = gx + dx;
      const y = gy + dy;
      if (x < 0 || y < 0 || x >= worldSize || y >= worldSize) return false;
      if (!isOpenGrass(grid, x, y)) return false;
      if (tileHasStructure(structures, x, y)) return false;
    }
  }
  return true;
}

function isAnimalWalkable(
  grid: TileData[][],
  structures: PlacedStructure[],
  x: number,
  y: number,
): boolean {
  if (!isOpenGrass(grid, x, y)) return false;
  const st = tileHasStructure(structures, x, y);
  if (!st) return true;
  // Animals can walk inside a Livestock Pasture, on Cobblestone Paths, or through an OPEN Wooden Gate
  return st.type === 'pasture' || st.type === 'cobble_path' || (st.type === 'gate' && Boolean(st.open));
}

function isBoostedByWindmill(structures: PlacedStructure[], x: number, y: number): boolean {
  return structures.some(
    (st) => st.type === 'windmill' && Math.abs(x - st.x) <= 3 && Math.abs(y - st.y) <= 3,
  );
}

function getSiloCropMultiplier(structures: PlacedStructure[]): number {
  const count = structures.filter((s) => s.type === 'silo').length;
  return 1 + Math.min(4, count) * 0.05;
}

function isProtectedByScarecrow(structures: PlacedStructure[], x: number, y: number): boolean {
  return structures.some(
    (st) => st.type === 'scarecrow' && Math.abs(x - st.x) <= 2 && Math.abs(y - st.y) <= 2,
  );
}

function getFertilitySpeedMultiplier(fertility?: SoilFertility): number {
  if (fertility === 'rich') return 1.3;
  if (fertility === 'tired') return 0.8;
  return 1;
}

export const FarmCanvas: React.FC<FarmCanvasProps> = ({
  activeSlotId,
  initialSave,
  farmerConfig,
  autosaveEnabled,
  startTutorial = false,
  tutorialSandbox = false,
  onTutorialFinished,
  pvpSession,
  onToggleAutosave,
  onSwitchSlot,
  onSlotsMutated,
  onCustomizeFarmer,
  onAbout,
  onMainMenu,
}) => {
  const isPvp = Boolean(pvpSession);
  const [pvpRoom, setPvpRoom] = useState<PvpRoomState | null>(pvpSession?.room || null);
  const [pvpEventToast, setPvpEventToast] = useState<string | null>(null);
  const [prankCooldownSec, setPrankCooldownSec] = useState(0);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [worldSize, setWorldSize] = useState<FarmSizeOption>(() =>
    normalizeWorldSize(initialSave.worldSize),
  );
  const worldSizeRef = useRef<FarmSizeOption>(worldSize);
  useEffect(() => {
    worldSizeRef.current = worldSize;
  }, [worldSize]);

  // React UI state
  const [coins, setCoins] = useState(initialSave.coins);
  const [xp, setXp] = useState(initialSave.xp);
  const [stamina, setStamina] = useState<number>(() => initialSave.stamina ?? MAX_STAMINA);
  const [exhaustedSec, setExhaustedSec] = useState<number>(0);
  const [refreshedSec, setRefreshedSec] = useState<number>(0);
  const [lemonades, setLemonades] = useState<number>(() => initialSave.lemonades ?? 2);
  const lemonadesRef = useRef(lemonades);
  useEffect(() => {
    lemonadesRef.current = lemonades;
  }, [lemonades]);
  const [waterBucket, setWaterBucket] = useState<number>(
    () => initialSave.waterBucket ?? MAX_WATER_BUCKET,
  );
  const waterBucketRef = useRef(waterBucket);
  useEffect(() => {
    waterBucketRef.current = waterBucket;
  }, [waterBucket]);
  const pendingRefillRef = useRef(false);
  const [hiredFarmHands, setHiredFarmHands] = useState<FarmHandRole[]>(
    () => initialSave.farmHands || [],
  );
  const hiredFarmHandsRef = useRef<FarmHandRole[]>(hiredFarmHands);
  useEffect(() => {
    hiredFarmHandsRef.current = hiredFarmHands;
  }, [hiredFarmHands]);
  const [seeds, setSeeds] = useState<Record<CropId, number>>(initialSave.seeds);
  const [harvest, setHarvest] = useState<Record<CropId, number>>(initialSave.harvest);
  const [treeSaplings, setTreeSaplings] = useState<Record<TreeId, number>>(() => ({
    ...createEmptyTreeSaplings(),
    ...(initialSave.treeSaplings || {}),
  }));
  const [structuresBag, setStructuresBag] = useState<Record<StructureId, number>>(() => ({
    ...createEmptyStructuresBag(),
    ...(initialSave.structuresBag || {}),
  }));
  const [goods, setGoods] = useState<Record<GoodId, number>>(() => ({
    ...createEmptyGoods(),
    ...(initialSave.goods || {}),
  }));
  const [animalListVersion, setAnimalListVersion] = useState(0);

  const [activeTool, setActiveTool] = useState<ToolType>('smart');
  const [selectedSeed, setSelectedSeed] = useState<CropId>('carrot');
  const [selectedTree, setSelectedTree] = useState<TreeId>('apple');
  const [selectedStructure, setSelectedStructure] = useState<StructureId>('coop');
  const [herdingAnimalUid, setHerdingAnimalUid] = useState<number | null>(null);
  const [marketTab, setMarketTab] = useState<MarketTab | null>(null);
  const pendingMarketTabRef = useRef<MarketTab | null>(null);
  const [showOrders, setShowOrders] = useState(false);
  const [showRibbons, setShowRibbons] = useState(false);
  const [showStats, setShowStats] = useState(false);
  const [showWeather, setShowWeather] = useState(false);
  const [tutorialActive, setTutorialActive] = useState<boolean>(() =>
    Boolean(
      !pvpSession &&
        (startTutorial ||
          (!initialSave.tutorialDone && initialSave.totalHarvested === 0 && initialSave.xp === 0)),
    ),
  );
  const [tutorialStep, setTutorialStep] = useState(0);
  const [tutorialPlanted, setTutorialPlanted] = useState(false);
  const [tutorialWatered, setTutorialWatered] = useState(false);
  const tutorialDoneRef = useRef<boolean>(Boolean(initialSave.tutorialDone));
  const tutorialActiveRef = useRef<boolean>(tutorialActive);
  useEffect(() => {
    tutorialActiveRef.current = tutorialActive;
    if (tutorialActive) {
      // Keep the tutorial calm and distraction-free (no crows or UFOs!)
      birdsRef.current = [];
      ufoRef.current = null;
      setActiveBirdCount(0);
    }
  }, [tutorialActive]);
  const [dayTimeLabel, setDayTimeLabel] = useState<'day' | 'golden' | 'dusk'>('day');
  const [stats, setStats] = useState<FarmStats>(() => ({
    ...createEmptyFarmStats(),
    ...(initialSave.stats || {}),
  }));
  const statsRef = useRef<FarmStats>(stats);
  useEffect(() => {
    statsRef.current = stats;
  }, [stats]);
  const [orderStreak, setOrderStreak] = useState<number>(() => initialSave.orderStreak ?? 0);
  const orderStreakRef = useRef<number>(orderStreak);
  useEffect(() => {
    orderStreakRef.current = orderStreak;
  }, [orderStreak]);
  const dayPhaseRef = useRef<number>(0.15);
  const bumpStat = useCallback((key: keyof FarmStats, delta = 1) => {
    const next = { ...statsRef.current, [key]: (statsRef.current[key] || 0) + delta };
    statsRef.current = next;
    setStats(next);
  }, []);
  const handleCycleDayLighting = useCallback(() => {
    const cur = dayPhaseRef.current;
    if (cur < 0.52) {
      dayPhaseRef.current = 0.65;
      setDayTimeLabel('golden');
    } else if (cur < 0.72) {
      dayPhaseRef.current = 0.83;
      setDayTimeLabel('dusk');
    } else {
      dayPhaseRef.current = 0.15;
      setDayTimeLabel('day');
    }
  }, []);
  const [showSaveSlots, setShowSaveSlots] = useState(false);
  const [weatherState, setWeatherState] = useState<WeatherState>(() =>
    initialSave.weatherState && initialSave.weatherState.season
      ? initialSave.weatherState
      : createInitialWeatherState(),
  );
  const [saveSlotsTick, setSaveSlotsTick] = useState(0);
  const [inGameSyncStatus, setInGameSyncStatus] = useState('Synced ✓');
  const [saveStatusText, setSaveStatusText] = useState(
    autosaveEnabled ? `☁️ Auto · S${activeSlotId}` : `Save S${activeSlotId}`,
  );
  const [tractorLevel, setTractorLevel] = useState<TractorLevel>(initialSave.tractorLevel || 1);
  const [brushSize, setBrushSize] = useState<TractorLevel>(initialSave.tractorLevel || 1);
  const [masteryCounts, setMasteryCounts] = useState<Record<string, number>>(
    initialSave.masteryCounts || {},
  );
  const [marketBulletin, setMarketBulletin] = useState(() =>
    initialSave.marketBulletin && initialSave.marketBulletin.expiresAt > Date.now()
      ? initialSave.marketBulletin
      : generateMarketBulletin(),
  );
  const [activeCraftingUid, setActiveCraftingUid] = useState<number | null>(null);
  const [, setCraftingTick] = useState(0);
  const [activeBirdCount, setActiveBirdCount] = useState(0);
  const [orders, setOrders] = useState<TownOrder[]>(() => {
    const existing = (initialSave.orders || []).filter((o) => o.expiresAt > Date.now());
    const initLvl = getLevelFromXp(initialSave.xp).level;
    while (existing.length < 3) {
      existing.push(generateTownOrder(initLvl, []));
    }
    return existing;
  });
  const [muted, setMuted] = useState(sound.muted);
  const [musicMuted, setMusicMuted] = useState(music.muted);
  const [tooltip, setTooltip] = useState<HoverTooltipInfo | null>(null);

  // Mutable simulation refs for 60 FPS loop
  const gridRef = useRef<TileData[][]>(hydrateWorldFromSave(initialSave));
  const birdsRef = useRef<BirdEntity[]>([]);
  const nextBirdUidRef = useRef(1);
  const birdSpawnTimerRef = useRef(20);
  const gophersRef = useRef<GopherEntity[]>([]);
  const nextGopherUidRef = useRef(1);
  const ufoRef = useRef<UfoEntity | null>(null);
  const ufoSpawnTimerRef = useRef(115);
  const speechSpawnTimerRef = useRef(9);
  const mudCloudUntilRef = useRef(0);
  const pvpRoomRef = useRef<PvpRoomState | null>(pvpSession?.room || null);
  useEffect(() => {
    pvpRoomRef.current = pvpRoom;
  }, [pvpRoom]);
  const ordersRef = useRef(orders);
  const tractorLevelRef = useRef(tractorLevel);
  const brushSizeRef = useRef(brushSize);
  const masteryCountsRef = useRef(masteryCounts);
  const marketBulletinRef = useRef(marketBulletin);
  const weatherStateRef = useRef(weatherState);
  const autosaveEnabledRef = useRef(autosaveEnabled);
  const activeSlotIdRef = useRef(activeSlotId);

  useEffect(() => {
    autosaveEnabledRef.current = autosaveEnabled;
    setSaveStatusText(autosaveEnabled ? `Auto · S${activeSlotId}` : `Save S${activeSlotId}`);
  }, [autosaveEnabled, activeSlotId]);

  useEffect(() => {
    activeSlotIdRef.current = activeSlotId;
  }, [activeSlotId]);
  const structuresRef = useRef<PlacedStructure[]>(
    (initialSave.structures || []).map((s) => ({ ...s })),
  );
  const nextStructureUidRef = useRef(
    structuresRef.current.reduce((m, s) => Math.max(m, s.uid), 0) + 1,
  );
  const animalsRef = useRef<AnimalEntity[]>(
    (initialSave.animals || []).map((a) => ({
      uid: a.uid,
      type: a.type,
      x: a.x,
      y: a.y,
      targetX: a.x,
      targetY: a.y,
      facingLeft: false,
      walkCycle: 0,
      idleTimer: 1 + Math.random() * 3,
      progress: a.progress,
      homeStructureUid: a.homeStructureUid,
    })),
  );
  const nextAnimalUidRef = useRef(
    animalsRef.current.reduce((m, a) => Math.max(m, a.uid), 0) + 1,
  );
  const farmHandsRef = useRef<FarmHandEntity[]>(
    (initialSave.farmHands || []).map((role, idx) => ({
      role,
      x: 5 + idx,
      y: 6,
      targetX: 5 + idx,
      targetY: 6,
      facing: 'se',
      walkCycle: 0,
      isMoving: false,
      actionAnim: 0,
      targetTile: null,
      targetAnimalUid: null,
      choresDone: 0,
      breakTimer: 0,
      scanTimer: 0.5 + idx * 0.25,
      speechTimer: 0,
    })),
  );

  const farmerRef = useRef<FarmerEntity>({
    x: initialSave.farmerPos.x,
    y: initialSave.farmerPos.y,
    targetX: initialSave.farmerPos.x,
    targetY: initialSave.farmerPos.y,
    facing: 'se',
    walkCycle: 0,
    isMoving: false,
    actionAnim: 0,
    stamina: initialSave.stamina ?? MAX_STAMINA,
    exhaustedTimer: 0,
    refreshedTimer: 0,
  });

  const initialCenter = gridToWorld(initialSave.farmerPos.x, initialSave.farmerPos.y);
  const cameraRef = useRef<Camera>({
    x: initialCenter.x,
    y: initialCenter.y,
    zoom: 0.92,
  });

  const queueRef = useRef<QueuedAction[]>([]);
  const hoveredTileRef = useRef<{ x: number; y: number } | null>(null);
  const hoveredAnimalUidRef = useRef<number | null>(null);
  const floatingTextsRef = useRef<FloatingText[]>([]);
  const particlesRef = useRef<Particle[]>([]);
  const nextTextIdRef = useRef(1);

  // Sync latest React state into refs so the canvas loop reads fresh values
  const coinsRef = useRef(coins);
  const xpRef = useRef(xp);
  const seedsRef = useRef(seeds);
  const harvestRef = useRef(harvest);
  const treeSaplingsRef = useRef(treeSaplings);
  const structuresBagRef = useRef(structuresBag);
  const goodsRef = useRef(goods);
  const activeToolRef = useRef(activeTool);
  const selectedSeedRef = useRef(selectedSeed);
  const selectedTreeRef = useRef(selectedTree);
  const selectedStructureRef = useRef(selectedStructure);
  const herdingAnimalUidRef = useRef(herdingAnimalUid);
  const farmerConfigRef = useRef(farmerConfig);
  const totalHarvestedRef = useRef(initialSave.totalHarvested);
  const totalEarnedRef = useRef(initialSave.totalEarned);

  useEffect(() => {
    coinsRef.current = coins;
  }, [coins]);
  useEffect(() => {
    xpRef.current = xp;
  }, [xp]);
  useEffect(() => {
    seedsRef.current = seeds;
  }, [seeds]);
  useEffect(() => {
    harvestRef.current = harvest;
  }, [harvest]);
  useEffect(() => {
    treeSaplingsRef.current = treeSaplings;
  }, [treeSaplings]);
  useEffect(() => {
    structuresBagRef.current = structuresBag;
  }, [structuresBag]);
  useEffect(() => {
    goodsRef.current = goods;
  }, [goods]);
  useEffect(() => {
    activeToolRef.current = activeTool;
    if (activeTool !== 'herd') {
      setHerdingAnimalUid(null);
    }
  }, [activeTool]);
  useEffect(() => {
    selectedSeedRef.current = selectedSeed;
  }, [selectedSeed]);
  useEffect(() => {
    selectedTreeRef.current = selectedTree;
  }, [selectedTree]);
  useEffect(() => {
    selectedStructureRef.current = selectedStructure;
  }, [selectedStructure]);
  useEffect(() => {
    herdingAnimalUidRef.current = herdingAnimalUid;
  }, [herdingAnimalUid]);
  useEffect(() => {
    ordersRef.current = orders;
  }, [orders]);
  useEffect(() => {
    tractorLevelRef.current = tractorLevel;
  }, [tractorLevel]);
  useEffect(() => {
    brushSizeRef.current = brushSize;
  }, [brushSize]);
  useEffect(() => {
    masteryCountsRef.current = masteryCounts;
  }, [masteryCounts]);
  useEffect(() => {
    marketBulletinRef.current = marketBulletin;
  }, [marketBulletin]);
  useEffect(() => {
    weatherStateRef.current = weatherState;
  }, [weatherState]);
  useEffect(() => {
    farmerConfigRef.current = farmerConfig;
  }, [farmerConfig]);

  const animalCounts = useMemo(() => {
    const counts: Record<AnimalId, number> = { chicken: 0, sheep: 0, cow: 0, pig: 0, dog: 0 };
    for (const a of animalsRef.current) {
      counts[a.type] = (counts[a.type] || 0) + 1;
    }
    return counts;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [animalListVersion]);

  const buildCurrentSavePayload = useCallback((): GameSaveState => {
    return {
      version: 2,
      worldSize,
      farmer: farmerConfigRef.current,
      coins: coinsRef.current,
      xp: xpRef.current,
      totalHarvested: totalHarvestedRef.current,
      totalEarned: totalEarnedRef.current,
      stats: statsRef.current,
      seeds: seedsRef.current,
      harvest: harvestRef.current,
      treeSaplings: treeSaplingsRef.current,
      structuresBag: structuresBagRef.current,
      structures: structuresRef.current,
      goods: goodsRef.current,
      animals: animalsRef.current.map((a) => ({
        uid: a.uid,
        type: a.type,
        x: a.x,
        y: a.y,
        progress: a.progress,
        homeStructureUid: a.homeStructureUid,
      })),
      orders: ordersRef.current,
      orderStreak: orderStreakRef.current,
      tractorLevel: tractorLevelRef.current,
      masteryCounts: masteryCountsRef.current,
      marketBulletin: marketBulletinRef.current,
      weatherState: weatherStateRef.current,
      stamina: Math.round(farmerRef.current.stamina ?? MAX_STAMINA),
      lemonades: lemonadesRef.current,
      waterBucket: waterBucketRef.current,
      farmHands: hiredFarmHandsRef.current,
      tutorialDone: tutorialDoneRef.current,
      tiles: serializeWorldTiles(gridRef.current),
      farmerPos: {
        x: Math.round(farmerRef.current.x),
        y: Math.round(farmerRef.current.y),
      },
      savedAt: Date.now(),
    };
  }, [worldSize]);

  const saveToSlotNow = useCallback(
    (slotId: number, showToast = false) => {
      if (isPvp || tutorialSandbox) return;
      saveSlotState(slotId, buildCurrentSavePayload());
      setSaveSlotsTick((v) => v + 1);
      onSlotsMutated();
      if (showToast) {
        setSaveStatusText(`✓ Saved S${slotId}!`);
        window.setTimeout(() => {
          setSaveStatusText(
            autosaveEnabledRef.current
              ? `Auto · S${activeSlotIdRef.current}`
              : `Save S${activeSlotIdRef.current}`,
          );
        }, 1800);
      }
    },
    [buildCurrentSavePayload, isPvp, onSlotsMutated, tutorialSandbox],
  );

  const persistSave = useCallback(() => {
    if (isPvp || tutorialSandbox || !autosaveEnabledRef.current) return;
    saveSlotState(activeSlotIdRef.current, buildCurrentSavePayload());
  }, [buildCurrentSavePayload, isPvp, tutorialSandbox]);

  // Periodic Autosave (every 15s when enabled in solo mode)
  useEffect(() => {
    if (isPvp || tutorialSandbox) return;
    const id = window.setInterval(() => {
      if (!autosaveEnabledRef.current) return;
      saveToSlotNow(activeSlotIdRef.current, true);
    }, 15000);
    return () => {
      window.clearInterval(id);
      if (autosaveEnabledRef.current) {
        saveSlotState(activeSlotIdRef.current, buildCurrentSavePayload());
      }
    };
  }, [buildCurrentSavePayload, isPvp, saveToSlotNow, tutorialSandbox]);

  const addFloatingText = useCallback((gx: number, gy: number, text: string, color = '#fef08a') => {
    const pos = gridToWorld(gx, gy);
    floatingTextsRef.current.push({
      id: nextTextIdRef.current++,
      x: pos.x,
      y: pos.y - 26,
      text,
      color,
      life: 1.35,
      maxLife: 1.35,
    });
  }, []);

  const spawnBurst = useCallback((gx: number, gy: number, color: string, count = 10) => {
    const pos = gridToWorld(gx, gy);
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const speed = 24 + Math.random() * 44;
      particlesRef.current.push({
        x: pos.x,
        y: pos.y - 6,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed * 0.6 - 22,
        size: 3 + Math.random() * 3,
        color,
        life: 0.55 + Math.random() * 0.3,
        maxLife: 0.85,
      });
    }
  }, []);

  const recordMastery = useCallback(
    (itemId: CropId | GoodId, qty: number, gx: number, gy: number) => {
      const prev = masteryCountsRef.current[itemId] || 0;
      const next = prev + qty;
      const updated = { ...masteryCountsRef.current, [itemId]: next };
      masteryCountsRef.current = updated;
      setMasteryCounts(updated);

      const prevTier = getRibbonTier(prev);
      const nextTier = getRibbonTier(next);
      if (nextTier !== prevTier && nextTier !== 'none') {
        const meta = getItemDisplayMeta(itemId);
        spawnBurst(gx, gy, '#fde047', 24);
        addFloatingText(
          gx,
          gy - 0.5,
          `${getRibbonEmoji(nextTier)} ${nextTier.toUpperCase()} RIBBON: ${meta.name}!`,
          '#fde047',
        );
      }
    },
    [addFloatingText, spawnBurst],
  );

  const performTileAction = useCallback(
    (action: QueuedAction) => {
      const farmer = farmerRef.current;

      // 1. Collect from a farm animal (or pet it if not ready / Farm Dog!)
      if (action.animalUid !== undefined) {
        const animal = animalsRef.current.find((a) => a.uid === action.animalUid);
        if (animal && animal.type !== 'dog' && animal.progress >= 1) {
          const def = ANIMAL_MAP[animal.type];
          animal.progress = 0;
          const nextGoods = {
            ...goodsRef.current,
            [def.productId]: (goodsRef.current[def.productId] || 0) + 1,
          };
          goodsRef.current = nextGoods;
          setGoods(nextGoods);
          xpRef.current += def.xp;
          setXp(xpRef.current);
          totalHarvestedRef.current += 1;
          farmer.actionAnim = 0.45;
          sound.playHarvest();
          spawnBurst(animal.x, animal.y, '#facc15', 14);
          addFloatingText(animal.x, animal.y, `+1 ${def.productEmoji} ${def.productName}!`, '#fde047');
          recordMastery(def.productId, 1, animal.x, animal.y);
          persistSave();
        } else if (animal) {
          // Happy pet interaction!
          animal.hopAnim = 0.5;
          const petLines: Record<AnimalId, string> = {
            chicken: '❤️ Cluck-cluck!',
            sheep: '❤️ Baa-rilliant!',
            cow: '❤️ Happy Moo!',
            pig: '❤️ *oink* loves it!',
            dog: '❤️ Good boy! Woof!',
          };
          animal.speechText = petLines[animal.type];
          animal.speechTimer = 2.6;
          farmer.actionAnim = 0.3;
          if (animal.type === 'dog') sound.playBark();
          else sound.playPet();
          spawnBurst(animal.x, animal.y, '#f472b6', 10);
          addFloatingText(animal.x, animal.y, petLines[animal.type], '#fbcfe8');
          bumpStat('animalsPetted');
        }
        return;
      }

      // 1b. Collect all ready eggs from a Chicken Coop in one click!
      if (action.coopUid !== undefined) {
        const coop = structuresRef.current.find((s) => s.uid === action.coopUid);
        if (coop) {
          let collected = 0;
          const chickenDef = ANIMAL_MAP.chicken;
          for (const animal of animalsRef.current) {
            if (
              animal.type === 'chicken' &&
              animal.progress >= 1 &&
              (animal.homeStructureUid === coop.uid ||
                (animal.x >= coop.x - 2 &&
                  animal.x <= coop.x + 3 &&
                  animal.y >= coop.y - 2 &&
                  animal.y <= coop.y + 3))
            ) {
              animal.progress = 0;
              collected += 1;
            }
          }
          if (collected > 0) {
            const nextGoods = {
              ...goodsRef.current,
              egg: (goodsRef.current.egg || 0) + collected,
            };
            goodsRef.current = nextGoods;
            setGoods(nextGoods);
            xpRef.current += collected * chickenDef.xp;
            setXp(xpRef.current);
            totalHarvestedRef.current += collected;
            farmer.actionAnim = 0.45;
            sound.playHarvest();
            spawnBurst(coop.x + 0.5, coop.y + 0.5, '#facc15', 18);
            addFloatingText(
              coop.x + 0.5,
              coop.y + 0.5,
              `+${collected} 🥚 Collected from Coop!`,
              '#fde047',
            );
            recordMastery('egg', collected, coop.x + 0.5, coop.y + 0.5);
            persistSave();
          }
        }
        return;
      }

      const tile = gridRef.current[action.y]?.[action.x];
      if (!tile) return;

      const tool = action.tool;

      // 2. Harvest ripe orchard tree
      if (tile.tree) {
        if (tile.tree.progress >= 1 && (tool === 'smart' || tool === 'harvest')) {
          const def = TREE_MAP[tile.tree.treeId];
          tile.tree.progress = 0;
          const nextGoods = {
            ...goodsRef.current,
            [def.productId]: (goodsRef.current[def.productId] || 0) + 1,
          };
          goodsRef.current = nextGoods;
          setGoods(nextGoods);
          xpRef.current += def.xp;
          setXp(xpRef.current);
          totalHarvestedRef.current += 1;
          farmer.actionAnim = 0.45;
          sound.playHarvest();
          spawnBurst(tile.x, tile.y, '#fb923c', 16);
          addFloatingText(tile.x, tile.y, `+1 ${def.productEmoji} ${def.productName}!`, '#fde047');
          recordMastery(def.productId, 1, tile.x, tile.y);
          persistSave();
        }
        return;
      }

      // 3. Plant an orchard tree sapling on open grass
      if (tool === 'plantTree') {
        if (!isOpenGrass(gridRef.current, tile.x, tile.y)) {
          sound.playError();
          addFloatingText(tile.x, tile.y, 'Plant trees on open grass!', '#fca5a5');
          return;
        }
        const treeId = action.treeId || selectedTreeRef.current;
        const owned = treeSaplingsRef.current[treeId] || 0;
        if (owned <= 0) {
          sound.playError();
          addFloatingText(tile.x, tile.y, 'Buy saplings in Market!', '#fca5a5');
          return;
        }
        const nextSaplings = { ...treeSaplingsRef.current, [treeId]: owned - 1 };
        treeSaplingsRef.current = nextSaplings;
        setTreeSaplings(nextSaplings);
        tile.tree = { treeId, progress: 0 };
        farmer.actionAnim = 0.45;
        sound.playPlant();
        spawnBurst(tile.x, tile.y, '#22c55e', 14);
        addFloatingText(tile.x, tile.y, `🌳 Planted ${TREE_MAP[treeId].name}!`, '#bbf7d0');
        persistSave();
        return;
      }

      // 4. Resolve smart tool behavior for crops/plots
      let resolved: Exclude<ToolType, 'smart' | 'pan' | 'plantTree' | 'build' | 'herd'> | 'clear' | 'walk' = 'walk';
      const cropWithered = Boolean(tile.crop && isCropWithered(tile.crop));
      if (cropWithered && (tool === 'smart' || tool === 'plow' || tool === 'harvest')) {
        resolved = 'clear';
      } else if (tool === 'smart') {
        if (tile.kind === 'plowed' && tile.crop && tile.crop.progress >= 1) {
          resolved = 'harvest';
        } else if (tile.kind === 'plowed' && !tile.crop) {
          resolved = 'plant';
        } else if (tile.kind === 'plowed' && tile.crop && !tile.crop.watered) {
          resolved = 'water';
        } else {
          resolved = 'walk';
        }
      } else if (tool !== 'pan' && tool !== 'build' && tool !== 'herd') {
        resolved = tool;
      }

      if (resolved === 'walk') return;
      if ((farmer.exhaustedTimer ?? 0) > 0) return;

      const drainChoreStamina = () => {
        const choreCost =
          (farmer.refreshedTimer ?? 0) > 0 || tractorLevelRef.current >= 2 ? 1.1 : 1.7;
        farmer.stamina = Math.max(0, (farmer.stamina ?? MAX_STAMINA) - choreCost);
        if (farmer.stamina <= 0 && (farmer.exhaustedTimer ?? 0) <= 0) {
          farmer.exhaustedTimer = EXHAUSTED_REST_SECONDS;
          queueRef.current = [];
          farmer.targetX = farmer.x;
          farmer.targetY = farmer.y;
          farmer.isMoving = false;
          sound.playExhausted();
          addFloatingText(farmer.x, farmer.y, '😮‍💨 Out of breath! Quick breather…', '#fde68a');
        }
      };

      if (resolved === 'clear') {
        tile.crop = null;
        farmer.actionAnim = 0.4;
        drainChoreStamina();
        sound.playClearWithered();
        spawnBurst(tile.x, tile.y, '#8c7258', 12);
        addFloatingText(tile.x, tile.y, '🥀 Cleared withered crop', '#e7d5c0');
        persistSave();
        return;
      }

      if (resolved === 'plow') {
        if (tile.kind !== 'grass' || tile.decor === 'tree') {
          return;
        }
        if (coinsRef.current < PLOW_COST) {
          sound.playError();
          addFloatingText(tile.x, tile.y, `Need ${PLOW_COST} 🪙`, '#fca5a5');
          return;
        }
        coinsRef.current -= PLOW_COST;
        setCoins(coinsRef.current);
        tile.kind = 'plowed';
        tile.decor = undefined;
        farmer.actionAnim = 0.4;
        drainChoreStamina();
        sound.playPlow();
        spawnBurst(tile.x, tile.y, '#7c4d29', 12);
        addFloatingText(tile.x, tile.y, `-${PLOW_COST} 🪙 Plowed!`, '#fde68a');
        persistSave();
        return;
      }

      if (resolved === 'plant') {
        if (tile.kind !== 'plowed' || tile.crop) return;
        const seedId = action.seedId || selectedSeedRef.current;
        const owned = seedsRef.current[seedId] || 0;
        if (owned <= 0) {
          sound.playError();
          addFloatingText(tile.x, tile.y, 'Buy seeds at Market!', '#fca5a5');
          return;
        }
        const nextSeeds = { ...seedsRef.current, [seedId]: owned - 1 };
        seedsRef.current = nextSeeds;
        setSeeds(nextSeeds);
        drainChoreStamina();

        // Soil fertility & crop rotation logic
        let nextFertility: SoilFertility = 'normal';
        if (tile.lastCropId && tile.lastCropId !== seedId) {
          nextFertility = 'rich';
        } else if (tile.lastCropId === seedId) {
          nextFertility = 'tired';
        }
        tile.fertility = nextFertility;
        tile.lastCropId = seedId;

        tile.crop = {
          cropId: seedId,
          progress: 0,
          ripeElapsed: 0,
          watered: false,
          plantedAt: Date.now(),
        };
        farmer.actionAnim = 0.4;
        sound.playPlant();
        setTutorialPlanted(true);
        spawnBurst(tile.x, tile.y, nextFertility === 'rich' ? '#facc15' : '#4ade80', 10);
        const rotLabel =
          nextFertility === 'rich'
            ? `✨ Rich Rotation! ${CROP_MAP[seedId].emoji}`
            : nextFertility === 'tired'
              ? `🍂 Tired Soil ${CROP_MAP[seedId].emoji}`
              : `Planted ${CROP_MAP[seedId].emoji}`;
        addFloatingText(
          tile.x,
          tile.y,
          rotLabel,
          nextFertility === 'rich' ? '#fde047' : nextFertility === 'tired' ? '#fed7aa' : '#bbf7d0',
        );
        persistSave();
        return;
      }

      if (resolved === 'water') {
        if (tile.kind !== 'plowed' || !tile.crop || tile.crop.progress >= 1 || tile.crop.watered) {
          return;
        }
        if (waterBucketRef.current <= 0) {
          sound.playError();
          queueRef.current = [];
          addFloatingText(
            tile.x,
            tile.y,
            '🪣 Bucket empty! Click the Pond or a Well to refill!',
            '#fca5a5',
          );
          return;
        }
        const nextWater = Math.max(0, waterBucketRef.current - 1);
        waterBucketRef.current = nextWater;
        setWaterBucket(nextWater);
        tile.crop.watered = true;
        farmer.actionAnim = 0.4;
        drainChoreStamina();
        sound.playWater();
        setTutorialWatered(true);
        spawnBurst(tile.x, tile.y, '#38bdf8', 12);
        addFloatingText(
          tile.x,
          tile.y,
          nextWater === 0 ? '💧 Watered! (0/4 · Refill at Pond!)' : `💧 Speed Boost! (${nextWater}/${MAX_WATER_BUCKET})`,
          nextWater === 0 ? '#fde68a' : '#bae6fd',
        );
        persistSave();
        return;
      }

      if (resolved === 'harvest') {
        if (tile.kind !== 'plowed' || !tile.crop || tile.crop.progress < 1) return;
        const cropDef = CROP_MAP[tile.crop.cropId];
        const isGolden = Boolean(tile.crop.golden);
        const bonusDouble = !isGolden && tile.fertility === 'rich' && Math.random() < 0.25;
        const yieldQty = isGolden ? 5 : bonusDouble ? 2 : 1;
        tile.crop = null;
        const nextHarvest = {
          ...harvestRef.current,
          [cropDef.id]: (harvestRef.current[cropDef.id] || 0) + yieldQty,
        };
        harvestRef.current = nextHarvest;
        setHarvest(nextHarvest);

        xpRef.current += cropDef.xp * yieldQty;
        setXp(xpRef.current);
        totalHarvestedRef.current += yieldQty;
        if (isGolden) {
          bumpStat('goldenHarvests');
        }

        farmer.actionAnim = 0.45;
        drainChoreStamina();
        sound.playHarvest();
        spawnBurst(tile.x, tile.y, '#facc15', isGolden ? 30 : bonusDouble ? 22 : 16);
        addFloatingText(
          tile.x,
          tile.y,
          isGolden
            ? `🛸✨ GOLDEN HARVEST! +5 ${cropDef.emoji}`
            : bonusDouble
              ? `✨ DOUBLE HARVEST! +2 ${cropDef.emoji}`
              : `+1 ${cropDef.emoji} ${cropDef.name}!`,
          '#fde047',
        );
        recordMastery(cropDef.id, yieldQty, tile.x, tile.y);
        persistSave();
      }
    },
    [addFloatingText, persistSave, recordMastery, spawnBurst],
  );

  // Market actions
  const handleBuySeed = useCallback(
    (cropId: CropId, qty: number) => {
      const def = CROP_MAP[cropId];
      const cost = def.seedCost * qty;
      if (coinsRef.current < cost) {
        sound.playError();
        return;
      }
      coinsRef.current -= cost;
      setCoins(coinsRef.current);
      const nextSeeds = { ...seedsRef.current, [cropId]: (seedsRef.current[cropId] || 0) + qty };
      seedsRef.current = nextSeeds;
      setSeeds(nextSeeds);
      setSelectedSeed(cropId);
      sound.playCoin();
      addFloatingText(
        farmerRef.current.x,
        farmerRef.current.y,
        `+${qty} ${def.emoji} Seeds`,
        '#bbf7d0',
      );
      persistSave();
    },
    [addFloatingText, persistSave],
  );

  const handleBuyAnimal = useCallback(
    (animalId: AnimalId) => {
      const def = ANIMAL_MAP[animalId];
      if (coinsRef.current < def.cost) {
        sound.playError();
        return;
      }

      // Find a smart spawn spot: Chickens prefer a Chicken Coop; Cows/Sheep/Pigs prefer a Pasture!
      let spawnX = Math.round(farmerRef.current.x);
      let spawnY = Math.round(farmerRef.current.y);
      let homeStructureUid: number | undefined;
      let found = false;

      if (animalId === 'chicken') {
        const coop = structuresRef.current.find((s) => s.type === 'coop');
        if (coop) {
          const candidates = [
            [coop.x + 2, coop.y + 1],
            [coop.x + 1, coop.y + 2],
            [coop.x - 1, coop.y + 1],
            [coop.x + 1, coop.y - 1],
          ];
          for (const [cx, cy] of candidates) {
            if (isAnimalWalkable(gridRef.current, structuresRef.current, cx, cy)) {
              spawnX = cx;
              spawnY = cy;
              homeStructureUid = coop.uid;
              found = true;
              break;
            }
          }
        }
      } else if (animalId !== 'dog') {
        const pasture = structuresRef.current.find((s) => s.type === 'pasture');
        if (pasture) {
          spawnX = pasture.x + 1 + Math.floor(Math.random() * 2);
          spawnY = pasture.y + 1 + Math.floor(Math.random() * 2);
          homeStructureUid = pasture.uid;
          found = true;
        }
      }

      if (!found) {
        const fx = Math.round(farmerRef.current.x);
        const fy = Math.round(farmerRef.current.y);
        for (let r = 1; r <= 8 && !found; r++) {
          for (let dy = -r; dy <= r && !found; dy++) {
            for (let dx = -r; dx <= r && !found; dx++) {
              const cx = fx + dx;
              const cy = fy + dy;
              if (isAnimalWalkable(gridRef.current, structuresRef.current, cx, cy)) {
                spawnX = cx;
                spawnY = cy;
                found = true;
              }
            }
          }
        }
      }

      coinsRef.current -= def.cost;
      setCoins(coinsRef.current);

      const newAnimal: AnimalEntity = {
        uid: nextAnimalUidRef.current++,
        type: animalId,
        x: spawnX,
        y: spawnY,
        targetX: spawnX,
        targetY: spawnY,
        facingLeft: Math.random() > 0.5,
        walkCycle: 0,
        idleTimer: 1.5 + Math.random() * 2,
        progress: 0,
        homeStructureUid,
      };
      animalsRef.current.push(newAnimal);
      setAnimalListVersion((v) => v + 1);

      sound.playHarvest();
      spawnBurst(spawnX, spawnY, '#fde047', 14);
      addFloatingText(spawnX, spawnY, `Welcome ${def.emoji} ${def.name}!`, '#fef08a');
      persistSave();
    },
    [addFloatingText, persistSave, spawnBurst],
  );

  const handleBuyTree = useCallback(
    (treeId: TreeId) => {
      const def = TREE_MAP[treeId];
      if (coinsRef.current < def.cost) {
        sound.playError();
        return;
      }
      coinsRef.current -= def.cost;
      setCoins(coinsRef.current);
      const nextSaplings = {
        ...treeSaplingsRef.current,
        [treeId]: (treeSaplingsRef.current[treeId] || 0) + 1,
      };
      treeSaplingsRef.current = nextSaplings;
      setTreeSaplings(nextSaplings);
      setSelectedTree(treeId);
      setActiveTool('plantTree');
      sound.playCoin();
      addFloatingText(
        farmerRef.current.x,
        farmerRef.current.y,
        `+1 ${def.emoji} ${def.name} Sapling`,
        '#bbf7d0',
      );
      persistSave();
    },
    [addFloatingText, persistSave],
  );

  const handleBuyStructure = useCallback(
    (structureId: StructureId, qty: number) => {
      const def = STRUCTURE_MAP[structureId];
      const cost = def.cost * qty;
      if (coinsRef.current < cost) {
        sound.playError();
        return;
      }
      coinsRef.current -= cost;
      setCoins(coinsRef.current);
      const nextBag = {
        ...structuresBagRef.current,
        [structureId]: (structuresBagRef.current[structureId] || 0) + qty,
      };
      structuresBagRef.current = nextBag;
      setStructuresBag(nextBag);
      setSelectedStructure(structureId);
      setActiveTool('build');
      sound.playCoin();
      addFloatingText(
        farmerRef.current.x,
        farmerRef.current.y,
        `+${qty} ${def.emoji} ${def.name}`,
        '#fde68a',
      );
      persistSave();
    },
    [addFloatingText, persistSave],
  );

  const handleBuyLemonade = useCallback(
    (qty: 1 | 5) => {
      const cost = qty === 5 ? LEMONADE_PACK_COST : LEMONADE_COST;
      if (coinsRef.current < cost) {
        sound.playError();
        return;
      }
      coinsRef.current -= cost;
      setCoins(coinsRef.current);
      const next = lemonadesRef.current + qty;
      lemonadesRef.current = next;
      setLemonades(next);
      sound.playCoin();
      addFloatingText(
        farmerRef.current.x,
        farmerRef.current.y,
        `+${qty} 🍋 Country Lemonade!`,
        '#fef08a',
      );
      persistSave();
    },
    [addFloatingText, persistSave],
  );

  const handleDrinkLemonade = useCallback(() => {
    const farmer = farmerRef.current;
    const berryCount = goodsRef.current.strawberry_lemonade || 0;
    const regularCount = lemonadesRef.current;

    if (berryCount > 0) {
      const nextGoods = { ...goodsRef.current, strawberry_lemonade: berryCount - 1 };
      goodsRef.current = nextGoods;
      setGoods(nextGoods);
      farmer.stamina = MAX_STAMINA;
      farmer.exhaustedTimer = 0;
      farmer.refreshedTimer = 25;
      setStamina(MAX_STAMINA);
      setExhaustedSec(0);
      setRefreshedSec(25);
      sound.playSip();
      spawnBurst(farmer.x, farmer.y, '#f472b6', 18);
      spawnBurst(farmer.x, farmer.y, '#fde047', 14);
      addFloatingText(farmer.x, farmer.y, '🍹 Super Refreshed! Full ⚡ & 25s Sprint!', '#fbcfe8');
      bumpStat('lemonadesSipped');
      persistSave();
      return;
    }

    if (regularCount > 0) {
      const next = regularCount - 1;
      lemonadesRef.current = next;
      setLemonades(next);
      farmer.stamina = Math.min(MAX_STAMINA, (farmer.stamina ?? MAX_STAMINA) + 60);
      farmer.exhaustedTimer = 0;
      farmer.refreshedTimer = Math.max(farmer.refreshedTimer ?? 0, 15);
      setStamina(Math.round(farmer.stamina));
      setExhaustedSec(0);
      setRefreshedSec(Math.ceil(farmer.refreshedTimer));
      sound.playSip();
      spawnBurst(farmer.x, farmer.y, '#fde047', 20);
      addFloatingText(farmer.x, farmer.y, '🍋 Ahhh! +60 ⚡ & 15s Sprint!', '#fef08a');
      bumpStat('lemonadesSipped');
      persistSave();
      return;
    }

    sound.playError();
    addFloatingText(farmer.x, farmer.y, '🍋 Out of Lemonade! Walk to Seed Stall', '#fca5a5');
    pendingMarketTabRef.current = 'buy';
    queueRef.current = [];
    farmer.targetX = 7;
    farmer.targetY = 4;
  }, [addFloatingText, persistSave, spawnBurst]);

  const drinkLemonadeRef = useRef(handleDrinkLemonade);
  useEffect(() => {
    drinkLemonadeRef.current = handleDrinkLemonade;
  }, [handleDrinkLemonade]);

  const handleHireFarmHand = useCallback(
    (role: FarmHandRole) => {
      if (hiredFarmHandsRef.current.includes(role)) return;
      const def = FARM_HAND_MAP[role];
      if (coinsRef.current < def.cost) {
        sound.playError();
        return;
      }
      coinsRef.current -= def.cost;
      setCoins(coinsRef.current);

      const nextRoles = [...hiredFarmHandsRef.current, role];
      hiredFarmHandsRef.current = nextRoles;
      setHiredFarmHands(nextRoles);

      const spawnX = Math.max(1, Math.min(worldSizeRef.current - 2, Math.round(farmerRef.current.x) + 1));
      const spawnY = Math.max(1, Math.min(worldSizeRef.current - 2, Math.round(farmerRef.current.y)));
      farmHandsRef.current.push({
        role,
        x: spawnX,
        y: spawnY,
        targetX: spawnX,
        targetY: spawnY,
        facing: 'se',
        walkCycle: 0,
        isMoving: false,
        actionAnim: 0,
        targetTile: null,
        targetAnimalUid: null,
        choresDone: 0,
        breakTimer: 0,
        scanTimer: 0.3,
        speechText: `Ready to help! ${def.emoji}`,
        speechTimer: 3.5,
      });

      sound.playHarvest();
      spawnBurst(spawnX, spawnY, '#facc15', 22);
      addFloatingText(spawnX, spawnY, `🧑‍🌾 Hired ${def.name} (${def.title})!`, '#fde047');
      persistSave();
    },
    [addFloatingText, persistSave, spawnBurst],
  );

  const handleBuyTractor = useCallback(
    (level: 2 | 3) => {
      const upgrade = TRACTOR_UPGRADES.find((u) => u.level === level);
      if (!upgrade || tractorLevelRef.current >= level) return;
      if (level === 3 && tractorLevelRef.current < 2) return;
      if (coinsRef.current < upgrade.cost) {
        sound.playError();
        return;
      }
      coinsRef.current -= upgrade.cost;
      setCoins(coinsRef.current);
      tractorLevelRef.current = level;
      setTractorLevel(level);
      brushSizeRef.current = level;
      setBrushSize(level);
      sound.playHarvest();
      spawnBurst(farmerRef.current.x, farmerRef.current.y, '#facc15', 22);
      addFloatingText(
        farmerRef.current.x,
        farmerRef.current.y,
        `🚜 Unlocked ${upgrade.name}!`,
        '#fde047',
      );
      persistSave();
    },
    [addFloatingText, persistSave, spawnBurst],
  );

  const handleCycleBrushSize = useCallback(() => {
    setBrushSize((prev) => {
      const max = tractorLevelRef.current;
      const next = prev >= max ? 1 : ((prev + 1) as TractorLevel);
      brushSizeRef.current = next;
      return next;
    });
  }, []);

  const handleExpandLand = useCallback(() => {
    if (isPvp) return;
    const nextExp = getNextLandExpansion(worldSizeRef.current);
    if (!nextExp) return;
    if (coinsRef.current < nextExp.cost) {
      sound.playError();
      return;
    }
    coinsRef.current -= nextExp.cost;
    setCoins(coinsRef.current);

    gridRef.current = expandExistingWorld(gridRef.current, nextExp.toSize);
    worldSizeRef.current = nextExp.toSize;
    setWorldSize(nextExp.toSize);

    sound.playHarvest();
    spawnBurst(farmerRef.current.x, farmerRef.current.y, '#4ade80', 28);
    addFloatingText(
      farmerRef.current.x,
      farmerRef.current.y,
      `🗺️ Expanded to ${nextExp.label}!`,
      '#fde047',
    );
    // Persist immediately with new worldSize
    saveSlotState(activeSlotIdRef.current, {
      ...buildCurrentSavePayload(),
      worldSize: nextExp.toSize,
      tiles: serializeWorldTiles(gridRef.current),
    });
    setSaveSlotsTick((v) => v + 1);
    onSlotsMutated();
  }, [addFloatingText, buildCurrentSavePayload, isPvp, onSlotsMutated, spawnBurst]);

  const getEffectiveSellPrice = useCallback((id: CropId | GoodId, basePrice: number): number => {
    const mMult = getMarketMultiplier(id, marketBulletinRef.current);
    const rMult = getRibbonSellMultiplier(masteryCountsRef.current[id] || 0);
    const sMult = getSeasonSellMultiplier(id, weatherStateRef.current.season);
    const siloMult = id in CROP_MAP ? getSiloCropMultiplier(structuresRef.current) : 1;
    return Math.round(basePrice * mMult * rMult * sMult * siloMult);
  }, []);

  const handleSellHarvest = useCallback(
    (cropId: CropId, qty: number) => {
      const owned = harvestRef.current[cropId] || 0;
      const sellQty = Math.min(owned, qty);
      if (sellQty <= 0) return;
      const def = CROP_MAP[cropId];
      const earned = getEffectiveSellPrice(cropId, def.sellPrice) * sellQty;
      const nextHarvest = { ...harvestRef.current, [cropId]: owned - sellQty };
      harvestRef.current = nextHarvest;
      setHarvest(nextHarvest);

      coinsRef.current += earned;
      setCoins(coinsRef.current);
      totalEarnedRef.current += earned;
      if (isPvp) {
        pvpClient.send({ type: 'market_sale', itemId: cropId, qty: sellQty });
      }
      sound.playCoin();
      addFloatingText(farmerRef.current.x, farmerRef.current.y, `+${earned} 🪙`, '#fde047');
      persistSave();
    },
    [addFloatingText, getEffectiveSellPrice, isPvp, persistSave],
  );

  const handleSellGood = useCallback(
    (goodId: GoodId, qty: number) => {
      const owned = goodsRef.current[goodId] || 0;
      const sellQty = Math.min(owned, qty);
      if (sellQty <= 0) return;
      const def = GOOD_MAP[goodId];
      const earned = getEffectiveSellPrice(goodId, def.sellPrice) * sellQty;
      const nextGoods = { ...goodsRef.current, [goodId]: owned - sellQty };
      goodsRef.current = nextGoods;
      setGoods(nextGoods);

      coinsRef.current += earned;
      setCoins(coinsRef.current);
      totalEarnedRef.current += earned;
      if (isPvp) {
        pvpClient.send({ type: 'market_sale', itemId: goodId, qty: sellQty });
      }
      sound.playCoin();
      addFloatingText(farmerRef.current.x, farmerRef.current.y, `+${earned} 🪙`, '#fde047');
      persistSave();
    },
    [addFloatingText, getEffectiveSellPrice, isPvp, persistSave],
  );

  const handleSellAll = useCallback(() => {
    let earned = 0;
    const nextHarvest = { ...harvestRef.current };
    (Object.keys(nextHarvest) as CropId[]).forEach((id) => {
      const count = nextHarvest[id] || 0;
      if (count > 0) {
        earned += count * getEffectiveSellPrice(id, CROP_MAP[id].sellPrice);
        if (isPvp) pvpClient.send({ type: 'market_sale', itemId: id, qty: count });
        nextHarvest[id] = 0;
      }
    });
    const nextGoods = { ...goodsRef.current };
    (Object.keys(nextGoods) as GoodId[]).forEach((id) => {
      const count = nextGoods[id] || 0;
      if (count > 0) {
        earned += count * getEffectiveSellPrice(id, GOOD_MAP[id].sellPrice);
        if (isPvp) pvpClient.send({ type: 'market_sale', itemId: id, qty: count });
        nextGoods[id] = 0;
      }
    });
    if (earned <= 0) return;
    harvestRef.current = nextHarvest;
    setHarvest(nextHarvest);
    goodsRef.current = nextGoods;
    setGoods(nextGoods);

    coinsRef.current += earned;
    setCoins(coinsRef.current);
    totalEarnedRef.current += earned;
    sound.playCoin();
    addFloatingText(farmerRef.current.x, farmerRef.current.y, `+${earned} 🪙 Sold All!`, '#fde047');
    persistSave();
  }, [addFloatingText, getEffectiveSellPrice, isPvp, persistSave]);

  // Helper: determine which animal/orchard/artisan goods the player can currently produce for Town Orders
  const getOwnedGoodsPool = useCallback((): GoodId[] => {
    const pool = new Set<GoodId>();
    for (const a of animalsRef.current) {
      pool.add(ANIMAL_MAP[a.type].productId);
    }
    for (let y = 0; y < worldSize; y++) {
      for (let x = 0; x < worldSize; x++) {
        const tr = gridRef.current[y][x].tree;
        if (tr) pool.add(TREE_MAP[tr.treeId].productId);
      }
    }
    for (const st of structuresRef.current) {
      if (
        st.type === 'creamery' ||
        st.type === 'bakery' ||
        st.type === 'press' ||
        st.type === 'loom'
      ) {
        for (const r of ARTISAN_RECIPES) {
          if (r.building === st.type) pool.add(r.id as GoodId);
        }
      }
    }
    return Array.from(pool);
  }, []);

  const handleStartCraft = useCallback(
    (structureUid: number, recipeId: RecipeId) => {
      const st = structuresRef.current.find((s) => s.uid === structureUid);
      if (!st || st.crafting) return;
      const recipe = RECIPE_MAP[recipeId];
      const canCraft = recipe.ingredients.every((ing) => {
        const have =
          ing.itemType === 'crop'
            ? harvestRef.current[ing.id as CropId] || 0
            : goodsRef.current[ing.id as GoodId] || 0;
        return have >= ing.qty;
      });
      if (!canCraft) {
        sound.playError();
        return;
      }

      const nextHarvest = { ...harvestRef.current };
      const nextGoods = { ...goodsRef.current };
      for (const ing of recipe.ingredients) {
        if (ing.itemType === 'crop') {
          nextHarvest[ing.id as CropId] = Math.max(0, (nextHarvest[ing.id as CropId] || 0) - ing.qty);
        } else {
          nextGoods[ing.id as GoodId] = Math.max(0, (nextGoods[ing.id as GoodId] || 0) - ing.qty);
        }
      }
      harvestRef.current = nextHarvest;
      setHarvest(nextHarvest);
      goodsRef.current = nextGoods;
      setGoods(nextGoods);

      st.crafting = { recipeId, progress: 0 };
      setCraftingTick((t) => t + 1);
      sound.playPlant();
      addFloatingText(st.x + 0.5, st.y + 0.5, `🔥 Crafting ${recipe.emoji} ${recipe.name}!`, '#fde68a');
      persistSave();
    },
    [addFloatingText, persistSave],
  );

  const handleCollectCraft = useCallback(
    (structureUid: number) => {
      const st = structuresRef.current.find((s) => s.uid === structureUid);
      if (!st || !st.crafting || st.crafting.progress < 1) return;
      const recipe = RECIPE_MAP[st.crafting.recipeId];
      st.crafting = null;

      const nextGoods = {
        ...goodsRef.current,
        [recipe.id]: (goodsRef.current[recipe.id as GoodId] || 0) + 1,
      };
      goodsRef.current = nextGoods;
      setGoods(nextGoods);

      xpRef.current += recipe.xp;
      setXp(xpRef.current);
      totalHarvestedRef.current += 1;
      bumpStat('artisanCrafted');
      setCraftingTick((t) => t + 1);

      sound.playHarvest();
      spawnBurst(st.x + 0.5, st.y + 0.5, '#facc15', 18);
      addFloatingText(st.x + 0.5, st.y + 0.5, `+1 ${recipe.emoji} ${recipe.name}!`, '#fde047');
      recordMastery(recipe.id as GoodId, 1, st.x + 0.5, st.y + 0.5);
      persistSave();
    },
    [addFloatingText, persistSave, recordMastery, spawnBurst],
  );

  // Periodically refresh expired Town Orders & Dynamic Market Bulletin
  useEffect(() => {
    const id = window.setInterval(() => {
      const now = Date.now();
      setOrders((prev) => {
        let expiredCount = 0;
        const lvl = getLevelFromXp(xpRef.current).level;
        const pool = getOwnedGoodsPool();
        const next = prev.map((o) => {
          if (o.expiresAt <= now) {
            expiredCount += 1;
            return generateTownOrder(lvl, pool);
          }
          return o;
        });
        if (expiredCount > 0 && !tutorialActiveRef.current) {
          const fine = Math.min(coinsRef.current, 25 * expiredCount);
          const hadStreak = orderStreakRef.current > 0;
          orderStreakRef.current = 0;
          setOrderStreak(0);
          if (fine > 0) {
            coinsRef.current -= fine;
            setCoins(coinsRef.current);
          }
          sound.playError();
          addFloatingText(
            farmerRef.current.x,
            farmerRef.current.y,
            `😠 Order expired!${fine > 0 ? ` -${fine} 🪙 late fee` : ''}${hadStreak ? ' · Streak reset!' : ''}`,
            '#fca5a5',
          );
        }
        return expiredCount > 0 ? next : prev;
      });
      if (!isPvp && marketBulletinRef.current.expiresAt <= now) {
        const fresh = generateMarketBulletin();
        marketBulletinRef.current = fresh;
        setMarketBulletin(fresh);
      }
      if (weatherStateRef.current.cycleEndsAt <= now) {
        const prev = weatherStateRef.current;
        const next = advanceWeatherState(prev);
        weatherStateRef.current = next;
        setWeatherState(next);
        const wMeta = WEATHER_INFO[next.current];
        const sMeta = SEASON_INFO[next.season];
        const seasonNote =
          next.season !== prev.season ? ` · ${sMeta.emoji} ${sMeta.name} begins!` : '';
        addFloatingText(
          farmerRef.current.x,
          farmerRef.current.y,
          `${wMeta.emoji} ${wMeta.name}${seasonNote}`,
          next.current === 'rain' ? '#bae6fd' : next.current === 'heatwave' ? '#fed7aa' : '#fef08a',
        );
      }
    }, 2000);
    return () => window.clearInterval(id);
  }, [addFloatingText, getOwnedGoodsPool, isPvp]);

  // PvP WebSocket synchronization: live leaderboard, shared market, Gold Rush, and Crow Pranks!
  useEffect(() => {
    if (!isPvp) return;

    let toastTimeout = 0;
    const showToast = (text: string) => {
      setPvpEventToast(text);
      window.clearTimeout(toastTimeout);
      toastTimeout = window.setTimeout(() => setPvpEventToast(null), 5000);
    };

    const unsub = pvpClient.subscribe((msg) => {
      if (msg.type === 'room_update' || msg.type === 'match_ended') {
        setPvpRoom(msg.room);
        if (msg.room.marketBulletin) {
          marketBulletinRef.current = msg.room.marketBulletin;
          setMarketBulletin(msg.room.marketBulletin);
        }
        if (msg.type === 'match_ended' && pvpSession) {
          const sorted = [...msg.room.players].sort((a, b) => b.totalEarned - a.totalEarned);
          const won = sorted[0]?.id === pvpSession.clientId;
          bumpStat('pvpPlayed', 1);
          if (won) bumpStat('pvpWins', 1);
          const saved = loadSlotState(activeSlotIdRef.current);
          if (saved) {
            const prevStats = { ...createEmptyFarmStats(), ...(saved.stats || {}) };
            saveSlotState(activeSlotIdRef.current, {
              ...saved,
              stats: {
                ...prevStats,
                pvpPlayed: prevStats.pvpPlayed + 1,
                pvpWins: prevStats.pvpWins + (won ? 1 : 0),
              },
            });
          }
        }
      } else if (msg.type === 'event_toast') {
        showToast(msg.text);
      } else if (msg.type === 'gold_rush_awarded') {
        coinsRef.current += msg.rewardCoins;
        setCoins(coinsRef.current);
        totalEarnedRef.current += msg.rewardCoins;
        xpRef.current += msg.rewardXp;
        setXp(xpRef.current);
        sound.playHarvest();
        spawnBurst(farmerRef.current.x, farmerRef.current.y, '#fde047', 26);
        addFloatingText(
          farmerRef.current.x,
          farmerRef.current.y,
          `⚡ GOLD RUSH! +${msg.rewardCoins} 🪙`,
          '#fde047',
        );
      } else if (msg.type === 'prank_received') {
        const pType = msg.prankType || 'crows';
        if (pType === 'storm_cloud') {
          mudCloudUntilRef.current = Date.now() + 20_000;
          showToast(`⛈️ ${msg.fromName} dropped a grumpy muddy storm cloud on you (20s)!`);
          sound.playShoo();
          addFloatingText(farmerRef.current.x, farmerRef.current.y, '⛈️ Muddy Boots! (-40% speed)', '#bae6fd');
        } else if (pType === 'gate_caper') {
          let openedCount = 0;
          for (const st of structuresRef.current) {
            if (st.type === 'gate' && !st.open) {
              st.open = true;
              openedCount += 1;
            }
          }
          showToast(`🚪 ${msg.fromName} pulled the Great Gate Caper! (${openedCount} gates opened!)`);
          sound.playBonk();
          addFloatingText(
            farmerRef.current.x,
            farmerRef.current.y,
            openedCount > 0 ? `🚪 ${openedCount} Gates Flung Open!` : '🚪 Gate Caper (no closed gates!)',
            '#fde047',
          );
        } else if (pType === 'gopher') {
          // Find a plowed plot to pop the sneaky gopher into
          const plowedPlots: Array<{ x: number; y: number }> = [];
          for (let y = 0; y < worldSize; y++) {
            for (let x = 0; x < worldSize; x++) {
              if (gridRef.current[y][x].kind === 'plowed') plowedPlots.push({ x, y });
            }
          }
          const spot =
            plowedPlots.length > 0
              ? plowedPlots[Math.floor(Math.random() * plowedPlots.length)]
              : { x: 10, y: 10 };
          gophersRef.current.push({
            uid: nextGopherUidRef.current++,
            x: spot.x,
            y: spot.y,
            actionTimer: 6,
            bobPhase: Math.random() * 6,
          });
          showToast(`🦝 ${msg.fromName} sent a sneaky gopher! Click to BONK it!`);
          sound.playBonk();
        } else {
          const count = msg.crowCount || 3;
          showToast(`🐦‍⬛ ${msg.fromName} sent ${count} pesky crows to your farm!`);
          sound.playShoo();
          const unprotected: Array<{ x: number; y: number }> = [];
          for (let y = 0; y < worldSize; y++) {
            for (let x = 0; x < worldSize; x++) {
              const c = gridRef.current[y][x].crop;
              if (c && !isCropWithered(c) && !isProtectedByScarecrow(structuresRef.current, x, y)) {
                unprotected.push({ x, y });
              }
            }
          }
          for (let i = 0; i < count; i++) {
            const target =
              unprotected.length > 0
                ? unprotected[i % unprotected.length]
                : { x: 10 + i, y: 10 };
            birdsRef.current.push({
              uid: nextBirdUidRef.current++,
              x: i % 2 === 0 ? -2 : worldSize + 2,
              y: Math.max(0, Math.min(worldSize - 1, target.y)),
              targetX: target.x,
              targetY: target.y,
              state: 'flying_in',
              wingPhase: Math.random() * 10,
              peckTimer: 0,
              facingLeft: i % 2 !== 0,
            });
          }
          setActiveBirdCount(birdsRef.current.filter((b) => b.state !== 'fleeing').length);
        }
      }
    });

    const statsTimer = window.setInterval(() => {
      pvpClient.send({
        type: 'update_stats',
        coins: coinsRef.current,
        totalEarned: totalEarnedRef.current,
        totalHarvested: totalHarvestedRef.current,
        level: getLevelFromXp(xpRef.current).level,
      });
    }, 2000);

    const cooldownTimer = window.setInterval(() => {
      setPrankCooldownSec((c) => (c > 0 ? c - 1 : 0));
    }, 1000);

    return () => {
      unsub();
      window.clearInterval(statsTimer);
      window.clearInterval(cooldownTimer);
      window.clearTimeout(toastTimeout);
    };
  }, [addFloatingText, isPvp, spawnBurst, worldSize]);

  const handleClaimGoldRush = useCallback(() => {
    const order = pvpRoom?.goldRushOrder;
    if (!order) return;
    const canClaim = order.requirements.every((r) => {
      const have =
        r.itemType === 'crop'
          ? harvestRef.current[r.id as CropId] || 0
          : goodsRef.current[r.id as GoodId] || 0;
      return have >= r.qty;
    });
    if (!canClaim) {
      sound.playError();
      return;
    }
    const nextHarvest = { ...harvestRef.current };
    const nextGoods = { ...goodsRef.current };
    for (const r of order.requirements) {
      if (r.itemType === 'crop') {
        nextHarvest[r.id as CropId] = Math.max(0, (nextHarvest[r.id as CropId] || 0) - r.qty);
      } else {
        nextGoods[r.id as GoodId] = Math.max(0, (nextGoods[r.id as GoodId] || 0) - r.qty);
      }
    }
    harvestRef.current = nextHarvest;
    setHarvest(nextHarvest);
    goodsRef.current = nextGoods;
    setGoods(nextGoods);
    pvpClient.send({ type: 'claim_gold_rush', orderId: order.id });
  }, [pvpRoom]);

  const handleSendPrank = useCallback(
    (targetId: string, prankType: PrankType) => {
      const def = PRANK_CATALOG[prankType];
      if (coinsRef.current < def.cost || prankCooldownSec > 0) {
        sound.playError();
        return;
      }
      coinsRef.current -= def.cost;
      setCoins(coinsRef.current);
      setPrankCooldownSec(35);
      sound.playShoo();
      pvpClient.send({ type: 'send_prank', targetId, prankType });
    },
    [prankCooldownSec],
  );

  const handleDeliverOrder = useCallback(
    (orderId: number) => {
      const order = ordersRef.current.find((o) => o.id === orderId);
      if (!order || !canFulfillOrder(order, harvestRef.current, goodsRef.current)) {
        sound.playError();
        return;
      }

      const nextHarvest = { ...harvestRef.current };
      const nextGoods = { ...goodsRef.current };
      for (const req of order.requirements) {
        if (req.itemType === 'crop') {
          nextHarvest[req.id as CropId] = Math.max(0, (nextHarvest[req.id as CropId] || 0) - req.qty);
        } else {
          nextGoods[req.id as GoodId] = Math.max(0, (nextGoods[req.id as GoodId] || 0) - req.qty);
        }
      }
      harvestRef.current = nextHarvest;
      setHarvest(nextHarvest);
      goodsRef.current = nextGoods;
      setGoods(nextGoods);

      const streakBonusPct = Math.min(50, orderStreakRef.current * 10);
      const payoutCoins = Math.round(order.rewardCoins * (1 + streakBonusPct / 100));
      const nextStreak = orderStreakRef.current + 1;
      orderStreakRef.current = nextStreak;
      setOrderStreak(nextStreak);

      coinsRef.current += payoutCoins;
      setCoins(coinsRef.current);
      totalEarnedRef.current += payoutCoins;
      xpRef.current += order.rewardXp;
      setXp(xpRef.current);

      const lvl = getLevelFromXp(xpRef.current).level;
      const replacement = generateTownOrder(lvl, getOwnedGoodsPool());
      setOrders((prev) => prev.map((o) => (o.id === orderId ? replacement : o)));
      bumpStat('ordersCompleted');

      sound.playHarvest();
      spawnBurst(farmerRef.current.x, farmerRef.current.y, '#facc15', 22);
      addFloatingText(
        farmerRef.current.x,
        farmerRef.current.y,
        `🚚 +${payoutCoins} 🪙 · 🔥 ${nextStreak}× Streak!`,
        '#fde047',
      );
      persistSave();
    },
    [addFloatingText, bumpStat, getOwnedGoodsPool, persistSave, spawnBurst],
  );

  const handleSkipOrder = useCallback(
    (orderId: number) => {
      const cancelFee = Math.min(coinsRef.current, 10);
      if (cancelFee > 0) {
        coinsRef.current -= cancelFee;
        setCoins(coinsRef.current);
      }
      orderStreakRef.current = 0;
      setOrderStreak(0);
      const lvl = getLevelFromXp(xpRef.current).level;
      const replacement = generateTownOrder(lvl, getOwnedGoodsPool());
      setOrders((prev) => prev.map((o) => (o.id === orderId ? replacement : o)));
      sound.playError();
      addFloatingText(
        farmerRef.current.x,
        farmerRef.current.y,
        cancelFee > 0 ? `📋 Order skipped (-${cancelFee} 🪙 · Streak reset)` : '📋 Order skipped (Streak reset)',
        '#fed7aa',
      );
      persistSave();
    },
    [addFloatingText, getOwnedGoodsPool, persistSave],
  );

  // Camera helpers scaled dynamically to farm worldSize (24x24 up to 128x128)
  const clampCamera = useCallback(
    (cam: Camera) => {
      const sz = worldSizeRef.current;
      const maxX = sz * 56 + 160;
      const maxY = sz * 56 + 180;
      cam.x = Math.max(-maxX, Math.min(maxX, cam.x));
      cam.y = Math.max(-160, Math.min(maxY, cam.y));
      cam.zoom = Math.max(0.25, Math.min(1.65, cam.zoom));
    },
    [],
  );

  const handleCenterFarmer = useCallback(() => {
    const pos = gridToWorld(farmerRef.current.x, farmerRef.current.y);
    cameraRef.current.x = pos.x;
    cameraRef.current.y = pos.y;
    clampCamera(cameraRef.current);
  }, [clampCamera]);

  const handleZoom = useCallback(
    (delta: number) => {
      cameraRef.current.zoom += delta;
      clampCamera(cameraRef.current);
    },
    [clampCamera],
  );

  const requestWaterRefill = useCallback(
    (gx: number, gy: number, sourceLabel: string) => {
      const farmer = farmerRef.current;
      if (waterBucketRef.current >= MAX_WATER_BUCKET) {
        addFloatingText(gx, gy, `🪣 Bucket already full (${MAX_WATER_BUCKET}/${MAX_WATER_BUCKET})!`, '#bae6fd');
        return;
      }
      if ((farmer.exhaustedTimer ?? 0) > 0) {
        sound.playError();
        addFloatingText(farmer.x, farmer.y, '😮‍💨 Resting! Sip 🍋 Lemonade to walk there', '#fde68a');
        return;
      }
      // Find closest walkable shore/adjacent tile around the clicked water/well tile
      const grid = gridRef.current;
      const sz = worldSizeRef.current;
      let bestX = -1;
      let bestY = -1;
      let bestDist = Infinity;
      for (let rad = 1; rad <= 3; rad++) {
        for (let dy = -rad; dy <= rad; dy++) {
          for (let dx = -rad; dx <= rad; dx++) {
            const nx = gx + dx;
            const ny = gy + dy;
            if (nx < 0 || ny < 0 || nx >= sz || ny >= sz) continue;
            const t = grid[ny][nx];
            if (t.kind === 'water' || t.kind === 'barn' || t.kind === 'market' || t.decor === 'tree') {
              continue;
            }
            const d = Math.hypot(nx - farmer.x, ny - farmer.y);
            if (d < bestDist) {
              bestX = nx;
              bestY = ny;
              bestDist = d;
            }
          }
        }
        if (bestX >= 0) break;
      }
      if (bestX < 0) return;

      if (bestDist <= 1.6) {
        waterBucketRef.current = MAX_WATER_BUCKET;
        setWaterBucket(MAX_WATER_BUCKET);
        farmer.actionAnim = 0.4;
        sound.playWater();
        spawnBurst(gx, gy, '#38bdf8', 16);
        addFloatingText(gx, gy, `🪣 Bucket Refilled (${MAX_WATER_BUCKET}/${MAX_WATER_BUCKET})!`, '#7dd3fc');
        persistSave();
        return;
      }

      queueRef.current = [];
      pendingMarketTabRef.current = null;
      pendingRefillRef.current = true;
      farmer.targetX = bestX;
      farmer.targetY = bestY;
      addFloatingText(farmer.x, farmer.y, `🚶 Walking to ${sourceLabel} to fill bucket…`, '#bae6fd');
    },
    [addFloatingText, persistSave, spawnBurst],
  );

  const requestOpenMarket = useCallback(
    (tab: MarketTab) => {
      const farmer = farmerRef.current;
      const dest = tab === 'sell' ? { x: 4, y: 5 } : { x: 7, y: 4 };
      const dist = Math.hypot(farmer.x - dest.x, farmer.y - dest.y);
      if (dist <= 2.3) {
        pendingMarketTabRef.current = null;
        setMarketTab(tab);
        return;
      }
      if ((farmer.exhaustedTimer ?? 0) > 0) {
        sound.playError();
        addFloatingText(
          farmer.x,
          farmer.y,
          '😮‍💨 Resting! Sip 🍋 Lemonade to walk there',
          '#fde68a',
        );
        return;
      }
      queueRef.current = [];
      pendingMarketTabRef.current = tab;
      farmer.targetX = dest.x;
      farmer.targetY = dest.y;
      addFloatingText(
        farmer.x,
        farmer.y,
        tab === 'sell' ? '🚶 Walking to Red Barn…' : '🚶 Walking to Seed Stall…',
        '#fef08a',
      );
    },
    [addFloatingText],
  );

  const handleJumpToGrid = useCallback(
    (gx: number, gy: number) => {
      const pos = gridToWorld(gx, gy);
      cameraRef.current.x = pos.x;
      cameraRef.current.y = pos.y;
      clampCamera(cameraRef.current);
    },
    [clampCamera],
  );

  const getWorldScreenPos = useCallback((gx: number, gy: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const wPos = gridToWorld(gx, gy);
    const sPos = worldToScreen(wPos.x, wPos.y, cameraRef.current, rect.width, rect.height);
    return { x: rect.left + sPos.x, y: rect.top + sPos.y };
  }, []);

  const getFarmerScreenPos = useCallback(() => {
    return getWorldScreenPos(farmerRef.current.x, farmerRef.current.y);
  }, [getWorldScreenPos]);

  const handleFinishTutorial = useCallback(() => {
    if (tutorialSandbox) {
      sound.playHarvest();
      onTutorialFinished?.();
      return;
    }
    const firstTime = !tutorialDoneRef.current;
    tutorialDoneRef.current = true;
    setTutorialActive(false);
    if (firstTime) {
      coinsRef.current += 25;
      setCoins(coinsRef.current);
      totalEarnedRef.current += 25;
      sound.playHarvest();
      spawnBurst(farmerRef.current.x, farmerRef.current.y, '#fde047', 28);
      addFloatingText(farmerRef.current.x, farmerRef.current.y, '🎓 Tour Complete! +25 🪙 Gift!', '#fde047');
    } else {
      sound.playPet();
    }
    persistSave();
  }, [addFloatingText, onTutorialFinished, persistSave, spawnBurst, tutorialSandbox]);

  const handleSkipTutorial = useCallback(() => {
    if (tutorialSandbox) {
      onMainMenu();
      return;
    }
    tutorialDoneRef.current = true;
    setTutorialActive(false);
    persistSave();
  }, [onMainMenu, persistSave, tutorialSandbox]);

  // Main 60 FPS simulation & render loop + keyboard pan
  useEffect(() => {
    const keysDown = new Set<string>();
    const onKeyDown = (e: KeyboardEvent) => {
      if (['INPUT', 'TEXTAREA'].includes((e.target as HTMLElement)?.tagName)) return;
      const k = e.key.toLowerCase();
      keysDown.add(k);
      // Tractor Horn Easter Egg ('H' key when Tractor Lv.2+ is unlocked!)
      if (k === 'h' && tractorLevelRef.current >= 2 && !e.repeat) {
        sound.playHonk();
        addFloatingText(farmerRef.current.x, farmerRef.current.y, '📯 HONK HONK!', '#fde047');
        for (const a of animalsRef.current) {
          if (a.type === 'chicken' && !a.inCoop) {
            const d = Math.hypot(a.x - farmerRef.current.x, a.y - farmerRef.current.y);
            if (d < 8) {
              a.hopAnim = 0.65;
              a.speechText = 'Bawk!! 🐔';
              a.speechTimer = 2.2;
            }
          }
        }
      }
      // Refreshing Lemonade sip shortcut ('L' key)
      if (k === 'l' && !e.repeat) {
        drinkLemonadeRef.current();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysDown.delete(e.key.toLowerCase());
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    let raf = 0;
    let lastTime = performance.now();
    let stepSoundTimer = 0;
    let tooltipThrottle = 0;

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      // 0. Advance gentle 4-minute Day -> Golden Hour -> Cozy Dusk cycle
      dayPhaseRef.current = (dayPhaseRef.current + dt / 240) % 1;

      // 1. Keyboard camera pan (WASD / Arrows — hold Shift for 2.4x fast pan across giant maps!)
      const shiftBoost = keysDown.has('shift') ? 2.4 : 1;
      const panSpeed = (520 * shiftBoost) / cameraRef.current.zoom;
      if (keysDown.has('w') || keysDown.has('arrowup')) cameraRef.current.y -= panSpeed * dt;
      if (keysDown.has('s') || keysDown.has('arrowdown')) cameraRef.current.y += panSpeed * dt;
      if (keysDown.has('a') || keysDown.has('arrowleft')) cameraRef.current.x -= panSpeed * dt;
      if (keysDown.has('d') || keysDown.has('arrowright')) cameraRef.current.x += panSpeed * dt;
      clampCamera(cameraRef.current);

      // 2. Grow planted crops (with Soil Fertility & Sprinkler auto-watering), track withering (paused by Scarecrows), and regrow orchard trees
      const grid = gridRef.current;
      const structures = structuresRef.current;

      // Brass Sprinklers auto-water all crops in their 3x3 radius & Artisan Buildings advance crafting!
      for (const st of structures) {
        if (st.type === 'sprinkler') {
          for (let dy = -1; dy <= 1; dy++) {
            for (let dx = -1; dx <= 1; dx++) {
              const t = grid[st.y + dy]?.[st.x + dx];
              if (t?.crop && t.crop.progress < 1 && !t.crop.watered) {
                t.crop.watered = true;
              }
            }
          }
        }
        if (st.crafting && st.crafting.progress < 1) {
          const rDef = RECIPE_MAP[st.crafting.recipeId];
          if (rDef) {
            const rSpeed = getRibbonSpeedMultiplier(masteryCountsRef.current[rDef.id] || 0);
            const windMult = isBoostedByWindmill(structures, st.x, st.y)
              ? WINDMILL_CRAFT_MULTIPLIER
              : 1;
            st.crafting.progress = Math.min(
              1,
              st.crafting.progress + (dt * rSpeed * windMult) / rDef.craftSeconds,
            );
          }
        }
      }

      const currentWeather = weatherStateRef.current.current;
      const weatherMeta = WEATHER_INFO[currentWeather];
      if (currentWeather === 'rain' && waterBucketRef.current < MAX_WATER_BUCKET) {
        waterBucketRef.current = MAX_WATER_BUCKET;
        setWaterBucket(MAX_WATER_BUCKET);
      }
      const isFrenzy = Boolean(
        pvpRoomRef.current?.status === 'playing' &&
          pvpRoomRef.current.endsAt &&
          pvpRoomRef.current.endsAt - Date.now() <= 120_000,
      );
      const frenzyMult = isFrenzy ? 2 : 1;

      for (let y = 0; y < worldSize; y++) {
        for (let x = 0; x < worldSize; x++) {
          const tile = grid[y][x];
          const crop = tile.crop;
          if (crop) {
            const def = CROP_MAP[crop.cropId];
            if (crop.progress < 1) {
              // Rain Showers auto-water every planted crop on the farm!
              if (currentWeather === 'rain' && !crop.watered) {
                crop.watered = true;
              }
              const waterMult = crop.watered ? WATER_SPEED_MULTIPLIER : 1;
              const fertMult = getFertilitySpeedMultiplier(tile.fertility);
              const ribbonMult = getRibbonSpeedMultiplier(masteryCountsRef.current[crop.cropId] || 0);
              crop.progress = Math.min(
                1,
                crop.progress +
                  (dt * waterMult * fertMult * ribbonMult * weatherMeta.growthMult * frenzyMult) /
                    def.growSeconds,
              );
            } else {
              // Scarecrows protect a 5x5 area from withering completely (even in Heatwaves!)
              const guarded = isProtectedByScarecrow(structures, x, y);
              if (!guarded) {
                const prevElapsed = crop.ripeElapsed ?? 0;
                if (prevElapsed < def.witherSeconds) {
                  crop.ripeElapsed = Math.min(
                    def.witherSeconds,
                    prevElapsed + dt * weatherMeta.witherMult,
                  );
                }
              }
            }
          }
          if (tile.tree && tile.tree.progress < 1) {
            const tDef = TREE_MAP[tile.tree.treeId];
            tile.tree.progress = Math.min(1, tile.tree.progress + dt / tDef.growSeconds);
          }
        }
      }

      // 2b. Pesky Crows AI (paused during Tutorial so new players aren't distracted!)
      if (!tutorialActiveRef.current) {
        birdSpawnTimerRef.current -= dt;
      }
      if (!tutorialActiveRef.current && birdSpawnTimerRef.current <= 0) {
        birdSpawnTimerRef.current = 20 + Math.random() * 14;
        if (birdsRef.current.length < 3) {
          const unprotected: Array<{ x: number; y: number }> = [];
          for (let y = 0; y < worldSize; y++) {
            for (let x = 0; x < worldSize; x++) {
              const c = grid[y][x].crop;
              if (c && !isCropWithered(c) && !isProtectedByScarecrow(structures, x, y)) {
                const alreadyTargeted = birdsRef.current.some(
                  (b) => b.state !== 'fleeing' && Math.round(b.targetX) === x && Math.round(b.targetY) === y,
                );
                if (!alreadyTargeted) unprotected.push({ x, y });
              }
            }
          }
          if (unprotected.length > 0) {
            const target = unprotected[Math.floor(Math.random() * unprotected.length)];
            const edgeLeft = Math.random() > 0.5;
            birdsRef.current.push({
              uid: nextBirdUidRef.current++,
              x: edgeLeft ? -2 : worldSize + 2,
              y: Math.max(0, Math.min(worldSize - 1, target.y + (Math.random() * 6 - 3))),
              targetX: target.x,
              targetY: target.y,
              state: 'flying_in',
              wingPhase: Math.random() * 10,
              peckTimer: 0,
              facingLeft: !edgeLeft,
            });
            setActiveBirdCount(birdsRef.current.filter((b) => b.state !== 'fleeing').length);
          }
        }
      }

      let birdsChanged = false;
      for (let i = birdsRef.current.length - 1; i >= 0; i--) {
        const b = birdsRef.current[i];
        b.wingPhase += dt;

        // If a Scarecrow now covers the bird's target, immediately frighten it away!
        if (
          b.state !== 'fleeing' &&
          isProtectedByScarecrow(structures, Math.round(b.targetX), Math.round(b.targetY))
        ) {
          b.state = 'fleeing';
          b.targetX = b.x < worldSize / 2 ? -4 : worldSize + 4;
          b.targetY = -4;
          birdsChanged = true;
        }

        if (b.state === 'flying_in' || b.state === 'fleeing') {
          const bdx = b.targetX - b.x;
          const bdy = b.targetY - b.y;
          const bdist = Math.hypot(bdx, bdy);
          const bSpeed = b.state === 'fleeing' ? 7.5 : 4.2;
          if (bdist > 0.12) {
            const bStep = Math.min(bdist, bSpeed * dt);
            b.x += (bdx / bdist) * bStep;
            b.y += (bdy / bdist) * bStep;
            b.facingLeft = bdx - bdy < 0;
          } else if (b.state === 'flying_in') {
            b.x = b.targetX;
            b.y = b.targetY;
            b.state = 'pecking';
            b.peckTimer = 0;
          } else {
            birdsRef.current.splice(i, 1);
            birdsChanged = true;
          }
        } else if (b.state === 'pecking') {
          const tile = grid[Math.round(b.y)]?.[Math.round(b.x)];
          if (!tile?.crop || isCropWithered(tile.crop)) {
            b.state = 'fleeing';
            b.targetX = -4;
            b.targetY = -4;
            birdsChanged = true;
          } else {
            b.peckTimer += dt;
            const c = tile.crop;
            const def = CROP_MAP[c.cropId];
            // Pecking accelerates withering on ripe crops (3x) and eventually steals the crop after 14s!
            if (c.progress >= 1) {
              c.ripeElapsed = Math.min(def.witherSeconds, (c.ripeElapsed ?? 0) + dt * 2.5);
            }
            if (b.peckTimer >= 14) {
              tile.crop = null;
              spawnBurst(tile.x, tile.y, '#1f2937', 10);
              addFloatingText(tile.x, tile.y, '🐦‍⬛ Crow stole a crop!', '#fca5a5');
              b.state = 'fleeing';
              b.targetX = worldSize + 4;
              b.targetY = -4;
              birdsChanged = true;
              persistSave();
            }
          }
        }
      }
      if (birdsChanged) {
        setActiveBirdCount(birdsRef.current.filter((b) => b.state !== 'fleeing').length);
      }

      // 2c. Sneaky PvP Gophers (un-plow/nibble every 7s until bonked or chased by Farm Dog!)
      for (let i = gophersRef.current.length - 1; i >= 0; i--) {
        const g = gophersRef.current[i];
        g.actionTimer -= dt;
        if (g.actionTimer <= 0) {
          g.actionTimer = 7.5;
          const tile = grid[g.y]?.[g.x];
          if (tile && tile.kind === 'plowed') {
            if (tile.crop) {
              tile.crop = null;
              addFloatingText(g.x, g.y, '🦝 Gopher nibbled a crop!', '#fca5a5');
            } else {
              tile.kind = 'grass';
              addFloatingText(g.x, g.y, '🦝 Gopher un-plowed plot!', '#fed7aa');
            }
            spawnBurst(g.x, g.y, '#7c4d29', 10);
          }
          // Hop to another plowed plot or vanish after causing mischief
          const nextSpots: Array<{ x: number; y: number }> = [];
          for (let yy = 0; yy < worldSize; yy++) {
            for (let xx = 0; xx < worldSize; xx++) {
              if (grid[yy][xx].kind === 'plowed' && (xx !== g.x || yy !== g.y)) {
                nextSpots.push({ x: xx, y: yy });
              }
            }
          }
          if (nextSpots.length > 0 && Math.random() < 0.7) {
            const pick = nextSpots[Math.floor(Math.random() * nextSpots.length)];
            g.x = pick.x;
            g.y = pick.y;
          } else {
            gophersRef.current.splice(i, 1);
          }
        }
      }

      // 2d. Rare Glowing UFO visit (paused during Tutorial!)
      if (!ufoRef.current) {
        if (!tutorialActiveRef.current) {
          ufoSpawnTimerRef.current -= dt;
        }
        if (!tutorialActiveRef.current && ufoSpawnTimerRef.current <= 0) {
          ufoSpawnTimerRef.current = 120 + Math.random() * 60;
          const candidates: Array<{ x: number; y: number }> = [];
          for (let yy = 0; yy < worldSize; yy++) {
            for (let xx = 0; xx < worldSize; xx++) {
              const c = grid[yy][xx].crop;
              if (c && !c.golden && !isCropWithered(c)) candidates.push({ x: xx, y: yy });
            }
          }
          if (candidates.length > 0) {
            const target = candidates[Math.floor(Math.random() * candidates.length)];
            ufoRef.current = {
              x: -3,
              y: target.y,
              targetX: target.x,
              targetY: target.y,
              zapped: false,
              phase: 0,
            };
            sound.playUfo();
          }
        }
      } else {
        const u = ufoRef.current;
        u.phase += dt;
        const destX = u.zapped ? worldSize + 5 : u.targetX;
        const destY = u.zapped ? u.targetY - 4 : u.targetY;
        const udx = destX - u.x;
        const udy = destY - u.y;
        const udist = Math.hypot(udx, udy);
        if (udist > 0.2) {
          const uStep = Math.min(udist, 6.2 * dt);
          u.x += (udx / udist) * uStep;
          u.y += (udy / udist) * uStep;
        } else if (!u.zapped) {
          u.zapped = true;
          const t = grid[u.targetY]?.[u.targetX];
          if (t?.crop && !isCropWithered(t.crop)) {
            t.crop.golden = true;
            spawnBurst(u.targetX, u.targetY, '#fde047', 26);
            addFloatingText(u.targetX, u.targetY, '🛸 UFO ZAP! ✨ Golden Crop (5×)!', '#fde047');
            sound.playHarvest();
          }
        } else {
          ufoRef.current = null;
        }
      }

      // 2e. Occasional cheeky animal speech bubbles!
      speechSpawnTimerRef.current -= dt;
      if (speechSpawnTimerRef.current <= 0 && animalsRef.current.length > 0) {
        speechSpawnTimerRef.current = 11 + Math.random() * 9;
        const visibleAnimals = animalsRef.current.filter((a) => !a.inCoop);
        if (visibleAnimals.length > 0) {
          const a = visibleAnimals[Math.floor(Math.random() * visibleAnimals.length)];
          const quotes: Record<AnimalId, string[]> = {
            chicken: ['*cluck* snacks?', 'Coop sweet coop!', 'Is that a crow?!'],
            sheep: ['Baa-rilliant day!', 'So fluffy today 🧶', 'Needs a trim!'],
            cow: ['Mooo-velous!', 'Got milk? 🥛', 'Fresh clover!'],
            pig: ['Truffle radar: ON', '*oink* sniff sniff', 'Mud bath time?'],
            dog: ['*wag wag* 🦴', 'On patrol! 🐕', 'No crows allowed!'],
          };
          const list = quotes[a.type];
          a.speechText = list[Math.floor(Math.random() * list.length)];
          a.speechTimer = 3.5;
        }
      }

      // 3. Roaming farm animals, Loyal Farm Dog guardian AI, containment & Coop/Pasture speed boosts
      for (const animal of animalsRef.current) {
        if (animal.hopAnim && animal.hopAnim > 0) {
          animal.hopAnim = Math.max(0, animal.hopAnim - dt);
        }
        if (animal.speechTimer && animal.speechTimer > 0) {
          animal.speechTimer = Math.max(0, animal.speechTimer - dt);
        }

        // Loyal Farm Dog guardian AI: sprint straight at any Crow or Gopher and chase it off!
        if (animal.type === 'dog') {
          const activeBird = birdsRef.current.find((b) => b.state !== 'fleeing');
          const activeGopher = gophersRef.current[0];
          if (activeBird) {
            animal.targetX = activeBird.x;
            animal.targetY = activeBird.y;
            if (Math.hypot(animal.x - activeBird.x, animal.y - activeBird.y) < 1.1) {
              activeBird.state = 'fleeing';
              activeBird.targetX = activeBird.x < worldSize / 2 ? -4 : worldSize + 4;
              activeBird.targetY = -4;
              animal.hopAnim = 0.5;
              animal.speechText = 'WOOF! 🐕';
              animal.speechTimer = 2.4;
              xpRef.current += 5;
              setXp(xpRef.current);
              sound.playBark();
              spawnBurst(activeBird.x, activeBird.y, '#facc15', 12);
              addFloatingText(animal.x, animal.y, '🐕 Dog chased crow! +5 XP', '#fef08a');
              bumpStat('crowsShooed');
              setActiveBirdCount(birdsRef.current.filter((b) => b.state !== 'fleeing').length);
            }
          } else if (activeGopher) {
            animal.targetX = activeGopher.x;
            animal.targetY = activeGopher.y;
            if (Math.hypot(animal.x - activeGopher.x, animal.y - activeGopher.y) < 1.1) {
              gophersRef.current.splice(0, 1);
              animal.hopAnim = 0.5;
              animal.speechText = 'GOTCHA! 🐕';
              animal.speechTimer = 2.4;
              xpRef.current += 5;
              setXp(xpRef.current);
              sound.playBark();
              spawnBurst(animal.x, animal.y, '#facc15', 14);
              addFloatingText(animal.x, animal.y, '🐕 Dog chased gopher! +5 XP', '#fef08a');
            }
          }
        }

        const aDef = ANIMAL_MAP[animal.type];

        // Determine if animal is boosted by a Chicken Coop or Livestock Pasture
        let speedMult = 1;
        const homeSt = animal.homeStructureUid
          ? structures.find((s) => s.uid === animal.homeStructureUid)
          : undefined;
        const standingSt = tileHasStructure(structures, Math.round(animal.x), Math.round(animal.y));

        if (animal.type === 'chicken') {
          const nearCoop =
            (homeSt && homeSt.type === 'coop') ||
            structures.some(
              (s) =>
                s.type === 'coop' &&
                animal.x >= s.x - 2 &&
                animal.x <= s.x + 3 &&
                animal.y >= s.y - 2 &&
                animal.y <= s.y + 3,
            );
          if (nearCoop) speedMult = COOP_SPEED_MULTIPLIER;
        }
        if (standingSt?.type === 'pasture' || homeSt?.type === 'pasture') {
          speedMult = Math.max(speedMult, PASTURE_SPEED_MULTIPLIER);
        }

        if (animal.progress < 1) {
          animal.progress = Math.min(1, animal.progress + (dt * speedMult) / aDef.produceSeconds);
        }

        // Cozy Chicken Coop roosting: chickens walk up the ramp and duck inside when raining or laying eggs!
        if (animal.type === 'chicken' && homeSt?.type === 'coop') {
          const rampX = homeSt.x + 1.4;
          const rampY = homeSt.y + 1.15;
          const isRaining = currentWeather === 'rain';

          if (animal.inCoop) {
            animal.x = rampX;
            animal.y = rampY;
            animal.targetX = rampX;
            animal.targetY = rampY;
            if (!isRaining) {
              animal.roostTimer = (animal.roostTimer ?? 5) - dt;
              if (animal.roostTimer <= 0) {
                // Hop back out into the sunny coop yard!
                animal.inCoop = false;
                const exitX = Math.min(worldSize - 1, homeSt.x + 2);
                const exitY = Math.min(worldSize - 1, homeSt.y + 1);
                animal.x = rampX;
                animal.y = rampY;
                animal.targetX = exitX;
                animal.targetY = exitY;
                animal.idleTimer = 3 + Math.random() * 4;
              }
            }
            continue;
          }

          // Walk up the ramp to enter the coop if raining or if close to laying / roosting time
          if (isRaining && Math.hypot(animal.targetX - rampX, animal.targetY - rampY) > 0.2) {
            animal.targetX = rampX;
            animal.targetY = rampY;
          }
          if (Math.hypot(animal.x - rampX, animal.y - rampY) < 0.22 && (isRaining || (animal.roostTimer ?? 0) > 0)) {
            animal.inCoop = true;
            animal.roostTimer = isRaining ? 4 : 5 + Math.random() * 4;
            continue;
          }
        }

        const adx = animal.targetX - animal.x;
        const ady = animal.targetY - animal.y;
        const adist = Math.hypot(adx, ady);

        if (adist > 0.06) {
          const dogChasing =
            animal.type === 'dog' &&
            (birdsRef.current.some((b) => b.state !== 'fleeing') || gophersRef.current.length > 0);
          const aSpeed = dogChasing ? 4.4 : animal.type === 'chicken' ? 1.45 : animal.type === 'dog' ? 1.8 : 1.05;
          const aStep = Math.min(adist, aSpeed * dt);
          animal.x += (adx / adist) * aStep;
          animal.y += (ady / adist) * aStep;
          animal.walkCycle += dt;
          animal.facingLeft = adx - ady < 0;
        } else {
          animal.x = animal.targetX;
          animal.y = animal.targetY;
          animal.idleTimer -= dt;
          if (animal.idleTimer <= 0) {
            animal.idleTimer = 2.5 + Math.random() * 4.5;

            if (homeSt?.type === 'pasture' || standingSt?.type === 'pasture') {
              // Stay neatly inside the 4x4 fenced pasture!
              const p = homeSt?.type === 'pasture' ? homeSt : standingSt!;
              const rx = p.x + Math.floor(Math.random() * 4);
              const ry = p.y + Math.floor(Math.random() * 4);
              if (isAnimalWalkable(grid, structures, rx, ry)) {
                animal.targetX = rx;
                animal.targetY = ry;
              }
            } else if (animal.type === 'chicken' && homeSt?.type === 'coop') {
              // 35% chance to stroll up the ramp and roost inside the Chicken Coop (higher when nearly ready to lay!)
              const wantsToRoost = animal.progress >= 0.85 ? Math.random() < 0.65 : Math.random() < 0.28;
              if (wantsToRoost) {
                animal.targetX = homeSt.x + 1.4;
                animal.targetY = homeSt.y + 1.15;
                animal.roostTimer = 6;
              } else {
                // Stay happily around the Chicken Coop yard!
                const rx = homeSt.x - 1 + Math.floor(Math.random() * 4);
                const ry = homeSt.y - 1 + Math.floor(Math.random() * 4);
                if (isAnimalWalkable(grid, structures, rx, ry)) {
                  animal.targetX = rx;
                  animal.targetY = ry;
                }
              }
            } else {
              // Free-range wander: step 1 tile at a time so custom wooden fences act as solid walls!
              const dirs = [
                [1, 0],
                [-1, 0],
                [0, 1],
                [0, -1],
              ];
              const [dxStep, dyStep] = dirs[Math.floor(Math.random() * dirs.length)];
              const rx = Math.round(animal.x) + dxStep;
              const ry = Math.round(animal.y) + dyStep;
              if (isAnimalWalkable(grid, structures, rx, ry)) {
                animal.targetX = rx;
                animal.targetY = ry;
              }
            }
          }
        }
      }

      // 4. Farmer movement & queued action execution
      const farmer = farmerRef.current;
      if (farmer.actionAnim > 0) {
        farmer.actionAnim = Math.max(0, farmer.actionAnim - dt);
      }

      if (queueRef.current.length > 0) {
        const currentTask = queueRef.current[0];
        if (currentTask.animalUid !== undefined) {
          const targetAnimal = animalsRef.current.find((a) => a.uid === currentTask.animalUid);
          if (targetAnimal) {
            farmer.targetX = targetAnimal.x;
            farmer.targetY = targetAnimal.y;
          }
        } else {
          farmer.targetX = currentTask.x;
          farmer.targetY = currentTask.y;
        }
      }

      const dx = farmer.targetX - farmer.x;
      const dy = farmer.targetY - farmer.y;
      const dist = Math.hypot(dx, dy);

      const mudCloudActive = Date.now() < mudCloudUntilRef.current;
      if ((farmer.refreshedTimer ?? 0) > 0) {
        farmer.refreshedTimer = Math.max(0, (farmer.refreshedTimer ?? 0) - dt);
      }

      if ((farmer.exhaustedTimer ?? 0) > 0) {
        // Farmer is catching their breath — pause movement and smoothly refill stamina to 50%
        farmer.isMoving = false;
        farmer.targetX = farmer.x;
        farmer.targetY = farmer.y;
        farmer.exhaustedTimer = Math.max(0, (farmer.exhaustedTimer ?? 0) - dt);
        farmer.stamina = Math.min(50, (farmer.stamina ?? 0) + (50 / EXHAUSTED_REST_SECONDS) * dt);
        if (farmer.exhaustedTimer <= 0) {
          farmer.stamina = Math.max(50, farmer.stamina ?? 50);
          addFloatingText(farmer.x, farmer.y, '💪 Caught your breath!', '#86efac');
        }
      } else if (dist > 0.08) {
        const baseSpeed = tractorLevelRef.current === 3 ? 4.3 : tractorLevelRef.current === 2 ? 3.6 : 2.8;
        const refreshMult = (farmer.refreshedTimer ?? 0) > 0 ? 1.28 : 1;
        const speed = (mudCloudActive ? baseSpeed * 0.6 : baseSpeed) * refreshMult;
        const step = Math.min(dist, speed * dt);
        farmer.x += (dx / dist) * step;
        farmer.y += (dy / dist) * step;
        farmer.isMoving = true;
        farmer.walkCycle += dt;

        // Walking back and forth drains stamina (less with Tractor or Lemonade Refreshed!)
        const tractorDrainMult =
          tractorLevelRef.current === 3 ? 0.65 : tractorLevelRef.current === 2 ? 0.8 : 1;
        const refreshDrainMult = (farmer.refreshedTimer ?? 0) > 0 ? 0.65 : 1;
        farmer.stamina = Math.max(
          0,
          (farmer.stamina ?? MAX_STAMINA) - 2.0 * tractorDrainMult * refreshDrainMult * dt,
        );
        if (farmer.stamina <= 0) {
          farmer.exhaustedTimer = EXHAUSTED_REST_SECONDS;
          queueRef.current = [];
          farmer.targetX = farmer.x;
          farmer.targetY = farmer.y;
          farmer.isMoving = false;
          sound.playExhausted();
          addFloatingText(farmer.x, farmer.y, '😮‍💨 Out of breath! Quick breather…', '#fde68a');
        }

        const isoDx = dx - dy;
        const isoDy = dx + dy;
        if (isoDx >= 0 && isoDy >= 0) farmer.facing = 'se';
        else if (isoDx < 0 && isoDy >= 0) farmer.facing = 'sw';
        else if (isoDx >= 0 && isoDy < 0) farmer.facing = 'ne';
        else farmer.facing = 'nw';

        stepSoundTimer -= dt;
        if (stepSoundTimer <= 0) {
          sound.playStep();
          stepSoundTimer = 0.36;
        }
      } else {
        farmer.x = farmer.targetX;
        farmer.y = farmer.targetY;
        farmer.isMoving = false;
        if (pendingRefillRef.current) {
          pendingRefillRef.current = false;
          waterBucketRef.current = MAX_WATER_BUCKET;
          setWaterBucket(MAX_WATER_BUCKET);
          farmer.actionAnim = 0.4;
          sound.playWater();
          spawnBurst(farmer.x, farmer.y, '#38bdf8', 16);
          addFloatingText(
            farmer.x,
            farmer.y,
            `🪣 Bucket Refilled (${MAX_WATER_BUCKET}/${MAX_WATER_BUCKET})!`,
            '#7dd3fc',
          );
          persistSave();
        } else if (pendingMarketTabRef.current) {
          const openTab = pendingMarketTabRef.current;
          pendingMarketTabRef.current = null;
          setMarketTab(openTab);
        } else if (queueRef.current.length > 0) {
          const done = queueRef.current.shift()!;
          performTileAction(done);
        } else if ((farmer.stamina ?? MAX_STAMINA) < MAX_STAMINA) {
          // Standing still very slowly recovers stamina up to 80% (+0.6%/s); sitting by a Country Bench recovers to 100% (+2.0%/s)!
          const sittingAtBench = structures.some(
            (s) => s.type === 'bench' && Math.hypot(s.x - farmer.x, s.y - farmer.y) <= 1.8,
          );
          if (sittingAtBench) {
            farmer.stamina = Math.min(MAX_STAMINA, (farmer.stamina ?? MAX_STAMINA) + 2.0 * dt);
          } else if ((farmer.stamina ?? MAX_STAMINA) < 80) {
            farmer.stamina = Math.min(80, (farmer.stamina ?? MAX_STAMINA) + 0.6 * dt);
          }
        }
      }

      // 4b. Hired Specialist Farm Hands AI (cozy realistic pace + occasional breather breaks!)
      for (const hand of farmHandsRef.current) {
        if (hand.actionAnim > 0) hand.actionAnim = Math.max(0, hand.actionAnim - dt);
        if (hand.speechTimer > 0) hand.speechTimer = Math.max(0, hand.speechTimer - dt);

        if (hand.breakTimer > 0) {
          hand.isMoving = false;
          hand.breakTimer = Math.max(0, hand.breakTimer - dt);
          if (hand.breakTimer <= 0) {
            hand.speechText = 'Back to work! 💪';
            hand.speechTimer = 2.2;
          }
          continue;
        }

        const hdx = hand.targetX - hand.x;
        const hdy = hand.targetY - hand.y;
        const hdist = Math.hypot(hdx, hdy);

        if (hdist > 0.1) {
          const hStep = Math.min(hdist, 2.15 * dt);
          hand.x += (hdx / hdist) * hStep;
          hand.y += (hdy / hdist) * hStep;
          hand.isMoving = true;
          hand.walkCycle += dt;
          const isoDx = hdx - hdy;
          const isoDy = hdx + hdy;
          if (isoDx >= 0 && isoDy >= 0) hand.facing = 'se';
          else if (isoDx < 0 && isoDy >= 0) hand.facing = 'sw';
          else if (isoDx >= 0 && isoDy < 0) hand.facing = 'ne';
          else hand.facing = 'nw';
          continue;
        }

        hand.x = hand.targetX;
        hand.y = hand.targetY;
        hand.isMoving = false;

        // Arrived at a job target — perform the specialist chore!
        if (hand.targetTile || hand.targetAnimalUid != null) {
          let didChore = false;
          if (hand.role === 'waterer' && hand.targetTile) {
            const tile = grid[hand.targetTile.y]?.[hand.targetTile.x];
            if (tile?.crop && tile.crop.progress < 1 && !tile.crop.watered && !isCropWithered(tile.crop)) {
              tile.crop.watered = true;
              hand.actionAnim = 0.4;
              spawnBurst(tile.x, tile.y, '#38bdf8', 8);
              addFloatingText(tile.x, tile.y, '💧 Pip watered!', '#bae6fd');
              didChore = true;
            }
          } else if (hand.role === 'orchard' && hand.targetTile) {
            const tile = grid[hand.targetTile.y]?.[hand.targetTile.x];
            if (tile?.tree && tile.tree.progress >= 1) {
              const tDef = TREE_MAP[tile.tree.treeId];
              tile.tree.progress = 0;
              const nextGoods = {
                ...goodsRef.current,
                [tDef.productId]: (goodsRef.current[tDef.productId] || 0) + 1,
              };
              goodsRef.current = nextGoods;
              setGoods(nextGoods);
              xpRef.current += tDef.xp;
              setXp(xpRef.current);
              totalHarvestedRef.current += 1;
              hand.actionAnim = 0.45;
              spawnBurst(tile.x, tile.y, '#facc15', 10);
              addFloatingText(tile.x, tile.y, `🍎 Rosie picked ${tDef.productEmoji}!`, '#bbf7d0');
              recordMastery(tDef.productId, 1, tile.x, tile.y);
              didChore = true;
            }
          } else if (hand.role === 'livestock' && hand.targetAnimalUid != null) {
            const animal = animalsRef.current.find((a) => a.uid === hand.targetAnimalUid);
            if (animal && animal.type !== 'dog' && animal.progress >= 1) {
              const aDef = ANIMAL_MAP[animal.type];
              animal.progress = 0;
              const nextGoods = {
                ...goodsRef.current,
                [aDef.productId]: (goodsRef.current[aDef.productId] || 0) + 1,
              };
              goodsRef.current = nextGoods;
              setGoods(nextGoods);
              xpRef.current += aDef.xp;
              setXp(xpRef.current);
              totalHarvestedRef.current += 1;
              hand.actionAnim = 0.45;
              spawnBurst(animal.x, animal.y, '#facc15', 10);
              addFloatingText(animal.x, animal.y, `🥛 Otis got ${aDef.productEmoji}!`, '#fde047');
              recordMastery(aDef.productId, 1, animal.x, animal.y);
              didChore = true;
            }
          } else if (hand.role === 'harvester' && hand.targetTile) {
            const tile = grid[hand.targetTile.y]?.[hand.targetTile.x];
            if (tile?.crop && tile.crop.progress >= 1 && !isCropWithered(tile.crop)) {
              const cropDef = CROP_MAP[tile.crop.cropId];
              const isGolden = Boolean(tile.crop.golden);
              const bonusDouble = !isGolden && tile.fertility === 'rich' && Math.random() < 0.25;
              const yieldQty = isGolden ? 5 : bonusDouble ? 2 : 1;
              tile.crop = null;
              const nextHarvest = {
                ...harvestRef.current,
                [cropDef.id]: (harvestRef.current[cropDef.id] || 0) + yieldQty,
              };
              harvestRef.current = nextHarvest;
              setHarvest(nextHarvest);
              xpRef.current += cropDef.xp * yieldQty;
              setXp(xpRef.current);
              totalHarvestedRef.current += yieldQty;
              if (isGolden) bumpStat('goldenHarvests');
              hand.actionAnim = 0.45;
              spawnBurst(tile.x, tile.y, '#facc15', isGolden ? 20 : 10);
              addFloatingText(
                tile.x,
                tile.y,
                isGolden ? `🛸✨ Hank harvested 5× ${cropDef.emoji}!` : `🌾 Hank +${yieldQty} ${cropDef.emoji}`,
                '#fde047',
              );
              recordMastery(cropDef.id, yieldQty, tile.x, tile.y);
              didChore = true;
            }
          }

          hand.targetTile = null;
          hand.targetAnimalUid = null;
          if (didChore) {
            hand.choresDone += 1;
            if (hand.choresDone >= 8) {
              hand.choresDone = 0;
              hand.breakTimer = 8;
              hand.speechText = Math.random() < 0.5 ? '☕ Coffee break!' : '🍋 Quick sip!';
              hand.speechTimer = 4.0;
            }
            persistSave();
          }
          continue;
        }

        // Idle scan for next specialist job
        hand.scanTimer -= dt;
        if (hand.scanTimer > 0) continue;
        hand.scanTimer = 0.85;

        if (hand.role === 'waterer') {
          let best: { x: number; y: number; dist: number } | null = null;
          for (let yy = 0; yy < worldSize; yy++) {
            for (let xx = 0; xx < worldSize; xx++) {
              const c = grid[yy][xx].crop;
              if (c && c.progress < 1 && !c.watered && !isCropWithered(c)) {
                const d = Math.hypot(xx - hand.x, yy - hand.y);
                if (!best || d < best.dist) best = { x: xx, y: yy, dist: d };
              }
            }
          }
          if (best) {
            hand.targetTile = { x: best.x, y: best.y };
            hand.targetX = best.x;
            hand.targetY = best.y;
          }
        } else if (hand.role === 'orchard') {
          let best: { x: number; y: number; dist: number } | null = null;
          for (let yy = 0; yy < worldSize; yy++) {
            for (let xx = 0; xx < worldSize; xx++) {
              const tr = grid[yy][xx].tree;
              if (tr && tr.progress >= 1) {
                const d = Math.hypot(xx - hand.x, yy - hand.y);
                if (!best || d < best.dist) best = { x: xx, y: yy, dist: d };
              }
            }
          }
          if (best) {
            hand.targetTile = { x: best.x, y: best.y };
            hand.targetX = best.x;
            hand.targetY = best.y;
          }
        } else if (hand.role === 'livestock') {
          let best: { uid: number; x: number; y: number; dist: number } | null = null;
          for (const a of animalsRef.current) {
            if (a.type === 'dog' || a.progress < 1) continue;
            const d = Math.hypot(a.x - hand.x, a.y - hand.y);
            if (!best || d < best.dist) best = { uid: a.uid, x: a.x, y: a.y, dist: d };
          }
          if (best) {
            hand.targetAnimalUid = best.uid;
            hand.targetX = best.x;
            hand.targetY = best.y;
          }
        } else if (hand.role === 'harvester') {
          // Prioritize wilting crops first so nothing spoils!
          let best: { x: number; y: number; score: number } | null = null;
          for (let yy = 0; yy < worldSize; yy++) {
            for (let xx = 0; xx < worldSize; xx++) {
              const c = grid[yy][xx].crop;
              if (c && c.progress >= 1 && !isCropWithered(c)) {
                const def = CROP_MAP[c.cropId];
                const witherRatio = (c.ripeElapsed ?? 0) / def.witherSeconds;
                const d = Math.hypot(xx - hand.x, yy - hand.y);
                const score = (witherRatio >= 0.5 ? -1000 : 0) + d - witherRatio * 20;
                if (!best || score < best.score) best = { x: xx, y: yy, score };
              }
            }
          }
          if (best) {
            hand.targetTile = { x: best.x, y: best.y };
            hand.targetX = best.x;
            hand.targetY = best.y;
          }
        }
      }

      // 5. Update particles & floating texts
      for (let i = particlesRef.current.length - 1; i >= 0; i--) {
        const p = particlesRef.current[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 90 * dt;
        p.life -= dt;
        if (p.life <= 0) particlesRef.current.splice(i, 1);
      }

      for (let i = floatingTextsRef.current.length - 1; i >= 0; i--) {
        const ft = floatingTextsRef.current[i];
        ft.life -= dt;
        if (ft.life <= 0) floatingTextsRef.current.splice(i, 1);
      }

      // 6. Render isometric world
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const dpr = window.devicePixelRatio || 1;
          const rect = canvas.getBoundingClientRect();
          const w = Math.max(1, Math.floor(rect.width));
          const h = Math.max(1, Math.floor(rect.height));
          if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
            canvas.width = Math.floor(w * dpr);
            canvas.height = Math.floor(h * dpr);
          }
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

          // Build placement ghost preview
          let buildPreview: BuildPreview | null = null;
          if (activeToolRef.current === 'build' && hoveredTileRef.current) {
            const stType = selectedStructureRef.current;
            const stDef = STRUCTURE_MAP[stType];
            const hx = hoveredTileRef.current.x;
            const hy = hoveredTileRef.current.y;
            const existingOnHover = tileHasStructure(structuresRef.current, hx, hy);
            const validSwap = stType === 'gate' && existingOnHover?.type === 'fence';
            buildPreview = {
              type: stType,
              x: hx,
              y: hy,
              width: stDef.width,
              height: stDef.height,
              valid:
                validSwap ||
                canPlaceStructureAt(gridRef.current, structuresRef.current, stType, hx, hy),
            };
          }

          const farmingBrush =
            activeToolRef.current === 'smart' ||
            activeToolRef.current === 'plow' ||
            activeToolRef.current === 'plant' ||
            activeToolRef.current === 'water' ||
            activeToolRef.current === 'harvest'
              ? brushSizeRef.current
              : 1;

          renderFarmWorld({
            ctx,
            width: w,
            height: h,
            camera: cameraRef.current,
            grid: gridRef.current,
            animals: animalsRef.current,
            birds: birdsRef.current,
            gophers: gophersRef.current,
            ufo: ufoRef.current,
            mudCloudActive,
            structures: structuresRef.current,
            buildPreview,
            farmerConfig: farmerConfigRef.current,
            farmer: farmerRef.current,
            farmHands: farmHandsRef.current,
            hoveredTile: hoveredTileRef.current,
            brushSize: farmingBrush,
            queue: queueRef.current,
            floatingTexts: floatingTextsRef.current,
            particles: particlesRef.current,
            season: weatherStateRef.current.season,
            weather: weatherStateRef.current.current,
            dayPhase: dayPhaseRef.current,
            time: now * 0.001,
          });
        }
      }

      // 7. Refresh hover tooltip & open crafting modal progress live
      tooltipThrottle += dt;
      if (tooltipThrottle >= 0.25) {
        tooltipThrottle = 0;
        setStamina(Math.round(farmerRef.current.stamina ?? MAX_STAMINA));
        setExhaustedSec(Math.ceil(farmerRef.current.exhaustedTimer ?? 0));
        setRefreshedSec(Math.ceil(farmerRef.current.refreshedTimer ?? 0));
        const dp = dayPhaseRef.current;
        setDayTimeLabel(dp >= 0.72 && dp < 0.94 ? 'dusk' : dp >= 0.54 ? 'golden' : 'day');
        setCraftingTick((t) => (structuresRef.current.some((s) => s.crafting) ? t + 1 : t));
        const aUid = hoveredAnimalUidRef.current;
        if (aUid !== null) {
          const a = animalsRef.current.find((x) => x.uid === aUid);
          if (a) {
            setTooltip((prev) =>
              prev && prev.kind === 'animal' ? { ...prev, progress: a.progress } : prev,
            );
          }
        } else {
          const h = hoveredTileRef.current;
          if (h) {
            const tile = gridRef.current[h.y]?.[h.x];
            if (tile?.crop) {
              const c = tile.crop;
              setTooltip((prev) =>
                prev && prev.kind === 'crop'
                  ? {
                      ...prev,
                      cropId: c.cropId,
                      progress: c.progress,
                      ripeElapsed: c.ripeElapsed ?? 0,
                      withered: isCropWithered(c),
                      watered: c.watered,
                      fertility: tile.fertility || 'normal',
                      protectedByScarecrow: isProtectedByScarecrow(structuresRef.current, h.x, h.y),
                    }
                  : prev,
              );
            } else if (tile?.tree) {
              const tr = tile.tree;
              setTooltip((prev) =>
                prev && prev.kind === 'tree' ? { ...prev, progress: tr.progress } : prev,
              );
            } else {
              setTooltip((prev) => (prev ? null : prev));
            }
          }
        }
      }

      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [clampCamera, performTileAction]);

  // Mouse interaction refs (drag to pan vs click to move/farm)
  const dragRef = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    camStartX: number;
    camStartY: number;
    moved: boolean;
  }>({ active: false, startX: 0, startY: 0, camStartX: 0, camStartY: 0, moved: false });

  const findAnimalNearGrid = (gx: number, gy: number): AnimalEntity | null => {
    let best: AnimalEntity | null = null;
    let bestDist = 0.85;
    for (const a of animalsRef.current) {
      if (a.inCoop) continue;
      const d = Math.hypot(a.x - gx, a.y - gy);
      if (d < bestDist) {
        best = a;
        bestDist = d;
      }
    }
    return best;
  };

  // Drag-to-Farm sweep ref (hold left mouse button to plow/plant/water/harvest whole rows!)
  const farmDragRef = useRef<{
    active: boolean;
    dragged: boolean;
    startGx: number;
    startGy: number;
    visited: Set<string>;
  }>({ active: false, dragged: false, startGx: -1, startGy: -1, visited: new Set() });

  const enqueueBrushTiles = useCallback((gx: number, gy: number) => {
    if ((farmerRef.current.exhaustedTimer ?? 0) > 0) return;
    pendingMarketTabRef.current = null;
    pendingRefillRef.current = false;
    const tool = activeToolRef.current;
    const isFarmingTool =
      tool === 'smart' || tool === 'plow' || tool === 'plant' || tool === 'water' || tool === 'harvest';
    const bSize = isFarmingTool ? brushSizeRef.current : 1;
    const startOff = bSize === 3 ? -1 : 0;
    const endOff = bSize === 3 ? 1 : bSize - 1;

    for (let dy = startOff; dy <= endOff; dy++) {
      for (let dx = startOff; dx <= endOff; dx++) {
        const tx = gx + dx;
        const ty = gy + dy;
        if (tx < 0 || ty < 0 || tx >= worldSize || ty >= worldSize) continue;
        const tile = gridRef.current[ty][tx];
        if (
          tile.kind === 'water' ||
          tile.kind === 'barn' ||
          tile.kind === 'market' ||
          tile.decor === 'tree'
        ) {
          continue;
        }
        const alreadyQueued = queueRef.current.some((q) => q.x === tx && q.y === ty);
        if (!alreadyQueued) {
          queueRef.current.push({
            x: tx,
            y: ty,
            tool,
            seedId: selectedSeedRef.current,
            treeId: selectedTreeRef.current,
          });
        }
      }
    }
  }, []);

  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const isPanButton = e.button === 2 || e.button === 1 || (e.button === 0 && activeTool === 'pan');
    if (isPanButton) {
      dragRef.current = {
        active: true,
        startX: e.clientX,
        startY: e.clientY,
        camStartX: cameraRef.current.x,
        camStartY: cameraRef.current.y,
        moved: false,
      };
      return;
    }

    if (
      e.button === 0 &&
      (activeTool === 'smart' ||
        activeTool === 'plow' ||
        activeTool === 'plant' ||
        activeTool === 'water' ||
        activeTool === 'harvest')
    ) {
      const canvas = canvasRef.current;
      if (canvas) {
        const rect = canvas.getBoundingClientRect();
        const g = screenToGrid(
          e.clientX - rect.left,
          e.clientY - rect.top,
          cameraRef.current,
          rect.width,
          rect.height,
        );
        farmDragRef.current = {
          active: true,
          dragged: false,
          startGx: Math.round(g.x),
          startGy: Math.round(g.y),
          visited: new Set(),
        };
      }
    }
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();

    if (dragRef.current.active) {
      const dx = e.clientX - dragRef.current.startX;
      const dy = e.clientY - dragRef.current.startY;
      if (Math.hypot(dx, dy) > 4) dragRef.current.moved = true;
      cameraRef.current.x = dragRef.current.camStartX - dx / cameraRef.current.zoom;
      cameraRef.current.y = dragRef.current.camStartY - dy / cameraRef.current.zoom;
      clampCamera(cameraRef.current);
      return;
    }

    const sx = e.clientX - rect.left;
    const sy = e.clientY - rect.top;
    const g = screenToGrid(sx, sy, cameraRef.current, rect.width, rect.height);
    const gx = Math.round(g.x);
    const gy = Math.round(g.y);

    // Click-and-drag row farming sweep!
    if (farmDragRef.current.active && gx >= 0 && gy >= 0 && gx < worldSize && gy < worldSize) {
      if (gx !== farmDragRef.current.startGx || gy !== farmDragRef.current.startGy) {
        if (!farmDragRef.current.dragged) {
          farmDragRef.current.dragged = true;
          const startKey = `${farmDragRef.current.startGx},${farmDragRef.current.startGy}`;
          farmDragRef.current.visited.add(startKey);
          enqueueBrushTiles(farmDragRef.current.startGx, farmDragRef.current.startGy);
        }
        const key = `${gx},${gy}`;
        if (!farmDragRef.current.visited.has(key)) {
          farmDragRef.current.visited.add(key);
          enqueueBrushTiles(gx, gy);
        }
      }
    }

    // Check hovered animal first
    const hoveredAnimal = findAnimalNearGrid(g.x, g.y);
    if (hoveredAnimal) {
      hoveredAnimalUidRef.current = hoveredAnimal.uid;
      hoveredTileRef.current = { x: Math.round(hoveredAnimal.x), y: Math.round(hoveredAnimal.y) };
      setTooltip({
        kind: 'animal',
        screenX: Math.min(rect.width - 195, e.clientX + 16),
        screenY: Math.max(76, e.clientY - 12),
        animalUid: hoveredAnimal.uid,
        animalType: hoveredAnimal.type,
        progress: hoveredAnimal.progress,
      });
      return;
    }
    hoveredAnimalUidRef.current = null;

    if (gx >= 0 && gy >= 0 && gx < worldSize && gy < worldSize) {
      hoveredTileRef.current = { x: gx, y: gy };
      const tile = gridRef.current[gy][gx];
      if (tile.crop) {
        setTooltip({
          kind: 'crop',
          screenX: Math.min(rect.width - 195, e.clientX + 16),
          screenY: Math.max(76, e.clientY - 12),
          cropId: tile.crop.cropId,
          progress: tile.crop.progress,
          ripeElapsed: tile.crop.ripeElapsed ?? 0,
          withered: isCropWithered(tile.crop),
          watered: tile.crop.watered,
          fertility: tile.fertility || 'normal',
          protectedByScarecrow: isProtectedByScarecrow(structuresRef.current, gx, gy),
        });
      } else if (tile.tree) {
        setTooltip({
          kind: 'tree',
          screenX: Math.min(rect.width - 195, e.clientX + 16),
          screenY: Math.max(76, e.clientY - 12),
          treeId: tile.tree.treeId,
          progress: tile.tree.progress,
        });
      } else {
        setTooltip(null);
      }
    } else {
      hoveredTileRef.current = null;
      setTooltip(null);
    }
  };

  const handleMouseUp = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (dragRef.current.active) {
      dragRef.current.active = false;
      return;
    }
    if (farmDragRef.current.active) {
      const wasDragged = farmDragRef.current.dragged;
      farmDragRef.current.active = false;
      farmDragRef.current.dragged = false;
      if (wasDragged) return;
    }
    if (e.button !== 0 || activeTool === 'pan') return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const g = screenToGrid(
      e.clientX - rect.left,
      e.clientY - rect.top,
      cameraRef.current,
      rect.width,
      rect.height,
    );

    const gx = Math.round(g.x);
    const gy = Math.round(g.y);

    // 0. Clicking a Pesky Crow immediately shoos it away!
    const clickedBird = birdsRef.current.find(
      (b) => b.state !== 'fleeing' && Math.hypot(b.x - g.x, b.y - g.y) < 1.0,
    );
    if (clickedBird) {
      clickedBird.state = 'fleeing';
      clickedBird.targetX = clickedBird.x < worldSize / 2 ? -4 : worldSize + 4;
      clickedBird.targetY = -4;
      xpRef.current += 3;
      setXp(xpRef.current);
      sound.playShoo();
      spawnBurst(clickedBird.x, clickedBird.y, '#1f2937', 10);
      addFloatingText(clickedBird.x, clickedBird.y, '🪶 Shooed crow! +3 XP', '#fef08a');
      bumpStat('crowsShooed');
      setActiveBirdCount(birdsRef.current.filter((b) => b.state !== 'fleeing').length);
      return;
    }

    // 0b. Clicking a Sneaky PvP Gopher bonks it away!
    const clickedGopherIdx = gophersRef.current.findIndex(
      (gp) => Math.hypot(gp.x - g.x, gp.y - g.y) < 1.0,
    );
    if (clickedGopherIdx >= 0) {
      const gp = gophersRef.current[clickedGopherIdx];
      gophersRef.current.splice(clickedGopherIdx, 1);
      xpRef.current += 5;
      setXp(xpRef.current);
      sound.playBonk();
      spawnBurst(gp.x, gp.y, '#7c4d29', 14);
      addFloatingText(gp.x, gp.y, '🔨 Bonked Gopher! +5 XP', '#fde047');
      return;
    }

    // 1. Handle Build mode (place Coop, Pasture, Fence, Gate, Sprinkler, Scarecrow — or pick up 1x1 gear)
    if (activeToolRef.current === 'build') {
      if (gx < 0 || gy < 0 || gx >= worldSize || gy >= worldSize) return;
      const stType = selectedStructureRef.current;
      const existing = tileHasStructure(structuresRef.current, gx, gy);

      // Click an existing 1x1 structure with the matching Build tool to pick it back up into your bag
      if (
        (stType === 'fence' ||
          stType === 'gate' ||
          stType === 'sprinkler' ||
          stType === 'scarecrow' ||
          stType === 'cobble_path' ||
          stType === 'flowerbed' ||
          stType === 'bench' ||
          stType === 'lantern') &&
        existing?.type === stType
      ) {
        structuresRef.current = structuresRef.current.filter((s) => s.uid !== existing.uid);
        const nextBag = {
          ...structuresBagRef.current,
          [stType]: (structuresBagRef.current[stType] || 0) + 1,
        };
        structuresBagRef.current = nextBag;
        setStructuresBag(nextBag);
        sound.playPlow();
        addFloatingText(
          gx,
          gy,
          `${STRUCTURE_MAP[stType].emoji} ${STRUCTURE_MAP[stType].name} picked up`,
          '#fde68a',
        );
        persistSave();
        return;
      }

      // Bonus: placing a Gate directly onto an existing Wooden Fence swaps the fence into your bag and installs the Gate!
      if (stType === 'gate' && existing?.type === 'fence') {
        const ownedGates = structuresBagRef.current.gate || 0;
        if (ownedGates <= 0) {
          sound.playError();
          addFloatingText(gx, gy, 'Buy Gates in Coops & Pens!', '#fca5a5');
          return;
        }
        structuresRef.current = structuresRef.current.map((s) =>
          s.uid === existing.uid ? { ...s, type: 'gate', open: false } : s,
        );
        const nextBag = {
          ...structuresBagRef.current,
          gate: ownedGates - 1,
          fence: (structuresBagRef.current.fence || 0) + 1,
        };
        structuresBagRef.current = nextBag;
        setStructuresBag(nextBag);
        sound.playPlant();
        spawnBurst(gx, gy, '#facc15', 12);
        addFloatingText(gx, gy, '🚪 Installed Gate (fence returned)', '#bbf7d0');
        persistSave();
        return;
      }

      const owned = structuresBagRef.current[stType] || 0;
      if (owned <= 0) {
        sound.playError();
        addFloatingText(gx, gy, 'Buy in Coops & Pens!', '#fca5a5');
        return;
      }
      if (!canPlaceStructureAt(gridRef.current, structuresRef.current, stType, gx, gy)) {
        sound.playError();
        addFloatingText(gx, gy, 'Need open grass space!', '#fca5a5');
        return;
      }

      const newSt: PlacedStructure = {
        uid: nextStructureUidRef.current++,
        type: stType,
        x: gx,
        y: gy,
      };
      structuresRef.current = [...structuresRef.current, newSt];
      const nextBag = { ...structuresBagRef.current, [stType]: owned - 1 };
      structuresBagRef.current = nextBag;
      setStructuresBag(nextBag);
      sound.playPlant();
      spawnBurst(gx, gy, '#facc15', 14);
      addFloatingText(gx, gy, `Built ${STRUCTURE_MAP[stType].emoji} ${STRUCTURE_MAP[stType].name}!`, '#bbf7d0');
      persistSave();
      return;
    }

    // 2. Handle Herd mode (pick up an animal, then click a Coop, Pasture, or grass tile to place it)
    if (activeToolRef.current === 'herd') {
      const currentHerdUid = herdingAnimalUidRef.current;
      if (currentHerdUid === null) {
        const picked = findAnimalNearGrid(g.x, g.y);
        if (picked) {
          setHerdingAnimalUid(picked.uid);
          sound.playPlant();
          addFloatingText(picked.x, picked.y, `🐾 Selected ${ANIMAL_MAP[picked.type].name}`, '#fef08a');
        } else {
          sound.playError();
        }
        return;
      }

      // Drop selected animal at clicked Coop, Pasture, or grass tile
      if (gx < 0 || gy < 0 || gx >= worldSize || gy >= worldSize) return;
      const animal = animalsRef.current.find((a) => a.uid === currentHerdUid);
      if (!animal) {
        setHerdingAnimalUid(null);
        return;
      }

      const clickedSt = tileHasStructure(structuresRef.current, gx, gy);
      if (clickedSt?.type === 'pasture') {
        const destX = Math.max(clickedSt.x, Math.min(clickedSt.x + 3, gx));
        const destY = Math.max(clickedSt.y, Math.min(clickedSt.y + 3, gy));
        animal.x = destX;
        animal.y = destY;
        animal.targetX = destX;
        animal.targetY = destY;
        animal.homeStructureUid = clickedSt.uid;
        setHerdingAnimalUid(null);
        sound.playHarvest();
        spawnBurst(destX, destY, '#4ade80', 12);
        addFloatingText(destX, destY, '🐄 Moved to Pasture (+25%)!', '#bbf7d0');
        persistSave();
        return;
      }

      // Make clicking on or right next to a Chicken Coop assign a herded Chicken effortlessly
      const nearbyCoop =
        animal.type === 'chicken'
          ? clickedSt?.type === 'coop'
            ? clickedSt
            : structuresRef.current.find(
                (s) =>
                  s.type === 'coop' &&
                  gx >= s.x - 1 &&
                  gx <= s.x + 2 &&
                  gy >= s.y - 1 &&
                  gy <= s.y + 2,
              )
          : undefined;

      if (nearbyCoop && animal.type === 'chicken') {
        const destX = Math.min(worldSize - 1, nearbyCoop.x + 2);
        const destY = Math.min(worldSize - 1, nearbyCoop.y + 1);
        animal.x = destX;
        animal.y = destY;
        animal.targetX = destX;
        animal.targetY = destY;
        animal.homeStructureUid = nearbyCoop.uid;
        setHerdingAnimalUid(null);
        sound.playHarvest();
        spawnBurst(destX, destY, '#facc15', 12);
        addFloatingText(destX, destY, '🐔 Assigned to Coop (+35%)!', '#fef08a');
        persistSave();
        return;
      }

      if (isAnimalWalkable(gridRef.current, structuresRef.current, gx, gy)) {
        animal.x = gx;
        animal.y = gy;
        animal.targetX = gx;
        animal.targetY = gy;
        animal.homeStructureUid = undefined;
        setHerdingAnimalUid(null);
        sound.playPlant();
        spawnBurst(gx, gy, '#86efac', 10);
        addFloatingText(gx, gy, `🐾 Moved ${ANIMAL_MAP[animal.type].name}!`, '#bbf7d0');
        persistSave();
      } else {
        sound.playError();
        addFloatingText(gx, gy, 'Click open grass, Coop, or Pasture!', '#fca5a5');
      }
      return;
    }

    // 3. Check if user clicked a farm animal ready to collect
    const clickedAnimal = findAnimalNearGrid(g.x, g.y);
    if (clickedAnimal && (activeToolRef.current === 'smart' || activeToolRef.current === 'harvest')) {
      queueRef.current.push({
        x: Math.round(clickedAnimal.x),
        y: Math.round(clickedAnimal.y),
        tool: activeToolRef.current,
        animalUid: clickedAnimal.uid,
      });
      return;
    }

    if (gx < 0 || gy < 0 || gx >= worldSize || gy >= worldSize) return;

    // 4. Clicking a Wooden Gate toggles it Open / Closed!
    const clickedStructure = tileHasStructure(structuresRef.current, gx, gy);
    if (clickedStructure?.type === 'gate') {
      clickedStructure.open = !clickedStructure.open;
      sound.playPlow();
      addFloatingText(
        gx,
        gy,
        clickedStructure.open ? '🚪 Gate Opened' : '🚪 Gate Closed',
        clickedStructure.open ? '#bbf7d0' : '#fde68a',
      );
      persistSave();
      return;
    }

    // 4b. Clicking an Artisan Building collects finished goods immediately or opens CraftingModal!
    if (
      clickedStructure &&
      (clickedStructure.type === 'creamery' ||
        clickedStructure.type === 'bakery' ||
        clickedStructure.type === 'press' ||
        clickedStructure.type === 'loom')
    ) {
      if (clickedStructure.crafting && clickedStructure.crafting.progress >= 1) {
        handleCollectCraft(clickedStructure.uid);
      } else {
        setActiveCraftingUid(clickedStructure.uid);
      }
      return;
    }

    // 4c. Clicking a Chicken Coop collects all ready eggs from nearby chickens!
    if (
      clickedStructure?.type === 'coop' &&
      (activeToolRef.current === 'smart' || activeToolRef.current === 'harvest')
    ) {
      queueRef.current.push({
        x: Math.min(worldSize - 1, clickedStructure.x + 2),
        y: Math.min(worldSize - 1, clickedStructure.y + 1),
        tool: activeToolRef.current,
        coopUid: clickedStructure.uid,
      });
      return;
    }

    // 4d. Clicking a Stone Water Well walks the farmer over to refill their Watering Bucket!
    if (clickedStructure?.type === 'well') {
      requestWaterRefill(clickedStructure.x, clickedStructure.y, 'Water Well');
      return;
    }

    const tile = gridRef.current[gy][gx];
    if (tile.kind === 'barn') {
      requestOpenMarket('sell');
      return;
    }
    if (tile.kind === 'market') {
      requestOpenMarket('buy');
      return;
    }
    if (tile.kind === 'water') {
      requestWaterRefill(gx, gy, 'Pond');
      return;
    }
    if (tile.decor === 'tree') {
      sound.playError();
      return;
    }

    enqueueBrushTiles(gx, gy);
  };

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    const delta = e.deltaY < 0 ? 0.1 : -0.1;
    cameraRef.current.zoom += delta;
    clampCamera(cameraRef.current);
  };

  const handleToggleMute = () => {
    sound.muted = !sound.muted;
    setMuted(sound.muted);
  };

  const handleToggleMusic = () => {
    setMusicMuted(music.toggleMute());
  };

  // Tooltip calculations
  const renderTooltip = () => {
    if (!tooltip) return null;

    if (tooltip.kind === 'animal') {
      const def = ANIMAL_MAP[tooltip.animalType];
      const rem = Math.max(0, Math.ceil((1 - tooltip.progress) * def.produceSeconds));
      return (
        <div
          className="plot-tooltip"
          style={{ left: tooltip.screenX, top: tooltip.screenY, borderColor: '#fde047' }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <strong>
              {def.emoji} {def.name}
            </strong>
            <span style={{ color: '#fde047', fontWeight: 800 }}>
              {Math.round(tooltip.progress * 100)}%
            </span>
          </div>
          <div className="progress-track">
            <div
              className="progress-fill"
              style={{ width: `${Math.min(100, Math.round(tooltip.progress * 100))}%` }}
            />
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: '#fef3c7' }}>
            <span>
              {def.productEmoji} {def.productName}
            </span>
            <span>{tooltip.progress >= 1 ? 'Click to Collect!' : `${rem}s left`}</span>
          </div>
        </div>
      );
    }

    if (tooltip.kind === 'tree') {
      const def = TREE_MAP[tooltip.treeId];
      const rem = Math.max(0, Math.ceil((1 - tooltip.progress) * def.growSeconds));
      return (
        <div
          className="plot-tooltip"
          style={{ left: tooltip.screenX, top: tooltip.screenY, borderColor: '#4ade80' }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <strong>
              {def.emoji} {def.name}
            </strong>
            <span style={{ color: '#fde047', fontWeight: 800 }}>
              {Math.round(tooltip.progress * 100)}%
            </span>
          </div>
          <div className="progress-track">
            <div
              className="progress-fill"
              style={{ width: `${Math.min(100, Math.round(tooltip.progress * 100))}%` }}
            />
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: '#fef3c7' }}>
            <span>{tooltip.progress >= 1 ? 'Fruit Ready!' : 'Regrowing Fruit'}</span>
            <span>{tooltip.progress >= 1 ? 'Click to Harvest!' : `${rem}s left`}</span>
          </div>
          <div style={{ fontSize: 10, color: '#86efac', marginTop: 3 }}>
            🌳 Permanent Orchard Tree · Never withers
          </div>
        </div>
      );
    }

    const tooltipCrop = CROP_MAP[tooltip.cropId];
    const remainingSec = Math.max(
      0,
      Math.ceil(
        ((1 - tooltip.progress) * tooltipCrop.growSeconds) /
          (tooltip.watered ? WATER_SPEED_MULTIPLIER : 1),
      ),
    );
    const witherRemainingSec =
      tooltip.progress >= 1 && !tooltip.withered
        ? getWitherRemainingSeconds({
            cropId: tooltip.cropId,
            progress: tooltip.progress,
            ripeElapsed: tooltip.ripeElapsed,
          })
        : 0;
    const wiltingSoon =
      tooltip.progress >= 1 &&
      !tooltip.withered &&
      tooltip.ripeElapsed / tooltipCrop.witherSeconds >= 0.65;

    return (
      <div
        className="plot-tooltip"
        style={{
          left: tooltip.screenX,
          top: tooltip.screenY,
          borderColor: tooltip.withered ? '#a89078' : wiltingSoon ? '#ef4444' : 'var(--gold)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <strong>
            {tooltip.withered ? '🥀' : tooltipCrop.emoji} {tooltipCrop.name}
          </strong>
          <span
            style={{
              color: tooltip.withered ? '#d6c4b0' : wiltingSoon ? '#fca5a5' : '#fde047',
              fontWeight: 800,
            }}
          >
            {tooltip.withered ? 'Withered' : `${Math.round(tooltip.progress * 100)}%`}
          </span>
        </div>
        <div className="progress-track">
          <div
            className="progress-fill"
            style={{
              width: `${tooltip.withered ? 100 : Math.min(100, Math.round(tooltip.progress * 100))}%`,
              background: tooltip.withered
                ? '#78716c'
                : wiltingSoon
                  ? 'linear-gradient(90deg, #f97316, #ef4444)'
                  : undefined,
            }}
          />
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: '#fef3c7' }}>
          <span>{getStageLabel(tooltip.progress, tooltip.withered)}</span>
          <span>
            {tooltip.withered
              ? 'Click to clear'
              : tooltip.progress >= 1
                ? 'Click to Harvest!'
                : `${formatDuration(remainingSec)} left`}
          </span>
        </div>
        {tooltip.withered && (
          <div style={{ fontSize: 10, color: '#d6c4b0', marginTop: 3 }}>
            Left unharvested too long — clear to replant
          </div>
        )}
        {!tooltip.withered && tooltip.progress >= 1 && (
          <div
            style={{
              fontSize: 10,
              color: tooltip.protectedByScarecrow ? '#86efac' : wiltingSoon ? '#fca5a5' : '#fde68a',
              marginTop: 3,
              fontWeight: 700,
            }}
          >
            {tooltip.protectedByScarecrow
              ? '🛡️ Protected by Scarecrow (no withering!)'
              : `${wiltingSoon ? '⚠️ Wilting soon! ' : '⏳ '}Withers in ${formatDuration(witherRemainingSec)}`}
          </div>
        )}
        {tooltip.watered && tooltip.progress < 1 && (
          <div style={{ fontSize: 10, color: '#7dd3fc', marginTop: 3 }}>
            💧 Watered (1.65× growth speed)
          </div>
        )}
        <div
          style={{
            fontSize: 10,
            color:
              tooltip.fertility === 'rich'
                ? '#fde047'
                : tooltip.fertility === 'tired'
                  ? '#fdba74'
                  : '#d6d3d1',
            marginTop: 3,
          }}
        >
          {tooltip.fertility === 'rich'
            ? '✨ Rich Soil (+30% speed · 25% 2× harvest)'
            : tooltip.fertility === 'tired'
              ? '🍂 Tired Soil (-20% — rotate crop next!)'
              : '🌱 Normal Soil (rotate next crop for Rich!)'}
        </div>
      </div>
    );
  };

  const readyOrderCount = orders.filter((o) => canFulfillOrder(o, harvest, goods)).length;

  const herdingAnimal =
    herdingAnimalUid !== null
      ? animalsRef.current.find((a) => a.uid === herdingAnimalUid) || null
      : null;
  const herdingAnimalLabel = herdingAnimal
    ? `${ANIMAL_MAP[herdingAnimal.type].emoji} ${ANIMAL_MAP[herdingAnimal.type].name}`
    : null;

  return (
    <div className="game-shell">
      <canvas
        ref={canvasRef}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={() => {
          dragRef.current.active = false;
          farmDragRef.current.active = false;
          hoveredTileRef.current = null;
          hoveredAnimalUidRef.current = null;
          setTooltip(null);
        }}
        onWheel={handleWheel}
        onContextMenu={(e) => e.preventDefault()}
        style={{
          width: '100%',
          height: '100%',
          display: 'block',
          cursor: activeTool === 'pan' ? 'grab' : 'pointer',
        }}
      />

      <GameHud
        farmer={farmerConfig}
        coins={coins}
        xp={xp}
        stamina={stamina}
        exhaustedSec={exhaustedSec}
        refreshedSec={refreshedSec}
        lemonades={lemonades}
        waterBucket={waterBucket}
        seeds={seeds}
        harvest={harvest}
        treeSaplings={treeSaplings}
        structuresBag={structuresBag}
        goods={goods}
        activeTool={activeTool}
        selectedSeed={selectedSeed}
        selectedTree={selectedTree}
        selectedStructure={selectedStructure}
        tractorLevel={tractorLevel}
        brushSize={brushSize}
        marketBulletin={marketBulletin}
        weatherState={weatherState}
        dayTimeLabel={dayTimeLabel}
        herdingAnimalLabel={herdingAnimalLabel}
        readyOrderCount={readyOrderCount}
        activeBirdCount={activeBirdCount}
        activeSlotId={activeSlotId}
        autosaveEnabled={autosaveEnabled}
        saveStatusText={saveStatusText}
        muted={muted}
        musicMuted={musicMuted}
        onSelectTool={setActiveTool}
        onSelectSeed={setSelectedSeed}
        onSelectTree={setSelectedTree}
        onSelectStructure={setSelectedStructure}
        onCycleBrushSize={handleCycleBrushSize}
        onDrinkLemonade={handleDrinkLemonade}
        onOpenMarket={requestOpenMarket}
        onOpenOrders={() => setShowOrders(true)}
        onOpenRibbons={() => setShowRibbons(true)}
        onOpenStats={() => setShowStats(true)}
        onCycleDayLighting={handleCycleDayLighting}
        onOpenWeather={() => setShowWeather(true)}
        onOpenSaveSlots={() => {
          setInGameSyncStatus('Syncing…');
          void syncAllSlotsFromServer().then((res) => {
            setInGameSyncStatus(res.ok ? 'Synced ✓' : 'Offline (Local)');
            setSaveSlotsTick((v) => v + 1);
            onSlotsMutated();
          });
          setShowSaveSlots(true);
        }}
        onQuickSave={() => {
          saveToSlotNow(activeSlotId, true);
          sound.playCoin();
        }}
        onCustomizeFarmer={() => {
          if (!isPvp) {
            saveSlotState(activeSlotIdRef.current, buildCurrentSavePayload());
          }
          onCustomizeFarmer();
        }}
        onCenterFarmer={handleCenterFarmer}
        onZoom={handleZoom}
        onToggleMute={handleToggleMute}
        onToggleMusic={handleToggleMusic}
        onStartTutorial={() => {
          setTutorialStep(0);
          setTutorialPlanted(false);
          setTutorialWatered(false);
          handleCenterFarmer();
          setTutorialActive(true);
        }}
        onAbout={onAbout}
        onMainMenu={() => {
          if (!isPvp && !tutorialSandbox && autosaveEnabledRef.current) {
            saveSlotState(activeSlotIdRef.current, buildCurrentSavePayload());
          }
          onMainMenu();
        }}
      />

      <Minimap
        gridRef={gridRef}
        animalsRef={animalsRef}
        structuresRef={structuresRef}
        farmerRef={farmerRef}
        cameraRef={cameraRef}
        onJumpToGrid={handleJumpToGrid}
      />

      {pvpSession && pvpRoom && (
        <PvpHudBar
          room={pvpRoom}
          clientId={pvpSession.clientId}
          coins={coins}
          harvest={harvest}
          goods={goods}
          prankCooldownSec={prankCooldownSec}
          eventToast={pvpEventToast}
          onClaimGoldRush={handleClaimGoldRush}
          onSendPrank={handleSendPrank}
        />
      )}

      {pvpSession && pvpRoom && pvpRoom.status === 'finished' && (
        <PvpResultsModal
          room={pvpRoom}
          clientId={pvpSession.clientId}
          onExitToMenu={onMainMenu}
        />
      )}

      {renderTooltip()}

      {tutorialActive && !isPvp && (
        <TutorialOverlay
          stepIndex={tutorialStep}
          isSandbox={tutorialSandbox}
          hasPlanted={tutorialPlanted}
          hasWatered={tutorialWatered}
          getWorldScreenPos={getWorldScreenPos}
          getFarmerScreenPos={getFarmerScreenPos}
          onPrev={() => setTutorialStep((s) => Math.max(0, s - 1))}
          onNext={() => setTutorialStep((s) => Math.min(TUTORIAL_STEPS.length - 1, s + 1))}
          onFinish={handleFinishTutorial}
          onSkip={handleSkipTutorial}
        />
      )}

      {marketTab && (
        <MarketModal
          initialTab={marketTab}
          coins={coins}
          lemonades={lemonades}
          seeds={seeds}
          harvest={harvest}
          treeSaplings={treeSaplings}
          structuresBag={structuresBag}
          goods={goods}
          animalCounts={animalCounts}
          hiredFarmHands={hiredFarmHands}
          worldSize={worldSize}
          canExpandLand={!isPvp}
          siloBonusMult={getSiloCropMultiplier(structuresRef.current)}
          season={weatherState.season}
          tractorLevel={tractorLevel}
          masteryCounts={masteryCounts}
          marketBulletin={marketBulletin}
          onBuySeed={handleBuySeed}
          onBuyLemonade={handleBuyLemonade}
          onBuyAnimal={handleBuyAnimal}
          onHireFarmHand={handleHireFarmHand}
          onBuyTree={handleBuyTree}
          onBuyStructure={handleBuyStructure}
          onBuyTractor={handleBuyTractor}
          onExpandLand={handleExpandLand}
          onSellHarvest={handleSellHarvest}
          onSellGood={handleSellGood}
          onSellAll={handleSellAll}
          onClose={() => setMarketTab(null)}
        />
      )}
      {showOrders && (
        <OrderBoardModal
          orders={orders}
          orderStreak={orderStreak}
          harvest={harvest}
          goods={goods}
          onDeliverOrder={handleDeliverOrder}
          onSkipOrder={handleSkipOrder}
          onClose={() => setShowOrders(false)}
        />
      )}

      {showRibbons && (
        <RibbonsModal masteryCounts={masteryCounts} onClose={() => setShowRibbons(false)} />
      )}

      {showStats && (
        <StatsModal
          farmName={farmerConfig.farmName}
          farmerName={farmerConfig.name}
          totalHarvested={totalHarvestedRef.current}
          totalEarned={totalEarnedRef.current}
          structureCount={structuresRef.current.length}
          animalCount={animalsRef.current.length}
          stats={stats}
          onClose={() => setShowStats(false)}
        />
      )}

      {showWeather && (
        <WeatherModal weatherState={weatherState} onClose={() => setShowWeather(false)} />
      )}

      {showSaveSlots && (
        <SaveSlotsModal
          mode="ingame"
          slots={(() => {
            void saveSlotsTick;
            return listSaveSlots();
          })()}
          activeSlotId={activeSlotId}
          autosaveEnabled={autosaveEnabled}
          syncStatus={inGameSyncStatus}
          onSyncNow={() => {
            setInGameSyncStatus('Syncing…');
            void syncAllSlotsFromServer().then((res) => {
              setInGameSyncStatus(res.ok ? 'Synced ✓' : 'Offline (Local)');
              setSaveSlotsTick((v) => v + 1);
              onSlotsMutated();
            });
          }}
          onToggleAutosave={onToggleAutosave}
          onSaveToSlot={(slotNum) => {
            saveToSlotNow(slotNum, true);
            sound.playCoin();
            addFloatingText(
              farmerRef.current.x,
              farmerRef.current.y,
              `💾 Saved to Slot ${slotNum}!`,
              '#bbf7d0',
            );
          }}
          onLoadSlot={(slotNum) => {
            setShowSaveSlots(false);
            onSwitchSlot(slotNum);
          }}
          onDeleteSlot={(slotNum) => {
            deleteSlotState(slotNum);
            setSaveSlotsTick((v) => v + 1);
            onSlotsMutated();
          }}
          onClose={() => setShowSaveSlots(false)}
        />
      )}

      {activeCraftingUid !== null && (() => {
        const b = structuresRef.current.find((s) => s.uid === activeCraftingUid);
        if (!b) return null;
        return (
          <CraftingModal
            building={b}
            harvest={harvest}
            goods={goods}
            onStartCraft={handleStartCraft}
            onCollectCraft={handleCollectCraft}
            onClose={() => setActiveCraftingUid(null)}
          />
        );
      })()}
    </div>
  );
};
