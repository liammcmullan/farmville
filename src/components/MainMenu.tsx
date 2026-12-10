import React, { useEffect, useRef } from 'react';
import { sound } from '../engine/sound';

interface MainMenuProps {
  hasSave: boolean;
  savedFarmName?: string;
  activeSlotId: number;
  tutorialCompletedBanner?: boolean;
  onContinue: () => void;
  onOpenPvp: () => void;
  onOpenSaveSlots: () => void;
  onNewGame: () => void;
  onStartTutorial: () => void;
  onAbout: () => void;
}

interface MenuCrow {
  id: number;
  kind: 'perch' | 'flyer';
  perchSlot?: 0 | 1;
  x: number;
  y: number;
  vx: number;
  vy: number;
  state: 'flying_in' | 'perched' | 'fleeing' | 'cruising';
  facingLeft: boolean;
  wingPhase: number;
  scale: number;
  hopTimer: number;
  hopOffset: number;
  speechText?: string;
  speechTimer: number;
  respawnTimer: number;
}

interface FeatherParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
}

const CROW_QUIPS = [
  'Caw! 🐦‍⬛',
  'Got carrots? 🥕',
  'No scarecrow here! 😏',
  'Nice farm! 🌾',
  'Caw-caw! ✨',
  'Any ripe corn? 🌽',
];

