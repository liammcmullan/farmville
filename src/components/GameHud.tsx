import React, { useEffect, useState } from 'react';
import { CROPS, CROP_MAP, getLevelFromXp, PLOW_COST } from '../data/crops';
import { GOODS, STRUCTURES, TREE_MAP, TREES } from '../data/farmExtras';
import { getItemDisplayMeta } from '../data/market';
import { SEASON_INFO, WEATHER_INFO } from '../data/weather';
import {
  CropId,
  FarmerConfig,
  GoodId,
  MarketBulletin,
  StructureId,
  ToolType,
  TractorLevel,
  TreeId,
  WeatherState,
} from '../types/game';
import { MarketTab } from './MarketModal';

interface GameHudProps {
  farmer: FarmerConfig;
  coins: number;
  xp: number;
  stamina: number;
  exhaustedSec: number;
  refreshedSec: number;
  lemonades: number;
  waterBucket: number;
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
  weatherState: WeatherState;
  dayTimeLabel: 'day' | 'golden' | 'dusk';
  herdingAnimalLabel: string | null;
  readyOrderCount: number;
  activeBirdCount: number;
  activeSlotId: number;
  autosaveEnabled: boolean;
  saveStatusText: string;
  muted: boolean;
  musicMuted: boolean;
  onSelectTool: (tool: ToolType) => void;
  onSelectSeed: (cropId: CropId) => void;
  onSelectTree: (treeId: TreeId) => void;
  onSelectStructure: (structureId: StructureId) => void;
  onCycleBrushSize: () => void;
  onDrinkLemonade: () => void;
  onOpenMarket: (tab: MarketTab) => void;
  onOpenOrders: () => void;
  onOpenRibbons: () => void;
  onOpenStats: () => void;
  onCycleDayLighting: () => void;
  onOpenWeather: () => void;
  onOpenSaveSlots: () => void;
  onQuickSave: () => void;
  onCustomizeFarmer: () => void;
  onCenterFarmer: () => void;
  onZoom: (delta: number) => void;
  onToggleMute: () => void;
  onToggleMusic: () => void;
  onStartTutorial: () => void;
  onAbout: () => void;
  onMainMenu: () => void;
}

