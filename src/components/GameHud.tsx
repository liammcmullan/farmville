import React from 'react';
import { CROPS, CROP_MAP, getLevelFromXp, PLOW_COST } from '../data/crops';
import { GOODS, STRUCTURES, TREE_MAP, TREES } from '../data/farmExtras';
import { getItemDisplayMeta } from '../data/market';
import {
  CropId,
  FarmerConfig,
  GoodId,
  MarketBulletin,
  StructureId,
  ToolType,
  TractorLevel,
  TreeId,
} from '../types/game';
import { MarketTab } from './MarketModal';

interface GameHudProps {
  farmer: FarmerConfig;
  coins: number;
  xp: number;
  seeds: Record<CropId, number>;
  harvest: Record<CropId, number>;
  treeSaplings: Record<TreeId, number>;
  structuresBag: Record<StructureId, number>;
  goods: Record<GoodId, number>;
  activeTool: ToolType;
  selectedSeed: CropId;
  selectedTree: TreeId;
  selectedStructure: StructureId;
  tractorLevel: TractorLevel;
  brushSize: TractorLevel;
  marketBulletin: MarketBulletin;
  herdingAnimalLabel: string | null;
  readyOrderCount: number;
  activeBirdCount: number;
  muted: boolean;
  musicMuted: boolean;
  onSelectTool: (tool: ToolType) => void;
  onSelectSeed: (cropId: CropId) => void;
  onSelectTree: (treeId: TreeId) => void;
  onSelectStructure: (structureId: StructureId) => void;
  onCycleBrushSize: () => void;
  onOpenMarket: (tab: MarketTab) => void;
  onOpenOrders: () => void;
  onOpenRibbons: () => void;
  onCustomizeFarmer: () => void;
  onCenterFarmer: () => void;
  onZoom: (delta: number) => void;
  onToggleMute: () => void;
  onToggleMusic: () => void;
  onAbout: () => void;
  onMainMenu: () => void;
}

