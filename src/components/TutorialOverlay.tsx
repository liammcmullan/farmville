import React, { useEffect, useState } from 'react';

export interface TutorialStepDef {
  id: string;
  title: string;
  emoji: string;
  text: string;
  actionHint?: string;
  /** Either a DOM [data-tour="..."] anchor OR a live isometric world tile! */
  targetKind: 'dom' | 'world-garden' | 'world-farmer' | 'none';
  domSelector?: string;
  /** Direction the big cartoon arrow points */
  arrowDir?: 'up' | 'down';
}

export const TUTORIAL_STEPS: TutorialStepDef[] = [
  {
    id: 'welcome',
    title: 'Howdy, Partner! Welcome to Sunny Acres!',
    emoji: '🤠',
    text: "I'm Uncle Barnaby! Left-click anywhere on the meadow to walk your farmer around, drag with right-click (or WASD) to pan, and scroll to zoom!",
    targetKind: 'world-farmer',
    arrowDir: 'down',
  },
  {
    id: 'plant',
    title: 'Plant Your Starter Carrots!',
    emoji: '🥕',
    text: 'See those brown plowed plots right next to you? Left-click any plowed square (or drag across a row!) to send your farmer over to plant your free Carrot seeds!',
    actionHint: '👉 Try it: Click a brown plowed plot to plant a Carrot!',
    targetKind: 'world-garden',
    arrowDir: 'down',
  },
  {
    id: 'water',
    title: 'Water for a 1.65× Speed Boost!',
    emoji: '💧',
    text: 'Click your freshly planted crop a second time (the ✨ Multi-Tool does it automatically!) to water it and make it grow 65% faster — each watering uses 1 charge from your 🪣 4-plot Bucket!',
    actionHint: '👉 Try it: Click your planted plot again to water it!',
    targetKind: 'world-garden',
    arrowDir: 'down',
  },
  {
    id: 'bucket',
    title: 'Refill Your Watering Bucket (4/4)!',
    emoji: '🪣',
    text: 'Your Watering Bucket holds enough water for 4 plots! When it runs dry (0/4), click the Farm Pond, a Meadow Creek, or a placeable 🪨 Stone Water Well (120 🪙) to walk over and refill it!',
    targetKind: 'dom',
    domSelector: '[data-tour="water"]',
    arrowDir: 'down',
  },
  {
    id: 'toolbar',
    title: 'Your Handy Farm Toolbar',
    emoji: '🧰',
    text: 'Switch tools anytime down here: ✨ Multi-Tool handles almost everything, 🚜 Plow opens new grass plots (5 🪙), and 🏗️ Build places Coops, Sprinklers, Scarecrows & Village Decor!',
    targetKind: 'dom',
    domSelector: '[data-tour="toolbar"]',
    arrowDir: 'down',
  },
  {
    id: 'stamina',
    title: 'Watch Your Stamina & Sip Lemonade!',
    emoji: '🍋',
    text: 'Working the farm tires your farmer out! If Energy hits 0%, you take a 6-second breather. Click this 🍋 cup (or press L) for +60 ⚡ Energy & a 15-second Sprint boost!',
    targetKind: 'dom',
    domSelector: '[data-tour="stamina"]',
    arrowDir: 'up',
  },
  {
    id: 'barn-seeds',
    title: 'Sell at the Barn & Buy New Crops!',
    emoji: '🏪',
    text: 'When crops sparkle gold, click to harvest! Sell your harvest in 🏚️ Barn / Sell, then visit 🏪 Seeds & 🐄 Animals to unlock Lettuce, Corn, Eggplants, Chickens, Farm Dogs & Farm Hands!',
    targetKind: 'dom',
    domSelector: '[data-tour="seeds"]',
    arrowDir: 'up',
  },
  {
    id: 'orders-weather',
    title: 'Bonus Orders, Seasons & Graduation Gift!',
    emoji: '🎉',
    text: 'Check 📋 Orders for +55% bonus payouts, watch 🌤️ Seasons for Rain Showers that water your whole farm for free, and shoo away any pesky crows! Ready to farm?',
    targetKind: 'dom',
    domSelector: '[data-tour="orders"]',
    arrowDir: 'up',
  },
];