export const GameHud: React.FC<GameHudProps> = ({
  farmer,
  coins,
  xp,
  stamina,
  exhaustedSec,
  refreshedSec,
  lemonades,
  waterBucket,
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
  weatherState,
  dayTimeLabel,
  herdingAnimalLabel,
  readyOrderCount,
  activeBirdCount,
  activeSlotId,
  autosaveEnabled,
  saveStatusText,
  muted,
  musicMuted,
  onSelectTool,
  onSelectSeed,
  onSelectTree,
  onSelectStructure,
  onCycleBrushSize,
  onDrinkLemonade,
  onOpenMarket,
  onOpenOrders,
  onOpenRibbons,
  onOpenStats,
  onCycleDayLighting,
  onOpenWeather,
  onOpenSaveSlots,
  onQuickSave,
  onCustomizeFarmer,
  onCenterFarmer,
  onZoom,
  onToggleMute,
  onToggleMusic,
  onStartTutorial,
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

  type BuildCategory = 'pens' | 'gear' | 'artisan' | 'decor';
  const getCategoryForStructure = (id: StructureId): BuildCategory => {
    if (id === 'sprinkler' || id === 'scarecrow' || id === 'well') return 'gear';
    if (id === 'creamery' || id === 'bakery' || id === 'press' || id === 'loom') return 'artisan';
    if (
      id === 'cobble_path' ||
      id === 'flowerbed' ||
      id === 'bench' ||
      id === 'lantern' ||
      id === 'silo' ||
      id === 'windmill'
    ) {
      return 'decor';
    }
    return 'pens';
  };
  const [buildCat, setBuildCat] = useState<BuildCategory>(() =>
    getCategoryForStructure(selectedStructure),
  );
  const [showBulletin, setShowBulletin] = useState(false);
  useEffect(() => {
    setBuildCat(getCategoryForStructure(selectedStructure));
  }, [selectedStructure]);

  const buildGroups: Record<BuildCategory, { label: string; ids: StructureId[] }> = {
    pens: { label: '🐾 Pens & Fences', ids: ['fence', 'gate', 'coop', 'pasture'] },
    gear: { label: '⚙️ Gear', ids: ['sprinkler', 'scarecrow', 'well'] },
    artisan: { label: '🧀 Artisan', ids: ['creamery', 'bakery', 'press', 'loom'] },
    decor: {
      label: '🌸 Village',
      ids: ['cobble_path', 'flowerbed', 'bench', 'lantern', 'silo', 'windmill'],
    },
  };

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

          <div
            data-tour="stamina"
            className="hud-pill"
            style={{
              background:
                exhaustedSec > 0
                  ? '#fee2e2'
                  : refreshedSec > 0
                    ? '#fef9c3'
                    : '#f0fdf4',
              borderColor:
                exhaustedSec > 0
                  ? '#dc2626'
                  : refreshedSec > 0
                    ? '#eab308'
                    : '#16a34a',
              gap: 8,
              padding: '4px 8px 4px 10px',
            }}
            title="Farmer Stamina — Standing still slowly recovers up to 80% (+0.6%/s). Sit beside a 🪑 Country Bench (+2%/s) or sip 🍋 Lemonade (L key) to reach 100%!"
          >
            <div style={{ display: 'flex', flexDirection: 'column', gap: 2, minWidth: 68 }}>
              <div
                style={{
                  fontSize: 11,
                  fontWeight: 900,
                  lineHeight: 1,
                  color:
                    exhaustedSec > 0
                      ? '#b91c1c'
                      : refreshedSec > 0
                        ? '#a16207'
                        : '#166534',
                }}
              >
                {exhaustedSec > 0
                  ? `😮‍💨 Rest ${exhaustedSec}s`
                  : refreshedSec > 0
                    ? `✨ Sprint ${refreshedSec}s`
                    : `⚡ ${stamina}%`}
              </div>
              <div
                style={{
                  width: 68,
                  height: 7,
                  borderRadius: 999,
                  background: 'rgba(0,0,0,0.12)',
                  overflow: 'hidden',
                }}
              >
                <div
                  style={{
                    width: `${Math.max(0, Math.min(100, stamina))}%`,
                    height: '100%',
                    borderRadius: 999,
                    background:
                      exhaustedSec > 0 || stamina < 20
                        ? '#ef4444'
                        : stamina < 45
                          ? '#f59e0b'
                          : refreshedSec > 0
                            ? '#eab308'
                            : '#22c55e',
                    transition: 'width 0.2s ease',
                  }}
                />
              </div>
            </div>
            <button
              onClick={onDrinkLemonade}
              style={{
                border: '1.5px solid #ca8a04',
                background:
                  (goods.strawberry_lemonade || 0) > 0
                    ? '#fce7f3'
                    : lemonades > 0
                      ? '#fef08a'
                      : '#f3f4f6',
                color: '#713f12',
                borderRadius: 999,
                padding: '3px 9px',
                fontSize: 12,
                fontWeight: 900,
                cursor: 'pointer',
                whiteSpace: 'nowrap',
              }}
              title="Press L or click to sip Lemonade (+60 ⚡ & 15s Sprint, or Full ⚡ & 25s Sprint with 🍹 Strawberry Lemonade!)"
            >
              {(goods.strawberry_lemonade || 0) > 0
                ? `🍹 ×${goods.strawberry_lemonade}`
                : `🍋 ×${lemonades}`}
            </button>
          </div>

          <button data-tour="barn" className="hud-btn accent-red" onClick={() => onOpenMarket('sell')}>
            🏚️ Barn / Sell
            {totalHarvest > 0 && <span className="badge-count">{totalHarvest}</span>}
          </button>

          <button data-tour="seeds" className="hud-btn accent-green" onClick={() => onOpenMarket('buy')}>
            🏪 Seeds
          </button>

          <button className="hud-btn" onClick={() => onOpenMarket('extras')}>
            🐄 Animals &amp; 🌳 Trees
          </button>

          <button className="hud-btn" onClick={() => onOpenMarket('build')}>
            🏗️ Build &amp; Gear
          </button>

          <button
            data-tour="orders"
            className={`hud-btn ${readyOrderCount > 0 ? 'accent-green' : ''}`}
            onClick={onOpenOrders}
          >
            📋 Orders
            {readyOrderCount > 0 && <span className="badge-count">{readyOrderCount}</span>}
          </button>

          <button className="hud-btn" onClick={onOpenRibbons} title="Mastery Ribbons">
            🏅 Ribbons
          </button>

          <button className="hud-btn" onClick={onOpenStats} title="Farm Stats & Achievements">
            📊 Stats
          </button>

          <button
            className="hud-btn"
            onClick={onCycleDayLighting}
            style={{
              background:
                dayTimeLabel === 'dusk'
                  ? '#1e1b4b'
                  : dayTimeLabel === 'golden'
                    ? '#ffedd5'
                    : '#fef9c3',
              color: dayTimeLabel === 'dusk' ? '#fef08a' : '#713f12',
              borderColor:
                dayTimeLabel === 'dusk'
                  ? '#4338ca'
                  : dayTimeLabel === 'golden'
                    ? '#f97316'
                    : '#eab308',
              fontSize: 12,
            }}
            title="Ambient Lighting — Click to preview Day, Golden Hour, or Cozy Dusk (Lantern Posts glow automatically!)"
          >
            {dayTimeLabel === 'dusk'
              ? '🌆 Dusk'
              : dayTimeLabel === 'golden'
                ? '🌅 Golden Hr'
                : '☀️ Day'}
          </button>

          <button
            className="hud-btn"
            onClick={() => setShowBulletin((v) => !v)}
            style={{ background: '#fefce8', borderColor: '#eab308', fontSize: 12 }}
            title={`${marketBulletin.title} — Click to view current Market Bulletin prices`}
          >
            📈{' '}
            {marketBulletin.boomingIds
              .map((id) => getItemDisplayMeta(id).emoji)
              .join(' ')}{' '}
            +50%
          </button>

          <button
            data-tour="weather"
            className="hud-btn"
            onClick={onOpenWeather}
            style={{
              background:
                weatherState.current === 'rain'
                  ? '#e0f2fe'
                  : weatherState.current === 'heatwave'
                    ? '#ffedd5'
                    : '#f0fdf4',
              borderColor:
                weatherState.current === 'rain'
                  ? '#0284c7'
                  : weatherState.current === 'heatwave'
                    ? '#ea580c'
                    : '#16a34a',
              fontSize: 12,
            }}
            title="Click to open Weather Almanac & Seasonal Bonuses"
          >
            {SEASON_INFO[weatherState.season].emoji} {SEASON_INFO[weatherState.season].name} ·{' '}
            {WEATHER_INFO[weatherState.current].emoji} → {WEATHER_INFO[weatherState.forecast[0]].emoji}
            {WEATHER_INFO[weatherState.forecast[1]].emoji}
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
          <button
            className="hud-btn"
            onClick={onQuickSave}
            title={`Quick Save to Slot ${activeSlotId} (${autosaveEnabled ? 'Autosave ON' : 'Autosave OFF'})`}
            style={{ background: '#f0fdf4', borderColor: '#16a34a', color: '#14532d' }}
          >
            💾 {saveStatusText}
          </button>
          <button
            className="hud-btn"
            onClick={onOpenSaveSlots}
            title="Manage Save Slots & Autosave"
          >
            📂 Slots
          </button>
          <button className="hud-btn" onClick={onCustomizeFarmer} title="Customize Farmer">
            👨‍🌾 Farmer
          </button>
          <button
            className="hud-btn"
            onClick={onStartTutorial}
            style={{ background: '#fef9c3', borderColor: '#ca8a04', color: '#713f12' }}
            title="Start Uncle Barnaby's Cartoon Farm Tutorial!"
          >
            🎓 Tour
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
          <div className="build-drawer">
            <div className="build-drawer-tabs">
              <div className="build-cat-group">
                {(Object.keys(buildGroups) as BuildCategory[]).map((catKey) => {
                  const grp = buildGroups[catKey];
                  const catOwned = grp.ids.reduce((sum, id) => sum + (structuresBag[id] || 0), 0);
                  return (
                    <button
                      key={catKey}
                      className={`build-cat-btn ${buildCat === catKey ? 'active' : ''}`}
                      onClick={() => setBuildCat(catKey)}
                    >
                      {grp.label}
                      {catOwned > 0 ? ` (${catOwned})` : ''}
                    </button>
                  );
                })}
              </div>
              <button
                className="build-cat-btn"
                onClick={() => onOpenMarket('build')}
                style={{ background: '#fde047', color: '#4a2b13', borderColor: '#ca8a04' }}
              >
                + Buy More
              </button>
            </div>

            <div className="build-items-row">
              {STRUCTURES.filter((st) => buildGroups[buildCat].ids.includes(st.id)).map((st) => {
                const count = structuresBag[st.id] || 0;
                return (
                  <button
                    key={st.id}
                    className={`build-item-btn ${selectedStructure === st.id ? 'active' : ''} ${count === 0 ? 'empty' : ''}`}
                    onClick={() => onSelectStructure(st.id)}
                    title={`${st.name} (${st.width}×${st.height}) — ${st.boostLabel}`}
                  >
                    <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <span style={{ fontSize: 17 }}>{st.emoji}</span>
                      <span>
                        <span style={{ display: 'block', lineHeight: 1.1 }}>{st.name}</span>
                        <span style={{ fontSize: 10, color: 'var(--muted)', fontWeight: 700 }}>
                          {st.width}×{st.height} · {st.boostLabel}
                        </span>
                      </span>
                    </span>
                    <span className="badge-count">{count}</span>
                  </button>
                );
              })}
            </div>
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

        <div className="toolbar" data-tour="toolbar">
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
            data-tour="water"
            className={`tool-btn ${activeTool === 'water' ? 'active' : ''}`}
            onClick={() => onSelectTool('water')}
            style={
              waterBucket === 0
                ? { borderColor: '#ef4444', background: '#fef2f2', color: '#b91c1c' }
                : undefined
            }
            title={`Watering Bucket (${waterBucket}/4) — Water crops for 1.65× growth! Click the Farm Pond, Creek, or a Stone Water Well to refill.`}
          >
            <span className="tool-icon">{waterBucket === 0 ? '🪣' : '💧'}</span>
            <span>Water ({waterBucket}/4)</span>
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

      {showBulletin && (
        <div
          className="modal-backdrop"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setShowBulletin(false);
          }}
        >
          <div
            className="modal-card"
            style={{ maxWidth: 440 }}
            onMouseDown={(e) => e.stopPropagation()}
          >
            <div className="modal-header">
              <h2 style={{ margin: 0, fontSize: 20 }}>📰 Market Bulletin</h2>
              <button
                className="btn-wood"
                style={{ padding: '4px 12px' }}
                onClick={() => setShowBulletin(false)}
              >
                ✕
              </button>
            </div>
            <div className="modal-body" style={{ display: 'grid', gap: 12 }}>
              <div style={{ fontWeight: 900, fontSize: 16, color: 'var(--wood-dark)' }}>
                {marketBulletin.title}
              </div>

              <div
                style={{
                  background: '#f0fdf4',
                  border: '2px solid #22c55e',
                  borderRadius: 14,
                  padding: '10px 12px',
                }}
              >
                <div style={{ fontSize: 12, fontWeight: 900, color: '#166534', marginBottom: 6 }}>
                  📈 BOOMING PRICES (+50% SELL VALUE)
                </div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  {marketBulletin.boomingIds.map((id) => {
                    const meta = getItemDisplayMeta(id);
                    return (
                      <span
                        key={id}
                        style={{
                          background: '#dcfce7',
                          color: '#14532d',
                          borderRadius: 999,
                          padding: '4px 10px',
                          fontWeight: 800,
                          fontSize: 13,
                        }}
                      >
                        {meta.emoji} {meta.name}
                      </span>
                    );
                  })}
                </div>
              </div>

              <div
                style={{
                  background: '#fef2f2',
                  border: '2px solid #f87171',
                  borderRadius: 14,
                  padding: '10px 12px',
                }}
              >
                <div style={{ fontSize: 12, fontWeight: 900, color: '#991b1b', marginBottom: 6 }}>
                  📉 MARKET SURPLUS (-20% SELL VALUE)
                </div>
                {(() => {
                  const meta = getItemDisplayMeta(marketBulletin.surplusId);
                  return (
                    <span
                      style={{
                        background: '#fee2e2',
                        color: '#7f1d1d',
                        borderRadius: 999,
                        padding: '4px 10px',
                        fontWeight: 800,
                        fontSize: 13,
                      }}
                    >
                      {meta.emoji} {meta.name}
                    </span>
                  );
                })()}
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                <button
                  className="btn-wood"
                  style={{ padding: '7px 14px', fontSize: 13 }}
                  onClick={() => setShowBulletin(false)}
                >
                  Close
                </button>
                <button
                  className="btn-gold"
                  style={{ padding: '7px 14px', fontSize: 13 }}
                  onClick={() => {
                    setShowBulletin(false);
                    onOpenMarket('sell');
                  }}
                >
                  🚶 Walk to Red Barn
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