export const GameHud: React.FC<GameHudProps> = ({
  farmer,
  coins,
  xp,
  seeds,
  harvest,
  treeSaplings,
  structuresBag,
  goods,
  activeTool,
  selectedSeed,
  selectedTree,
  selectedStructure,
  tractorLevel,
  brushSize,
  marketBulletin,
  herdingAnimalLabel,
  readyOrderCount,
  activeBirdCount,
  muted,
  musicMuted,
  onSelectTool,
  onSelectSeed,
  onSelectTree,
  onSelectStructure,
  onCycleBrushSize,
  onOpenMarket,
  onOpenOrders,
  onOpenRibbons,
  onCustomizeFarmer,
  onCenterFarmer,
  onZoom,
  onToggleMute,
  onToggleMusic,
  onAbout,
  onMainMenu,
}) => {
  const { level, current, needed } = getLevelFromXp(xp);
  const totalHarvest =
    CROPS.reduce((s, c) => s + (harvest[c.id] || 0), 0) +
    GOODS.reduce((s, g) => s + (goods[g.id] || 0), 0);
  const ownedSeeds = CROPS.filter((c) => (seeds[c.id] || 0) > 0);
  const ownedTrees = TREES.filter((t) => (treeSaplings[t.id] || 0) > 0);
  const totalSaplings = TREES.reduce((s, t) => s + (treeSaplings[t.id] || 0), 0);
  const totalStructures = STRUCTURES.reduce((s, st) => s + (structuresBag[st.id] || 0), 0);
  const activeCrop = CROP_MAP[selectedSeed];
  const activeTree = TREE_MAP[selectedTree];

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
            🏪 Seeds
          </button>

          <button className="hud-btn" onClick={() => onOpenMarket('extras')}>
            🐄 Animals &amp; 🌳 Trees
          </button>

          <button className="hud-btn" onClick={() => onOpenMarket('build')}>
            🏗️ Build &amp; Gear
          </button>

          <button
            className={`hud-btn ${readyOrderCount > 0 ? 'accent-green' : ''}`}
            onClick={onOpenOrders}
          >
            📋 Orders
            {readyOrderCount > 0 && <span className="badge-count">{readyOrderCount}</span>}
          </button>

          <button className="hud-btn" onClick={onOpenRibbons} title="Mastery Ribbons">
            🏅 Ribbons
          </button>

          <button
            className="hud-btn"
            onClick={() => onOpenMarket('sell')}
            style={{ background: '#fefce8', borderColor: '#eab308', fontSize: 12 }}
            title={`${marketBulletin.title} — Click to sell at +50% prices!`}
          >
            📈{' '}
            {marketBulletin.boomingIds
              .map((id) => getItemDisplayMeta(id).emoji)
              .join(' ')}{' '}
            +50%
          </button>

          {activeBirdCount > 0 && (
            <div
              className="hud-pill"
              style={{
                background: '#fee2e2',
                borderColor: '#dc2626',
                color: '#991b1b',
                fontSize: 12,
                padding: '5px 10px',
              }}
            >
              🐦‍⬛ {activeBirdCount} Crow{activeBirdCount > 1 ? 's' : ''} — Click to Shoo!
            </div>
          )}
        </div>

        <div className="hud-group">
          <button className="hud-btn" onClick={onCustomizeFarmer} title="Customize Farmer">
            👨‍🌾 Farmer
          </button>
          <button
            className="hud-btn"
            onClick={onToggleMusic}
            title={musicMuted ? 'Unmute Background Music' : 'Mute Background Music'}
          >
            {musicMuted ? '🎵✕' : '🎵'}
          </button>
          <button className="hud-btn" onClick={onToggleMute} title="Toggle Sound Effects">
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
          <strong>Left-Click / Drag</strong>: Farm &amp; sweep rows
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

        {activeTool === 'plantTree' && (
          <div className="seed-tray">
            {ownedTrees.length === 0 ? (
              <button
                className="seed-chip"
                onClick={() => onOpenMarket('extras')}
                style={{ background: '#fef08a', borderColor: '#ca8a04' }}
              >
                🌳 No tree saplings — Buy Orchard Trees in Market!
              </button>
            ) : (
              ownedTrees.map((tree) => (
                <button
                  key={tree.id}
                  className={`seed-chip ${selectedTree === tree.id ? 'active' : ''}`}
                  onClick={() => onSelectTree(tree.id)}
                >
                  <span>{tree.emoji}</span>
                  <span>{tree.name}</span>
                  <span className="badge-count">{treeSaplings[tree.id]}</span>
                </button>
              ))
            )}
          </div>
        )}

        {activeTool === 'build' && (
          <div className="seed-tray">
            {STRUCTURES.map((st) => (
              <button
                key={st.id}
                className={`seed-chip ${selectedStructure === st.id ? 'active' : ''}`}
                onClick={() => onSelectStructure(st.id)}
              >
                <span>{st.emoji}</span>
                <span>{st.name}</span>
                <span className="badge-count">{structuresBag[st.id] || 0}</span>
              </button>
            ))}
            <button
              className="seed-chip"
              onClick={() => onOpenMarket('build')}
              style={{ background: '#fef08a', borderColor: '#ca8a04' }}
            >
              + Buy More
            </button>
          </div>
        )}

        {activeTool === 'herd' && (
          <div className="seed-tray">
            <div className="seed-chip active" style={{ cursor: 'default' }}>
              {herdingAnimalLabel
                ? `🐾 Moving ${herdingAnimalLabel} — click a Coop, Pasture, or open grass tile!`
                : '🐾 Click any Chicken, Sheep, Cow, or Pig to move it into a Coop or Pasture!'}
            </div>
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
            className={`tool-btn ${activeTool === 'plantTree' ? 'active' : ''}`}
            onClick={() => onSelectTool('plantTree')}
            title={`Plant ${activeTree.name} on open grass`}
          >
            <span className="tool-icon">🌳</span>
            <span>Tree ({totalSaplings})</span>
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
            className={`tool-btn ${activeTool === 'build' ? 'active' : ''}`}
            onClick={() => onSelectTool('build')}
            title="Place Chicken Coops, Livestock Pastures, or Wooden Fences"
          >
            <span className="tool-icon">🏗️</span>
            <span>Build ({totalStructures})</span>
          </button>

          <button
            className={`tool-btn ${activeTool === 'herd' ? 'active' : ''}`}
            onClick={() => onSelectTool('herd')}
            title="Move any farm animal into a Chicken Coop, Livestock Pasture, or fenced pen"
          >
            <span className="tool-icon">🐾</span>
            <span>Herd</span>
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

          {tractorLevel >= 2 && (
            <button
              className={`tool-btn ${brushSize > 1 ? 'active' : ''}`}
              onClick={onCycleBrushSize}
              title="Toggle Tractor Area-of-Effect size (1×1 / 2×2 / 3×3)"
              style={{ minWidth: 56 }}
            >
              <span className="tool-icon">🚜</span>
              <span>
                {brushSize}×{brushSize}
              </span>
            </button>
          )}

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
