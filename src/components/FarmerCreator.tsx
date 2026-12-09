import React, { useEffect, useRef, useState } from 'react';
import { drawFarmer } from '../engine/sprites';
import { FARM_SIZE_OPTIONS } from '../state/storage';
import { FarmerConfig, FarmSizeOption, HairStyle, HatStyle } from '../types/game';

interface FarmerCreatorProps {
  initialConfig: FarmerConfig;
  initialWorldSize?: FarmSizeOption;
  showSizePicker?: boolean;
  /** Optional high makeover fee when editing an existing farmer's name or look */
  editCost?: number;
  /** Farmer's current coin balance (used when editCost > 0) */
  currentCoins?: number;
  submitLabel: string;
  onSubmit: (config: FarmerConfig, worldSize: FarmSizeOption) => void;
  onCancel: () => void;
}

const SKIN_TONES = ['#fce0c8', '#f1c29b', '#d99b6c', '#a96b42', '#6f4225'];
const HAIR_COLORS = ['#2b1b12', '#5c3a21', '#b45309', '#eab308', '#dc2626', '#9ca3af'];
const SHIRT_COLORS = ['#dc2626', '#16a34a', '#2563eb', '#eab308', '#9333ea', '#f97316', '#ec4899'];
const OVERALLS_COLORS = ['#2563eb', '#1e3a8a', '#78350f', '#374151', '#15803d', '#9f1239'];

const HAIR_STYLES: Array<{ id: HairStyle; label: string }> = [
  { id: 'short', label: 'Short' },
  { id: 'bob', label: 'Bob' },
  { id: 'ponytail', label: 'Ponytail' },
  { id: 'curly', label: 'Curly' },
];

const HAT_STYLES: Array<{ id: HatStyle; label: string }> = [
  { id: 'straw', label: 'Straw Hat' },
  { id: 'cap', label: 'Farm Cap' },
  { id: 'bonnet', label: 'Bonnet' },
  { id: 'none', label: 'No Hat' },
];

