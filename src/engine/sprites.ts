import { CROP_MAP, getGrowthStage, isCropWithered } from '../data/crops';
import { CropId, FarmerConfig, FarmerEntity, PlantedCrop, TileData } from '../types/game';
import { HALF_H, HALF_W, traceTileDiamond } from './iso';

/** Draw a base isometric tile (grass, plowed soil, cobblestone path, pond water) */
export function drawTileBase(
  ctx: CanvasRenderingContext2D,
  tile: TileData,
  cx: number,
  cy: number,
  time: number,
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

  // Lush FarmVille grass base
  traceTileDiamond(ctx, cx, cy, 0);
  ctx.fillStyle = checker ? '#6ec44a' : '#65bc42';
  ctx.fill();
  ctx.strokeStyle = 'rgba(40, 100, 25, 0.12)';
  ctx.lineWidth = 1;
  ctx.stroke();

  if (tile.kind === 'plowed') {
    const isWithered = Boolean(tile.crop && isCropWithered(tile.crop));
    const isWatered = Boolean(tile.crop?.watered) && !isWithered;
    // Raised soil diamond inset slightly from grass edge
    traceTileDiamond(ctx, cx, cy, 5);
    ctx.fillStyle = isWithered ? '#6b5b4b' : isWatered ? '#5a361d' : '#7c4d29';
    ctx.fill();
    ctx.strokeStyle = isWithered ? '#4a3d31' : isWatered ? '#3f2412' : '#5e371b';
    ctx.lineWidth = 2;
    ctx.stroke();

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

  // Stage 2 (Growing) & Stage 3 (Mature / Ripe): Crop-specific artwork!
  const ripe = stage === 3;
  drawCropSpecific(ctx, crop.cropId, ripe, cx, cy, sway, time);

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
  ripe: boolean,
  cx: number,
  cy: number,
  sway: number,
  _time: number,
): void {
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
        // Carrot root peeking out when ripe
        if (ripe) {
          ctx.fillStyle = '#f97316';
          ctx.beginPath();
          ctx.ellipse(x, y + 1, 6, 4.5, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#fb923c';
          ctx.beginPath();
          ctx.ellipse(x - 1.5, y - 0.5, 2.5, 1.5, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        // Feathery green carrot tops
        const h = ripe ? 18 : 13;
        ctx.strokeStyle = '#15803d';
        ctx.lineWidth = 2.2;
        for (const a of [-0.45, 0, 0.45]) {
          ctx.beginPath();
          ctx.moveTo(x, y - 1);
          ctx.quadraticCurveTo(x + a * 12 + sway * 0.5, y - h * 0.6, x + a * 18 + sway, y - h);
          ctx.stroke();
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
        // Wooden stake
        ctx.strokeStyle = '#92400e';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(x, y + 4);
        ctx.lineTo(x, y - (ripe ? 28 : 20));
        ctx.stroke();
        // Leafy bush
        ctx.fillStyle = '#15803d';
        ctx.beginPath();
        ctx.arc(x + sway * 0.4, y - 12, ripe ? 12 : 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#22c55e';
        ctx.beginPath();
        ctx.arc(x - 4 + sway * 0.5, y - 16, ripe ? 8 : 6, 0, Math.PI * 2);
        ctx.fill();
        // Glossy red tomatoes when ripe (or tiny yellow blossoms when growing)
        if (ripe) {
          const toms = [
            [-5, -10],
            [5, -13],
            [0, -5],
          ];
          for (const [tx, ty] of toms) {
            ctx.fillStyle = '#dc2626';
            ctx.beginPath();
            ctx.arc(x + tx + sway * 0.4, y + ty, 4.4, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#fca5a5';
            ctx.beginPath();
            ctx.arc(x + tx - 1.3 + sway * 0.4, y + ty - 1.3, 1.3, 0, Math.PI * 2);
            ctx.fill();
          }
        } else {
          ctx.fillStyle = '#fde047';
          ctx.beginPath();
          ctx.arc(x + 3, y - 15, 2.3, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      break;
    }

    case 'corn': {
      const stalks = [
        [-15, 0],
        [-3, -8],
        [12, -2],
        [-5, 8],
        [10, 7],
      ];
      for (const [dx, dy] of stalks) {
        const x = cx + dx;
        const y = cy + dy;
        const h = ripe ? 34 : 23;
        ctx.strokeStyle = '#16a34a';
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.moveTo(x, y + 3);
        ctx.quadraticCurveTo(x + sway * 0.5, y - h * 0.5, x + sway, y - h);
        ctx.stroke();

        // Sweeping leaves
        ctx.strokeStyle = '#22c55e';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(x + sway * 0.4, y - h * 0.45);
        ctx.quadraticCurveTo(x - 10 + sway, y - h * 0.55, x - 12 + sway, y - h * 0.3);
        ctx.moveTo(x + sway * 0.5, y - h * 0.65);
        ctx.quadraticCurveTo(x + 10 + sway, y - h * 0.72, x + 12 + sway, y - h * 0.48);
        ctx.stroke();

        if (ripe) {
          // Golden corn ear
          ctx.fillStyle = '#facc15';
          ctx.beginPath();
          ctx.ellipse(x + 4 + sway * 0.6, y - 16, 3.8, 7.5, 0.25, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#ca8a04';
          ctx.lineWidth = 1;
          ctx.stroke();
          // Tassel on top
          ctx.strokeStyle = '#fde047';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(x + sway, y - h);
          ctx.lineTo(x - 3 + sway, y - h - 5);
          ctx.moveTo(x + sway, y - h);
          ctx.lineTo(x + 3 + sway, y - h - 5);
          ctx.stroke();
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
        // Low lush leaf mound
        ctx.fillStyle = '#15803d';
        ctx.beginPath();
        ctx.ellipse(x, y - 3, 12, 7.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#22c55e';
        ctx.beginPath();
        ctx.ellipse(x - 2 + sway * 0.3, y - 6, 9, 5.5, 0, 0, Math.PI * 2);
        ctx.fill();

        if (ripe) {
          // Plump red strawberries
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
        } else {
          // Tiny white strawberry blossoms
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(x - 3, y - 6, 2.6, 0, Math.PI * 2);
          ctx.arc(x + 4, y - 4, 2.3, 0, Math.PI * 2);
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
        ctx.fillStyle = '#166534';
        ctx.beginPath();
        ctx.arc(x + sway * 0.3, y - 9, ripe ? 14 : 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#15803d';
        ctx.beginPath();
        ctx.arc(x - 4 + sway * 0.4, y - 13, ripe ? 9 : 7, 0, Math.PI * 2);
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
        }
      }
      break;
    }

    case 'pumpkin': {
      // Sprawling vine
      ctx.strokeStyle = '#15803d';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(cx - 24, cy + 2);
      ctx.quadraticCurveTo(cx - 4, cy - 12, cx + 22, cy + 4);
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
        ctx.ellipse(cx + lx, cy + ly, 8.5, 5.5, 0.2, 0, Math.PI * 2);
        ctx.fill();
      }

      if (ripe) {
        // Two plump ribbed orange pumpkins
        drawPumpkinFruit(ctx, cx - 7, cy + 2, 13, 10);
        drawPumpkinFruit(ctx, cx + 11, cy - 3, 10.5, 8.5);
      } else {
        // Growing green baby pumpkin
        drawPumpkinFruit(ctx, cx, cy, 7.5, 6, '#4d7c0f', '#65a30d');
      }
      break;
    }

    case 'watermelon': {
      // Vines & broad leaves
      ctx.strokeStyle = '#15803d';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(cx - 24, cy + 4);
      ctx.quadraticCurveTo(cx, cy - 12, cx + 24, cy + 2);
      ctx.stroke();

      ctx.fillStyle = '#22c55e';
      for (const [lx, ly] of [
        [-18, -1],
        [18, 0],
        [-4, -10],
        [10, 9],
      ]) {
        ctx.beginPath();
        ctx.ellipse(cx + lx, cy + ly, 8, 5, -0.2, 0, Math.PI * 2);
        ctx.fill();
      }

      if (ripe) {
        drawWatermelonFruit(ctx, cx - 6, cy + 2, 14, 10);
        drawWatermelonFruit(ctx, cx + 12, cy - 4, 11, 8);
      } else {
        drawWatermelonFruit(ctx, cx, cy + 1, 7.5, 5.5);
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

  // Overalls bib & straps
  ctx.fillStyle = config.overallsColor;
  ctx.beginPath();
  ctx.roundRect(-9, -24, 18, 12, 4);
  ctx.fill();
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

  // Rosy cheeks
  ctx.fillStyle = 'rgba(244, 114, 182, 0.35)';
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
