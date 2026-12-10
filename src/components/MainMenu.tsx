import React, { useEffect, useRef } from 'react';
import { sound } from '../engine/sound';

interface MainMenuProps {
  hasSave: boolean;
  savedFarmName?: string;
  activeSlotId: number;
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

export const MainMenu: React.FC<MainMenuProps> = ({
  hasSave,
  savedFarmName,
  activeSlotId,
  onContinue,
  onOpenPvp,
  onOpenSaveSlots,
  onNewGame,
  onStartTutorial,
  onAbout,
}) => {
  const cardRef = useRef<HTMLDivElement | null>(null);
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

      // Render overlay canvas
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
