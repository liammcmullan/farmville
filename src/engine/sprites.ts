import { CROP_MAP, getGrowthStage, isCropWithered } from '../data/crops';
import { ANIMAL_MAP, RECIPE_MAP } from '../data/farmExtras';
import {
  AnimalEntity,
  ArtisanBuildingId,
  BirdEntity,
  CraftingJob,
  CropId,
  FarmerConfig,
  FarmerEntity,
  GopherEntity,
  OrchardTree,
  PlantedCrop,
  TileData,
  UfoEntity,
} from '../types/game';
import { HALF_H, HALF_W, traceTileDiamond } from './iso';

/** Draw a base isometric tile (grass, plowed soil, cobblestone path, pond water) */
export function drawTileBase(
  ctx: CanvasRenderingContext2D,
  tile: TileData,
  cx: number,
  cy: number,
  time: number,
  grassA = '#6ec44a',
  grassB = '#65bc42',
): void {
  const checker = (tile.x + tile.y) % 2 === 0;

  if (tile.kind === 'water') {
    traceTileDiamond(ctx, cx, cy, 0);
    const wave = Math.sin(time * 2.2 + tile.x * 0.8 + tile.y * 0.6) * 6;
    ctx.fillStyle = checker ? '#38bdf8' : '#2fb3ee';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Gentle water shimmer lines
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(cx - 14 + wave * 0.5, cy - 3);
    ctx.quadraticCurveTo(cx - 4 + wave * 0.5, cy - 6, cx + 8 + wave * 0.5, cy - 3);
    ctx.moveTo(cx - 6 - wave * 0.4, cy + 7);
    ctx.quadraticCurveTo(cx + 4 - wave * 0.4, cy + 4, cx + 14 - wave * 0.4, cy + 7);
    ctx.stroke();
    return;
  }

  if (tile.kind === 'path') {
    traceTileDiamond(ctx, cx, cy, 0);
    ctx.fillStyle = checker ? '#d6c199' : '#ccb58b';
    ctx.fill();
    ctx.strokeStyle = 'rgba(120,90,50,0.18)';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Stepping stones
    ctx.fillStyle = 'rgba(165, 145, 115, 0.55)';
    ctx.beginPath();
    ctx.ellipse(cx - 12, cy - 3, 9, 4.5, 0.1, 0, Math.PI * 2);
    ctx.ellipse(cx + 10, cy + 5, 10, 5, -0.1, 0, Math.PI * 2);
    ctx.ellipse(cx + 2, cy - 9, 7, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();
    return;
  }

  // Lush FarmVille grass base (tinted dynamically by Season!)
  traceTileDiamond(ctx, cx, cy, 0);
  ctx.fillStyle = checker ? grassA : grassB;
  ctx.fill();
  ctx.strokeStyle = 'rgba(40, 100, 25, 0.12)';
  ctx.lineWidth = 1;
  ctx.stroke();

  if (tile.kind === 'plowed') {
    const isWithered = Boolean(tile.crop && isCropWithered(tile.crop));
    const isWatered = Boolean(tile.crop?.watered) && !isWithered;
    const fert = tile.fertility || 'normal';
    // Raised soil diamond inset slightly from grass edge
    traceTileDiamond(ctx, cx, cy, 5);
    if (isWithered) {
      ctx.fillStyle = '#6b5b4b';
      ctx.strokeStyle = '#4a3d31';
    } else if (isWatered) {
      ctx.fillStyle = fert === 'rich' ? '#432410' : fert === 'tired' ? '#705136' : '#5a361d';
      ctx.strokeStyle = '#3f2412';
    } else {
      ctx.fillStyle = fert === 'rich' ? '#5e3518' : fert === 'tired' ? '#9c7752' : '#7c4d29';
      ctx.strokeStyle = fert === 'rich' ? '#3f220e' : '#5e371b';
    }
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.stroke();

    // Subtle emerald/gold richness flecks for rotated Rich Soil
    if (!isWithered && fert === 'rich') {
      ctx.fillStyle = 'rgba(250, 204, 21, 0.38)';
      ctx.beginPath();
      ctx.arc(cx - 14, cy - 3, 1.8, 0, Math.PI * 2);
      ctx.arc(cx + 12, cy + 4, 1.8, 0, Math.PI * 2);
      ctx.arc(cx + 2, cy - 9, 1.6, 0, Math.PI * 2);
      ctx.fill();
    }

    // Furrow lines across the isometric diamond
    ctx.strokeStyle = isWatered ? 'rgba(38, 20, 8, 0.55)' : 'rgba(65, 36, 15, 0.45)';
    ctx.lineWidth = 2.2;
    for (let i = -2; i <= 2; i++) {
      const offset = i * 9;
      ctx.beginPath();
      ctx.moveTo(cx - 26 + offset * 0.5, cy + offset * 0.55 - 8);
      ctx.lineTo(cx + 20 + offset * 0.5, cy + offset * 0.55 + 14);
      ctx.stroke();
    }

    // Subtle moist sheen if watered
    if (isWatered) {
      ctx.fillStyle = 'rgba(125, 211, 252, 0.14)';
      traceTileDiamond(ctx, cx, cy, 8);
      ctx.fill();
    }
  } else if (tile.kind === 'grass') {
    // Subtle grass tuft accent on some tiles
    if ((tile.x * 7 + tile.y * 13) % 5 === 0) {
      ctx.strokeStyle = '#509e31';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(cx - 6, cy + 2);
      ctx.lineTo(cx - 9, cy - 5);
      ctx.moveTo(cx - 6, cy + 2);
      ctx.lineTo(cx - 3, cy - 4);
      ctx.stroke();
    }
  }
}

/** Draw decorative grass props (flowers, hay bales, trees) */
export function drawDecor(
  ctx: CanvasRenderingContext2D,
  decor: NonNullable<TileData['decor']>,
  cx: number,
  cy: number,
  time: number,
): void {
  if (decor === 'flower') {
    const sway = Math.sin(time * 2.5 + cx * 0.05) * 1.5;
    const spots = [
      { dx: -14, dy: -2, c: '#fde047' },
      { dx: 8, dy: 4, c: '#f472b6' },
      { dx: -2, dy: -8, c: '#ffffff' },
      { dx: 14, dy: -5, c: '#fb923c' },
    ];
    for (const s of spots) {
      ctx.strokeStyle = '#3f8a27';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(cx + s.dx, cy + s.dy + 4);
      ctx.lineTo(cx + s.dx + sway, cy + s.dy - 3);
      ctx.stroke();
      ctx.fillStyle = s.c;
      ctx.beginPath();
      ctx.arc(cx + s.dx + sway, cy + s.dy - 4, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ca8a04';
      ctx.beginPath();
      ctx.arc(cx + s.dx + sway, cy + s.dy - 4, 1.2, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }

  if (decor === 'hay') {
    // Golden farm hay bale
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.beginPath();
    ctx.ellipse(cx, cy + 8, 24, 11, 0, 0, Math.PI * 2);
    ctx.fill();

    // Bale body
    ctx.fillStyle = '#eab308';
    ctx.beginPath();
    ctx.roundRect(cx - 20, cy - 16, 40, 22, 6);
    ctx.fill();
    ctx.strokeStyle = '#a16207';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    // Top highlight
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.roundRect(cx - 18, cy - 16, 36, 8, 4);
    ctx.fill();

    // Twine straps
    ctx.strokeStyle = '#92400e';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx - 8, cy - 16);
    ctx.lineTo(cx - 8, cy + 6);
    ctx.moveTo(cx + 8, cy - 16);
    ctx.lineTo(cx + 8, cy + 6);
    ctx.stroke();
    return;
  }

  if (decor === 'tree') {
    const sway = Math.sin(time * 1.6 + cx * 0.02) * 2.2;
    // Shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
    ctx.beginPath();
    ctx.ellipse(cx + 4, cy + 6, 28, 13, 0, 0, Math.PI * 2);
    ctx.fill();

    // Trunk
    ctx.fillStyle = '#78350f';
    ctx.beginPath();
    ctx.moveTo(cx - 7, cy + 6);
    ctx.lineTo(cx - 5, cy - 30);
    ctx.lineTo(cx + 5, cy - 30);
    ctx.lineTo(cx + 8, cy + 6);
    ctx.closePath();
    ctx.fill();

    // Lush layered foliage
    const puffs = [
      { dx: -16, dy: -34, r: 20, c: '#15803d' },
      { dx: 16, dy: -32, r: 19, c: '#166534' },
      { dx: 0, dy: -50, r: 24, c: '#22c55e' },
      { dx: -8, dy: -44, r: 18, c: '#16a34a' },
      { dx: 10, dy: -42, r: 17, c: '#4ade80' },
    ];
    for (const p of puffs) {
      ctx.fillStyle = p.c;
      ctx.beginPath();
      ctx.arc(cx + p.dx + sway, cy + p.dy, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

/** Draw the classic Red Barn on its 2x2 footprint (centered around x=3.5, y=3.5) */
export function drawRedBarn(ctx: CanvasRenderingContext2D, cx: number, cy: number): void {
  // Ground shadow
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.beginPath();
  ctx.ellipse(cx, cy + 20, 88, 38, 0, 0, Math.PI * 2);
  ctx.fill();

  // Left wall
  ctx.fillStyle = '#b91c1c';
  ctx.beginPath();
  ctx.moveTo(cx - 74, cy - 8);
  ctx.lineTo(cx, cy + 28);
  ctx.lineTo(cx, cy - 42);
  ctx.lineTo(cx - 74, cy - 78);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#7f1d1d';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Right wall
  ctx.fillStyle = '#dc2626';
  ctx.beginPath();
  ctx.moveTo(cx, cy + 28);
  ctx.lineTo(cx + 74, cy - 8);
  ctx.lineTo(cx + 74, cy - 78);
  ctx.lineTo(cx, cy - 42);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Gambrel roof
  ctx.fillStyle = '#451a03';
  ctx.beginPath();
  ctx.moveTo(cx - 82, cy - 74);
  ctx.lineTo(cx - 42, cy - 114);
  ctx.lineTo(cx, cy - 126);
  ctx.lineTo(cx + 42, cy - 114);
  ctx.lineTo(cx + 82, cy - 74);
  ctx.lineTo(cx, cy - 36);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#fef3c7';
  ctx.lineWidth = 3;
  ctx.stroke();

  // White X barn door on right wall
  ctx.fillStyle = '#991b1b';
  ctx.beginPath();
  ctx.moveTo(cx + 20, cy + 18);
  ctx.lineTo(cx + 54, cy + 1);
  ctx.lineTo(cx + 54, cy - 42);
  ctx.lineTo(cx + 20, cy - 25);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 3.5;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx + 20, cy + 18);
  ctx.lineTo(cx + 54, cy - 42);
  ctx.moveTo(cx + 54, cy + 1);
  ctx.lineTo(cx + 20, cy - 25);
  ctx.stroke();

  // Hayloft window
  ctx.fillStyle = '#fef08a';
  ctx.beginPath();
  ctx.arc(cx + 37, cy - 58, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // Label badge
  drawBuildingSign(ctx, cx, cy - 134, 'BARN · SELL', '#b91c1c');
}

/** Draw the Farmstand Market Stall (2x1 footprint at x=7..8, y=3) */
export function drawMarketStand(ctx: CanvasRenderingContext2D, cx: number, cy: number): void {
  // Shadow
  ctx.fillStyle = 'rgba(0,0,0,0.2)';
  ctx.beginPath();
  ctx.ellipse(cx, cy + 12, 62, 24, 0, 0, Math.PI * 2);
  ctx.fill();

  // Wooden counter
  ctx.fillStyle = '#b45309';
  ctx.beginPath();
  ctx.roundRect(cx - 48, cy - 22, 96, 30, 5);
  ctx.fill();
  ctx.strokeStyle = '#78350f';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Counter top plank
  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(cx - 50, cy - 26, 100, 7);

  // Produce crates on counter
  const crates = [
    { dx: -28, c: '#f97316' },
    { dx: 0, c: '#ef4444' },
    { dx: 28, c: '#22c55e' },
  ];
  for (const cr of crates) {
    ctx.fillStyle = '#92400e';
    ctx.fillRect(cx + cr.dx - 11, cy - 34, 22, 10);
    ctx.fillStyle = cr.c;
    ctx.beginPath();
    ctx.arc(cx + cr.dx - 4, cy - 35, 4.5, 0, Math.PI * 2);
    ctx.arc(cx + cr.dx + 4, cy - 35, 4.5, 0, Math.PI * 2);
    ctx.arc(cx + cr.dx, cy - 38, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Posts
  ctx.fillStyle = '#78350f';
  ctx.fillRect(cx - 44, cy - 68, 6, 44);
  ctx.fillRect(cx + 38, cy - 68, 6, 44);

  // Red & white striped awning
  const stripes = 6;
  const awW = 108;
  const startX = cx - awW / 2;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#dc2626' : '#fef2f2';
    ctx.beginPath();
    ctx.rect(startX + (awW / stripes) * i, cy - 80, awW / stripes, 20);
    ctx.fill();
  }
  ctx.strokeStyle = '#991b1b';
  ctx.lineWidth = 2;
  ctx.strokeRect(startX, cy - 80, awW, 20);

  drawBuildingSign(ctx, cx, cy - 92, 'SEED MARKET', '#15803d');
}

function drawBuildingSign(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  text: string,
  bg: string,
): void {
  ctx.save();
  ctx.font = '700 11px "Fredoka", sans-serif';
  const tw = ctx.measureText(text).width;
  const padX = 10;
  const w = tw + padX * 2;
  const h = 22;
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.roundRect(cx - w / 2, cy - h / 2, w, h, 11);
  ctx.fill();
  ctx.strokeStyle = '#fef3c7';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, cx, cy + 0.5);
  ctx.restore();
}

/** Draw all 4 plant growth stages (plus withered state) for every vegetable & fruit */
export function drawPlantedCrop(
  ctx: CanvasRenderingContext2D,
  crop: PlantedCrop,
  cx: number,
  cy: number,
  time: number,
): void {
  if (isCropWithered(crop)) {
    drawWitheredCrop(ctx, cx, cy);
    return;
  }

  const stage = getGrowthStage(crop.progress);
  const sway = Math.sin(time * 2.8 + cx * 0.04 + cy * 0.03) * (stage === 3 ? 2.4 : 1.3);

  // Stage 0: Freshly planted seeds in tiny soil mounds
  if (stage === 0) {
    const spots = [
      [-16, -2],
      [0, -9],
      [16, -2],
      [-8, 7],
      [10, 7],
    ];
    for (const [dx, dy] of spots) {
      ctx.fillStyle = '#5c361a';
      ctx.beginPath();
      ctx.ellipse(cx + dx, cy + dy, 6, 3.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fde68a';
      ctx.beginPath();
      ctx.arc(cx + dx, cy + dy - 1.5, 2, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }

  // Stage 1: Tender green sprouts
  if (stage === 1) {
    const spots = [
      [-15, -2],
      [0, -8],
      [15, -2],
      [-7, 7],
      [9, 6],
    ];
    for (const [dx, dy] of spots) {
      const sx = cx + dx;
      const sy = cy + dy;
      ctx.strokeStyle = '#4ade80';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(sx, sy + 2);
      ctx.lineTo(sx + sway * 0.4, sy - 8);
      ctx.stroke();

      ctx.fillStyle = '#22c55e';
      ctx.beginPath();
      ctx.ellipse(sx - 4 + sway * 0.4, sy - 9, 4.5, 2.4, -0.5, 0, Math.PI * 2);
      ctx.ellipse(sx + 4 + sway * 0.4, sy - 9, 4.5, 2.4, 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }

  // Stage 2 (Young), Stage 3 (Growing Tall / Budding), Stage 4 (Nearly Ripe), Stage 5 (Mature / Ripe): Crop-specific artwork!
  const ripe = stage === 5;
  if (crop.golden) {
    // Glowing Giant Golden Prize Crop aura (5x harvest value!)
    const gPulse = 0.32 + Math.sin(time * 5 + cx) * 0.12;
    const grad = ctx.createRadialGradient(cx, cy - 6, 4, cx, cy - 6, 36);
    grad.addColorStop(0, `rgba(254, 240, 138, ${gPulse + 0.3})`);
    grad.addColorStop(1, 'rgba(250, 204, 21, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(cx, cy - 4, 36, 22, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  drawCropSpecific(ctx, crop.cropId, stage, cx, cy, sway, time);

  if (crop.golden) {
    const b = Math.sin(time * 6 + cx) * 3;
    drawStar(ctx, cx, cy - 36 + b, 8, 3.8, '#fde047');
    drawStar(ctx, cx - 18, cy - 20 - b * 0.5, 5, 2.4, '#ffffff');
    drawStar(ctx, cx + 18, cy - 22 + b * 0.5, 5, 2.4, '#fde047');
  }

  // Golden ready-to-harvest sparkle badge on ripe crops (or amber warning when close to withering)
  if (ripe) {
    const def = CROP_MAP[crop.cropId];
    const witherRatio = (crop.ripeElapsed ?? 0) / def.witherSeconds;
    const wiltingSoon = witherRatio >= 0.65;
    const pulse = 0.75 + Math.sin(time * (wiltingSoon ? 9 : 5) + cx) * 0.25;
    const bounce = Math.sin(time * 4 + cx * 0.1) * 3;
    ctx.save();
    ctx.globalAlpha = pulse;
    if (wiltingSoon) {
      // Warning badge above crop
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.arc(cx, cy - 34 + bounce, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 12px "Fredoka", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('!', cx, cy - 33.5 + bounce);
    } else {
      drawStar(ctx, cx + 18, cy - 30 + bounce, 6, 3, '#fde047');
      drawStar(ctx, cx - 18, cy - 22 - bounce * 0.6, 4.5, 2.2, '#ffffff');
    }
    ctx.restore();
  }
}

function drawWitheredCrop(ctx: CanvasRenderingContext2D, cx: number, cy: number): void {
  // Cracked dry soil accents
  ctx.strokeStyle = 'rgba(42, 30, 20, 0.55)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(cx - 18, cy + 4);
  ctx.lineTo(cx - 8, cy + 1);
  ctx.lineTo(cx - 4, cy + 7);
  ctx.moveTo(cx + 6, cy - 5);
  ctx.lineTo(cx + 14, cy - 2);
  ctx.lineTo(cx + 18, cy - 6);
  ctx.stroke();

  // Drooping dead brown/gray stalks & shriveled leaves
  const clumps = [
    [-15, 0],
    [1, -7],
    [15, 1],
    [-5, 8],
    [9, 6],
  ];
  for (const [dx, dy] of clumps) {
    const x = cx + dx;
    const y = cy + dy;
    ctx.strokeStyle = '#6b533b';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(x, y + 2);
    ctx.quadraticCurveTo(x - 4, y - 10, x - 9, y - 3);
    ctx.moveTo(x, y + 2);
    ctx.quadraticCurveTo(x + 5, y - 9, x + 9, y - 2);
    ctx.stroke();

    // Shriveled dry leaves
    ctx.fillStyle = '#8c7258';
    ctx.beginPath();
    ctx.ellipse(x - 9, y - 2, 3.8, 1.8, 0.6, 0, Math.PI * 2);
    ctx.ellipse(x + 9, y - 1, 3.8, 1.8, -0.6, 0, Math.PI * 2);
    ctx.fill();
  }

  // Subtle grey withered icon pill
  ctx.fillStyle = 'rgba(44, 30, 20, 0.72)';
  ctx.beginPath();
  ctx.arc(cx, cy - 22, 8.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#a89078';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.strokeStyle = '#e7d5c0';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx - 3.5, cy - 25.5);
  ctx.lineTo(cx + 3.5, cy - 18.5);
  ctx.moveTo(cx + 3.5, cy - 25.5);
  ctx.lineTo(cx - 3.5, cy - 18.5);
  ctx.stroke();
}

function drawCropSpecific(
  ctx: CanvasRenderingContext2D,
  cropId: CropId,
  stage: 2 | 3 | 4 | 5,
  cx: number,
  cy: number,
  sway: number,
  _time: number,
): void {
  const ripe = stage === 5;
  const nearlyRipe = stage >= 4;
  const tallOrBudding = stage >= 3;
  // Smooth growth scale factor across stages 2 -> 3 -> 4 -> 5
  const growthScale = stage === 2 ? 0.58 : stage === 3 ? 0.78 : stage === 4 ? 0.92 : 1.0;

  const cluster = [
    [-16, -2],
    [1, -9],
    [16, -1],
    [-6, 8],
    [10, 7],
  ];

  switch (cropId) {
    case 'carrot': {
      for (const [dx, dy] of cluster) {
        const x = cx + dx;
        const y = cy + dy;
        // Carrot root peeking out in stage 4 (tiny) and stage 5 (plump)
        if (nearlyRipe) {
          const rx = ripe ? 6.2 : 3.8;
          const ry = ripe ? 4.6 : 2.8;
          ctx.fillStyle = '#f97316';
          ctx.beginPath();
          ctx.ellipse(x, y + 1, rx, ry, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#fb923c';
          ctx.beginPath();
          ctx.ellipse(x - 1.5, y - 0.5, rx * 0.42, ry * 0.35, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        // Feathery green carrot tops grow progressively taller & fuller
        const h = 9 + growthScale * 12;
        ctx.strokeStyle = '#15803d';
        ctx.lineWidth = 1.8 + growthScale * 0.6;
        const fronds = tallOrBudding ? [-0.5, -0.16, 0.16, 0.5] : [-0.35, 0.35];
        for (const a of fronds) {
          ctx.beginPath();
          ctx.moveTo(x, y - 1);
          ctx.quadraticCurveTo(x + a * 12 + sway * 0.5, y - h * 0.6, x + a * 18 + sway, y - h);
          ctx.stroke();
        }
      }
      break;
    }

    case 'lettuce': {
      const heads = [
        [-14, 0],
        [2, -8],
        [15, 1],
        [-3, 8],
      ];
      for (const [dx, dy] of heads) {
        const x = cx + dx;
        const y = cy + dy;
        const r = 6 + growthScale * 7.5;
        // Outer dark ruffled leaves
        ctx.fillStyle = '#15803d';
        for (let i = 0; i < (tallOrBudding ? 6 : 4); i++) {
          const a = (i / (tallOrBudding ? 6 : 4)) * Math.PI * 2;
          ctx.beginPath();
          ctx.ellipse(
            x + Math.cos(a) * (r * 0.45) + sway * 0.2,
            y - 2 + Math.sin(a) * (r * 0.28),
            r * 0.65,
            r * 0.42,
            a,
            0,
            Math.PI * 2,
          );
          ctx.fill();
        }
        // Mid crisp green layer
        ctx.fillStyle = '#4ade80';
        ctx.beginPath();
        ctx.ellipse(x + sway * 0.25, y - 3, r * 0.72, r * 0.52, 0, 0, Math.PI * 2);
        ctx.fill();
        // Bright tender lettuce heart when nearly ripe / ripe
        if (nearlyRipe) {
          ctx.fillStyle = ripe ? '#dcfce7' : '#bbf7d0';
          ctx.beginPath();
          ctx.ellipse(x + sway * 0.25, y - 4, r * 0.4, r * 0.3, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      break;
    }

    case 'tomato': {
      const bushes = [
        [-14, 1],
        [4, -7],
        [14, 4],
      ];
      for (const [dx, dy] of bushes) {
        const x = cx + dx;
        const y = cy + dy;
        // Wooden stake (appears from stage 3+)
        if (tallOrBudding) {
          ctx.strokeStyle = '#92400e';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(x, y + 4);
          ctx.lineTo(x, y - (14 + growthScale * 18));
          ctx.stroke();
        }
        // Leafy bush grows taller & fuller
        const bushR = 6 + growthScale * 7;
        const bushY = y - (6 + growthScale * 9);
        ctx.fillStyle = '#15803d';
        ctx.beginPath();
        ctx.arc(x + sway * 0.4, bushY, bushR, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#22c55e';
        ctx.beginPath();
        ctx.arc(x - 3 + sway * 0.5, bushY - 4 * growthScale, bushR * 0.68, 0, Math.PI * 2);
        ctx.fill();

        if (ripe) {
          // Glossy red ripe tomatoes
          for (const [tx, ty] of [
            [-5, -12],
            [5, -15],
            [0, -6],
          ]) {
            ctx.fillStyle = '#dc2626';
            ctx.beginPath();
            ctx.arc(x + tx + sway * 0.4, y + ty, 4.4, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#fca5a5';
            ctx.beginPath();
            ctx.arc(x + tx - 1.3 + sway * 0.4, y + ty - 1.3, 1.3, 0, Math.PI * 2);
            ctx.fill();
          }
        } else if (nearlyRipe) {
          // Green developing tomatoes!
          for (const [tx, ty] of [
            [-4, -11],
            [4, -14],
            [0, -6],
          ]) {
            ctx.fillStyle = '#84cc16';
            ctx.beginPath();
            ctx.arc(x + tx + sway * 0.4, y + ty, 3.6, 0, Math.PI * 2);
            ctx.fill();
          }
        } else if (tallOrBudding) {
          // Yellow tomato blossoms
          ctx.fillStyle = '#fde047';
          ctx.beginPath();
          ctx.arc(x + 3, bushY - 3, 2.4, 0, Math.PI * 2);
          ctx.arc(x - 4, bushY + 1, 2.0, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      break;
    }

    case 'potato': {
      const hills = [
        [-14, 1],
        [3, -7],
        [15, 2],
        [-2, 8],
      ];
      for (const [dx, dy] of hills) {
        const x = cx + dx;
        const y = cy + dy;
        // Soil mound + peeking golden potatoes in stages 4-5
        ctx.fillStyle = '#6b4226';
        ctx.beginPath();
        ctx.ellipse(x, y + 2, 10 * growthScale, 5 * growthScale, 0, 0, Math.PI * 2);
        ctx.fill();

        if (nearlyRipe) {
          const pr = ripe ? 4.8 : 3.2;
          ctx.fillStyle = '#d97706';
          ctx.beginPath();
          ctx.ellipse(x - 4, y + 2, pr, pr * 0.72, -0.2, 0, Math.PI * 2);
          ctx.ellipse(x + 4, y + 3, pr * 0.9, pr * 0.68, 0.25, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#fcd34d';
          ctx.beginPath();
          ctx.ellipse(x - 5, y + 1, pr * 0.35, pr * 0.25, 0, 0, Math.PI * 2);
          ctx.fill();
        }

        // Bushy leafy potato foliage
        const fh = 8 + growthScale * 11;
        ctx.fillStyle = '#166534';
        ctx.beginPath();
        ctx.arc(x + sway * 0.3, y - fh * 0.55, 5 + growthScale * 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#22c55e';
        ctx.beginPath();
        ctx.arc(x - 3 + sway * 0.4, y - fh * 0.78, 3.5 + growthScale * 4, 0, Math.PI * 2);
        ctx.fill();

        // Tiny white potato flowers at stage 3-4
        if (tallOrBudding && !ripe) {
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(x + 2 + sway * 0.4, y - fh * 0.85, 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      break;
    }

    case 'corn': {
      const stalks = [
        [-15, 0],
        [-2, -8],
        [13, -1],
        [-6, 8],
        [10, 7],
      ];
      // Dramatic height progression! 18px -> 30px -> 40px -> towering 50px golden corn stalks!
      const h = stage === 2 ? 18 : stage === 3 ? 30 : stage === 4 ? 40 : 50;
      for (let idx = 0; idx < stalks.length; idx++) {
        const [dx, dy] = stalks[idx];
        const x = cx + dx;
        const y = cy + dy;

        // Sturdy tapered corn stalk
        ctx.strokeStyle = ripe ? '#4d7c0f' : '#15803d';
        ctx.lineWidth = stage === 2 ? 2.8 : 3.8;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(x, y + 3);
        ctx.quadraticCurveTo(x + sway * 0.5, y - h * 0.5, x + sway * 1.1, y - h);
        ctx.stroke();

        // Broad arching corn blades (filled tapered leaves, much more realistic than thin lines!)
        const drawBlade = (fracY: number, dir: -1 | 1, len: number) => {
          const bx = x + sway * fracY;
          const by = y - h * fracY;
          ctx.fillStyle = dir === -1 ? '#16a34a' : '#22c55e';
          ctx.beginPath();
          ctx.moveTo(bx, by);
          ctx.quadraticCurveTo(bx + dir * len * 0.65, by - 7, bx + dir * len, by + 5);
          ctx.quadraticCurveTo(bx + dir * len * 0.55, by - 1, bx, by + 3.5);
          ctx.closePath();
          ctx.fill();
        };

        drawBlade(0.32, -1, 13);
        drawBlade(0.45, 1, 13);
        if (tallOrBudding) {
          drawBlade(0.68, -1, 12);
          drawBlade(0.78, 1, 11);
        }

        // Silky golden tassel plume on top from stage 3 onwards
        if (tallOrBudding) {
          const tx = x + sway * 1.1;
          const ty = y - h;
          ctx.strokeStyle = ripe ? '#eab308' : '#a3e635';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(tx, ty);
          ctx.lineTo(tx - 4, ty - 7);
          ctx.moveTo(tx, ty);
          ctx.lineTo(tx + 4, ty - 7);
          ctx.moveTo(tx, ty);
          ctx.lineTo(tx, ty - 9);
          ctx.stroke();
        }

        // Prominent plump golden corn cob with peeled-back green husks & kernel texture!
        if (nearlyRipe) {
          const side: -1 | 1 = idx % 2 === 0 ? 1 : -1;
          const cobX = x + side * 5.5 + sway * 0.55;
          const cobY = y - h * 0.52;
          const cobW = ripe ? 5.6 : 3.8;
          const cobH = ripe ? 11.5 : 7.5;
          const tilt = side * 0.32;

          ctx.save();
          ctx.translate(cobX, cobY);
          ctx.rotate(tilt);

          // Golden cob body
          ctx.fillStyle = ripe ? '#facc15' : '#bef264';
          ctx.beginPath();
          ctx.ellipse(0, 0, cobW, cobH, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = ripe ? '#b45309' : '#4d7c0f';
          ctx.lineWidth = 1.2;
          ctx.stroke();

          // Distinct golden kernel rows when ripe!
          if (ripe) {
            ctx.fillStyle = '#fef08a';
            for (let ky = -7; ky <= 5; ky += 3.5) {
              ctx.fillRect(-3, ky, 2, 2);
              ctx.fillRect(0.8, ky + 1, 2, 2);
            }
            ctx.strokeStyle = '#ca8a04';
            ctx.lineWidth = 0.8;
            ctx.beginPath();
            ctx.moveTo(-cobW * 0.7, -3);
            ctx.lineTo(cobW * 0.7, -3);
            ctx.moveTo(-cobW * 0.7, 1.5);
            ctx.lineTo(cobW * 0.7, 1.5);
            ctx.moveTo(0, -cobH * 0.75);
            ctx.lineTo(0, cobH * 0.75);
            ctx.stroke();

            // Golden silk tuft at cob tip
            ctx.strokeStyle = '#fde047';
            ctx.lineWidth = 1.3;
            ctx.beginPath();
            ctx.moveTo(0, -cobH);
            ctx.lineTo(-2, -cobH - 4);
            ctx.moveTo(0, -cobH);
            ctx.lineTo(2, -cobH - 4);
            ctx.stroke();
          }

          // Peeled-back green husk leaves cradling the bottom of the cob!
          ctx.fillStyle = '#16a34a';
          ctx.beginPath();
          ctx.moveTo(-cobW * 0.9, cobH * 0.15);
          ctx.quadraticCurveTo(-cobW * 1.45, cobH * 0.65, 0, cobH * 1.05);
          ctx.quadraticCurveTo(cobW * 1.45, cobH * 0.65, cobW * 0.9, cobH * 0.15);
          ctx.quadraticCurveTo(0, cobH * 0.55, -cobW * 0.9, cobH * 0.15);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
      }
      break;
    }

    case 'strawberry': {
      const plants = [
        [-14, 0],
        [2, -7],
        [15, 2],
        [-2, 8],
      ];
      for (const [dx, dy] of plants) {
        const x = cx + dx;
        const y = cy + dy;
        ctx.fillStyle = '#15803d';
        ctx.beginPath();
        ctx.ellipse(x, y - 3, 7 + growthScale * 5.5, 4.5 + growthScale * 3.2, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#22c55e';
        ctx.beginPath();
        ctx.ellipse(
          x - 2 + sway * 0.3,
          y - 5.5,
          5 + growthScale * 4.2,
          3.2 + growthScale * 2.5,
          0,
          0,
          Math.PI * 2,
        );
        ctx.fill();

        if (ripe) {
          for (const [bx, by] of [
            [-5, -2],
            [5, -3],
            [0, 2],
          ]) {
            ctx.fillStyle = '#e11d48';
            ctx.beginPath();
            ctx.arc(x + bx, y + by, 4, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#fef08a';
            ctx.fillRect(x + bx - 1, y + by - 1, 1.3, 1.3);
            ctx.fillRect(x + bx + 1, y + by + 1, 1.3, 1.3);
          }
        } else if (nearlyRipe) {
          // Pale green/blushing berries
          for (const [bx, by] of [
            [-4, -2],
            [4, -3],
          ]) {
            ctx.fillStyle = '#fda4af';
            ctx.beginPath();
            ctx.arc(x + bx, y + by, 3.2, 0, Math.PI * 2);
            ctx.fill();
          }
        } else if (tallOrBudding) {
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(x - 3, y - 6, 2.6, 0, Math.PI * 2);
          ctx.arc(x + 4, y - 4, 2.3, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      break;
    }

    case 'pepper': {
      const bushes = [
        [-14, 1],
        [4, -7],
        [14, 4],
      ];
      for (const [dx, dy] of bushes) {
        const x = cx + dx;
        const y = cy + dy;
        const h = 10 + growthScale * 15;
        // Woody stem
        ctx.strokeStyle = '#166534';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(x, y + 3);
        ctx.lineTo(x + sway * 0.3, y - h * 0.7);
        ctx.stroke();

        // Lush dark green pepper canopy
        const r = 6 + growthScale * 6.5;
        ctx.fillStyle = '#15803d';
        ctx.beginPath();
        ctx.arc(x + sway * 0.35, y - h * 0.65, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#22c55e';
        ctx.beginPath();
        ctx.arc(x - 3 + sway * 0.4, y - h * 0.82, r * 0.68, 0, Math.PI * 2);
        ctx.fill();

        if (ripe) {
          // Glossy red & golden bell peppers hanging!
          const peps: Array<[number, number, string]> = [
            [-5, -h * 0.5, '#ef4444'],
            [5, -h * 0.58, '#facc15'],
            [0, -h * 0.32, '#ef4444'],
          ];
          for (const [px, py, col] of peps) {
            ctx.fillStyle = col;
            ctx.beginPath();
            ctx.roundRect(x + px - 3.6 + sway * 0.35, y + py - 4.2, 7.2, 8.8, 3.2);
            ctx.fill();
            ctx.fillStyle = 'rgba(255,255,255,0.45)';
            ctx.fillRect(x + px - 2 + sway * 0.35, y + py - 2.6, 1.5, 4);
          }
        } else if (nearlyRipe) {
          // Developing green bell peppers
          for (const [px, py] of [
            [-4, -h * 0.48],
            [4, -h * 0.52],
          ]) {
            ctx.fillStyle = '#4ade80';
            ctx.beginPath();
            ctx.roundRect(x + px - 3 + sway * 0.35, y + py - 3.5, 6, 7, 2.5);
            ctx.fill();
          }
        } else if (tallOrBudding) {
          ctx.fillStyle = '#fef9c3';
          ctx.beginPath();
          ctx.arc(x + 3, y - h * 0.8, 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      break;
    }

    case 'blueberry': {
      const bushes = [
        [-12, 1],
        [8, -5],
        [4, 7],
      ];
      for (const [dx, dy] of bushes) {
        const x = cx + dx;
        const y = cy + dy;
        const r = 7 + growthScale * 7.5;
        ctx.fillStyle = '#166534';
        ctx.beginPath();
        ctx.arc(x + sway * 0.3, y - (5 + growthScale * 5), r, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#15803d';
        ctx.beginPath();
        ctx.arc(x - 4 + sway * 0.4, y - (8 + growthScale * 6), r * 0.68, 0, Math.PI * 2);
        ctx.fill();

        if (ripe) {
          for (const [bx, by] of [
            [-6, -10],
            [4, -12],
            [-1, -5],
            [7, -6],
            [-5, -3],
          ]) {
            ctx.fillStyle = '#3730a3';
            ctx.beginPath();
            ctx.arc(x + bx + sway * 0.3, y + by, 3.2, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#818cf8';
            ctx.beginPath();
            ctx.arc(x + bx - 1 + sway * 0.3, y + by - 1, 1.1, 0, Math.PI * 2);
            ctx.fill();
          }
        } else if (nearlyRipe) {
          for (const [bx, by] of [
            [-4, -9],
            [4, -10],
          ]) {
            ctx.fillStyle = '#a5b4fc';
            ctx.beginPath();
            ctx.arc(x + bx + sway * 0.3, y + by, 2.5, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
      break;
    }

    case 'broccoli': {
      const heads = [
        [-13, 1],
        [4, -7],
        [14, 3],
        [-2, 8],
      ];
      for (const [dx, dy] of heads) {
        const x = cx + dx;
        const y = cy + dy;
        const r = 6 + growthScale * 7;
        // Broad blue-green outer broccoli leaves
        ctx.fillStyle = '#0f766e';
        for (const a of [-0.7, 0, 0.7, Math.PI - 0.5, Math.PI + 0.5]) {
          ctx.beginPath();
          ctx.ellipse(
            x + Math.cos(a) * (r * 0.65) + sway * 0.2,
            y - 2 + Math.sin(a) * (r * 0.35),
            r * 0.62,
            r * 0.35,
            a,
            0,
            Math.PI * 2,
          );
          ctx.fill();
        }
        // Plump dark-green broccoli florets crown (swells dramatically at stages 3-5!)
        if (tallOrBudding) {
          const cr = ripe ? 7.5 : nearlyRipe ? 5.8 : 4.0;
          ctx.fillStyle = '#15803d';
          ctx.beginPath();
          ctx.arc(x + sway * 0.2, y - 6 - growthScale * 3, cr, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#16a34a';
          for (const [fx, fy] of [
            [-cr * 0.45, -1],
            [cr * 0.42, -1.5],
            [0, -cr * 0.35],
          ]) {
            ctx.beginPath();
            ctx.arc(x + fx + sway * 0.2, y - 6 - growthScale * 3 + fy, cr * 0.48, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
      break;
    }

    case 'pumpkin': {
      // Sprawling vine grows wider from stage 2 -> 5
      ctx.strokeStyle = '#15803d';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(cx - 24 * growthScale, cy + 2);
      ctx.quadraticCurveTo(cx - 4, cy - 12 * growthScale, cx + 22 * growthScale, cy + 4);
      ctx.stroke();

      // Broad pumpkin leaves
      ctx.fillStyle = '#16a34a';
      for (const [lx, ly] of [
        [-18, -3],
        [18, -2],
        [0, -10],
        [-10, 9],
      ]) {
        ctx.beginPath();
        ctx.ellipse(
          cx + lx * growthScale,
          cy + ly * growthScale,
          8.5 * growthScale,
          5.5 * growthScale,
          0.2,
          0,
          Math.PI * 2,
        );
        ctx.fill();
      }

      if (ripe) {
        drawPumpkinFruit(ctx, cx - 7, cy + 2, 13, 10);
        drawPumpkinFruit(ctx, cx + 11, cy - 3, 10.5, 8.5);
      } else if (nearlyRipe) {
        // Swelling pale-orange pumpkin!
        drawPumpkinFruit(ctx, cx - 4, cy + 1, 10, 7.8, '#d97706', '#f59e0b');
      } else if (tallOrBudding) {
        // Growing green baby pumpkin + yellow squash blossom
        drawPumpkinFruit(ctx, cx, cy, 6.8, 5.4, '#4d7c0f', '#65a30d');
        ctx.fillStyle = '#facc15';
        ctx.beginPath();
        ctx.arc(cx + 12, cy - 5, 3, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'eggplant': {
      const bushes = [
        [-13, 1],
        [4, -7],
        [14, 4],
      ];
      for (const [dx, dy] of bushes) {
        const x = cx + dx;
        const y = cy + dy;
        const h = 12 + growthScale * 17;
        // Tall stem
        ctx.strokeStyle = '#14532d';
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.moveTo(x, y + 3);
        ctx.lineTo(x + sway * 0.35, y - h * 0.72);
        ctx.stroke();

        // Deep green velvety leaves
        const r = 6.5 + growthScale * 6.5;
        ctx.fillStyle = '#166534';
        ctx.beginPath();
        ctx.arc(x + sway * 0.4, y - h * 0.68, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#15803d';
        ctx.beginPath();
        ctx.arc(x - 3 + sway * 0.45, y - h * 0.85, r * 0.68, 0, Math.PI * 2);
        ctx.fill();

        if (ripe) {
          // Glossy royal-purple hanging eggplants!
          for (const [ex, ey] of [
            [-5, -h * 0.46],
            [5, -h * 0.54],
          ]) {
            ctx.fillStyle = '#581c87';
            ctx.beginPath();
            ctx.ellipse(x + ex + sway * 0.4, y + ey, 4.2, 7.2, 0.15, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#a855f7';
            ctx.beginPath();
            ctx.ellipse(x + ex - 1.3 + sway * 0.4, y + ey - 1.5, 1.3, 3.4, 0.15, 0, Math.PI * 2);
            ctx.fill();
            // Green calyx cap
            ctx.fillStyle = '#22c55e';
            ctx.beginPath();
            ctx.ellipse(x + ex + sway * 0.4, y + ey - 6.5, 3.2, 1.8, 0, 0, Math.PI * 2);
            ctx.fill();
          }
        } else if (nearlyRipe) {
          ctx.fillStyle = '#7e22ce';
          ctx.beginPath();
          ctx.ellipse(x + 3 + sway * 0.4, y - h * 0.5, 3.0, 5.2, 0.15, 0, Math.PI * 2);
          ctx.fill();
        } else if (tallOrBudding) {
          // Violet star-shaped eggplant blossoms!
          ctx.fillStyle = '#c084fc';
          ctx.beginPath();
          ctx.arc(x + 3 + sway * 0.4, y - h * 0.82, 2.8, 0, Math.PI * 2);
          ctx.arc(x - 4 + sway * 0.4, y - h * 0.72, 2.4, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      break;
    }

    case 'watermelon': {
      ctx.strokeStyle = '#15803d';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(cx - 24 * growthScale, cy + 4);
      ctx.quadraticCurveTo(cx, cy - 12 * growthScale, cx + 24 * growthScale, cy + 2);
      ctx.stroke();

      ctx.fillStyle = '#22c55e';
      for (const [lx, ly] of [
        [-18, -1],
        [18, 0],
        [-4, -10],
        [10, 9],
      ]) {
        ctx.beginPath();
        ctx.ellipse(
          cx + lx * growthScale,
          cy + ly * growthScale,
          8 * growthScale,
          5 * growthScale,
          -0.2,
          0,
          Math.PI * 2,
        );
        ctx.fill();
      }

      if (ripe) {
        drawWatermelonFruit(ctx, cx - 6, cy + 2, 14, 10);
        drawWatermelonFruit(ctx, cx + 12, cy - 4, 11, 8);
      } else if (nearlyRipe) {
        drawWatermelonFruit(ctx, cx - 3, cy + 1, 10.5, 7.5);
      } else if (tallOrBudding) {
        drawWatermelonFruit(ctx, cx, cy + 1, 6.5, 4.8);
      }
      break;
    }
  }
}

function drawPumpkinFruit(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rx: number,
  ry: number,
  color = '#ea580c',
  highlight = '#fb923c',
): void {
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.beginPath();
  ctx.ellipse(x, y + ry * 0.75, rx * 0.9, ry * 0.4, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x - rx * 0.35, y, rx * 0.65, ry, 0, 0, Math.PI * 2);
  ctx.ellipse(x + rx * 0.35, y, rx * 0.65, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = highlight;
  ctx.beginPath();
  ctx.ellipse(x, y, rx * 0.55, ry * 1.03, 0, 0, Math.PI * 2);
  ctx.fill();

  // Stem
  ctx.strokeStyle = '#365314';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x, y - ry + 1);
  ctx.quadraticCurveTo(x + 2, y - ry - 6, x + 5, y - ry - 5);
  ctx.stroke();
}

function drawWatermelonFruit(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rx: number,
  ry: number,
): void {
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.beginPath();
  ctx.ellipse(x, y + ry * 0.75, rx * 0.9, ry * 0.4, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#15803d';
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, -0.15, 0, Math.PI * 2);
  ctx.fill();

  // Light green stripes
  ctx.strokeStyle = '#86efac';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x - rx * 0.7, y - ry * 0.25);
  ctx.quadraticCurveTo(x, y - ry * 0.5, x + rx * 0.7, y - ry * 0.15);
  ctx.moveTo(x - rx * 0.7, y + ry * 0.25);
  ctx.quadraticCurveTo(x, y + ry * 0.45, x + rx * 0.7, y + ry * 0.2);
  ctx.stroke();
}

function drawStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  color: string,
): void {
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (i * Math.PI) / 4;
    const px = cx + Math.cos(angle) * r;
    const py = cy + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
}

/** Draw the customizable Farmer character at screen/world position (cx, cy) */
export function drawFarmer(
  ctx: CanvasRenderingContext2D,
  config: FarmerConfig,
  entity: Pick<FarmerEntity, 'facing' | 'walkCycle' | 'isMoving' | 'actionAnim'>,
  cx: number,
  cy: number,
  scale = 1,
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);

  const bob = entity.isMoving ? Math.abs(Math.sin(entity.walkCycle * 10)) * 4.5 : 0;
  const legSwing = entity.isMoving ? Math.sin(entity.walkCycle * 10) * 5 : 0;
  const armSwing = entity.actionAnim > 0 ? Math.sin(entity.actionAnim * 18) * 9 : -legSwing * 0.8;
  const facingLeft = entity.facing === 'sw' || entity.facing === 'nw';

  // Ground shadow
  ctx.fillStyle = 'rgba(0,0,0,0.24)';
  ctx.beginPath();
  ctx.ellipse(0, 4, 15, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.translate(0, -bob);
  if (facingLeft) {
    ctx.scale(-1, 1);
  }

  // Boots & legs
  ctx.strokeStyle = config.overallsColor;
  ctx.lineWidth = 5.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-4, -14);
  ctx.lineTo(-4 - legSwing * 0.5, -2);
  ctx.moveTo(4, -14);
  ctx.lineTo(4 + legSwing * 0.5, -2);
  ctx.stroke();

  // Brown boots
  ctx.fillStyle = '#5c3317';
  ctx.beginPath();
  ctx.ellipse(-4 - legSwing * 0.5, 0, 4.5, 2.8, 0, 0, Math.PI * 2);
  ctx.ellipse(4 + legSwing * 0.5, 0, 4.5, 2.8, 0, 0, Math.PI * 2);
  ctx.fill();

  // Back arm
  ctx.strokeStyle = config.shirtColor;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-8, -28);
  ctx.lineTo(-12 - armSwing * 0.4, -16);
  ctx.stroke();

  // Torso (shirt)
  ctx.fillStyle = config.shirtColor;
  ctx.beginPath();
  ctx.roundRect(-10, -33, 20, 20, 6);
  ctx.fill();

  const isGirl = config.gender === 'girl';

  // Overalls bib & straps (with flared country overall skirt for Girl farmer!)
  ctx.fillStyle = config.overallsColor;
  if (isGirl) {
    ctx.beginPath();
    ctx.moveTo(-9, -24);
    ctx.lineTo(9, -24);
    ctx.lineTo(13, -10);
    ctx.lineTo(-13, -10);
    ctx.closePath();
    ctx.fill();
    // Cute white country ruffle hem
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-12.5, -10);
    ctx.lineTo(12.5, -10);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.roundRect(-9, -24, 18, 12, 4);
    ctx.fill();
  }
  ctx.fillRect(-7, -32, 3.5, 10);
  ctx.fillRect(3.5, -32, 3.5, 10);
  // Gold overall buttons
  ctx.fillStyle = '#facc15';
  ctx.beginPath();
  ctx.arc(-5.2, -24, 1.4, 0, Math.PI * 2);
  ctx.arc(5.2, -24, 1.4, 0, Math.PI * 2);
  ctx.fill();

  // Front arm
  ctx.strokeStyle = config.shirtColor;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(8, -28);
  ctx.lineTo(13 + armSwing * 0.5, -16 - (entity.actionAnim > 0 ? 5 : 0));
  ctx.stroke();
  // Hand
  ctx.fillStyle = config.skinTone;
  ctx.beginPath();
  ctx.arc(13 + armSwing * 0.5, -15 - (entity.actionAnim > 0 ? 5 : 0), 3.2, 0, Math.PI * 2);
  ctx.fill();

  // Head
  ctx.fillStyle = config.skinTone;
  ctx.beginPath();
  ctx.arc(0, -43, 11.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.12)';
  ctx.lineWidth = 1;
  ctx.stroke();

  // Eyes & warm smile
  ctx.fillStyle = '#1f2937';
  ctx.beginPath();
  ctx.arc(-3, -43, 1.6, 0, Math.PI * 2);
  ctx.arc(4.5, -43, 1.6, 0, Math.PI * 2);
  ctx.fill();

  if (isGirl) {
    // Cute tiny eyelashes
    ctx.strokeStyle = '#1f2937';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-4.4, -44.2);
    ctx.lineTo(-5.8, -45.4);
    ctx.moveTo(5.8, -44.2);
    ctx.lineTo(7.2, -45.4);
    ctx.stroke();
  }

  // Rosy cheeks
  ctx.fillStyle = isGirl ? 'rgba(244, 114, 182, 0.5)' : 'rgba(244, 114, 182, 0.35)';
  ctx.beginPath();
  ctx.arc(-5.5, -40, 2.2, 0, Math.PI * 2);
  ctx.arc(6.5, -40, 2.2, 0, Math.PI * 2);
  ctx.fill();

  // Smile
  ctx.strokeStyle = '#7c2d12';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(1, -40.5, 3.2, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();

  // Hair
  ctx.fillStyle = config.hairColor;
  if (config.hairStyle === 'short') {
    ctx.beginPath();
    ctx.arc(0, -45.5, 11.2, Math.PI * 0.95, Math.PI * 2.05);
    ctx.fill();
  } else if (config.hairStyle === 'bob') {
    ctx.beginPath();
    ctx.arc(0, -45, 12.2, Math.PI * 0.78, Math.PI * 2.22);
    ctx.fill();
    ctx.fillRect(-12, -45, 4.5, 11);
    ctx.fillRect(7.5, -45, 4.5, 9);
  } else if (config.hairStyle === 'ponytail') {
    ctx.beginPath();
    ctx.arc(0, -45.5, 11.5, Math.PI * 0.9, Math.PI * 2.1);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(-13, -42, 4.5, 7, 0.4, 0, Math.PI * 2);
    ctx.fill();
  } else if (config.hairStyle === 'curly') {
    for (const [hx, hy] of [
      [-9, -49],
      [-4, -53],
      [3, -53],
      [9, -49],
      [-10, -43],
    ]) {
      ctx.beginPath();
      ctx.arc(hx, hy, 4.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Hat
  if (config.hat === 'straw') {
    // Wide golden straw hat
    ctx.fillStyle = '#eab308';
    ctx.beginPath();
    ctx.ellipse(0, -51, 20, 6.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#a16207';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.arc(0, -52, 10.5, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Red hat ribbon
    ctx.strokeStyle = '#dc2626';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-10, -52);
    ctx.lineTo(10, -52);
    ctx.stroke();
  } else if (config.hat === 'cap') {
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.arc(0, -49, 11.5, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(8, -49, 9, 3.2, 0.08, 0, Math.PI * 2);
    ctx.fill();
  } else if (config.hat === 'bonnet') {
    ctx.fillStyle = '#fbcfe8';
    ctx.beginPath();
    ctx.arc(-1, -48, 13.5, Math.PI * 0.85, Math.PI * 2.08);
    ctx.fill();
    ctx.strokeStyle = '#f472b6';
    ctx.lineWidth = 1.8;
    ctx.stroke();
  }

  ctx.restore();
}

/** Draw subtle white wooden picket fence along the outer perimeter of the farm */
export function drawPerimeterFence(ctx: CanvasRenderingContext2D, worldSize: number): void {
  const drawPost = (gx: number, gy: number) => {
    const x = (gx - gy) * HALF_W;
    const y = (gx + gy) * HALF_H;
    ctx.fillStyle = '#fef3c7';
    ctx.strokeStyle = '#b45309';
    ctx.lineWidth = 1.2;
    ctx.fillRect(x - 3, y - 18, 6, 18);
    ctx.strokeRect(x - 3, y - 18, 6, 18);
  };

  const drawRail = (x1: number, y1: number, x2: number, y2: number) => {
    const p1x = (x1 - y1) * HALF_W;
    const p1y = (x1 + y1) * HALF_H;
    const p2x = (x2 - y2) * HALF_W;
    const p2y = (x2 + y2) * HALF_H;
    ctx.strokeStyle = '#fde68a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(p1x, p1y - 12);
    ctx.lineTo(p2x, p2y - 12);
    ctx.moveTo(p1x, p1y - 6);
    ctx.lineTo(p2x, p2y - 6);
    ctx.stroke();
  };

  // Top-left & top-right rails
  drawRail(-0.4, -0.4, worldSize - 0.6, -0.4);
  drawRail(-0.4, -0.4, -0.4, worldSize - 0.6);

  for (let i = 0; i <= worldSize; i += 2) {
    drawPost(i - 0.4, -0.4);
    drawPost(-0.4, i - 0.4);
  }
}

/** Draw a permanent fruit-bearing orchard tree (Apple, Orange, or Cherry) */
export function drawOrchardTree(
  ctx: CanvasRenderingContext2D,
  tree: OrchardTree,
  cx: number,
  cy: number,
  time: number,
): void {
  const sway = Math.sin(time * 1.9 + cx * 0.03) * 2.2;
  const ripe = tree.progress >= 1;
  const budding = tree.progress >= 0.45 && !ripe;

  // Ground shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
  ctx.beginPath();
  ctx.ellipse(cx + 3, cy + 7, 30, 14, 0, 0, Math.PI * 2);
  ctx.fill();

  // Soil ring at base
  ctx.fillStyle = '#7c4d29';
  ctx.beginPath();
  ctx.ellipse(cx, cy + 5, 13, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  // Sturdy trunk
  ctx.fillStyle = '#78350f';
  ctx.beginPath();
  ctx.moveTo(cx - 7, cy + 6);
  ctx.lineTo(cx - 5, cy - 30);
  ctx.lineTo(cx + 5, cy - 30);
  ctx.lineTo(cx + 8, cy + 6);
  ctx.closePath();
  ctx.fill();

  // Canopy colors tailored by species
  const canopy =
    tree.treeId === 'cherry'
      ? ['#15803d', '#16a34a', '#22c55e']
      : tree.treeId === 'orange'
        ? ['#166534', '#15803d', '#22c55e']
        : ['#15803d', '#22c55e', '#4ade80'];

  const puffs = [
    { dx: -17, dy: -35, r: 20, c: canopy[0] },
    { dx: 17, dy: -34, r: 19, c: canopy[0] },
    { dx: 0, dy: -52, r: 24, c: canopy[1] },
    { dx: -9, dy: -45, r: 18, c: canopy[1] },
    { dx: 10, dy: -44, r: 17, c: canopy[2] },
  ];
  for (const p of puffs) {
    ctx.fillStyle = p.c;
    ctx.beginPath();
    ctx.arc(cx + p.dx + sway, cy + p.dy, p.r, 0, Math.PI * 2);
    ctx.fill();
  }

  const spots = [
    [-14, -36],
    [13, -34],
    [0, -54],
    [-7, -45],
    [9, -46],
    [-2, -32],
  ];

  if (budding) {
    // Pretty tree blossoms
    const blossomColor = tree.treeId === 'cherry' ? '#fbcfe8' : '#fef9c3';
    ctx.fillStyle = blossomColor;
    for (const [fx, fy] of spots) {
      ctx.beginPath();
      ctx.arc(cx + fx + sway, cy + fy, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (ripe) {
    // Vibrant ripe fruit clusters
    const fruitColor =
      tree.treeId === 'apple' ? '#dc2626' : tree.treeId === 'orange' ? '#f97316' : '#be123c';
    const shineColor =
      tree.treeId === 'apple' ? '#fca5a5' : tree.treeId === 'orange' ? '#fed7aa' : '#fda4af';

    for (const [fx, fy] of spots) {
      const px = cx + fx + sway;
      const py = cy + fy;
      if (tree.treeId === 'cherry') {
        ctx.fillStyle = fruitColor;
        ctx.beginPath();
        ctx.arc(px - 2.4, py + 1, 3.3, 0, Math.PI * 2);
        ctx.arc(px + 2.4, py + 1.5, 3.3, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = fruitColor;
        ctx.beginPath();
        ctx.arc(px, py, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = shineColor;
        ctx.beginPath();
        ctx.arc(px - 1.5, py - 1.5, 1.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Golden harvest sparkles
    const pulse = 0.75 + Math.sin(time * 5 + cx) * 0.25;
    const bounce = Math.sin(time * 4 + cx * 0.1) * 3;
    ctx.save();
    ctx.globalAlpha = pulse;
    drawStar(ctx, cx + 24, cy - 60 + bounce, 6.5, 3, '#fde047');
    drawStar(ctx, cx - 22, cy - 52 - bounce * 0.6, 4.5, 2.2, '#ffffff');
    ctx.restore();
  }
}

/** Draw roaming farm animals (Chicken, Sheep, Cow, Pig) with ready-to-collect bubble */
export function drawAnimal(
  ctx: CanvasRenderingContext2D,
  animal: AnimalEntity,
  cx: number,
  cy: number,
  time: number,
): void {
  const moving = Math.hypot(animal.targetX - animal.x, animal.targetY - animal.y) > 0.08;
  const hop = animal.hopAnim && animal.hopAnim > 0 ? Math.sin(animal.hopAnim * Math.PI * 2) * 12 : 0;
  const bob =
    (moving ? Math.abs(Math.sin(animal.walkCycle * 9)) * 3.5 : Math.sin(time * 2.5 + animal.uid) * 0.8) +
    Math.max(0, hop);

  ctx.save();
  ctx.translate(cx, cy);

  // Ground shadow
  ctx.fillStyle = 'rgba(0,0,0,0.2)';
  const shadowRx = animal.type === 'chicken' ? 11 : animal.type === 'cow' ? 20 : 16;
  ctx.beginPath();
  ctx.ellipse(0, 4, shadowRx, shadowRx * 0.45, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(0, -bob);
  if (animal.facingLeft) {
    ctx.scale(-1, 1);
  }

  switch (animal.type) {
    case 'chicken': {
      // Legs
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-3, -4);
      ctx.lineTo(-3, 2);
      ctx.moveTo(3, -4);
      ctx.lineTo(3, 2);
      ctx.stroke();
      // Plump white body
      ctx.fillStyle = '#fffbeb';
      ctx.beginPath();
      ctx.ellipse(-1, -10, 10, 8, -0.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#d6d3d1';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      // Wing
      ctx.fillStyle = '#fef3c7';
      ctx.beginPath();
      ctx.ellipse(-3, -9, 5.5, 3.8, 0.2, 0, Math.PI * 2);
      ctx.fill();
      // Head
      ctx.fillStyle = '#fffbeb';
      ctx.beginPath();
      ctx.arc(8, -17, 6, 0, Math.PI * 2);
      ctx.fill();
      // Red comb
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.arc(7, -23, 2.5, 0, Math.PI * 2);
      ctx.arc(10, -22, 2.2, 0, Math.PI * 2);
      ctx.fill();
      // Beak & eye
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      ctx.moveTo(13, -17);
      ctx.lineTo(18, -15.5);
      ctx.lineTo(13, -14);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#1f2937';
      ctx.beginPath();
      ctx.arc(10, -17.5, 1.3, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'sheep': {
      // Dark legs
      ctx.strokeStyle = '#374151';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-8, -6);
      ctx.lineTo(-8, 2);
      ctx.moveTo(-2, -6);
      ctx.lineTo(-2, 2);
      ctx.moveTo(6, -6);
      ctx.lineTo(6, 2);
      ctx.stroke();
      // Fluffy wool cloud body
      ctx.fillStyle = '#f8fafc';
      for (const [wx, wy, r] of [
        [-8, -14, 9],
        [0, -16, 10.5],
        [8, -14, 9],
        [-3, -10, 8],
        [5, -10, 8],
      ]) {
        ctx.beginPath();
        ctx.arc(wx, wy, r, 0, Math.PI * 2);
        ctx.fill();
      }
      // Head
      ctx.fillStyle = '#374151';
      ctx.beginPath();
      ctx.ellipse(15, -16, 6.5, 5.5, 0.2, 0, Math.PI * 2);
      ctx.fill();
      // Wool tuft on head
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(13, -21, 4, 0, Math.PI * 2);
      ctx.fill();
      // Eye
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(17.5, -17, 1.4, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'cow': {
      // Legs
      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(-12, -8);
      ctx.lineTo(-12, 3);
      ctx.moveTo(-5, -8);
      ctx.lineTo(-5, 3);
      ctx.moveTo(7, -8);
      ctx.lineTo(7, 3);
      ctx.moveTo(13, -8);
      ctx.lineTo(13, 3);
      ctx.stroke();
      // White cow body
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.roundRect(-16, -24, 32, 18, 8);
      ctx.fill();
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      // Black dairy spots
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.ellipse(-6, -18, 6, 4.5, 0.2, 0, Math.PI * 2);
      ctx.ellipse(6, -13, 5, 4, -0.3, 0, Math.PI * 2);
      ctx.fill();
      // Head
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.roundRect(12, -29, 12, 12, 5);
      ctx.fill();
      // Pink muzzle
      ctx.fillStyle = '#fbcfe8';
      ctx.beginPath();
      ctx.ellipse(22, -21, 4.5, 3.8, 0, 0, Math.PI * 2);
      ctx.fill();
      // Horns & eye
      ctx.fillStyle = '#fde68a';
      ctx.beginPath();
      ctx.arc(14, -30, 2.2, 0, Math.PI * 2);
      ctx.arc(20, -30, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1f2937';
      ctx.beginPath();
      ctx.arc(19.5, -25, 1.5, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'pig': {
      // Trotters
      ctx.strokeStyle = '#db2777';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-9, -6);
      ctx.lineTo(-9, 2);
      ctx.moveTo(-3, -6);
      ctx.lineTo(-3, 2);
      ctx.moveTo(6, -6);
      ctx.lineTo(6, 2);
      ctx.stroke();
      // Plump pink body
      ctx.fillStyle = '#f9a8d4';
      ctx.beginPath();
      ctx.ellipse(0, -13, 14, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#f472b6';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      // Head
      ctx.fillStyle = '#f9a8d4';
      ctx.beginPath();
      ctx.arc(13, -16, 7.5, 0, Math.PI * 2);
      ctx.fill();
      // Snout
      ctx.fillStyle = '#f472b6';
      ctx.beginPath();
      ctx.ellipse(20, -15, 4, 3.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#9d174d';
      ctx.beginPath();
      ctx.arc(19, -15.2, 0.9, 0, Math.PI * 2);
      ctx.arc(21.2, -15.2, 0.9, 0, Math.PI * 2);
      ctx.fill();
      // Eye
      ctx.fillStyle = '#1f2937';
      ctx.beginPath();
      ctx.arc(15, -18, 1.4, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'dog': {
      // Wagging tail!
      const wag = Math.sin(time * 14 + animal.uid) * 4;
      ctx.strokeStyle = '#b45309';
      ctx.lineWidth = 3.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-12, -14);
      ctx.quadraticCurveTo(-19, -22 + wag * 0.5, -16, -26 + wag);
      ctx.stroke();

      // Legs
      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(-8, -7);
      ctx.lineTo(-8, 2);
      ctx.moveTo(-2, -7);
      ctx.lineTo(-2, 2);
      ctx.moveTo(6, -7);
      ctx.lineTo(6, 2);
      ctx.moveTo(11, -7);
      ctx.lineTo(11, 2);
      ctx.stroke();

      // Golden coat body
      ctx.fillStyle = '#d97706';
      ctx.beginPath();
      ctx.ellipse(0, -13, 13, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#92400e';
      ctx.lineWidth = 1.4;
      ctx.stroke();

      // Cute red farm bandana
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.moveTo(7, -19);
      ctx.lineTo(14, -14);
      ctx.lineTo(7, -9);
      ctx.closePath();
      ctx.fill();

      // Head & snout
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      ctx.arc(13, -20, 7.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fde68a';
      ctx.beginPath();
      ctx.ellipse(19, -18, 4.5, 3.2, 0, 0, Math.PI * 2);
      ctx.fill();
      // Floppy ear
      ctx.fillStyle = '#92400e';
      ctx.beginPath();
      ctx.ellipse(9, -19, 3.2, 6, 0.25, 0, Math.PI * 2);
      ctx.fill();
      // Nose & happy eye
      ctx.fillStyle = '#1f2937';
      ctx.beginPath();
      ctx.arc(22, -19, 1.8, 0, Math.PI * 2);
      ctx.arc(15.5, -21.5, 1.4, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
  }
  ctx.restore();

  // Floating product bubble when ready to collect (dogs don't produce Barn goods)
  if (animal.type !== 'dog' && animal.progress >= 1) {
    const def = ANIMAL_MAP[animal.type];
    const floatY = -42 + Math.sin(time * 4.5 + animal.uid) * 3.5;
    ctx.fillStyle = '#fef9c3';
    ctx.beginPath();
    ctx.arc(0, floatY, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#eab308';
    ctx.lineWidth = 2.4;
    ctx.stroke();

    ctx.font = '15px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(def.productEmoji, 0, floatY + 1);
  } else if (animal.speechText && (animal.speechTimer ?? 0) > 0) {
    // Cute comic thought/speech bubble!
    ctx.save();
    ctx.font = '700 10.5px "Nunito", sans-serif';
    const text = animal.speechText;
    const tw = ctx.measureText(text).width + 14;
    const by = -44;
    ctx.fillStyle = 'rgba(255, 253, 245, 0.95)';
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(-tw / 2, by - 11, tw, 20, 10);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#4a2b13';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 0, by - 0.5);
    ctx.restore();
  }

  ctx.restore();
}

export interface FenceNeighbors {
  nw: boolean; // (x - 1, y)
  se: boolean; // (x + 1, y)
  ne: boolean; // (x, y - 1)
  sw: boolean; // (x, y + 1)
}

/** Draw an auto-connecting isometric 1x1 wooden fence section */
export function drawWoodenFence(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  neighbors: FenceNeighbors = { nw: false, se: false, ne: false, sw: false },
): void {
  const hasAny = neighbors.nw || neighbors.se || neighbors.ne || neighbors.sw;

  const drawRailTo = (tx: number, ty: number) => {
    // Rail shadow on ground
    ctx.strokeStyle = 'rgba(0,0,0,0.14)';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx, cy + 3);
    ctx.lineTo(tx, ty + 3);
    ctx.stroke();

    // Dark wood rail base (upper + lower)
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 5.5;
    ctx.beginPath();
    ctx.moveTo(cx, cy - 17);
    ctx.lineTo(tx, ty - 17);
    ctx.moveTo(cx, cy - 8);
    ctx.lineTo(tx, ty - 8);
    ctx.stroke();

    // Warm wood rail highlight
    ctx.strokeStyle = '#d97706';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(cx, cy - 17.5);
    ctx.lineTo(tx, ty - 17.5);
    ctx.moveTo(cx, cy - 8.5);
    ctx.lineTo(tx, ty - 8.5);
    ctx.stroke();
  };

  const drawPost = (px: number, py: number) => {
    ctx.fillStyle = 'rgba(0,0,0,0.2)';
    ctx.beginPath();
    ctx.ellipse(px, py + 4, 8, 4, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#b45309';
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(px - 4.5, py - 26, 9, 30, 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(px - 3.2, py - 24.5, 6.4, 3.2);
  };

  // Back-facing rails first (NW and NE)
  if (neighbors.nw) drawRailTo(cx - HALF_W / 2, cy - HALF_H / 2);
  if (neighbors.ne) drawRailTo(cx + HALF_W / 2, cy - HALF_H / 2);

  // If standalone (no neighbors yet), draw a neat isometric mini-section along SW-NE
  if (!hasAny) {
    drawRailTo(cx - HALF_W * 0.32, cy + HALF_H * 0.32);
    drawRailTo(cx + HALF_W * 0.32, cy - HALF_H * 0.32);
    drawPost(cx - HALF_W * 0.32, cy + HALF_H * 0.32);
    drawPost(cx + HALF_W * 0.32, cy - HALF_H * 0.32);
  }

  // Center corner/junction post
  drawPost(cx, cy);

  // Front-facing rails on top of center post (SW and SE)
  if (neighbors.sw) drawRailTo(cx - HALF_W / 2, cy + HALF_H / 2);
  if (neighbors.se) drawRailTo(cx + HALF_W / 2, cy + HALF_H / 2);
}

/** Draw an isometric Wooden Fence Gate that auto-aligns with neighboring fences and swings open/shut */
export function drawWoodenGate(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  neighbors: FenceNeighbors,
  isOpen: boolean,
): void {
  // Align gate along NW-SE if connected there (and not strictly NE-SW), else SW-NE
  const alongNWSE = (neighbors.nw || neighbors.se) && !(neighbors.ne && neighbors.sw);

  const ax = alongNWSE ? HALF_W / 2 : -HALF_W / 2;
  const ay = alongNWSE ? HALF_H / 2 : HALF_H / 2;

  // Two gateposts at opposite edges of the tile
  const p1x = cx - ax;
  const p1y = cy - ay;
  const p2x = cx + ax;
  const p2y = cy + ay;

  const drawGatePost = (px: number, py: number) => {
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.beginPath();
    ctx.ellipse(px, py + 4, 8, 4, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#92400e';
    ctx.strokeStyle = '#451a03';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(px - 5, py - 29, 10, 33, 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(px - 3.5, py - 27.5, 7, 3.5);
  };

  // Back post first
  drawGatePost(p1x, p1y);

  // Gate leaf endpoints: hinged at p1, swings outward when open
  const leafEndX = isOpen ? p1x + (alongNWSE ? -26 : 26) : p2x;
  const leafEndY = isOpen ? p1y + 18 : p2y;

  // Gate shadow
  ctx.strokeStyle = 'rgba(0,0,0,0.16)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(p1x, p1y + 3);
  ctx.lineTo(leafEndX, leafEndY + 3);
  ctx.stroke();

  // Horizontal gate rails + diagonal brace
  ctx.strokeStyle = '#78350f';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(p1x, p1y - 21);
  ctx.lineTo(leafEndX, leafEndY - 21);
  ctx.moveTo(p1x, p1y - 7);
  ctx.lineTo(leafEndX, leafEndY - 7);
  // Diagonal farm gate brace
  ctx.moveTo(p1x, p1y - 8);
  ctx.lineTo(leafEndX, leafEndY - 20);
  ctx.stroke();

  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(p1x, p1y - 21.5);
  ctx.lineTo(leafEndX, leafEndY - 21.5);
  ctx.moveTo(p1x, p1y - 7.5);
  ctx.lineTo(leafEndX, leafEndY - 7.5);
  ctx.moveTo(p1x, p1y - 8.5);
  ctx.lineTo(leafEndX, leafEndY - 20.5);
  ctx.stroke();

  // Vertical slats on gate leaf
  for (const t of [0.33, 0.66]) {
    const sx = p1x + (leafEndX - p1x) * t;
    const sy = p1y + (leafEndY - p1y) * t;
    ctx.strokeStyle = '#b45309';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(sx, sy - 22);
    ctx.lineTo(sx, sy - 6);
    ctx.stroke();
  }

  // Brass latch near free end
  ctx.fillStyle = '#fde047';
  ctx.beginPath();
  ctx.arc(
    p1x + (leafEndX - p1x) * 0.85,
    p1y + (leafEndY - p1y) * 0.85 - 14,
    2.8,
    0,
    Math.PI * 2,
  );
  ctx.fill();

  // Front post
  drawGatePost(p2x, p2y);
}

/** Draw an animated 1x1 Brass Sprinkler with shimmering water mist */
export function drawSprinkler(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  time: number,
): void {
  // Base shadow
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.beginPath();
  ctx.ellipse(cx, cy + 4, 14, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  // Iron ground plate
  ctx.fillStyle = '#475569';
  ctx.beginPath();
  ctx.ellipse(cx, cy + 2, 11, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Brass pipe stem
  ctx.fillStyle = '#d97706';
  ctx.strokeStyle = '#78350f';
  ctx.lineWidth = 1.4;
  ctx.fillRect(cx - 3, cy - 16, 6, 18);
  ctx.strokeRect(cx - 3, cy - 16, 6, 18);

  // Spinning top nozzle bar
  const angle = time * 4.2;
  const rx = Math.cos(angle) * 11;
  const ry = Math.sin(angle) * 4;
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 3.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - rx, cy - 16 - ry);
  ctx.lineTo(cx + rx, cy - 16 + ry);
  ctx.stroke();

  // Sparkling water mist droplets spraying out
  ctx.fillStyle = 'rgba(125, 211, 252, 0.85)';
  for (let i = 0; i < 6; i++) {
    const a = angle + (i * Math.PI) / 3;
    const dist = 12 + ((time * 28 + i * 9) % 24);
    const dx = Math.cos(a) * dist;
    const dy = Math.sin(a) * dist * 0.45 - 16 + (dist - 12) * 0.35;
    ctx.beginPath();
    ctx.arc(cx + dx, cy + dy, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** Draw a 1x1 Farm Scarecrow (protects 5x5 area from withering & pesky crows) */
export function drawScarecrow(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  time: number,
): void {
  const sway = Math.sin(time * 2.1 + cx * 0.05) * 1.6;

  // Ground shadow
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.beginPath();
  ctx.ellipse(cx, cy + 5, 16, 7.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Wooden vertical post
  ctx.fillStyle = '#78350f';
  ctx.fillRect(cx - 3.5, cy - 42, 7, 46);

  // Horizontal cross-beam arms
  ctx.fillStyle = '#92400e';
  ctx.fillRect(cx - 22 + sway * 0.4, cy - 34, 44, 5);

  // Floppy straw tufts at wrists
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 2;
  for (const side of [-1, 1]) {
    const ax = cx + side * 22 + sway * 0.4;
    ctx.beginPath();
    ctx.moveTo(ax, cy - 31);
    ctx.lineTo(ax + side * 6, cy - 28);
    ctx.moveTo(ax, cy - 31);
    ctx.lineTo(ax + side * 5, cy - 34);
    ctx.stroke();
  }

  // Plaid flannel shirt torso
  ctx.fillStyle = '#dc2626';
  ctx.beginPath();
  ctx.roundRect(cx - 11 + sway * 0.3, cy - 36, 22, 22, 4);
  ctx.fill();
  ctx.strokeStyle = '#991b1b';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  // Plaid stripes
  ctx.strokeStyle = '#fef08a';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(cx - 10 + sway * 0.3, cy - 27);
  ctx.lineTo(cx + 10 + sway * 0.3, cy - 27);
  ctx.moveTo(cx + sway * 0.3, cy - 36);
  ctx.lineTo(cx + sway * 0.3, cy - 14);
  ctx.stroke();

  // Burlap sack head
  ctx.fillStyle = '#d6b482';
  ctx.beginPath();
  ctx.arc(cx + sway * 0.5, cy - 44, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#78350f';
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // Stitched button eyes & smile
  ctx.fillStyle = '#1f2937';
  ctx.beginPath();
  ctx.arc(cx - 3.5 + sway * 0.5, cy - 45, 1.6, 0, Math.PI * 2);
  ctx.arc(cx + 3.5 + sway * 0.5, cy - 45, 1.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#451a03';
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.arc(cx + sway * 0.5, cy - 42, 3.5, 0.1 * Math.PI, 0.9 * Math.PI);
  ctx.stroke();

  // Pointed straw hat
  ctx.fillStyle = '#eab308';
  ctx.beginPath();
  ctx.ellipse(cx + sway * 0.6, cy - 52, 18, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#a16207';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.fillStyle = '#facc15';
  ctx.beginPath();
  ctx.moveTo(cx - 10 + sway * 0.6, cy - 52);
  ctx.lineTo(cx + 2 + sway * 0.8, cy - 66);
  ctx.lineTo(cx + 10 + sway * 0.6, cy - 52);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}

/** Draw an animated pesky crow (flying or pecking an unprotected crop) */
export function drawBird(
  ctx: CanvasRenderingContext2D,
  bird: BirdEntity,
  cx: number,
  cy: number,
  time: number,
): void {
  const flying = bird.state !== 'pecking';
  const altitude = flying ? 26 + Math.sin(bird.wingPhase * 12) * 4 : 4;
  const wingFlap = flying ? Math.sin(bird.wingPhase * 16) * 11 : 0;
  const peckDip = bird.state === 'pecking' ? Math.max(0, Math.sin(time * 9 + bird.uid)) * 5 : 0;

  ctx.save();
  ctx.translate(cx, cy);

  // Ground shadow
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.beginPath();
  ctx.ellipse(0, 4, flying ? 9 : 11, flying ? 4 : 5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(0, -altitude + peckDip);
  if (bird.facingLeft) {
    ctx.scale(-1, 1);
  }

  // Dark crow body
  ctx.fillStyle = '#1f2937';
  ctx.beginPath();
  ctx.ellipse(0, 0, 10, 6.5, -0.15, 0, Math.PI * 2);
  ctx.fill();

  // Flapping wings
  ctx.strokeStyle = '#111827';
  ctx.lineWidth = 3.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-2, -2);
  ctx.quadraticCurveTo(-8, -10 - wingFlap, -16, -4 - wingFlap);
  ctx.moveTo(2, -2);
  ctx.quadraticCurveTo(6, -11 - wingFlap, 14, -5 - wingFlap);
  ctx.stroke();

  // Head
  ctx.fillStyle = '#111827';
  ctx.beginPath();
  ctx.arc(9, -5, 5, 0, Math.PI * 2);
  ctx.fill();

  // Yellow beak
  ctx.fillStyle = '#facc15';
  ctx.beginPath();
  ctx.moveTo(13, -6);
  ctx.lineTo(19, -4);
  ctx.lineTo(13, -2.5);
  ctx.closePath();
  ctx.fill();

  // Cheeky eye
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(10.5, -5.8, 1.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Pulsing red warning badge when pecking an unprotected crop ("Click to shoo!")
  if (bird.state === 'pecking') {
    const bounce = Math.sin(time * 7) * 2.5;
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.arc(0, -26 + bounce, 9.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 10px "Fredoka", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('SHOO', 0, -25.5 + bounce);
  }

  ctx.restore();
}

/** Draw a 2x2 Artisan Crafting Building (Dairy Creamery, Country Bakery, or Cider & Jam Press) */
export function drawArtisanBuilding(
  ctx: CanvasRenderingContext2D,
  type: ArtisanBuildingId,
  cx: number,
  cy: number,
  crafting: CraftingJob | null | undefined,
  time: number,
): void {
  const active = Boolean(crafting && crafting.progress < 1);
  const ready = Boolean(crafting && crafting.progress >= 1);

  // Ground shadow
  ctx.fillStyle = 'rgba(0,0,0,0.24)';
  ctx.beginPath();
  ctx.ellipse(cx, cy + 18, 76, 32, 0, 0, Math.PI * 2);
  ctx.fill();

  const palette =
    type === 'creamery'
      ? { left: '#e2e8f0', right: '#f8fafc', roof: '#2563eb', trim: '#1e3a8a', badge: '🧀 CREAMERY', badgeBg: '#ca8a04' }
      : type === 'bakery'
        ? { left: '#c2410c', right: '#ea580c', roof: '#7c2d12', trim: '#fef3c7', badge: '🥧 BAKERY', badgeBg: '#b91c1c' }
        : type === 'loom'
          ? { left: '#f5d0fe', right: '#fae8ff', roof: '#7e22ce', trim: '#fde047', badge: '🧶 WOOL LOOM', badgeBg: '#7e22ce' }
          : { left: '#a16207', right: '#ca8a04', roof: '#15803d', trim: '#fef08a', badge: '🍯 CIDER PRESS', badgeBg: '#15803d' };

  // Left wall
  ctx.fillStyle = palette.left;
  ctx.beginPath();
  ctx.moveTo(cx - 52, cy - 6);
  ctx.lineTo(cx, cy + 18);
  ctx.lineTo(cx, cy - 36);
  ctx.lineTo(cx - 52, cy - 60);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#451a03';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Right wall
  ctx.fillStyle = palette.right;
  ctx.beginPath();
  ctx.moveTo(cx, cy + 18);
  ctx.lineTo(cx + 52, cy - 6);
  ctx.lineTo(cx + 52, cy - 60);
  ctx.lineTo(cx, cy - 36);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Stone chimney with animated smoke puffs when actively crafting!
  ctx.fillStyle = '#64748b';
  ctx.fillRect(cx + 18, cy - 92, 13, 30);
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 1.6;
  ctx.strokeRect(cx + 18, cy - 92, 13, 30);

  if (active) {
    for (let i = 0; i < 3; i++) {
      const phase = (time * 0.9 + i * 0.33) % 1;
      ctx.fillStyle = `rgba(255, 255, 255, ${(1 - phase) * 0.7})`;
      ctx.beginPath();
      ctx.arc(
        cx + 24 + Math.sin(time * 3 + i) * 4 + phase * 10,
        cy - 98 - phase * 28,
        5 + phase * 6,
        0,
        Math.PI * 2,
      );
      ctx.fill();
    }
  }

  // Pitched roof
  ctx.fillStyle = palette.roof;
  ctx.beginPath();
  ctx.moveTo(cx - 60, cy - 56);
  ctx.lineTo(cx, cy - 92);
  ctx.lineTo(cx + 60, cy - 56);
  ctx.lineTo(cx, cy - 30);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = palette.trim;
  ctx.lineWidth = 2.6;
  ctx.stroke();

  // Front wooden door
  ctx.fillStyle = '#78350f';
  ctx.beginPath();
  ctx.roundRect(cx + 14, cy - 22, 18, 28, [8, 8, 0, 0]);
  ctx.fill();
  ctx.strokeStyle = '#fef3c7';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Warm glowing window on left wall
  ctx.fillStyle = active ? '#fde047' : '#bae6fd';
  ctx.beginPath();
  ctx.roundRect(cx - 36, cy - 34, 18, 16, 4);
  ctx.fill();
  ctx.strokeStyle = '#78350f';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Building sign
  drawBuildingSign(ctx, cx, cy - 102, palette.badge, palette.badgeBg);

  // Crafting progress bar pill while working
  if (active && crafting) {
    const rDef = RECIPE_MAP[crafting.recipeId];
    const barW = 58;
    ctx.fillStyle = 'rgba(20, 20, 20, 0.82)';
    ctx.beginPath();
    ctx.roundRect(cx - barW / 2, cy - 82, barW, 11, 6);
    ctx.fill();
    ctx.fillStyle = '#4ade80';
    ctx.beginPath();
    ctx.roundRect(cx - barW / 2 + 2, cy - 80, Math.max(4, (barW - 4) * crafting.progress), 7, 4);
    ctx.fill();
    ctx.font = '13px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(rDef.emoji, cx - barW / 2 - 10, cy - 76);
  }

  // Bouncing golden product bubble when finished!
  if (ready && crafting) {
    const rDef = RECIPE_MAP[crafting.recipeId];
    const bounce = Math.sin(time * 5) * 4;
    ctx.fillStyle = '#fef9c3';
    ctx.beginPath();
    ctx.arc(cx, cy - 72 + bounce, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#eab308';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.font = '20px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(rDef.emoji, cx, cy - 71 + bounce);
  }
}

/** Draw a 1x1 placeable Cobblestone Path tile */
export function drawCobblePath(ctx: CanvasRenderingContext2D, cx: number, cy: number): void {
  traceTileDiamond(ctx, cx, cy, 2);
  ctx.fillStyle = '#d6c199';
  ctx.fill();
  ctx.strokeStyle = 'rgba(120, 90, 50, 0.35)';
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // Warm cobblestones
  ctx.fillStyle = '#b8a078';
  const stones = [
    [-16, -2, 10, 5],
    [4, -8, 11, 5.5],
    [16, 1, 9, 4.5],
    [-4, 7, 12, 5.5],
    [-20, 5, 7, 3.5],
  ];
  for (const [dx, dy, rx, ry] of stones) {
    ctx.beginPath();
    ctx.ellipse(cx + dx, cy + dy, rx, ry, 0.08, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** Draw a 1x1 Blooming Flowerbed in a raised wooden planter */
export function drawFlowerbed(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  time: number,
): void {
  const sway = Math.sin(time * 2.6 + cx * 0.04) * 1.4;

  // Raised timber planter box
  traceTileDiamond(ctx, cx, cy + 2, 14);
  ctx.fillStyle = '#78350f';
  ctx.fill();
  traceTileDiamond(ctx, cx, cy - 3, 15);
  ctx.fillStyle = '#5c361a';
  ctx.fill();
  ctx.strokeStyle = '#b45309';
  ctx.lineWidth = 3;
  ctx.stroke();

  // Lush foliage & colorful swaying blossoms
  const blooms = [
    { dx: -16, dy: -4, c: '#f43f5e' },
    { dx: -6, dy: -10, c: '#facc15' },
    { dx: 7, dy: -9, c: '#ec4899' },
    { dx: 17, dy: -3, c: '#fb923c' },
    { dx: -8, dy: 2, c: '#a855f7' },
    { dx: 6, dy: 3, c: '#ffffff' },
    { dx: 0, dy: -4, c: '#fde047' },
  ];
  for (const b of blooms) {
    ctx.fillStyle = '#15803d';
    ctx.beginPath();
    ctx.arc(cx + b.dx, cy + b.dy - 1, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = b.c;
    ctx.beginPath();
    ctx.arc(cx + b.dx + sway, cy + b.dy - 6, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(cx + b.dx + sway, cy + b.dy - 6, 1.5, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** Draw a 1x1 Country Park Bench */
export function drawCountryBench(ctx: CanvasRenderingContext2D, cx: number, cy: number): void {
  // Ground shadow
  ctx.fillStyle = 'rgba(0,0,0,0.2)';
  ctx.beginPath();
  ctx.ellipse(cx, cy + 6, 24, 9, 0, 0, Math.PI * 2);
  ctx.fill();

  // Iron legs
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cx - 16, cy - 6);
  ctx.lineTo(cx - 16, cy + 5);
  ctx.moveTo(cx + 16, cy - 6);
  ctx.lineTo(cx + 16, cy + 5);
  ctx.stroke();

  // Backrest slats
  ctx.fillStyle = '#b45309';
  ctx.strokeStyle = '#78350f';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.roundRect(cx - 21, cy - 22, 42, 6, 2);
  ctx.roundRect(cx - 21, cy - 14, 42, 5, 2);
  ctx.fill();
  ctx.stroke();

  // Seat plank
  ctx.fillStyle = '#d97706';
  ctx.beginPath();
  ctx.roundRect(cx - 22, cy - 7, 44, 7, 3);
  ctx.fill();
  ctx.stroke();

  // Armrests
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(cx - 19, cy - 16);
  ctx.lineTo(cx - 19, cy - 4);
  ctx.moveTo(cx + 19, cy - 16);
  ctx.lineTo(cx + 19, cy - 4);
  ctx.stroke();
}

/** Draw a 1x1 Glowing Village Lantern Post */
export function drawLanternPost(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  time: number,
): void {
  const glow = 0.22 + Math.sin(time * 3.2 + cx) * 0.06;

  // Warm ambient ground glow
  const grad = ctx.createRadialGradient(cx, cy - 2, 4, cx, cy - 2, 38);
  grad.addColorStop(0, `rgba(254, 240, 138, ${glow + 0.14})`);
  grad.addColorStop(1, 'rgba(254, 240, 138, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.ellipse(cx, cy, 38, 19, 0, 0, Math.PI * 2);
  ctx.fill();

  // Base pedestal & pole
  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  ctx.ellipse(cx, cy + 3, 8, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(cx - 2.5, cy - 44, 5, 47);

  // Curved iron lamp arm
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cx, cy - 42);
  ctx.quadraticCurveTo(cx + 6, cy - 52, cx + 12, cy - 44);
  ctx.stroke();

  // Glowing lantern housing
  const lampGrad = ctx.createRadialGradient(cx + 12, cy - 37, 2, cx + 12, cy - 37, 18);
  lampGrad.addColorStop(0, 'rgba(254, 240, 138, 0.85)');
  lampGrad.addColorStop(1, 'rgba(250, 204, 21, 0)');
  ctx.fillStyle = lampGrad;
  ctx.beginPath();
  ctx.arc(cx + 12, cy - 37, 18, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#fef08a';
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.roundRect(cx + 7.5, cy - 42, 9, 11, 2);
  ctx.fill();
  ctx.stroke();

  // Lantern cap
  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  ctx.moveTo(cx + 6, cy - 42);
  ctx.lineTo(cx + 12, cy - 47);
  ctx.lineTo(cx + 18, cy - 42);
  ctx.closePath();
  ctx.fill();
}

/** Draw a 2x2 Grain Silo (+5% crop sell value each) */
export function drawGrainSilo(ctx: CanvasRenderingContext2D, cx: number, cy: number): void {
  // Ground shadow
  ctx.fillStyle = 'rgba(0,0,0,0.24)';
  ctx.beginPath();
  ctx.ellipse(cx + 4, cy + 16, 48, 22, 0, 0, Math.PI * 2);
  ctx.fill();

  // Cylindrical red silo body
  const bodyGrad = ctx.createLinearGradient(cx - 34, cy, cx + 34, cy);
  bodyGrad.addColorStop(0, '#991b1b');
  bodyGrad.addColorStop(0.45, '#dc2626');
  bodyGrad.addColorStop(1, '#7f1d1d');
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.roundRect(cx - 32, cy - 82, 64, 96, 8);
  ctx.fill();
  ctx.strokeStyle = '#451a03';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Horizontal steel reinforcement bands
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 2.4;
  for (const dy of [-62, -40, -18, 2]) {
    ctx.beginPath();
    ctx.moveTo(cx - 32, cy + dy);
    ctx.quadraticCurveTo(cx, cy + dy + 6, cx + 32, cy + dy);
    ctx.stroke();
  }

  // Galvanized silver dome roof
  const domeGrad = ctx.createLinearGradient(cx - 34, cy - 110, cx + 34, cy - 80);
  domeGrad.addColorStop(0, '#e2e8f0');
  domeGrad.addColorStop(0.5, '#f8fafc');
  domeGrad.addColorStop(1, '#94a3b8');
  ctx.fillStyle = domeGrad;
  ctx.beginPath();
  ctx.arc(cx, cy - 80, 33, Math.PI, Math.PI * 2);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Top cupola vent
  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(cx - 6, cy - 120, 12, 9);
  ctx.strokeRect(cx - 6, cy - 120, 12, 9);

  // Side ladder
  ctx.strokeStyle = '#fef3c7';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(cx + 15, cy - 78);
  ctx.lineTo(cx + 15, cy + 12);
  ctx.moveTo(cx + 22, cy - 78);
  ctx.lineTo(cx + 22, cy + 12);
  for (let y = cy - 72; y <= cy + 8; y += 10) {
    ctx.moveTo(cx + 15, y);
    ctx.lineTo(cx + 22, y);
  }
  ctx.stroke();

  drawBuildingSign(ctx, cx, cy - 130, '🗼 SILO +5%', '#b91c1c');
}

/** Draw a 2x2 Spinning Country Windmill (5x5 +40% Artisan speed boost!) */
export function drawWindmill(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  time: number,
): void {
  // Ground shadow
  ctx.fillStyle = 'rgba(0,0,0,0.24)';
  ctx.beginPath();
  ctx.ellipse(cx + 4, cy + 18, 56, 25, 0, 0, Math.PI * 2);
  ctx.fill();

  // Stone base
  ctx.fillStyle = '#94a3b8';
  ctx.beginPath();
  ctx.moveTo(cx - 38, cy + 14);
  ctx.lineTo(cx - 32, cy - 16);
  ctx.lineTo(cx + 32, cy - 16);
  ctx.lineTo(cx + 38, cy + 14);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Tapered timber windmill tower
  const towerGrad = ctx.createLinearGradient(cx - 32, cy - 60, cx + 32, cy - 60);
  towerGrad.addColorStop(0, '#b45309');
  towerGrad.addColorStop(0.5, '#d97706');
  towerGrad.addColorStop(1, '#92400e');
  ctx.fillStyle = towerGrad;
  ctx.beginPath();
  ctx.moveTo(cx - 32, cy - 16);
  ctx.lineTo(cx - 20, cy - 84);
  ctx.lineTo(cx + 20, cy - 84);
  ctx.lineTo(cx + 32, cy - 16);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#78350f';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Rounded wooden cap roof
  ctx.fillStyle = '#7c2d12';
  ctx.beginPath();
  ctx.arc(cx, cy - 82, 22, Math.PI, Math.PI * 2);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#fef3c7';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Little arched door
  ctx.fillStyle = '#451a03';
  ctx.beginPath();
  ctx.roundRect(cx - 8, cy - 8, 16, 22, [8, 8, 0, 0]);
  ctx.fill();

  // Spinning 4-blade canvas windmill sails!
  ctx.save();
  ctx.translate(cx, cy - 76);
  ctx.rotate(time * 0.95);
  for (let i = 0; i < 4; i++) {
    ctx.save();
    ctx.rotate((i * Math.PI) / 2);
    // Wooden spar
    ctx.strokeStyle = '#451a03';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -52);
    ctx.stroke();
    // Cream canvas sail lattice
    ctx.fillStyle = 'rgba(254, 249, 195, 0.92)';
    ctx.strokeStyle = '#a16207';
    ctx.lineWidth = 1.4;
    ctx.fillRect(2, -50, 12, 36);
    ctx.strokeRect(2, -50, 12, 36);
    ctx.beginPath();
    ctx.moveTo(2, -38);
    ctx.lineTo(14, -38);
    ctx.moveTo(2, -26);
    ctx.lineTo(14, -26);
    ctx.stroke();
    ctx.restore();
  }
  // Hub
  ctx.fillStyle = '#f59e0b';
  ctx.beginPath();
  ctx.arc(0, 0, 5.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#451a03';
  ctx.lineWidth = 1.8;
  ctx.stroke();
  ctx.restore();

  drawBuildingSign(ctx, cx, cy - 134, '🌬️ WINDMILL +40%', '#0284c7');
}

/** Draw a sneaky PvP Gopher popping out of a dirt hole (click to bonk!) */
export function drawGopher(
  ctx: CanvasRenderingContext2D,
  gopher: GopherEntity,
  cx: number,
  cy: number,
  time: number,
): void {
  const pop = Math.abs(Math.sin(time * 4.5 + gopher.bobPhase)) * 5;

  // Dirt mound hole
  ctx.fillStyle = '#5c361a';
  ctx.beginPath();
  ctx.ellipse(cx, cy + 4, 20, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2c1a0c';
  ctx.beginPath();
  ctx.ellipse(cx, cy + 2, 13, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Cheeky gopher head & shoulders
  ctx.fillStyle = '#92400e';
  ctx.beginPath();
  ctx.arc(cx, cy - 6 - pop, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#451a03';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Little ears
  ctx.fillStyle = '#b45309';
  ctx.beginPath();
  ctx.arc(cx - 8, cy - 14 - pop, 3.5, 0, Math.PI * 2);
  ctx.arc(cx + 8, cy - 14 - pop, 3.5, 0, Math.PI * 2);
  ctx.fill();

  // Bandit mask & cheeky buck teeth
  ctx.fillStyle = '#1f2937';
  ctx.beginPath();
  ctx.roundRect(cx - 8, cy - 11 - pop, 16, 5, 2.5);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(cx - 3.5, cy - 8.5 - pop, 1.5, 0, Math.PI * 2);
  ctx.arc(cx + 3.5, cy - 8.5 - pop, 1.5, 0, Math.PI * 2);
  ctx.fill();
  // Buck teeth
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(cx - 2.5, cy - 3 - pop, 2.2, 4);
  ctx.fillRect(cx + 0.5, cy - 3 - pop, 2.2, 4);

  // Pulsing red BONK badge
  const bounce = Math.sin(time * 7) * 2.5;
  ctx.fillStyle = '#dc2626';
  ctx.beginPath();
  ctx.arc(cx, cy - 28 - pop + bounce, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#fef08a';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 9px "Fredoka", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('BONK', cx, cy - 27.5 - pop + bounce);
}

/** Draw a rare glowing Mini UFO zapping a crop into a Giant Golden Prize Crop */
export function drawUfo(
  ctx: CanvasRenderingContext2D,
  ufo: UfoEntity,
  cx: number,
  cy: number,
  time: number,
): void {
  const hover = Math.sin(time * 6) * 5;
  const uy = cy - 92 + hover;

  // Shimmering green tractor beam when near target
  if (Math.hypot(ufo.x - ufo.targetX, ufo.y - ufo.targetY) < 2.5) {
    const beam = ctx.createLinearGradient(cx, uy + 10, cx, cy + 8);
    beam.addColorStop(0, 'rgba(74, 222, 128, 0.55)');
    beam.addColorStop(1, 'rgba(250, 204, 21, 0.12)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(cx - 12, uy + 10);
    ctx.lineTo(cx + 12, uy + 10);
    ctx.lineTo(cx + 34, cy + 8);
    ctx.lineTo(cx - 34, cy + 8);
    ctx.closePath();
    ctx.fill();
  }

  // Saucer rim
  ctx.fillStyle = '#94a3b8';
  ctx.beginPath();
  ctx.ellipse(cx, uy, 30, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Glass cockpit dome
  ctx.fillStyle = 'rgba(125, 211, 252, 0.85)';
  ctx.beginPath();
  ctx.arc(cx, uy - 4, 14, Math.PI, Math.PI * 2);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#0284c7';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Blinking neon saucer lights
  for (let i = -2; i <= 2; i++) {
    const lit = Math.floor(time * 8 + i + 10) % 2 === 0;
    ctx.fillStyle = lit ? '#fde047' : '#4ade80';
    ctx.beginPath();
    ctx.arc(cx + i * 10, uy + 2, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** Draw a grumpy personal mini storm cloud hovering over a pranked farmer */
export function drawPersonalStormCloud(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  time: number,
): void {
  const bob = Math.sin(time * 5) * 3;
  const cyCloud = cy - 92 + bob;

  // Rain streaks dripping onto farmer
  ctx.strokeStyle = 'rgba(125, 211, 252, 0.8)';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  for (let i = -2; i <= 2; i++) {
    const dropOff = (time * 90 + i * 17) % 34;
    ctx.moveTo(cx + i * 8, cyCloud + 10 + dropOff);
    ctx.lineTo(cx + i * 8 - 2, cyCloud + 18 + dropOff);
  }
  ctx.stroke();

  // Dark grumpy cloud puffs
  ctx.fillStyle = '#475569';
  for (const [dx, dy, r] of [
    [-16, 2, 13],
    [0, -4, 16],
    [16, 2, 13],
  ]) {
    ctx.beginPath();
    ctx.arc(cx + dx, cyCloud + dy, r, 0, Math.PI * 2);
    ctx.fill();
  }
  // Grumpy eyes
  ctx.fillStyle = '#fef08a';
  ctx.fillRect(cx - 7, cyCloud - 2, 4, 3);
  ctx.fillRect(cx + 3, cyCloud - 2, 4, 3);
}

/** Draw a 2x2 Chicken Coop centered at world (cx, cy) */
export function drawChickenCoop(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  readyEggs: number,
  insideCount: number,
  time: number,
): void {
  // Ground shadow
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.beginPath();
  ctx.ellipse(cx, cy + 16, 72, 30, 0, 0, Math.PI * 2);
  ctx.fill();

  // Warm straw yard patch
  ctx.fillStyle = 'rgba(234, 179, 8, 0.28)';
  ctx.beginPath();
  ctx.ellipse(cx + 6, cy + 12, 64, 28, 0, 0, Math.PI * 2);
  ctx.fill();

  // Stilts
  ctx.fillStyle = '#78350f';
  ctx.fillRect(cx - 38, cy - 6, 7, 16);
  ctx.fillRect(cx + 31, cy - 6, 7, 16);
  ctx.fillRect(cx - 4, cy + 4, 7, 16);

  // Left timber wall
  ctx.fillStyle = '#b45309';
  ctx.beginPath();
  ctx.moveTo(cx - 46, cy - 8);
  ctx.lineTo(cx, cy + 12);
  ctx.lineTo(cx, cy - 32);
  ctx.lineTo(cx - 46, cy - 52);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#78350f';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Right wall (warm red painted coop)
  ctx.fillStyle = '#dc2626';
  ctx.beginPath();
  ctx.moveTo(cx, cy + 12);
  ctx.lineTo(cx + 46, cy - 8);
  ctx.lineTo(cx + 46, cy - 52);
  ctx.lineTo(cx, cy - 32);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Pitched shingle roof
  ctx.fillStyle = '#713f12';
  ctx.beginPath();
  ctx.moveTo(cx - 54, cy - 50);
  ctx.lineTo(cx, cy - 82);
  ctx.lineTo(cx + 54, cy - 50);
  ctx.lineTo(cx, cy - 26);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#fef3c7';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // Little hen door (glows cozy amber when hens are roosting inside!) & wooden ramp
  ctx.fillStyle = insideCount > 0 ? '#fef08a' : '#451a03';
  ctx.beginPath();
  ctx.roundRect(cx + 15, cy - 22, 16, 20, [8, 8, 0, 0]);
  ctx.fill();

  // Cute peeking chicken silhouette in doorway when chickens are inside!
  if (insideCount > 0) {
    const peekBob = Math.sin(time * 3.5) * 1.2;
    ctx.fillStyle = '#fffbeb';
    ctx.beginPath();
    ctx.arc(cx + 23, cy - 11 + peekBob, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.arc(cx + 23, cy - 16 + peekBob, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.moveTo(cx + 27, cy - 11 + peekBob);
    ctx.lineTo(cx + 31, cy - 9.5 + peekBob);
    ctx.lineTo(cx + 27, cy - 8.5 + peekBob);
    ctx.closePath();
    ctx.fill();
  }

  ctx.fillStyle = '#d97706';
  ctx.beginPath();
  ctx.moveTo(cx + 17, cy - 2);
  ctx.lineTo(cx + 31, cy - 4);
  ctx.lineTo(cx + 46, cy + 14);
  ctx.lineTo(cx + 30, cy + 16);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#78350f';
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // Side nest box with straw
  ctx.fillStyle = '#d97706';
  ctx.fillRect(cx - 38, cy - 26, 24, 15);
  ctx.strokeRect(cx - 38, cy - 26, 24, 15);
  ctx.fillStyle = '#facc15';
  ctx.fillRect(cx - 36, cy - 24, 20, 4);

  // Label sign (shows roosting count when hens are tucked inside!)
  const signText =
    insideCount > 0 ? `🐔 COOP · ${insideCount} inside` : '🐔 COOP +35%';
  drawBuildingSign(ctx, cx, cy - 88, signText, '#b45309');

  // Floating egg badge if nearby chickens have ready eggs!
  if (readyEggs > 0) {
    const bounce = Math.sin(time * 5) * 3;
    ctx.fillStyle = '#fef9c3';
    ctx.beginPath();
    ctx.arc(cx + 38, cy - 72 + bounce, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#eab308';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.font = '700 12px "Fredoka", sans-serif';
    ctx.fillStyle = '#713f12';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`🥚${readyEggs}`, cx + 38, cy - 71.5 + bounce);
  }
}

/** Draw the 4x4 Livestock Pasture floor, water trough, hay feeder, and perimeter fences */
export function drawPastureGround(
  ctx: CanvasRenderingContext2D,
  topX: number,
  topY: number,
  rightX: number,
  rightY: number,
  bottomX: number,
  bottomY: number,
  leftX: number,
  leftY: number,
): void {
  // Rich clover-tinted pasture pad
  ctx.fillStyle = 'rgba(134, 239, 172, 0.22)';
  ctx.beginPath();
  ctx.moveTo(topX, topY);
  ctx.lineTo(rightX, rightY);
  ctx.lineTo(bottomX, bottomY);
  ctx.lineTo(leftX, leftY);
  ctx.closePath();
  ctx.fill();

  const drawEdgeFence = (x1: number, y1: number, x2: number, y2: number) => {
    ctx.strokeStyle = '#92400e';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x1, y1 - 15);
    ctx.lineTo(x2, y2 - 15);
    ctx.moveTo(x1, y1 - 7);
    ctx.lineTo(x2, y2 - 7);
    ctx.stroke();

    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(x1, y1 - 16);
    ctx.lineTo(x2, y2 - 16);
    ctx.stroke();

    const steps = 6;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const px = x1 + (x2 - x1) * t;
      const py = y1 + (y2 - y1) * t;
      ctx.fillStyle = '#b45309';
      ctx.fillRect(px - 3, py - 21, 6, 21);
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 1;
      ctx.strokeRect(px - 3, py - 21, 6, 21);
    }
  };

  // Back two edges of the 4x4 paddock
  drawEdgeFence(topX, topY, rightX, rightY);
  drawEdgeFence(topX, topY, leftX, leftY);

  // Wooden water trough near top corner
  const tx = (topX + leftX) * 0.5 + 32;
  const ty = (topY + leftY) * 0.5 + 14;
  ctx.fillStyle = '#78350f';
  ctx.beginPath();
  ctx.roundRect(tx - 24, ty - 10, 48, 16, 4);
  ctx.fill();
  ctx.fillStyle = '#38bdf8';
  ctx.beginPath();
  ctx.roundRect(tx - 20, ty - 8, 40, 8, 3);
  ctx.fill();

  // Golden hay feeder near right corner
  const hx = (topX + rightX) * 0.5 - 24;
  const hy = (topY + rightY) * 0.5 + 14;
  ctx.fillStyle = '#eab308';
  ctx.beginPath();
  ctx.roundRect(hx - 18, hy - 14, 36, 16, 5);
  ctx.fill();
  ctx.strokeStyle = '#92400e';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Sign at top corner
  drawBuildingSign(ctx, topX, topY - 34, '🐄 PASTURE +25%', '#15803d');
}

export function drawPastureFrontFence(
  ctx: CanvasRenderingContext2D,
  rightX: number,
  rightY: number,
  bottomX: number,
  bottomY: number,
  leftX: number,
  leftY: number,
): void {
  const drawEdgeFence = (x1: number, y1: number, x2: number, y2: number) => {
    ctx.strokeStyle = '#92400e';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x1, y1 - 15);
    ctx.lineTo(x2, y2 - 15);
    ctx.moveTo(x1, y1 - 7);
    ctx.lineTo(x2, y2 - 7);
    ctx.stroke();

    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(x1, y1 - 16);
    ctx.lineTo(x2, y2 - 16);
    ctx.stroke();

    const steps = 6;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const px = x1 + (x2 - x1) * t;
      const py = y1 + (y2 - y1) * t;
      ctx.fillStyle = '#b45309';
      ctx.fillRect(px - 3, py - 21, 6, 21);
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 1;
      ctx.strokeRect(px - 3, py - 21, 6, 21);
    }
  };

  drawEdgeFence(leftX, leftY, bottomX, bottomY);
  drawEdgeFence(rightX, rightY, bottomX, bottomY);
}

/** Draw Lemonade Refreshed sprint aura or Exhausted sweat-drops & rest countdown above the farmer */
export function drawFarmerStatusEffects(
  ctx: CanvasRenderingContext2D,
  exhaustedTimer: number,
  refreshedTimer: number,
  wx: number,
  wy: number,
  time: number,
): void {
  // 1. Lemonade Refreshed Sprint aura!
  if (refreshedTimer > 0) {
    ctx.save();
    const pulse = 0.72 + Math.sin(time * 7) * 0.22;
    ctx.strokeStyle = `rgba(250, 204, 21, ${pulse.toFixed(2)})`;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(wx, wy + 2, 22, 11, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Orbiting lemon-gold sparkles
    for (let i = 0; i < 4; i++) {
      const a = time * 4 + (i * Math.PI) / 2;
      const sx = wx + Math.cos(a) * 20;
      const sy = wy - 18 + Math.sin(a * 1.5) * 10;
      ctx.fillStyle = i % 2 === 0 ? '#fef08a' : '#facc15';
      ctx.beginPath();
      ctx.arc(sx, sy, 2.6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // 2. Exhausted sweat drops + resting comic bubble
  if (exhaustedTimer > 0) {
    ctx.save();
    // Animated blue sweat drops bouncing off brow
    for (let i = 0; i < 3; i++) {
      const phase = ((time * 2.4 + i * 0.35) % 1);
      const side = i % 2 === 0 ? -1 : 1;
      const dx = wx + side * (12 + phase * 10);
      const dy = wy - 44 + phase * 18 - Math.sin(phase * Math.PI) * 8;
      ctx.fillStyle = `rgba(56, 189, 248, ${(1 - phase).toFixed(2)})`;
      ctx.beginPath();
      ctx.ellipse(dx, dy, 2.6, 3.8, side * 0.3, 0, Math.PI * 2);
      ctx.fill();
    }

    // Comic rest bubble above nameplate
    const secs = Math.ceil(exhaustedTimer);
    const msg = `😮‍💨 Resting… ${secs}s (Press L for 🍋)`;
    ctx.font = '800 11px "Nunito", sans-serif';
    const tw = ctx.measureText(msg).width;
    const bw = tw + 16;
    const bh = 22;
    const bx = wx - bw / 2;
    const by = wy - 106 + Math.sin(time * 4) * 2;

    ctx.fillStyle = 'rgba(254, 243, 199, 0.96)';
    ctx.strokeStyle = '#d97706';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(bx, by, bw, bh, 11);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#92400e';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(msg, wx, by + bh / 2 + 0.5);
    ctx.restore();
  }
}

/** Draw a charming 1x1 isometric Stone Water Well with wooden shingle roof & hanging bucket */
export function drawWaterWell(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  time: number,
): void {
  // Base shadow
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.beginPath();
  ctx.ellipse(cx, cy + 7, 22, 11, 0, 0, Math.PI * 2);
  ctx.fill();

  // Circular cobblestone well wall
  const stoneGrad = ctx.createLinearGradient(cx - 18, cy, cx + 18, cy);
  stoneGrad.addColorStop(0, '#64748b');
  stoneGrad.addColorStop(0.5, '#94a3b8');
  stoneGrad.addColorStop(1, '#475569');
  ctx.fillStyle = stoneGrad;
  ctx.beginPath();
  ctx.ellipse(cx, cy + 4, 17, 9, 0, 0, Math.PI);
  ctx.lineTo(cx - 17, cy - 11);
  ctx.ellipse(cx, cy - 11, 17, 8.5, 0, Math.PI, 0, true);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Shimmering blue water inside the rim
  ctx.fillStyle = '#0284c7';
  ctx.beginPath();
  ctx.ellipse(cx, cy - 11, 13, 6.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(186, 230, 253, 0.75)';
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.ellipse(cx + Math.sin(time * 2.5) * 1.5, cy - 11, 6, 2.5, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Two vertical timber roof posts
  ctx.fillStyle = '#78350f';
  ctx.fillRect(cx - 14, cy - 42, 4, 30);
  ctx.fillRect(cx + 10, cy - 42, 4, 30);

  // Horizontal windlass crossbar & hanging bucket
  ctx.strokeStyle = '#92400e';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(cx - 12, cy - 31);
  ctx.lineTo(cx + 12, cy - 31);
  ctx.stroke();

  const bucketSwing = Math.sin(time * 2.2) * 1.8;
  ctx.strokeStyle = '#d6d3d1';
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(cx, cy - 31);
  ctx.lineTo(cx + bucketSwing, cy - 20);
  ctx.stroke();
  ctx.fillStyle = '#b45309';
  ctx.beginPath();
  ctx.roundRect(cx - 4 + bucketSwing, cy - 21, 8, 7, 1.5);
  ctx.fill();
  ctx.strokeStyle = '#78350f';
  ctx.lineWidth = 1;
  ctx.stroke();

  // Pitched wooden shingle roof
  ctx.fillStyle = '#9a3412';
  ctx.beginPath();
  ctx.moveTo(cx - 22, cy - 38);
  ctx.lineTo(cx, cy - 54);
  ctx.lineTo(cx + 22, cy - 38);
  ctx.lineTo(cx + 17, cy - 35);
  ctx.lineTo(cx, cy - 47);
  ctx.lineTo(cx - 17, cy - 35);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#451a03';
  ctx.lineWidth = 1.6;
  ctx.stroke();
}
