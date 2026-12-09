import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CROP_MAP,
  getStageLabel,
  getWitherRemainingSeconds,
  isCropWithered,
  PLOW_COST,
  WATER_SPEED_MULTIPLIER,
} from '../data/crops';
import {
  ANIMAL_MAP,
  createEmptyGoods,
  createEmptyTreeSaplings,
  GOOD_MAP,
  TREE_MAP,
} from '../data/farmExtras';
import { Camera, gridToWorld, screenToGrid } from '../engine/iso';
import { renderFarmWorld } from '../engine/renderer';
import { sound } from '../engine/sound';
import {
  hydrateWorldFromSave,
  saveGameState,
  serializeWorldTiles,
  WORLD_SIZE,
} from '../state/storage';
import {
  AnimalEntity,
  AnimalId,
  CropId,
  FarmerConfig,
  FarmerEntity,
  FloatingText,
  GameSaveState,
  GoodId,
  Particle,
  QueuedAction,
  TileData,
  ToolType,
  TreeId,
} from '../types/game';
import { GameHud } from './GameHud';
import { MarketModal, MarketTab } from './MarketModal';
import { Minimap } from './Minimap';

interface FarmCanvasProps {
  initialSave: GameSaveState;
  farmerConfig: FarmerConfig;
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

function isOpenGrass(grid: TileData[][], x: number, y: number): boolean {
  const t = grid[y]?.[x];
  return Boolean(t && t.kind === 'grass' && !t.decor && !t.tree);
}

export const FarmCanvas: React.FC<FarmCanvasProps> = ({
  initialSave,
  farmerConfig,
  onCustomizeFarmer,
  onAbout,
  onMainMenu,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // React UI state
  const [coins, setCoins] = useState(initialSave.coins);
  const [xp, setXp] = useState(initialSave.xp);
  const [seeds, setSeeds] = useState<Record<CropId, number>>(initialSave.seeds);
  const [harvest, setHarvest] = useState<Record<CropId, number>>(initialSave.harvest);
  const [treeSaplings, setTreeSaplings] = useState<Record<TreeId, number>>(() => ({
    ...createEmptyTreeSaplings(),
    ...(initialSave.treeSaplings || {}),
  }));
  const [goods, setGoods] = useState<Record<GoodId, number>>(() => ({
    ...createEmptyGoods(),
    ...(initialSave.goods || {}),
  }));
  const [animalListVersion, setAnimalListVersion] = useState(0);

  const [activeTool, setActiveTool] = useState<ToolType>('smart');
  const [selectedSeed, setSelectedSeed] = useState<CropId>('carrot');
  const [selectedTree, setSelectedTree] = useState<TreeId>('apple');
  const [marketTab, setMarketTab] = useState<MarketTab | null>(null);
  const [muted, setMuted] = useState(sound.muted);
  const [tooltip, setTooltip] = useState<HoverTooltipInfo | null>(null);

  // Mutable simulation refs for 60 FPS loop
  const gridRef = useRef<TileData[][]>(hydrateWorldFromSave(initialSave));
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
    })),
  );
  const nextAnimalUidRef = useRef(
    animalsRef.current.reduce((m, a) => Math.max(m, a.uid), 0) + 1,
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
  const goodsRef = useRef(goods);
  const activeToolRef = useRef(activeTool);
  const selectedSeedRef = useRef(selectedSeed);
  const selectedTreeRef = useRef(selectedTree);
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
    goodsRef.current = goods;
  }, [goods]);
  useEffect(() => {
    activeToolRef.current = activeTool;
  }, [activeTool]);
  useEffect(() => {
    selectedSeedRef.current = selectedSeed;
  }, [selectedSeed]);
  useEffect(() => {
    selectedTreeRef.current = selectedTree;
  }, [selectedTree]);
  useEffect(() => {
    farmerConfigRef.current = farmerConfig;
  }, [farmerConfig]);

  const animalCounts = useMemo(() => {
    const counts: Record<AnimalId, number> = { chicken: 0, sheep: 0, cow: 0, pig: 0 };
    for (const a of animalsRef.current) {
      counts[a.type] = (counts[a.type] || 0) + 1;
    }
    return counts;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [animalListVersion]);

  const persistSave = useCallback(() => {
    saveGameState({
      version: 1,
      farmer: farmerConfigRef.current,
      coins: coinsRef.current,
      xp: xpRef.current,
      totalHarvested: totalHarvestedRef.current,
      totalEarned: totalEarnedRef.current,
      seeds: seedsRef.current,
      harvest: harvestRef.current,
      treeSaplings: treeSaplingsRef.current,
      goods: goodsRef.current,
      animals: animalsRef.current.map((a) => ({
        uid: a.uid,
        type: a.type,
        x: a.x,
        y: a.y,
        progress: a.progress,
      })),
      tiles: serializeWorldTiles(gridRef.current),
      farmerPos: {
        x: Math.round(farmerRef.current.x),
        y: Math.round(farmerRef.current.y),
      },
      savedAt: Date.now(),
    });
  }, []);

  // Periodic auto-save & save on unmount
  useEffect(() => {
    const id = window.setInterval(persistSave, 4000);
    return () => {
      window.clearInterval(id);
      persistSave();
    };
  }, [persistSave]);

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

  const performTileAction = useCallback(
    (action: QueuedAction) => {
      const farmer = farmerRef.current;

      // 1. Collect from a farm animal if targeted
      if (action.animalUid !== undefined) {
        const animal = animalsRef.current.find((a) => a.uid === action.animalUid);
        if (animal && animal.progress >= 1) {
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
          persistSave();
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
      let resolved: Exclude<ToolType, 'smart' | 'pan' | 'plantTree'> | 'clear' | 'walk' = 'walk';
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
      } else if (tool !== 'pan') {
        resolved = tool;
      }

      if (resolved === 'walk') return;

      if (resolved === 'clear') {
        tile.crop = null;
        farmer.actionAnim = 0.4;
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
        tile.crop = {
          cropId: seedId,
          progress: 0,
          ripeElapsed: 0,
          watered: false,
          plantedAt: Date.now(),
        };
        farmer.actionAnim = 0.4;
        sound.playPlant();
        spawnBurst(tile.x, tile.y, '#4ade80', 10);
        addFloatingText(tile.x, tile.y, `Planted ${CROP_MAP[seedId].emoji}`, '#bbf7d0');
        persistSave();
        return;
      }

      if (resolved === 'water') {
        if (tile.kind !== 'plowed' || !tile.crop || tile.crop.progress >= 1 || tile.crop.watered) {
          return;
        }
        tile.crop.watered = true;
        farmer.actionAnim = 0.4;
        sound.playWater();
        spawnBurst(tile.x, tile.y, '#38bdf8', 12);
        addFloatingText(tile.x, tile.y, '💧 Speed Boost!', '#bae6fd');
        persistSave();
        return;
      }

      if (resolved === 'harvest') {
        if (tile.kind !== 'plowed' || !tile.crop || tile.crop.progress < 1) return;
        const cropDef = CROP_MAP[tile.crop.cropId];
        tile.crop = null;
        const nextHarvest = {
          ...harvestRef.current,
          [cropDef.id]: (harvestRef.current[cropDef.id] || 0) + 1,
        };
        harvestRef.current = nextHarvest;
        setHarvest(nextHarvest);

        xpRef.current += cropDef.xp;
        setXp(xpRef.current);
        totalHarvestedRef.current += 1;

        farmer.actionAnim = 0.45;
        sound.playHarvest();
        spawnBurst(tile.x, tile.y, '#facc15', 16);
        addFloatingText(tile.x, tile.y, `+1 ${cropDef.emoji} ${cropDef.name}!`, '#fde047');
        persistSave();
      }
    },
    [addFloatingText, persistSave, spawnBurst],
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

      // Find an open grass tile near the farmer
      const fx = Math.round(farmerRef.current.x);
      const fy = Math.round(farmerRef.current.y);
      let spawnX = fx;
      let spawnY = fy;
      let found = false;
      for (let r = 1; r <= 8 && !found; r++) {
        for (let dy = -r; dy <= r && !found; dy++) {
          for (let dx = -r; dx <= r && !found; dx++) {
            const cx = fx + dx;
            const cy = fy + dy;
            if (isOpenGrass(gridRef.current, cx, cy)) {
              spawnX = cx;
              spawnY = cy;
              found = true;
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

  const handleSellHarvest = useCallback(
    (cropId: CropId, qty: number) => {
      const owned = harvestRef.current[cropId] || 0;
      const sellQty = Math.min(owned, qty);
      if (sellQty <= 0) return;
      const def = CROP_MAP[cropId];
      const earned = def.sellPrice * sellQty;
      const nextHarvest = { ...harvestRef.current, [cropId]: owned - sellQty };
      harvestRef.current = nextHarvest;
      setHarvest(nextHarvest);

      coinsRef.current += earned;
      setCoins(coinsRef.current);
      totalEarnedRef.current += earned;
      sound.playCoin();
      addFloatingText(farmerRef.current.x, farmerRef.current.y, `+${earned} 🪙`, '#fde047');
      persistSave();
    },
    [addFloatingText, persistSave],
  );

  const handleSellGood = useCallback(
    (goodId: GoodId, qty: number) => {
      const owned = goodsRef.current[goodId] || 0;
      const sellQty = Math.min(owned, qty);
      if (sellQty <= 0) return;
      const def = GOOD_MAP[goodId];
      const earned = def.sellPrice * sellQty;
      const nextGoods = { ...goodsRef.current, [goodId]: owned - sellQty };
      goodsRef.current = nextGoods;
      setGoods(nextGoods);

      coinsRef.current += earned;
      setCoins(coinsRef.current);
      totalEarnedRef.current += earned;
      sound.playCoin();
      addFloatingText(farmerRef.current.x, farmerRef.current.y, `+${earned} 🪙`, '#fde047');
      persistSave();
    },
    [addFloatingText, persistSave],
  );

  const handleSellAll = useCallback(() => {
    let earned = 0;
    const nextHarvest = { ...harvestRef.current };
    (Object.keys(nextHarvest) as CropId[]).forEach((id) => {
      const count = nextHarvest[id] || 0;
      if (count > 0) {
        earned += count * CROP_MAP[id].sellPrice;
        nextHarvest[id] = 0;
      }
    });
    const nextGoods = { ...goodsRef.current };
    (Object.keys(nextGoods) as GoodId[]).forEach((id) => {
      const count = nextGoods[id] || 0;
      if (count > 0) {
        earned += count * GOOD_MAP[id].sellPrice;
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
  }, [addFloatingText, persistSave]);

  // Camera helpers
  const clampCamera = useCallback((cam: Camera) => {
    cam.x = Math.max(-1350, Math.min(1350, cam.x));
    cam.y = Math.max(-120, Math.min(1450, cam.y));
    cam.zoom = Math.max(0.55, Math.min(1.65, cam.zoom));
  }, []);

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

  const handleJumpToGrid = useCallback(
    (gx: number, gy: number) => {
      const pos = gridToWorld(gx, gy);
      cameraRef.current.x = pos.x;
      cameraRef.current.y = pos.y;
      clampCamera(cameraRef.current);
    },
    [clampCamera],
  );

  // Main 60 FPS simulation & render loop + keyboard pan
  useEffect(() => {
    const keysDown = new Set<string>();
    const onKeyDown = (e: KeyboardEvent) => {
      if (['INPUT', 'TEXTAREA'].includes((e.target as HTMLElement)?.tagName)) return;
      keysDown.add(e.key.toLowerCase());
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

      // 1. Keyboard camera pan (WASD / Arrows)
      const panSpeed = 520 / cameraRef.current.zoom;
      if (keysDown.has('w') || keysDown.has('arrowup')) cameraRef.current.y -= panSpeed * dt;
      if (keysDown.has('s') || keysDown.has('arrowdown')) cameraRef.current.y += panSpeed * dt;
      if (keysDown.has('a') || keysDown.has('arrowleft')) cameraRef.current.x -= panSpeed * dt;
      if (keysDown.has('d') || keysDown.has('arrowright')) cameraRef.current.x += panSpeed * dt;
      clampCamera(cameraRef.current);

      // 2. Grow planted crops, track withering, and regrow orchard trees
      const grid = gridRef.current;
      for (let y = 0; y < WORLD_SIZE; y++) {
        for (let x = 0; x < WORLD_SIZE; x++) {
          const tile = grid[y][x];
          const crop = tile.crop;
          if (crop) {
            const def = CROP_MAP[crop.cropId];
            if (crop.progress < 1) {
              const mult = crop.watered ? WATER_SPEED_MULTIPLIER : 1;
              crop.progress = Math.min(1, crop.progress + (dt * mult) / def.growSeconds);
            } else {
              const prevElapsed = crop.ripeElapsed ?? 0;
              if (prevElapsed < def.witherSeconds) {
                crop.ripeElapsed = Math.min(def.witherSeconds, prevElapsed + dt);
              }
            }
          }
          if (tile.tree && tile.tree.progress < 1) {
            const tDef = TREE_MAP[tile.tree.treeId];
            tile.tree.progress = Math.min(1, tile.tree.progress + dt / tDef.growSeconds);
          }
        }
      }

      // 3. Roaming farm animals & production timers
      for (const animal of animalsRef.current) {
        const aDef = ANIMAL_MAP[animal.type];
        if (animal.progress < 1) {
          animal.progress = Math.min(1, animal.progress + dt / aDef.produceSeconds);
        }

        const adx = animal.targetX - animal.x;
        const ady = animal.targetY - animal.y;
        const adist = Math.hypot(adx, ady);

        if (adist > 0.06) {
          const aSpeed = animal.type === 'chicken' ? 1.45 : 1.05;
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
            // Pick a nearby open grass tile to stroll to
            const rx = Math.round(animal.x) + Math.floor(Math.random() * 5) - 2;
            const ry = Math.round(animal.y) + Math.floor(Math.random() * 5) - 2;
            if (isOpenGrass(grid, rx, ry)) {
              animal.targetX = rx;
              animal.targetY = ry;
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

      if (dist > 0.08) {
        const speed = 4.6; // tiles per second
        const step = Math.min(dist, speed * dt);
        farmer.x += (dx / dist) * step;
        farmer.y += (dy / dist) * step;
        farmer.isMoving = true;
        farmer.walkCycle += dt;

        const isoDx = dx - dy;
        const isoDy = dx + dy;
        if (isoDx >= 0 && isoDy >= 0) farmer.facing = 'se';
        else if (isoDx < 0 && isoDy >= 0) farmer.facing = 'sw';
        else if (isoDx >= 0 && isoDy < 0) farmer.facing = 'ne';
        else farmer.facing = 'nw';

        stepSoundTimer -= dt;
        if (stepSoundTimer <= 0) {
          sound.playStep();
          stepSoundTimer = 0.28;
        }
      } else {
        farmer.x = farmer.targetX;
        farmer.y = farmer.targetY;
        farmer.isMoving = false;
        if (queueRef.current.length > 0) {
          const done = queueRef.current.shift()!;
          performTileAction(done);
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

          renderFarmWorld({
            ctx,
            width: w,
            height: h,
            camera: cameraRef.current,
            grid: gridRef.current,
            animals: animalsRef.current,
            farmerConfig: farmerConfigRef.current,
            farmer: farmerRef.current,
            hoveredTile: hoveredTileRef.current,
            queue: queueRef.current,
            floatingTexts: floatingTextsRef.current,
            particles: particlesRef.current,
            time: now * 0.001,
          });
        }
      }

      // 7. Refresh hover tooltip live
      tooltipThrottle += dt;
      if (tooltipThrottle >= 0.25) {
        tooltipThrottle = 0;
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
      const d = Math.hypot(a.x - gx, a.y - gy);
      if (d < bestDist) {
        best = a;
        bestDist = d;
      }
    }
    return best;
  };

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

    if (gx >= 0 && gy >= 0 && gx < WORLD_SIZE && gy < WORLD_SIZE) {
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

    // Check if user clicked a farm animal ready to collect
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

    const gx = Math.round(g.x);
    const gy = Math.round(g.y);
    if (gx < 0 || gy < 0 || gx >= WORLD_SIZE || gy >= WORLD_SIZE) return;

    const tile = gridRef.current[gy][gx];
    if (tile.kind === 'barn') {
      setMarketTab('sell');
      return;
    }
    if (tile.kind === 'market') {
      setMarketTab('buy');
      return;
    }
    if (tile.kind === 'water' || tile.decor === 'tree') {
      sound.playError();
      return;
    }

    const last = queueRef.current[queueRef.current.length - 1];
    if (!last || last.x !== gx || last.y !== gy) {
      queueRef.current.push({
        x: gx,
        y: gy,
        tool: activeToolRef.current,
        seedId: selectedSeedRef.current,
        treeId: selectedTreeRef.current,
      });
    }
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
                : `${remainingSec}s left`}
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
              color: wiltingSoon ? '#fca5a5' : '#fde68a',
              marginTop: 3,
              fontWeight: 700,
            }}
          >
            {wiltingSoon ? '⚠️ Wilting soon! ' : '⏳ '}
            Withers in {witherRemainingSec}s
          </div>
        )}
        {tooltip.watered && tooltip.progress < 1 && (
          <div style={{ fontSize: 10, color: '#7dd3fc', marginTop: 3 }}>
            💧 Watered (1.65× growth speed)
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="game-shell">
      <canvas
        ref={canvasRef}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={() => {
          dragRef.current.active = false;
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
        seeds={seeds}
        harvest={harvest}
        treeSaplings={treeSaplings}
        goods={goods}
        activeTool={activeTool}
        selectedSeed={selectedSeed}
        selectedTree={selectedTree}
        muted={muted}
        onSelectTool={setActiveTool}
        onSelectSeed={setSelectedSeed}
        onSelectTree={setSelectedTree}
        onOpenMarket={setMarketTab}
        onCustomizeFarmer={onCustomizeFarmer}
        onCenterFarmer={handleCenterFarmer}
        onZoom={handleZoom}
        onToggleMute={handleToggleMute}
        onAbout={onAbout}
        onMainMenu={() => {
          persistSave();
          onMainMenu();
        }}
      />

      <Minimap
        gridRef={gridRef}
        animalsRef={animalsRef}
        farmerRef={farmerRef}
        cameraRef={cameraRef}
        onJumpToGrid={handleJumpToGrid}
      />

      {renderTooltip()}

      {marketTab && (
        <MarketModal
          initialTab={marketTab}
          coins={coins}
          seeds={seeds}
          harvest={harvest}
          treeSaplings={treeSaplings}
          goods={goods}
          animalCounts={animalCounts}
          onBuySeed={handleBuySeed}
          onBuyAnimal={handleBuyAnimal}
          onBuyTree={handleBuyTree}
          onSellHarvest={handleSellHarvest}
          onSellGood={handleSellGood}
          onSellAll={handleSellAll}
          onClose={() => setMarketTab(null)}
        />
      )}
    </div>
  );
};
