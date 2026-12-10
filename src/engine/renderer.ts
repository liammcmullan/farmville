import { FARM_HAND_MAP } from '../data/farmHands';
import { SEASON_INFO } from '../data/weather';
import {
  AnimalEntity,
  BirdEntity,
  FarmerConfig,
  FarmerEntity,
  FarmHandEntity,
  FloatingText,
  GopherEntity,
  Particle,
  PlacedStructure,
  QueuedAction,
  SeasonType,
  StructureId,
  TileData,
  UfoEntity,
  WeatherType,
} from '../types/game';
import { Camera, gridToWorld, HALF_H, HALF_W, screenToGrid, traceTileDiamond } from './iso';
import {
  drawAnimal,
  drawArtisanBuilding,
  drawBird,
  drawChickenCoop,
  drawCobblePath,
  drawCountryBench,
  drawDecor,
  drawFarmer,
  drawFarmerStatusEffects,
  drawFlowerbed,
  drawGopher,
  drawGrainSilo,
  drawLanternPost,
  drawMarketStand,
  drawOrchardTree,
  drawPastureFrontFence,
  drawPastureGround,
  drawPerimeterFence,
  drawPersonalStormCloud,
  drawPlantedCrop,
  drawRedBarn,
  drawScarecrow,
  drawSprinkler,
  drawTileBase,
  drawUfo,
  drawWaterWell,
  drawWindmill,
  drawWoodenFence,
  drawWoodenGate,
} from './sprites';

export interface BuildPreview {
  type: StructureId;
  x: number;
  y: number;
  width: number;
  height: number;
  valid: boolean;
}

export interface RenderParams {
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  camera: Camera;
  grid: TileData[][];
  animals: AnimalEntity[];
  birds: BirdEntity[];
  gophers: GopherEntity[];
  ufo: UfoEntity | null;
  mudCloudActive: boolean;
  structures: PlacedStructure[];
  buildPreview: BuildPreview | null;
  farmerConfig: FarmerConfig;
  farmer: FarmerEntity;
  farmHands: FarmHandEntity[];
  hoveredTile: { x: number; y: number } | null;
  brushSize: 1 | 2 | 3;
  queue: QueuedAction[];
  floatingTexts: FloatingText[];
  particles: Particle[];
  season: SeasonType;
  weather: WeatherType;
  /** Ambient day/golden-hour/dusk cycle phase from 0 to 1 */
  dayPhase: number;
  time: number;
}

