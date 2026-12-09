import React from 'react';
import { CROPS, CROP_MAP, getLevelFromXp, PLOW_COST } from '../data/crops';
import { CropId, FarmerConfig, ToolType } from '../types/game';

interface GameHudProps {
  farmer: FarmerConfig;
  coins: number;
  xp: number;
  seeds: Record<CropId, number>;
  harvest: Record<CropId, number>;
  activeTool: ToolType;
  selectedSeed: CropId;
  muted: boolean;
  onSelectTool: (tool: ToolType) => void;
  onSelectSeed: (cropId: CropId) => void;
  onOpenMarket: (tab: 'sell' | 'buy') => void;
  onCustomizeFarmer: () => void;
  onCenterFarmer: () => void;
  onZoom: (delta: number) => void;
  onToggleMute: () => void;
  onAbout: () => void;
  onMainMenu: () => void;
}

export const GameHud: React.FC<GameHudProps> = ({
  farmer,
  coins,
  xp,
  seeds,
  harvest,
  activeTool,
  selectedSeed,
  muted,
  onSelectTool,
  onSelectSeed,
  onOpenMarket,
  onCustomizeFarmer,
  onCenterFarmer,
  onZoom,
  onToggleMute,
  onAbout,
  onMainMenu,
}) => {
  const { level, current, needed } = getLevelFromXp(xp);
  const totalHarvest = CROPS.reduce((s, c) => s + (harvest[c.id] || 0), 0);
  const ownedSeeds = CROPS.filter((c) => (seeds[c.id] || 0) > 0);
  const activeCrop = CROP_MAP[selectedSeed];

  return (
    <>
      {/* Top HUD */}
      <div className="hud-top">
        <div className="hud-group">
          <div className="hud-pill">
            <span style={{ fontSize: 20 }}>🏡</span>
            <div>
              <div className="font-display" style={{ fontSize: 15, lineHeight: 1.1 }}>
                {farmer.farmName}
              </div>
              <div style={{ fontSize: 11, color: 'var(--muted)' }}>
                Farmer {farmer.name} · Lvl {level} ({current}/{needed} XP)
              </div>
            </div>
          </div>

          <div className="hud-pill" style={{ background: '#fef9c3', borderColor: '#ca8a04' }}>
            <span style={{ fontSize: 18 }}>🪙</span>
            <span style={{ fontSize: 17, fontWeight: 900, color: '#854d0e' }}>
              {coins.toLocaleString()}
            </span>
          </div>

          <button className="hud-btn accent-red" onClick={() => onOpenMarket('sell')}>
            🏚️ Barn / Sell
            {totalHarvest > 0 && <span className="badge-count">{totalHarvest}</span>}
          </button>

          <button className="hud-btn accent-green" onClick={() => onOpenMarket('buy')}>
            🏪 Seed Market
          </button>
        </div>

        <div className="hud-group">
          <button className="hud-btn" onClick={onCustomizeFarmer} title="Customize Farmer">
            👨‍🌾 Farmer
          </button>
          <button className="hud-btn" onClick={onToggleMute} title="Toggle Sound">
            {muted ? '🔇' : '🔊'}
          </button>
          <button className="hud-btn" onClick={onAbout}>
            ℹ️ About
          </button>
          <button className="hud-btn" onClick={onMainMenu}>
            🏠 Menu
          </button>
        </div>
      </div>

      {/* Controls helper (bottom-left) */}
      <div className="controls-hint">
        <div>
          <strong>Left-Click</strong>: Move farmer &amp; farm plots
        </div>
        <div>
          <strong>Right-Drag / WASD</strong>: Pan across farmland
        </div>
        <div>
          <strong>Scroll Wheel</strong>: Zoom in / out
        </div>
      </div>

      {/* Bottom Toolbar + Seed Pouch */}
      <div className="hud-bottom">
        {(activeTool === 'plant' || activeTool === 'smart') && (
          <div className="seed-tray">
            {ownedSeeds.length === 0 ? (
              <button
                className="seed-chip"
                onClick={() => onOpenMarket('buy')}
                style={{ background: '#fef08a', borderColor: '#ca8a04' }}
              >
                🌱 Out of seeds — Open Seed Market!
              </button>
            ) : (
              ownedSeeds.map((crop) => (
                <button
                  key={crop.id}
                  className={`seed-chip ${selectedSeed === crop.id ? 'active' : ''}`}
                  onClick={() => {
                    onSelectSeed(crop.id);
                    if (activeTool !== 'smart') onSelectTool('plant');
                  }}
                >
                  <span>{crop.emoji}</span>
                  <span>{crop.name}</span>
                  <span className="badge-count">{seeds[crop.id]}</span>
                </button>
              ))
            )}
          </div>
        )}

        <div className="toolbar">
          <button
            className={`tool-btn ${activeTool === 'smart' ? 'active' : ''}`}
            onClick={() => onSelectTool('smart')}
            title="Smart Cursor: Walk on grass, plant on plowed soil, harvest ripe crops"
          >
            <span className="tool-icon">✨</span>
            <span>Multi-Tool</span>
          </button>

          <button
            className={`tool-btn ${activeTool === 'plow' ? 'active' : ''}`}
            onClick={() => onSelectTool('plow')}
            title={`Plow grass into farmable soil (${PLOW_COST} coins)`}
          >
            <span className="tool-icon">🚜</span>
            <span>Plow ({PLOW_COST}🪙)</span>
          </button>

          <button
            className={`tool-btn ${activeTool === 'plant' ? 'active' : ''}`}
            onClick={() => onSelectTool('plant')}
            title={`Plant ${activeCrop.name} seeds on plowed soil`}
          >
            <span className="tool-icon">{activeCrop.emoji}</span>
            <span>Plant ({seeds[selectedSeed] || 0})</span>
          </button>

          <button
            className={`tool-btn ${activeTool === 'water' ? 'active' : ''}`}
            onClick={() => onSelectTool('water')}
            title="Water planted crops to grow 65% faster"
          >
            <span className="tool-icon">💧</span>
            <span>Water</span>
          </button>

          <button
            className={`tool-btn ${activeTool === 'harvest' ? 'active' : ''}`}
            onClick={() => onSelectTool('harvest')}
            title="Harvest ripe vegetables & fruits"
          >
            <span className="tool-icon">🧺</span>
            <span>Harvest</span>
          </button>

          <button
            className={`tool-btn ${activeTool === 'pan' ? 'active' : ''}`}
            onClick={() => onSelectTool('pan')}
            title="Drag with left mouse button to pan across the farm"
          >
            <span className="tool-icon">✋</span>
            <span>Pan</span>
          </button>

          <div style={{ width: 2, height: 34, background: '#dcc7a1', margin: '0 2px' }} />

          <button className="tool-btn" onClick={() => onZoom(0.15)} title="Zoom In" style={{ minWidth: 42 }}>
            <span className="tool-icon">➕</span>
            <span>Zoom</span>
          </button>
          <button className="tool-btn" onClick={() => onZoom(-0.15)} title="Zoom Out" style={{ minWidth: 42 }}>
            <span className="tool-icon">➖</span>
            <span>Out</span>
          </button>
          <button className="tool-btn" onClick={onCenterFarmer} title="Center Camera on Farmer" style={{ minWidth: 54 }}>
            <span className="tool-icon">🎯</span>
            <span>Center</span>
          </button>
        </div>
      </div>
    </>
  );
};