interface TutorialOverlayProps {
  stepIndex: number;
  isSandbox?: boolean;
  hasPlanted: boolean;
  hasWatered: boolean;
  getWorldScreenPos: (gx: number, gy: number) => { x: number; y: number } | null;
  getFarmerScreenPos: () => { x: number; y: number } | null;
  onPrev: () => void;
  onNext: () => void;
  onFinish: () => void;
  onSkip: () => void;
}

interface TargetBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

export const TutorialOverlay: React.FC<TutorialOverlayProps> = ({
  stepIndex,
  isSandbox = false,
  hasPlanted,
  hasWatered,
  getWorldScreenPos,
  getFarmerScreenPos,
  onPrev,
  onNext,
  onFinish,
  onSkip,
}) => {
  const step = TUTORIAL_STEPS[stepIndex] || TUTORIAL_STEPS[0];
  const [box, setBox] = useState<TargetBox | null>(null);

  useEffect(() => {
    const updateTarget = () => {
      if (step.targetKind === 'dom' && step.domSelector) {
        const el = document.querySelector(step.domSelector);
        if (el) {
          const r = el.getBoundingClientRect();
          setBox({ x: r.left, y: r.top, w: r.width, h: r.height });
          return;
        }
      } else if (step.targetKind === 'world-garden') {
        const pos = getWorldScreenPos(10, 10);
        if (pos) {
          setBox({ x: pos.x - 42, y: pos.y - 24, w: 84, h: 48 });
          return;
        }
      } else if (step.targetKind === 'world-farmer') {
        const pos = getFarmerScreenPos();
        if (pos) {
          setBox({ x: pos.x - 28, y: pos.y - 68, w: 56, h: 72 });
          return;
        }
      }
      setBox(null);
    };

    updateTarget();
    const id = window.setInterval(updateTarget, 120);
    window.addEventListener('resize', updateTarget);
    return () => {
      window.clearInterval(id);
      window.removeEventListener('resize', updateTarget);
    };
  }, [step, getWorldScreenPos, getFarmerScreenPos]);

  const isLast = stepIndex >= TUTORIAL_STEPS.length - 1;
  const stepCompleted =
    (step.id === 'plant' && hasPlanted) || (step.id === 'water' && hasWatered);

  const arrowDir = step.arrowDir || 'down';
  const clampedArrowX = box
    ? Math.max(46, Math.min(window.innerWidth - 46, box.x + box.w / 2))
    : 0;
  const arrowY = box
    ? arrowDir === 'down'
      ? Math.max(70, box.y - 8)
      : Math.min(window.innerHeight - 90, box.y + box.h + 8)
    : 0;

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 60,
        pointerEvents: 'none',
      }}
    >
      {/* Pulsing Comic Highlight Ring around the target button or farm plot */}
      {box && (
        <div
          style={{
            position: 'fixed',
            left: box.x - 6,
            top: box.y - 6,
            width: box.w + 12,
            height: box.h + 12,
            borderRadius: 18,
            border: '4px dashed #facc15',
            boxShadow: '0 0 0 4px rgba(120, 53, 15, 0.55), 0 0 24px rgba(250, 204, 21, 0.75)',
            animation: 'tourRingPulse 1.1s ease-in-out infinite',
            pointerEvents: 'none',
          }}
        />
      )}

      {/* Chunky Cartoon Bouncing Arrow pointing directly at the target! */}
      {box && (
        <div
          style={{
            position: 'fixed',
            left: clampedArrowX,
            top: arrowY,
            animation:
              arrowDir === 'down'
                ? 'tourArrowBounceDown 0.85s ease-in-out infinite'
                : 'tourArrowBounceUp 0.85s ease-in-out infinite',
            pointerEvents: 'none',
            filter: 'drop-shadow(0 5px 6px rgba(0,0,0,0.45))',
          }}
        >
          <svg
            width="64"
            height="72"
            viewBox="0 0 64 72"
            style={{
              display: 'block',
              transform: arrowDir === 'up' ? 'rotate(180deg)' : undefined,
            }}
          >
            <path
              d="M22 6 H42 V36 H56 L32 66 L8 36 H22 Z"
              fill="#facc15"
              stroke="#78350f"
              strokeWidth="5"
              strokeLinejoin="round"
            />
            <path d="M27 12 H37 V38 H46 L32 56 L18 38 H27 Z" fill="#fef08a" opacity="0.55" />
          </svg>
        </div>
      )}

      {/* Cartoon Uncle Barnaby Speech Bubble Card (bottom-left, never blocks center farm!) */}
      <div
        style={{
          pointerEvents: 'auto',
          position: 'fixed',
          left: 18,
          bottom: 112,
          width: 'min(395px, calc(100vw - 36px))',
          background: 'linear-gradient(180deg, #fffdf5, #fef3c7)',
          border: '4px solid #78350f',
          borderRadius: 24,
          boxShadow: '0 12px 0 #78350f, 0 18px 36px rgba(0,0,0,0.35)',
          padding: '16px 18px 14px',
          color: '#451a03',
        }}
      >
        {/* Header with Uncle Barnaby Cartoon Avatar & Step Pill */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 8 }}>
          <div
            style={{
              width: 54,
              height: 54,
              borderRadius: '50%',
              background: 'radial-gradient(circle at 35% 35%, #fef08a, #f59e0b)',
              border: '3.5px solid #78350f',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 30,
              flexShrink: 0,
              boxShadow: '0 3px 0 #78350f',
            }}
          >
            {step.emoji}
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span
                style={{
                  background: '#16a34a',
                  color: '#fff',
                  fontSize: 10.5,
                  fontWeight: 900,
                  padding: '2px 9px',
                  borderRadius: 999,
                  letterSpacing: '0.04em',
                }}
              >
                🎓 FARM TOUR · {stepIndex + 1} / {TUTORIAL_STEPS.length}
              </span>
              <button
                onClick={onSkip}
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: '#92400e',
                  fontSize: 11.5,
                  fontWeight: 800,
                  cursor: 'pointer',
                  textDecoration: 'underline',
                }}
              >
                Skip Tour
              </button>
            </div>
            <h3
              className="font-display"
              style={{ margin: '4px 0 0', fontSize: 17.5, lineHeight: 1.15, color: '#451a03' }}
            >
              {step.title}
            </h3>
          </div>
        </div>

        <p style={{ margin: '0 0 10px', fontSize: 13.5, lineHeight: 1.45, fontWeight: 700 }}>
          {step.text}
        </p>

        {step.actionHint && (
          <div
            style={{
              background: stepCompleted ? '#dcfce7' : '#ffedd5',
              border: `2px solid ${stepCompleted ? '#16a34a' : '#f97316'}`,
              color: stepCompleted ? '#166534' : '#9a3412',
              borderRadius: 12,
              padding: '6px 10px',
              fontSize: 12,
              fontWeight: 900,
              marginBottom: 10,
            }}
          >
            {stepCompleted ? '✅ Awesome job! Click Next → to continue!' : step.actionHint}
          </div>
        )}

        {/* Progress dots + Prev / Next controls */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 8,
            marginTop: 4,
          }}
        >
          <div style={{ display: 'flex', gap: 5 }}>
            {TUTORIAL_STEPS.map((s, idx) => (
              <span
                key={s.id}
                style={{
                  width: idx === stepIndex ? 18 : 8,
                  height: 8,
                  borderRadius: 999,
                  background:
                    idx < stepIndex ? '#16a34a' : idx === stepIndex ? '#ea580c' : '#d6c3a5',
                  transition: 'all 0.2s ease',
                }}
              />
            ))}
          </div>

          <div style={{ display: 'flex', gap: 8 }}>
            {stepIndex > 0 && (
              <button
                className="btn-wood"
                style={{ padding: '6px 12px', fontSize: 12 }}
                onClick={onPrev}
              >
                ← Back
              </button>
            )}
            {isLast ? (
              <button
                className="btn-primary"
                style={{ padding: '7px 14px', fontSize: 12.5 }}
                onClick={onFinish}
              >
                {isSandbox ? '🎉 Finish Tour!' : '🎉 Finish Tour (+25 🪙!)'}
              </button>
            ) : (
              <button
                className={stepCompleted ? 'btn-primary' : 'btn-gold'}
                style={{ padding: '7px 14px', fontSize: 12.5 }}
                onClick={onNext}
              >
                Next →
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