export function renderFarmWorld(params: RenderParams): void {
  const {
    ctx,
    width,
    height,
    camera,
    grid,
    animals,
    birds,
    gophers,
    ufo,
    mudCloudActive,
    structures,
    buildPreview,
    farmerConfig,
    farmer,
    farmHands,
    hoveredTile,
    brushSize,
    queue,
    floatingTexts,
    particles,
    season,
    weather,
    dayPhase,
    time,
  } = params;

  // Compute smooth Golden Hour (0.55..0.78) and Cozy Dusk (0.72..0.94) lighting factors
  const smoothBell = (v: number, start: number, peak: number, end: number) => {
    if (v <= start || v >= end) return 0;
    if (v < peak) return (v - start) / (peak - start);
    return (end - v) / (end - peak);
  };
  const goldenStrength = Math.max(
    smoothBell(dayPhase, 0.52, 0.66, 0.78),
    smoothBell(dayPhase, 0.9, 0.96, 1.0) * 0.65,
  );
  const duskStrength = smoothBell(dayPhase, 0.7, 0.83, 0.95);
  const lanternStrength = Math.min(1, duskStrength * 1.15 + goldenStrength * 0.55);

  const worldSize = grid.length;
  const seasonMeta = SEASON_INFO[season];

  // Sky / meadow backdrop gradient (tinted by current Season)
  const bg = ctx.createLinearGradient(0, 0, 0, height);
  bg.addColorStop(0, seasonMeta.bgTop);
  bg.addColorStop(1, seasonMeta.bgBottom);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  ctx.save();
  ctx.translate(width / 2, height / 2);
  ctx.scale(camera.zoom, camera.zoom);
  ctx.translate(-camera.x, -camera.y);

  // True screen-corner grid culling: project the 4 viewport corners into grid bounds so 128x128 runs at 60 FPS!
  const c0 = screenToGrid(-120, -120, camera, width, height);
  const c1 = screenToGrid(width + 120, -120, camera, width, height);
  const c2 = screenToGrid(-120, height + 160, camera, width, height);
  const c3 = screenToGrid(width + 120, height + 160, camera, width, height);

  const minGX = Math.max(0, Math.floor(Math.min(c0.x, c1.x, c2.x, c3.x)) - 2);
  const maxGX = Math.min(worldSize - 1, Math.ceil(Math.max(c0.x, c1.x, c2.x, c3.x)) + 2);
  const minGY = Math.max(0, Math.floor(Math.min(c0.y, c1.y, c2.y, c3.y)) - 2);
  const maxGY = Math.min(worldSize - 1, Math.ceil(Math.max(c0.y, c1.y, c2.y, c3.y)) + 2);

  // 1. Draw visible base tiles in diagonal painter's order
  for (let y = minGY; y <= maxGY; y++) {
    for (let x = minGX; x <= maxGX; x++) {
      const { x: wx, y: wy } = gridToWorld(x, y);
      drawTileBase(ctx, grid[y][x], wx, wy, time, seasonMeta.grassA, seasonMeta.grassB);
    }
  }

  // 2. Draw outer perimeter fence (back sides)
  drawPerimeterFence(ctx, worldSize);

  // 2b. Draw pasture paddock floors & placeable cobblestone paths before entities
  for (const st of structures) {
    if (st.type === 'pasture') {
      const top = gridToWorld(st.x - 0.5, st.y - 0.5);
      const right = gridToWorld(st.x + 3.5, st.y - 0.5);
      const bottom = gridToWorld(st.x + 3.5, st.y + 3.5);
      const left = gridToWorld(st.x - 0.5, st.y + 3.5);
      drawPastureGround(ctx, top.x, top.y, right.x, right.y, bottom.x, bottom.y, left.x, left.y);
    } else if (st.type === 'cobble_path') {
      if (st.x >= minGX && st.x <= maxGX && st.y >= minGY && st.y <= maxGY) {
        const pos = gridToWorld(st.x, st.y);
        drawCobblePath(ctx, pos.x, pos.y);
      }
    }
  }

  // 2c. Draw Build placement ghost preview (plus 3x3 Sprinkler / 5x5 Scarecrow / 5x5 Windmill coverage aura!)
  if (buildPreview) {
    if (
      buildPreview.type === 'sprinkler' ||
      buildPreview.type === 'scarecrow' ||
      buildPreview.type === 'windmill'
    ) {
      const radius = buildPreview.type === 'sprinkler' ? 1 : 2;
      const fill =
        buildPreview.type === 'sprinkler'
          ? 'rgba(56, 189, 248, 0.24)'
          : buildPreview.type === 'windmill'
            ? 'rgba(52, 211, 153, 0.22)'
            : 'rgba(250, 204, 21, 0.22)';
      const stroke =
        buildPreview.type === 'sprinkler'
          ? '#38bdf8'
          : buildPreview.type === 'windmill'
            ? '#10b981'
            : '#facc15';
      for (let dy = -radius; dy <= radius; dy++) {
        for (let dx = -radius; dx <= radius; dx++) {
          const ax = buildPreview.x + dx;
          const ay = buildPreview.y + dy;
          if (ax < 0 || ay < 0 || ax >= worldSize || ay >= worldSize) continue;
          const { x: wx, y: wy } = gridToWorld(ax, ay);
          traceTileDiamond(ctx, wx, wy, 3);
          ctx.fillStyle = fill;
          ctx.fill();
          ctx.strokeStyle = stroke;
          ctx.lineWidth = 1.4;
          ctx.stroke();
        }
      }
    }

    for (let dy = 0; dy < buildPreview.height; dy++) {
      for (let dx = 0; dx < buildPreview.width; dx++) {
        const { x: wx, y: wy } = gridToWorld(buildPreview.x + dx, buildPreview.y + dy);
        traceTileDiamond(ctx, wx, wy, 2);
        ctx.fillStyle = buildPreview.valid
          ? 'rgba(74, 222, 128, 0.35)'
          : 'rgba(239, 68, 68, 0.38)';
        ctx.fill();
        ctx.strokeStyle = buildPreview.valid ? '#22c55e' : '#ef4444';
        ctx.lineWidth = 2.5;
        ctx.stroke();
      }
    }
  }
  void HALF_W;
  void HALF_H;

  // 3. Draw queued action tile highlights
  for (let i = 0; i < queue.length; i++) {
    const q = queue[i];
    const { x: wx, y: wy } = gridToWorld(q.x, q.y);
    traceTileDiamond(ctx, wx, wy, 4);
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.9)';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([6, 4]);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(250, 204, 21, 0.14)';
    ctx.fill();
  }

  // 4. Draw hovered tile cursor highlight (supports 2x2 / 3x3 Tractor AoE footprint!)
  if (
    hoveredTile &&
    !buildPreview &&
    hoveredTile.x >= 0 &&
    hoveredTile.y >= 0 &&
    hoveredTile.x < worldSize &&
    hoveredTile.y < worldSize
  ) {
    const startOff = brushSize === 3 ? -1 : 0;
    const endOff = brushSize === 3 ? 1 : brushSize - 1;
    for (let dy = startOff; dy <= endOff; dy++) {
      for (let dx = startOff; dx <= endOff; dx++) {
        const tx = hoveredTile.x + dx;
        const ty = hoveredTile.y + dy;
        if (tx < 0 || ty < 0 || tx >= worldSize || ty >= worldSize) continue;
        const { x: wx, y: wy } = gridToWorld(tx, ty);
        traceTileDiamond(ctx, wx, wy, 2);
        ctx.strokeStyle = brushSize > 1 ? '#facc15' : '#ffffff';
        ctx.lineWidth = 3;
        ctx.stroke();
        ctx.fillStyle = brushSize > 1 ? 'rgba(250, 204, 21, 0.2)' : 'rgba(255, 255, 255, 0.18)';
        ctx.fill();
      }
    }
  }

  // 5. Depth-sorted drawables: crops, decor, buildings, and farmer
  interface Drawable {
    depth: number;
    draw: () => void;
  }
  const drawables: Drawable[] = [];

  for (let y = minGY; y <= maxGY; y++) {
    for (let x = minGX; x <= maxGX; x++) {
      const tile = grid[y][x];
      if (!tile.crop && !tile.tree && !tile.decor) continue;
      const { x: wx, y: wy } = gridToWorld(x, y);
      if (tile.crop) {
        const c = tile.crop;
        drawables.push({
          depth: x + y + 0.1,
          draw: () => drawPlantedCrop(ctx, c, wx, wy, time),
        });
      }
      if (tile.tree) {
        const tr = tile.tree;
        drawables.push({
          depth: x + y + 0.25,
          draw: () => drawOrchardTree(ctx, tr, wx, wy, time),
        });
      }
      if (tile.decor) {
        const d = tile.decor;
        drawables.push({
          depth: x + y + 0.2,
          draw: () => drawDecor(ctx, d, wx, wy, time),
        });
      }
    }
  }

  // Build a fast lookup set of fence & gate tile coordinates for auto-connecting isometric rails
  const fenceSet = new Set<string>();
  for (const st of structures) {
    if (st.type === 'fence' || st.type === 'gate') {
      fenceSet.add(`${st.x},${st.y}`);
    }
  }

  // Placed structures: fences, gates, chicken coops, and pasture front rails
  for (const st of structures) {
    if (st.type === 'fence') {
      const pos = gridToWorld(st.x, st.y);
      const neighbors = {
        nw: fenceSet.has(`${st.x - 1},${st.y}`),
        se: fenceSet.has(`${st.x + 1},${st.y}`),
        ne: fenceSet.has(`${st.x},${st.y - 1}`),
        sw: fenceSet.has(`${st.x},${st.y + 1}`),
      };
      drawables.push({
        depth: st.x + st.y + 0.22,
        draw: () => drawWoodenFence(ctx, pos.x, pos.y, neighbors),
      });
    } else if (st.type === 'gate') {
      const pos = gridToWorld(st.x, st.y);
      const neighbors = {
        nw: fenceSet.has(`${st.x - 1},${st.y}`),
        se: fenceSet.has(`${st.x + 1},${st.y}`),
        ne: fenceSet.has(`${st.x},${st.y - 1}`),
        sw: fenceSet.has(`${st.x},${st.y + 1}`),
      };
      const isOpen = Boolean(st.open);
      drawables.push({
        depth: st.x + st.y + 0.23,
        draw: () => drawWoodenGate(ctx, pos.x, pos.y, neighbors, isOpen),
      });
    } else if (st.type === 'sprinkler') {
      const pos = gridToWorld(st.x, st.y);
      drawables.push({
        depth: st.x + st.y + 0.24,
        draw: () => drawSprinkler(ctx, pos.x, pos.y, time),
      });
    } else if (st.type === 'scarecrow') {
      const pos = gridToWorld(st.x, st.y);
      drawables.push({
        depth: st.x + st.y + 0.26,
        draw: () => drawScarecrow(ctx, pos.x, pos.y, time),
      });
    } else if (st.type === 'well') {
      const pos = gridToWorld(st.x, st.y);
      drawables.push({
        depth: st.x + st.y + 0.27,
        draw: () => drawWaterWell(ctx, pos.x, pos.y, time),
      });
    } else if (
      st.type === 'creamery' ||
      st.type === 'bakery' ||
      st.type === 'press' ||
      st.type === 'loom'
    ) {
      const pos = gridToWorld(st.x + 0.5, st.y + 0.5);
      const bType = st.type;
      const job = st.crafting;
      drawables.push({
        depth: st.x + 0.5 + (st.y + 0.5) + 0.36,
        draw: () => drawArtisanBuilding(ctx, bType, pos.x, pos.y, job, time),
      });
    } else if (st.type === 'flowerbed') {
      const pos = gridToWorld(st.x, st.y);
      drawables.push({
        depth: st.x + st.y + 0.2,
        draw: () => drawFlowerbed(ctx, pos.x, pos.y, time),
      });
    } else if (st.type === 'bench') {
      const pos = gridToWorld(st.x, st.y);
      drawables.push({
        depth: st.x + st.y + 0.22,
        draw: () => drawCountryBench(ctx, pos.x, pos.y),
      });
    } else if (st.type === 'lantern') {
      const pos = gridToWorld(st.x, st.y);
      drawables.push({
        depth: st.x + st.y + 0.24,
        draw: () => drawLanternPost(ctx, pos.x, pos.y, time),
      });
    } else if (st.type === 'silo') {
      const pos = gridToWorld(st.x + 0.5, st.y + 0.5);
      drawables.push({
        depth: st.x + 0.5 + (st.y + 0.5) + 0.36,
        draw: () => drawGrainSilo(ctx, pos.x, pos.y),
      });
    } else if (st.type === 'windmill') {
      const pos = gridToWorld(st.x + 0.5, st.y + 0.5);
      drawables.push({
        depth: st.x + 0.5 + (st.y + 0.5) + 0.38,
        draw: () => drawWindmill(ctx, pos.x, pos.y, time),
      });
    } else if (st.type === 'coop') {
      const pos = gridToWorld(st.x + 0.5, st.y + 0.5);
      const readyEggs = animals.filter(
        (a) =>
          a.type === 'chicken' &&
          a.progress >= 1 &&
          (a.homeStructureUid === st.uid ||
            (a.x >= st.x - 2 && a.x <= st.x + 3 && a.y >= st.y - 2 && a.y <= st.y + 3)),
      ).length;
      const insideCount = animals.filter(
        (a) => a.type === 'chicken' && a.inCoop && a.homeStructureUid === st.uid,
      ).length;
      drawables.push({
        depth: st.x + 0.5 + (st.y + 0.5) + 0.35,
        draw: () => drawChickenCoop(ctx, pos.x, pos.y, readyEggs, insideCount, time),
      });
    } else if (st.type === 'pasture') {
      const right = gridToWorld(st.x + 3.5, st.y - 0.5);
      const bottom = gridToWorld(st.x + 3.5, st.y + 3.5);
      const left = gridToWorld(st.x - 0.5, st.y + 3.5);
      drawables.push({
        depth: st.x + 3.5 + (st.y + 3.5) + 0.1,
        draw: () => drawPastureFrontFence(ctx, right.x, right.y, bottom.x, bottom.y, left.x, left.y),
      });
    }
  }

  // Roaming farm animals (chickens tucked inside their coop are rendered via the coop doorway!)
  for (const animal of animals) {
    if (animal.inCoop) continue;
    const pos = gridToWorld(animal.x, animal.y);
    const a = animal;
    drawables.push({
      depth: a.x + a.y + 0.28,
      draw: () => drawAnimal(ctx, a, pos.x, pos.y, time),
    });
  }

  // Pesky crows (always drawn slightly above ground crops)
  for (const bird of birds) {
    const pos = gridToWorld(bird.x, bird.y);
    const b = bird;
    drawables.push({
      depth: b.x + b.y + 0.45,
      draw: () => drawBird(ctx, b, pos.x, pos.y, time),
    });
  }

  // Sneaky PvP Gophers
  for (const gopher of gophers) {
    const pos = gridToWorld(gopher.x, gopher.y);
    const gp = gopher;
    drawables.push({
      depth: gp.x + gp.y + 0.34,
      draw: () => drawGopher(ctx, gp, pos.x, pos.y, time),
    });
  }

  // Rare Glowing UFO flying overhead
  if (ufo) {
    const uPos = gridToWorld(ufo.x, ufo.y);
    const uRef = ufo;
    drawables.push({
      depth: uRef.x + uRef.y + 5,
      draw: () => drawUfo(ctx, uRef, uPos.x, uPos.y, time),
    });
  }

  // Red Barn at (3.5, 3.5)
  const barnPos = gridToWorld(3.5, 3.5);
  drawables.push({
    depth: 3.5 + 3.5 + 0.4,
    draw: () => drawRedBarn(ctx, barnPos.x, barnPos.y),
  });

  // Market Stand at (7.5, 3)
  const marketPos = gridToWorld(7.5, 3);
  drawables.push({
    depth: 7.5 + 3 + 0.35,
    draw: () => drawMarketStand(ctx, marketPos.x, marketPos.y),
  });

  // Hired Specialist Farm Hands
  for (const hand of farmHands) {
    const hDef = FARM_HAND_MAP[hand.role];
    const hWorld = gridToWorld(hand.x, hand.y);
    const hRef = hand;
    drawables.push({
      depth: hRef.x + hRef.y + 0.29,
      draw: () => {
        drawFarmer(ctx, hDef.appearance, hRef, hWorld.x, hWorld.y, 0.94);
        // Role nameplate badge
        ctx.save();
        ctx.font = '800 10px "Nunito", sans-serif';
        const tag = `${hDef.emoji} ${hDef.name}`;
        const tw = ctx.measureText(tag).width + 12;
        ctx.fillStyle = hRef.breakTimer > 0 ? 'rgba(120, 53, 15, 0.85)' : 'rgba(30, 58, 138, 0.78)';
        ctx.beginPath();
        ctx.roundRect(hWorld.x - tw / 2, hWorld.y - 68, tw, 16, 8);
        ctx.fill();
        ctx.fillStyle = '#fef9c3';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(tag, hWorld.x, hWorld.y - 60);

        // Occasional coffee/lemonade break or work quip bubble
        if (hRef.speechText && hRef.speechTimer > 0) {
          ctx.font = '800 10px "Nunito", sans-serif';
          const bw = ctx.measureText(hRef.speechText).width + 14;
          const by = hWorld.y - 92 + Math.sin(time * 4 + hRef.x) * 1.5;
          ctx.fillStyle = 'rgba(255, 253, 245, 0.95)';
          ctx.strokeStyle = '#92400e';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.roundRect(hWorld.x - bw / 2, by, bw, 19, 9);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#451a03';
          ctx.fillText(hRef.speechText, hWorld.x, by + 9.5);
        }
        ctx.restore();
      },
    });
  }

  // Farmer character
  const farmerWorld = gridToWorld(farmer.x, farmer.y);
  drawables.push({
    depth: farmer.x + farmer.y + 0.3,
    draw: () => {
      drawFarmer(ctx, farmerConfig, farmer, farmerWorld.x, farmerWorld.y, 1.08);
      if ((farmer.exhaustedTimer ?? 0) > 0 || (farmer.refreshedTimer ?? 0) > 0) {
        drawFarmerStatusEffects(
          ctx,
          farmer.exhaustedTimer ?? 0,
          farmer.refreshedTimer ?? 0,
          farmerWorld.x,
          farmerWorld.y,
          time,
        );
      }
      if (mudCloudActive) {
        drawPersonalStormCloud(ctx, farmerWorld.x, farmerWorld.y, time);
      }
      // Farmer nameplate
      ctx.save();
      ctx.font = '700 11px "Nunito", sans-serif';
      const label = farmerConfig.name;
      const w = ctx.measureText(label).width + 12;
      ctx.fillStyle = 'rgba(20, 40, 18, 0.72)';
      ctx.beginPath();
      ctx.roundRect(farmerWorld.x - w / 2, farmerWorld.y - 78, w, 18, 9);
      ctx.fill();
      ctx.fillStyle = '#fef9c3';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, farmerWorld.x, farmerWorld.y - 69);
      ctx.restore();
    },
  });

  drawables.sort((a, b) => a.depth - b.depth);
  for (const item of drawables) {
    item.draw();
  }

  // 5b. Warm Evening & Dusk Lantern Light Pools (🏮 Lantern Posts glow automatically at Golden Hour & Dusk!)
  if (lanternStrength > 0.05) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const st of structures) {
      if (st.type !== 'lantern') continue;
      const lp = gridToWorld(st.x, st.y);
      const lx = lp.x + 8;
      const ly = lp.y - 30;
      const radius = 95 + Math.sin(time * 3.5 + st.uid) * 7;
      const glow = ctx.createRadialGradient(lx, ly, 4, lx, ly, radius);
      glow.addColorStop(0, `rgba(254, 240, 138, ${(0.45 * lanternStrength).toFixed(3)})`);
      glow.addColorStop(0.45, `rgba(251, 191, 36, ${(0.24 * lanternStrength).toFixed(3)})`);
      glow.addColorStop(1, 'rgba(245, 158, 11, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(lx, ly, radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // 6. Particles (dirt puffs, water drops, harvest sparkles)
  for (const p of particles) {
    const alpha = Math.max(0, p.life / p.maxLife);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size * alpha, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 7. Floating feedback texts (+1 Carrot, +25 Coins, etc.)
  for (const ft of floatingTexts) {
    const progress = 1 - ft.life / ft.maxLife;
    const alpha = ft.life < 0.35 ? ft.life / 0.35 : 1;
    ctx.save();
    ctx.globalAlpha = Math.max(0, alpha);
    ctx.font = '700 15px "Fredoka", sans-serif';
    ctx.textAlign = 'center';
    ctx.strokeStyle = 'rgba(20, 20, 20, 0.85)';
    ctx.lineWidth = 4;
    ctx.strokeText(ft.text, ft.x, ft.y - progress * 38);
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, ft.x, ft.y - progress * 38);
    ctx.restore();
  }

  ctx.restore();

  // 8. Screen-space Weather & Seasonal Atmosphere Overlay (Rain, Heatwave, Drifting Petals/Leaves)
  if (weather === 'rain') {
    ctx.save();
    ctx.fillStyle = 'rgba(30, 58, 95, 0.14)';
    ctx.fillRect(0, 0, width, height);

    ctx.strokeStyle = 'rgba(186, 230, 253, 0.55)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    const dropCount = 95;
    for (let i = 0; i < dropCount; i++) {
      const seed = i * 197.3;
      const rx = ((seed * 3.7 + time * 140) % (width + 120)) - 60;
      const ry = ((seed * 5.3 + time * 640) % (height + 80)) - 40;
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 8, ry + 20);
    }
    ctx.stroke();
    ctx.restore();
  } else if (weather === 'heatwave') {
    ctx.save();
    const heatGrad = ctx.createRadialGradient(
      width / 2,
      height / 2,
      Math.min(width, height) * 0.28,
      width / 2,
      height / 2,
      Math.max(width, height) * 0.72,
    );
    heatGrad.addColorStop(0, 'rgba(251, 191, 36, 0.04)');
    heatGrad.addColorStop(1, 'rgba(234, 88, 12, 0.18)');
    ctx.fillStyle = heatGrad;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  }

  // Gentle drifting Spring cherry petals or Autumn golden leaves
  if (weather !== 'rain' && (season === 'spring' || season === 'autumn')) {
    ctx.save();
    const count = 18;
    for (let i = 0; i < count; i++) {
      const seed = i * 91.7;
      const px = ((seed * 7.1 + time * (26 + (i % 5) * 6)) % (width + 60)) - 30;
      const py =
        ((seed * 4.3 + time * (18 + (i % 4) * 5) + Math.sin(time * 1.4 + i) * 18) %
          (height + 60)) -
        30;
      ctx.fillStyle =
        season === 'spring'
          ? i % 2 === 0
            ? 'rgba(251, 207, 232, 0.78)'
            : 'rgba(255, 255, 255, 0.7)'
          : i % 2 === 0
            ? 'rgba(245, 158, 11, 0.78)'
            : 'rgba(234, 88, 12, 0.72)';
      ctx.beginPath();
      ctx.ellipse(px, py, 4.5, 2.4, time * 0.8 + i, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // 9. Golden Hour & Cozy Dusk Ambient Lighting + Drifting Fireflies
  if (goldenStrength > 0.02) {
    ctx.save();
    const gGrad = ctx.createLinearGradient(0, 0, width, height);
    gGrad.addColorStop(0, `rgba(251, 146, 60, ${(0.22 * goldenStrength).toFixed(3)})`);
    gGrad.addColorStop(0.55, `rgba(250, 204, 21, ${(0.1 * goldenStrength).toFixed(3)})`);
    gGrad.addColorStop(1, `rgba(194, 65, 12, ${(0.16 * goldenStrength).toFixed(3)})`);
    ctx.fillStyle = gGrad;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  }

  if (duskStrength > 0.02) {
    ctx.save();
    ctx.fillStyle = `rgba(15, 23, 66, ${(0.28 * duskStrength).toFixed(3)})`;
    ctx.fillRect(0, 0, width, height);

    // Drifting golden fireflies dancing across the twilight meadow!
    const fireflyCount = 22;
    for (let i = 0; i < fireflyCount; i++) {
      const seed = i * 137.5;
      const fx = ((seed * 5.1 + Math.sin(time * 0.7 + i) * 45 + time * 10) % (width + 40)) - 20;
      const fy =
        ((seed * 3.9 + Math.cos(time * 0.9 + i * 1.3) * 35) % (height + 40)) - 20;
      const blink = 0.25 + 0.75 * Math.max(0, Math.sin(time * 2.8 + i * 2.1));
      const a = duskStrength * blink;
      ctx.fillStyle = `rgba(254, 240, 138, ${a.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(fx, fy, 2.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = `rgba(250, 204, 21, ${(a * 0.35).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(fx, fy, 7, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}