function drawMenuCrow(
  ctx: CanvasRenderingContext2D,
  crow: MenuCrow,
  time: number,
): void {
  const flying = crow.state !== 'perched';
  const wingFlap = flying ? Math.sin(crow.wingPhase * 15) * 12 : 0;
  const peckDip =
    crow.state === 'perched'
      ? Math.max(0, Math.sin(time * 3.5 + crow.id * 2.1) - 0.7) * 14
      : 0;
  const bob = flying ? Math.sin(crow.wingPhase * 10) * 3 : -crow.hopOffset;

  ctx.save();
  ctx.translate(crow.x, crow.y + bob);
  ctx.scale(crow.scale, crow.scale);

  // Subtle shadow when perched on the modal card edge
  if (!flying) {
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.beginPath();
    ctx.ellipse(0, 3, 11, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Cute little perched crow feet gripping the top of the card
    ctx.strokeStyle = '#d97706';
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-4, -3);
    ctx.lineTo(-4, 2);
    ctx.moveTo(-6, 2);
    ctx.lineTo(-2, 2);
    ctx.moveTo(4, -3);
    ctx.lineTo(4, 2);
    ctx.moveTo(2, 2);
    ctx.lineTo(6, 2);
    ctx.stroke();
  }

  ctx.save();
  ctx.translate(0, (flying ? -8 : -9) + peckDip * 0.4);
  if (crow.facingLeft) {
    ctx.scale(-1, 1);
  }

  // Tail feathers
  ctx.fillStyle = '#111827';
  ctx.beginPath();
  ctx.moveTo(-8, 1);
  ctx.lineTo(-17, -2);
  ctx.lineTo(-15, 4);
  ctx.closePath();
  ctx.fill();

  // Dark crow body
  ctx.fillStyle = '#1f2937';
  ctx.beginPath();
  ctx.ellipse(0, 0, 10.5, 6.8, -0.15, 0, Math.PI * 2);
  ctx.fill();

  // Wing (tucked when perched, flapping when flying)
  if (flying) {
    ctx.strokeStyle = '#111827';
    ctx.lineWidth = 3.8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-2, -2);
    ctx.quadraticCurveTo(-8, -10 - wingFlap, -16, -4 - wingFlap);
    ctx.moveTo(2, -2);
    ctx.quadraticCurveTo(6, -11 - wingFlap, 14, -5 - wingFlap);
    ctx.stroke();
  } else {
    ctx.fillStyle = '#111827';
    ctx.beginPath();
    ctx.ellipse(-2, 1, 7.5, 4.2, 0.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Head
  ctx.fillStyle = '#111827';
  ctx.beginPath();
  ctx.arc(9, -5 + peckDip * 0.3, 5.2, 0, Math.PI * 2);
  ctx.fill();

  // Yellow beak
  ctx.fillStyle = '#facc15';
  ctx.beginPath();
  ctx.moveTo(13, -6 + peckDip * 0.3);
  ctx.lineTo(19.5, -4 + peckDip * 0.45);
  ctx.lineTo(13, -2.5 + peckDip * 0.3);
  ctx.closePath();
  ctx.fill();

  // Cheeky eye
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(10.5, -5.8 + peckDip * 0.3, 1.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(10.9, -5.8 + peckDip * 0.3, 0.65, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();

  // Cheeky speech bubble
  if (crow.speechText && crow.speechTimer > 0) {
    ctx.save();
    ctx.font = '800 10.5px "Nunito", sans-serif';
    const tw = ctx.measureText(crow.speechText).width;
    const bw = tw + 14;
    const bh = 20;
    const bx = -bw / 2;
    const by = -42;

    ctx.fillStyle = 'rgba(255, 253, 245, 0.96)';
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(bx, by, bw, bh, 10);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#451a03';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(crow.speechText, 0, by + bh / 2 + 0.5);
    ctx.restore();
  }

  ctx.restore();
}

/** Paint a subtle, cozy animated countryside farm scene behind the Main Menu card */
function drawMenuFarmBackdrop(
  ctx: CanvasRenderingContext2D,
  vw: number,
  vh: number,
  t: number,
): void {
  const horizonY = vh * 0.38;

  // 1. Warm glowing morning sun in top-left sky
  const sunX = vw * 0.13;
  const sunY = vh * 0.14;
  const sunGlow = ctx.createRadialGradient(sunX, sunY, 12, sunX, sunY, 110);
  sunGlow.addColorStop(0, 'rgba(254, 249, 195, 0.92)');
  sunGlow.addColorStop(0.4, 'rgba(253, 224, 71, 0.35)');
  sunGlow.addColorStop(1, 'rgba(253, 224, 71, 0)');
  ctx.fillStyle = sunGlow;
  ctx.beginPath();
  ctx.arc(sunX, sunY, 110, 0, Math.PI * 2);
  ctx.fill();

  // 2. Fluffy drifting clouds
  const clouds = [
    { speed: 9, y: vh * 0.1, scale: 1.0, offset: 0.08 },
    { speed: 6, y: vh * 0.18, scale: 0.78, offset: 0.42 },
    { speed: 11, y: vh * 0.12, scale: 0.9, offset: 0.78 },
  ];
  ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
  for (const c of clouds) {
    const cx = ((c.offset * vw + t * c.speed) % (vw + 240)) - 120;
    const cy = c.y;
    const s = c.scale;
    ctx.beginPath();
    ctx.arc(cx, cy, 24 * s, 0, Math.PI * 2);
    ctx.arc(cx + 22 * s, cy - 8 * s, 28 * s, 0, Math.PI * 2);
    ctx.arc(cx + 48 * s, cy, 22 * s, 0, Math.PI * 2);
    ctx.arc(cx + 24 * s, cy + 8 * s, 22 * s, 0, Math.PI * 2);
    ctx.fill();
  }

  // 3. Soft layered distant hills
  ctx.fillStyle = '#5bb83e';
  ctx.beginPath();
  ctx.moveTo(0, horizonY + 18);
  ctx.quadraticCurveTo(vw * 0.25, horizonY - 46, vw * 0.52, horizonY + 8);
  ctx.quadraticCurveTo(vw * 0.78, horizonY - 38, vw, horizonY + 14);
  ctx.lineTo(vw, vh);
  ctx.lineTo(0, vh);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#4ea832';
  ctx.beginPath();
  ctx.moveTo(0, horizonY + 42);
  ctx.quadraticCurveTo(vw * 0.3, horizonY - 6, vw * 0.62, horizonY + 34);
  ctx.quadraticCurveTo(vw * 0.85, horizonY + 8, vw, horizonY + 40);
  ctx.lineTo(vw, vh);
  ctx.lineTo(0, vh);
  ctx.closePath();
  ctx.fill();

  // 4. Cute Red Farm Tractor slowly chugging across the distant ridge!
  const tracX = ((t * 24) % (vw + 160)) - 80;
  const tracY = horizonY + 14 + Math.sin((tracX / Math.max(1, vw)) * Math.PI * 2) * 8;
  ctx.save();
  ctx.translate(tracX, tracY);
  // Subtle white exhaust puffs
  for (let i = 0; i < 3; i++) {
    const pPhase = (t * 2.2 + i * 0.33) % 1;
    ctx.fillStyle = `rgba(255, 255, 255, ${((1 - pPhase) * 0.65).toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(10 - pPhase * 22, -22 - pPhase * 16, 3 + pPhase * 5, 0, Math.PI * 2);
    ctx.fill();
  }
  // Tractor body
  ctx.fillStyle = '#dc2626';
  ctx.beginPath();
  ctx.roundRect(-14, -14, 24, 11, 3);
  ctx.fill();
  // Cab
  ctx.fillStyle = '#b91c1c';
  ctx.fillRect(-13, -23, 12, 10);
  ctx.fillStyle = '#bae6fd';
  ctx.fillRect(-10, -21, 7, 6);
  // Exhaust pipe
  ctx.fillStyle = '#374151';
  ctx.fillRect(6, -21, 2.5, 8);
  // Rear big wheel & front small wheel
  ctx.fillStyle = '#1f2937';
  ctx.beginPath();
  ctx.arc(-8, -2, 7, 0, Math.PI * 2);
  ctx.arc(8, 0, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#facc15';
  ctx.beginPath();
  ctx.arc(-8, -2, 3, 0, Math.PI * 2);
  ctx.arc(8, 0, 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 5. Left Meadow: Spinning Windmill + Cozy Red Barn + Grazing Sheep
  const leftX = vw * 0.14;
  const leftY = vh * 0.57;

  // Spinning Windmill
  ctx.save();
  ctx.translate(leftX - 42, leftY - 12);
  ctx.fillStyle = '#b45309';
  ctx.beginPath();
  ctx.moveTo(-14, 22);
  ctx.lineTo(-8, -32);
  ctx.lineTo(8, -32);
  ctx.lineTo(14, 22);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#7c2d12';
  ctx.beginPath();
  ctx.arc(0, -32, 10, Math.PI, Math.PI * 2);
  ctx.fill();
  // Rotating sails
  ctx.save();
  ctx.translate(0, -28);
  ctx.rotate(t * 0.75);
  for (let i = 0; i < 4; i++) {
    ctx.rotate(Math.PI / 2);
    ctx.strokeStyle = '#451a03';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -32);
    ctx.stroke();
    ctx.fillStyle = 'rgba(254, 249, 195, 0.88)';
    ctx.fillRect(1.5, -30, 8, 22);
  }
  ctx.fillStyle = '#f59e0b';
  ctx.beginPath();
  ctx.arc(0, 0, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.restore();

  // Cozy Red Barn
  ctx.save();
  ctx.translate(leftX + 36, leftY + 8);
  ctx.fillStyle = '#b91c1c';
  ctx.fillRect(-28, -22, 56, 36);
  ctx.fillStyle = '#7f1d1d';
  ctx.beginPath();
  ctx.moveTo(-33, -22);
  ctx.lineTo(-16, -42);
  ctx.lineTo(0, -48);
  ctx.lineTo(16, -42);
  ctx.lineTo(33, -22);
  ctx.closePath();
  ctx.fill();
  // White X barn doors
  ctx.strokeStyle = '#fffbeb';
  ctx.lineWidth = 2.2;
  ctx.strokeRect(-11, -8, 22, 22);
  ctx.beginPath();
  ctx.moveTo(-11, -8);
  ctx.lineTo(11, 14);
  ctx.moveTo(11, -8);
  ctx.lineTo(-11, 14);
  ctx.stroke();
  ctx.restore();

  // Wooden fence & gently bobbing grazing sheep on lower-left meadow
  const fenceY = vh * 0.74;
  ctx.strokeStyle = '#92400e';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(vw * 0.04, fenceY - 8);
  ctx.lineTo(vw * 0.27, fenceY - 8);
  ctx.moveTo(vw * 0.04, fenceY - 1);
  ctx.lineTo(vw * 0.27, fenceY - 1);
  ctx.stroke();
  ctx.fillStyle = '#b45309';
  for (let fx = vw * 0.05; fx <= vw * 0.27; fx += 34) {
    ctx.fillRect(fx - 2.5, fenceY - 14, 5, 19);
  }

  // Two cozy grazing sheep
  const drawSheep = (sx: number, sy: number, phase: number) => {
    const hop = Math.abs(Math.sin(t * 1.4 + phase)) * 2.5;
    const wander = Math.sin(t * 0.35 + phase) * 14;
    ctx.save();
    ctx.translate(sx + wander, sy - hop);
    ctx.fillStyle = 'rgba(0,0,0,0.14)';
    ctx.beginPath();
    ctx.ellipse(0, 7, 13, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fffbeb';
    ctx.beginPath();
    ctx.arc(-5, 0, 8, 0, Math.PI * 2);
    ctx.arc(4, -1, 8.5, 0, Math.PI * 2);
    ctx.arc(0, -5, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#374151';
    ctx.beginPath();
    ctx.arc(11, -1, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };
  drawSheep(vw * 0.11, vh * 0.81, 0);
  drawSheep(vw * 0.2, vh * 0.84, 2.1);

  // 6. Right Meadow: Neat Garden Patch with Swaying Corn, Pumpkins & Pecking Chickens!
  const patchX = vw * 0.83;
  const patchY = vh * 0.64;
  ctx.save();
  ctx.translate(patchX, patchY);
  // 3 soft soil beds
  for (let r = 0; r < 3; r++) {
    const ry = r * 26 - 26;
    ctx.fillStyle = 'rgba(110, 66, 34, 0.72)';
    ctx.beginPath();
    ctx.roundRect(-84, ry, 168, 16, 8);
    ctx.fill();

    // Row 0: swaying golden Sweet Corn; Row 1: feathery Carrots; Row 2: plump Pumpkins
    const sway = Math.sin(t * 2.1 + r) * 3.5;
    for (let c = -66; c <= 66; c += 26) {
      if (r === 0) {
        ctx.strokeStyle = '#15803d';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(c, ry + 7);
        ctx.quadraticCurveTo(c + sway * 0.5, ry - 12, c + sway, ry - 26);
        ctx.stroke();
        ctx.fillStyle = '#facc15';
        ctx.beginPath();
        ctx.ellipse(c + 4 + sway * 0.5, ry - 10, 3.5, 6.5, 0.25, 0, Math.PI * 2);
        ctx.fill();
      } else if (r === 1) {
        ctx.fillStyle = '#f97316';
        ctx.beginPath();
        ctx.ellipse(c, ry + 7, 5, 3.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#16a34a';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(c, ry + 5);
        ctx.lineTo(c - 4 + sway * 0.6, ry - 6);
        ctx.moveTo(c, ry + 5);
        ctx.lineTo(c + 4 + sway * 0.6, ry - 6);
        ctx.stroke();
      } else {
        ctx.fillStyle = '#ea580c';
        ctx.beginPath();
        ctx.ellipse(c, ry + 5, 8.5, 6.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fb923c';
        ctx.beginPath();
        ctx.ellipse(c, ry + 5, 4.5, 6.6, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  ctx.restore();

  // Two cute pecking chickens strolling on lower-right meadow
  const drawMenuChicken = (cx: number, cy: number, phase: number) => {
    const wander = Math.sin(t * 0.55 + phase) * 18;
    const peck = Math.max(0, Math.sin(t * 4.5 + phase) - 0.6) * 6;
    ctx.save();
    ctx.translate(cx + wander, cy);
    if (Math.cos(t * 0.55 + phase) < 0) ctx.scale(-1, 1);
    ctx.fillStyle = 'rgba(0,0,0,0.14)';
    ctx.beginPath();
    ctx.ellipse(0, 6, 7, 3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(0, 0, 7, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(6, -3 + peck * 0.6, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.arc(6, -7 + peck * 0.6, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.moveTo(9.5, -3 + peck * 0.6);
    ctx.lineTo(13, -1.5 + peck * 0.6);
    ctx.lineTo(9.5, -0.5 + peck * 0.6);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  };
  drawMenuChicken(vw * 0.78, vh * 0.82, 0.4);
  drawMenuChicken(vw * 0.88, vh * 0.85, 2.7);

  // 7. Scattered swaying wildflowers & 3 tiny fluttering butterflies
  const flowerSpots = [
    [0.07, 0.65, '#fde047'],
    [0.24, 0.68, '#f472b6'],
    [0.16, 0.91, '#ffffff'],
    [0.74, 0.54, '#fde047'],
    [0.92, 0.72, '#f472b6'],
    [0.82, 0.92, '#ffffff'],
  ] as const;
  for (let i = 0; i < flowerSpots.length; i++) {
    const [fx, fy, col] = flowerSpots[i];
    const x = vw * fx;
    const y = vh * fy;
    const sw = Math.sin(t * 2 + i) * 2;
    ctx.strokeStyle = '#15803d';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(x, y + 6);
    ctx.lineTo(x + sw, y - 2);
    ctx.stroke();
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(x + sw, y - 3, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Fluttering butterflies
  for (let i = 0; i < 3; i++) {
    const bx = ((vw * (0.15 + i * 0.34) + Math.sin(t * 0.6 + i * 2) * 60 + t * 14) % (vw + 40)) - 20;
    const by = vh * (0.58 + i * 0.1) + Math.sin(t * 2.4 + i) * 14;
    const flap = Math.abs(Math.sin(t * 11 + i)) * 4.5 + 1.5;
    ctx.fillStyle = i === 1 ? '#fbcfe8' : '#fef08a';
    ctx.beginPath();
    ctx.ellipse(bx - 2.5, by, flap, 2.6, -0.3, 0, Math.PI * 2);
    ctx.ellipse(bx + 2.5, by, flap, 2.6, 0.3, 0, Math.PI * 2);
    ctx.fill();
  }
}

export const MainMenu: React.FC<MainMenuProps> = ({
  hasSave,
  savedFarmName,
  activeSlotId,
  tutorialCompletedBanner = false,
  onContinue,
  onOpenPvp,
  onOpenSaveSlots,
  onNewGame,
  onStartTutorial,
  onAbout,
}) => {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const bgCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const crowsRef = useRef<MenuCrow[]>([]);
  const feathersRef = useRef<FeatherParticle[]>([]);

  useEffect(() => {
    const w = window.innerWidth;
    const h = window.innerHeight;

    // 2 cheeky crows that swoop in and land on top of the modal box + 3 sky cruisers
    crowsRef.current = [
      {
        id: 1,
        kind: 'perch',
        perchSlot: 0,
        x: -40,
        y: Math.max(60, h * 0.16),
        vx: 0,
        vy: 0,
        state: 'flying_in',
        facingLeft: false,
        wingPhase: 0.4,
        scale: 1.25,
        hopTimer: 2.8,
        hopOffset: 0,
        speechTimer: 0,
        respawnTimer: 0,
      },
      {
        id: 2,
        kind: 'perch',
        perchSlot: 1,
        x: w + 50,
        y: Math.max(70, h * 0.18),
        vx: 0,
        vy: 0,
        state: 'flying_in',
        facingLeft: true,
        wingPhase: 1.9,
        scale: 1.2,
        hopTimer: 4.2,
        hopOffset: 0,
        speechTimer: 0,
        respawnTimer: 0,
      },
      {
        id: 3,
        kind: 'flyer',
        x: w * 0.18,
        y: h * 0.14,
        vx: 78,
        vy: 0,
        state: 'cruising',
        facingLeft: false,
        wingPhase: 0.9,
        scale: 0.95,
        hopTimer: 0,
        hopOffset: 0,
        speechTimer: 0,
        respawnTimer: 0,
      },
      {
        id: 4,
        kind: 'flyer',
        x: w * 0.82,
        y: h * 0.24,
        vx: -66,
        vy: 0,
        state: 'cruising',
        facingLeft: true,
        wingPhase: 2.3,
        scale: 0.82,
        hopTimer: 0,
        hopOffset: 0,
        speechTimer: 0,
        respawnTimer: 0,
      },
      {
        id: 5,
        kind: 'flyer',
        x: w * 0.55,
        y: h * 0.86,
        vx: 62,
        vy: 0,
        state: 'cruising',
        facingLeft: false,
        wingPhase: 3.1,
        scale: 0.88,
        hopTimer: 0,
        hopOffset: 0,
        speechTimer: 0,
        respawnTimer: 0,
      },
    ];

    let raf = 0;
    let lastTime = performance.now();

    const getPerchTarget = (slot: 0 | 1) => {
      const rect = cardRef.current?.getBoundingClientRect();
      if (!rect) {
        return {
          x: window.innerWidth * (slot === 0 ? 0.42 : 0.58),
          y: window.innerHeight * 0.22,
        };
      }
      return {
        x: slot === 0 ? rect.left + rect.width * 0.2 : rect.left + rect.width * 0.82,
        y: rect.top + 3,
      };
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const tSec = now * 0.001;

      for (const crow of crowsRef.current) {
        crow.wingPhase += dt;
        if (crow.speechTimer > 0) {
          crow.speechTimer = Math.max(0, crow.speechTimer - dt);
        }

        if (crow.kind === 'perch') {
          const slot = crow.perchSlot ?? 0;
          const target = getPerchTarget(slot);

          if (crow.state === 'flying_in') {
            const dx = target.x - crow.x;
            const dy = target.y - crow.y;
            const dist = Math.hypot(dx, dy);
            const speed = 220;
            if (dist > 6) {
              crow.x += (dx / dist) * Math.min(dist, speed * dt);
              crow.y += (dy / dist) * Math.min(dist, speed * dt);
              crow.facingLeft = dx < 0;
            } else {
              crow.x = target.x;
              crow.y = target.y;
              crow.state = 'perched';
              crow.facingLeft = slot === 1;
              crow.speechText = CROW_QUIPS[Math.floor(Math.random() * CROW_QUIPS.length)];
              crow.speechTimer = 3.0;
            }
          } else if (crow.state === 'perched') {
            // Stay glued to the modal card top edge even on window resize!
            crow.x = target.x;
            crow.y = target.y;
            crow.hopTimer -= dt;
            if (crow.hopTimer <= 0) {
              crow.hopTimer = 3.2 + Math.random() * 4.5;
              crow.hopOffset = 10;
              if (Math.random() < 0.45) {
                crow.facingLeft = !crow.facingLeft;
              }
              if (Math.random() < 0.35 && crow.speechTimer <= 0) {
                crow.speechText = CROW_QUIPS[Math.floor(Math.random() * CROW_QUIPS.length)];
                crow.speechTimer = 2.6;
              }
            }
            if (crow.hopOffset > 0) {
              crow.hopOffset = Math.max(0, crow.hopOffset - 38 * dt);
            }
          } else if (crow.state === 'fleeing') {
            crow.x += crow.vx * dt;
            crow.y += crow.vy * dt;
            if (crow.x < -80 || crow.x > vw + 80 || crow.y < -80) {
              crow.respawnTimer -= dt;
              if (crow.respawnTimer <= 0) {
                crow.x = slot === 0 ? -45 : vw + 45;
                crow.y = Math.max(50, target.y - 70);
                crow.state = 'flying_in';
              }
            }
          }
        } else {
          // Background cruising crow
          if (crow.state === 'fleeing') {
            crow.x += crow.vx * dt;
            crow.y += crow.vy * dt;
            if (crow.x < -90 || crow.x > vw + 90 || crow.y < -90) {
              crow.state = 'cruising';
              const fromLeft = Math.random() < 0.5;
              crow.x = fromLeft ? -45 : vw + 45;
              crow.y = 55 + Math.random() * (vh * 0.28);
              crow.vx = (fromLeft ? 1 : -1) * (58 + Math.random() * 34);
              crow.vy = 0;
              crow.facingLeft = !fromLeft;
            }
          } else {
            crow.x += crow.vx * dt;
            crow.y += Math.sin(tSec * 1.4 + crow.id) * 14 * dt;
            if (crow.vx > 0 && crow.x > vw + 60) {
              crow.x = -50;
              crow.y = 55 + Math.random() * (vh * 0.25);
            } else if (crow.vx < 0 && crow.x < -60) {
              crow.x = vw + 50;
              crow.y = 55 + Math.random() * (vh * 0.25);
            }
          }
        }
      }

      // Update feather particles
      for (let i = feathersRef.current.length - 1; i >= 0; i--) {
        const p = feathersRef.current[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 120 * dt;
        p.life -= dt;
        if (p.life <= 0) feathersRef.current.splice(i, 1);
      }

      // Render scenic countryside backdrop canvas (behind menu card)
      const bgCanvas = bgCanvasRef.current;
      if (bgCanvas) {
        const dpr = window.devicePixelRatio || 1;
        if (bgCanvas.width !== Math.floor(vw * dpr) || bgCanvas.height !== Math.floor(vh * dpr)) {
          bgCanvas.width = Math.floor(vw * dpr);
          bgCanvas.height = Math.floor(vh * dpr);
        }
        const bgCtx = bgCanvas.getContext('2d');
        if (bgCtx) {
          bgCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
          bgCtx.clearRect(0, 0, vw, vh);
          drawMenuFarmBackdrop(bgCtx, vw, vh, tSec);
        }
      }

      // Render overlay canvas (perched & flying crows on top of menu card)
      const canvas = canvasRef.current;
      if (canvas) {
        const dpr = window.devicePixelRatio || 1;
        if (canvas.width !== Math.floor(vw * dpr) || canvas.height !== Math.floor(vh * dpr)) {
          canvas.width = Math.floor(vw * dpr);
          canvas.height = Math.floor(vh * dpr);
        }
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          ctx.clearRect(0, 0, vw, vh);

          for (const crow of crowsRef.current) {
            drawMenuCrow(ctx, crow, tSec);
          }

          for (const p of feathersRef.current) {
            ctx.save();
            ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
            ctx.fillStyle = '#1f2937';
            ctx.beginPath();
            ctx.ellipse(p.x, p.y, 4, 2, p.vx * 0.02, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }
        }
      }

      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  const handleScreenClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const cx = e.clientX;
    const cy = e.clientY;
    for (const crow of crowsRef.current) {
      if (crow.state === 'fleeing') continue;
      if (Math.hypot(crow.x - cx, crow.y - 10 - cy) < 38) {
        crow.state = 'fleeing';
        const fleeLeft = crow.x < window.innerWidth / 2;
        crow.vx = (fleeLeft ? -1 : 1) * 320;
        crow.vy = -190;
        crow.facingLeft = fleeLeft;
        crow.speechText = 'Caw!! 🪶';
        crow.speechTimer = 1.4;
        crow.respawnTimer = 4 + Math.random() * 3.5;
        sound.playShoo();
        for (let i = 0; i < 8; i++) {
          feathersRef.current.push({
            x: crow.x,
            y: crow.y - 8,
            vx: (Math.random() - 0.5) * 140,
            vy: -40 - Math.random() * 80,
            life: 0.75 + Math.random() * 0.35,
            maxLife: 1.1,
          });
        }
        break;
      }
    }
  };

  return (
    <div className="menu-screen" onClick={handleScreenClick} style={{ position: 'relative' }}>
      <canvas
        ref={bgCanvasRef}
        style={{
          position: 'fixed',
          inset: 0,
          width: '100vw',
          height: '100vh',
          pointerEvents: 'none',
          zIndex: 1,
        }}
      />
      <canvas
        ref={canvasRef}
        style={{
          position: 'fixed',
          inset: 0,
          width: '100vw',
          height: '100vh',
          pointerEvents: 'none',
          zIndex: 5,
        }}
      />
      <div className="menu-card" ref={cardRef} style={{ position: 'relative', zIndex: 2 }}>
        {tutorialCompletedBanner && (
          <div
            style={{
              background: 'linear-gradient(135deg, #dcfce7, #fef08a)',
              border: '2.5px solid #16a34a',
              borderRadius: 16,
              padding: '10px 14px',
              marginBottom: 12,
              color: '#14532d',
              fontWeight: 900,
              fontSize: 14,
              boxShadow: '0 4px 12px rgba(22, 163, 74, 0.2)',
            }}
          >
            🎉 Now you are ready!
            <div style={{ fontSize: 12, fontWeight: 700, color: '#166534', marginTop: 2 }}>
              Tour complete — create your farmer below to start your real homestead!
            </div>
          </div>
        )}
        <h1 className="menu-title">Sunny Acres</h1>
        <p className="menu-subtitle">
          Plant, grow, harvest &amp; trade vegetables and fruits across your sprawling homestead!
        </p>

        <div style={{ fontSize: 34, marginBottom: 20, letterSpacing: 6 }}>
          👨‍🌾 🥕 🍅 🌽 🍓 🎃 🍉
        </div>

        <div className="menu-actions">
          {hasSave && (
            <button className="btn-primary" onClick={onContinue}>
              🚜 Continue Slot {activeSlotId}
              {savedFarmName ? ` — “${savedFarmName}”` : ''}
            </button>
          )}
          <button className={hasSave ? 'btn-gold' : 'btn-primary'} onClick={onNewGame}>
            🌱 {hasSave ? 'Start New Farm' : 'Create Your Farmer & Play'}
          </button>
          <button
            className="btn-gold"
            style={{
              background: 'linear-gradient(180deg, #38bdf8, #0284c7)',
              color: '#fff',
              borderColor: '#075985',
              boxShadow: '0 4px 0 #075985',
            }}
            onClick={onStartTutorial}
          >
            🎓 Guided Farm Tutorial (New Players)
          </button>
          <button
            className="btn-gold"
            style={{
              background: 'linear-gradient(180deg, #fb923c, #ea580c)',
              color: '#fff',
              borderColor: '#9a3412',
              boxShadow: '0 4px 0 #9a3412',
            }}
            onClick={onOpenPvp}
          >
            ⚔️ Harvest Rush PvP (10–30m Farm-Off)
          </button>
          <button className="btn-wood" onClick={onOpenSaveSlots}>
            💾 Save Slots &amp; Autosave
          </button>
          <button className="btn-wood" onClick={onAbout}>
            ℹ️ About
          </button>
        </div>

        <div className="menu-footer">
          <span>
            v{__APP_VERSION__} · {__BUILD_DATE__}
          </span>
          <strong>A Liam&apos;s HomeLab App</strong>
        </div>
      </div>
    </div>
  );
};