export const FarmerCreator: React.FC<FarmerCreatorProps> = ({
  initialConfig,
  initialWorldSize = 24,
  showSizePicker = false,
  editCost = 0,
  currentCoins = 0,
  submitLabel,
  onSubmit,
  onCancel,
}) => {
  const [config, setConfig] = useState<FarmerConfig>(initialConfig);
  const [worldSize, setWorldSize] = useState<FarmSizeOption>(initialWorldSize);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const hasChanges =
    (config.name.trim() || 'Sunny') !== initialConfig.name ||
    (config.farmName.trim() || 'Sunny Acres') !== initialConfig.farmName ||
    (config.gender || 'boy') !== (initialConfig.gender || 'boy') ||
    config.skinTone !== initialConfig.skinTone ||
    config.hairStyle !== initialConfig.hairStyle ||
    config.hairColor !== initialConfig.hairColor ||
    config.hat !== initialConfig.hat ||
    config.shirtColor !== initialConfig.shirtColor ||
    config.overallsColor !== initialConfig.overallsColor;

  const requiresPayment = editCost > 0 && hasChanges;
  const canAffordEdit = !requiresPayment || currentCoins >= editCost;

  useEffect(() => {
    let raf = 0;
    const render = (now: number) => {
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const dpr = window.devicePixelRatio || 1;
          const w = 220;
          const h = 230;
          if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
            canvas.width = w * dpr;
            canvas.height = h * dpr;
          }
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          ctx.clearRect(0, 0, w, h);

          // Little grass mound under farmer
          ctx.fillStyle = '#4ea832';
          ctx.beginPath();
          ctx.ellipse(w / 2, 186, 68, 22, 0, 0, Math.PI * 2);
          ctx.fill();

          drawFarmer(
            ctx,
            config,
            {
              facing: 'se',
              walkCycle: now * 0.0007,
              isMoving: true,
              actionAnim: 0,
            },
            w / 2,
            182,
            2.4,
          );
        }
      }
      raf = requestAnimationFrame(render);
    };
    raf = requestAnimationFrame(render);
    return () => cancelAnimationFrame(raf);
  }, [config]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canAffordEdit) return;
    onSubmit(
      {
        ...config,
        name: config.name.trim() || 'Sunny',
        farmName: config.farmName.trim() || 'Sunny Acres',
      },
      worldSize,
    );
  };

  return (
    <div className="creator-screen">
      <form className="creator-card" onSubmit={handleSubmit}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 18,
          }}
        >
          <div>
            <h2 style={{ margin: 0, fontSize: 28, color: 'var(--wood-dark)' }}>
              {editCost > 0
                ? '🎩 Town Tailor & Name Deed'
                : config.gender === 'girl'
                  ? '👩‍🌾 Create Your Farmer'
                  : '👨‍🌾 Create Your Farmer'}
            </h2>
            <p style={{ margin: '2px 0 0', color: 'var(--muted)', fontSize: 14, fontWeight: 700 }}>
              {editCost > 0
                ? `Changing your farmer's name or look costs ${editCost.toLocaleString()} 🪙 (Your coins: ${currentCoins.toLocaleString()} 🪙).`
                : 'Customize your farmer before stepping onto your new homestead.'}
            </p>
          </div>
          <button type="button" className="btn-wood" onClick={onCancel}>
            ← Back
          </button>
        </div>

        <div className="creator-grid">
          <div className="preview-box">
            <canvas ref={canvasRef} style={{ width: 220, height: 230 }} />
            <div
              className="font-display"
              style={{
                marginTop: 6,
                fontSize: 18,
                color: 'var(--wood-dark)',
                background: 'rgba(255,255,255,0.85)',
                padding: '4px 14px',
                borderRadius: 999,
              }}
            >
              {config.name || 'Sunny'}
            </div>
            <div style={{ fontSize: 12, fontWeight: 700, color: '#14532d', marginTop: 4 }}>
              of {config.farmName || 'Sunny Acres'}
            </div>
          </div>

          <div>
            <div className="field-group">
              <label className="field-label">Choose Your Farmer</label>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <button
                  type="button"
                  className={`pill-btn ${(config.gender || 'boy') === 'boy' ? 'active' : ''}`}
                  style={{ padding: '9px 12px', fontSize: 14, fontWeight: 800, borderRadius: 12 }}
                  onClick={() =>
                    setConfig((prev) => ({
                      ...prev,
                      gender: 'boy',
                      hairStyle: prev.hairStyle === 'ponytail' ? 'short' : prev.hairStyle,
                      hat: prev.hat === 'bonnet' ? 'straw' : prev.hat,
                    }))
                  }
                >
                  👨‍🌾 Boy Farmer
                </button>
                <button
                  type="button"
                  className={`pill-btn ${config.gender === 'girl' ? 'active' : ''}`}
                  style={{ padding: '9px 12px', fontSize: 14, fontWeight: 800, borderRadius: 12 }}
                  onClick={() =>
                    setConfig((prev) => ({
                      ...prev,
                      gender: 'girl',
                      hairStyle: prev.hairStyle === 'short' ? 'ponytail' : prev.hairStyle,
                      hat: prev.hat === 'cap' ? 'bonnet' : prev.hat,
                    }))
                  }
                >
                  👩‍🌾 Girl Farmer
                </button>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div className="field-group">
                <label className="field-label">Farmer Name</label>
                <input
                  className="text-input"
                  maxLength={18}
                  value={config.name}
                  onChange={(e) => setConfig({ ...config, name: e.target.value })}
                  placeholder="Sunny"
                />
              </div>
              <div className="field-group">
                <label className="field-label">Farm Name</label>
                <input
                  className="text-input"
                  maxLength={24}
                  value={config.farmName}
                  onChange={(e) => setConfig({ ...config, farmName: e.target.value })}
                  placeholder="Sunny Acres"
                />
              </div>
            </div>

            <div className="field-group">
              <label className="field-label">Skin Tone</label>
              <div className="swatch-row">
                {SKIN_TONES.map((c) => (
                  <button
                    type="button"
                    key={c}
                    className={`swatch-btn ${config.skinTone === c ? 'active' : ''}`}
                    style={{ background: c }}
                    onClick={() => setConfig({ ...config, skinTone: c })}
                    aria-label={`Skin tone ${c}`}
                  />
                ))}
              </div>
            </div>

            <div className="field-group">
              <label className="field-label">Hat</label>
              <div className="swatch-row">
                {HAT_STYLES.map((h) => (
                  <button
                    type="button"
                    key={h.id}
                    className={`pill-btn ${config.hat === h.id ? 'active' : ''}`}
                    onClick={() => setConfig({ ...config, hat: h.id })}
                  >
                    {h.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="field-group">
              <label className="field-label">Hair Style &amp; Color</label>
              <div className="swatch-row" style={{ marginBottom: 8 }}>
                {HAIR_STYLES.map((h) => (
                  <button
                    type="button"
                    key={h.id}
                    className={`pill-btn ${config.hairStyle === h.id ? 'active' : ''}`}
                    onClick={() => setConfig({ ...config, hairStyle: h.id })}
                  >
                    {h.label}
                  </button>
                ))}
              </div>
              <div className="swatch-row">
                {HAIR_COLORS.map((c) => (
                  <button
                    type="button"
                    key={c}
                    className={`swatch-btn ${config.hairColor === c ? 'active' : ''}`}
                    style={{ background: c }}
                    onClick={() => setConfig({ ...config, hairColor: c })}
                    aria-label={`Hair color ${c}`}
                  />
                ))}
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div className="field-group">
                <label className="field-label">Shirt Color</label>
                <div className="swatch-row">
                  {SHIRT_COLORS.map((c) => (
                    <button
                      type="button"
                      key={c}
                      className={`swatch-btn ${config.shirtColor === c ? 'active' : ''}`}
                      style={{ background: c }}
                      onClick={() => setConfig({ ...config, shirtColor: c })}
                      aria-label={`Shirt color ${c}`}
                    />
                  ))}
                </div>
              </div>
              <div className="field-group">
                <label className="field-label">Overalls Color</label>
                <div className="swatch-row">
                  {OVERALLS_COLORS.map((c) => (
                    <button
                      type="button"
                      key={c}
                      className={`swatch-btn ${config.overallsColor === c ? 'active' : ''}`}
                      style={{ background: c }}
                      onClick={() => setConfig({ ...config, overallsColor: c })}
                      aria-label={`Overalls color ${c}`}
                    />
                  ))}
                </div>
              </div>
            </div>

            {showSizePicker && (
              <div className="field-group">
                <label className="field-label">🗺️ Farm Space Size</label>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
                  {FARM_SIZE_OPTIONS.map((opt) => (
                    <button
                      type="button"
                      key={opt.size}
                      className={`pill-btn ${worldSize === opt.size ? 'active' : ''}`}
                      style={{
                        borderRadius: 12,
                        padding: '8px 10px',
                        textAlign: 'left',
                      }}
                      onClick={() => setWorldSize(opt.size)}
                    >
                      <div style={{ fontWeight: 900, fontSize: 13 }}>{opt.label}</div>
                      <div style={{ fontSize: 10, opacity: 0.85, marginTop: 2 }}>
                        {opt.subtitle}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div
              style={{
                marginTop: 12,
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 12,
                flexWrap: 'wrap',
              }}
            >
              {requiresPayment && !canAffordEdit ? (
                <span style={{ color: '#b91c1c', fontWeight: 800, fontSize: 13 }}>
                  🔒 Need {editCost.toLocaleString()} 🪙 (you have {currentCoins.toLocaleString()} 🪙)
                </span>
              ) : (
                <span />
              )}
              <button
                type="submit"
                className={requiresPayment ? 'btn-gold' : 'btn-primary'}
                style={{ minWidth: 220 }}
                disabled={!canAffordEdit}
              >
                {requiresPayment
                  ? `🎩 Pay ${editCost.toLocaleString()} 🪙 & Save`
                  : editCost > 0
                    ? '✓ No Changes (Back)'
                    : `🌾 ${submitLabel}`}
              </button>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
};
