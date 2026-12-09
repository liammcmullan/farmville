import React, { useState } from 'react';
import { CROPS } from '../data/crops';
import { ANIMALS, GOODS, LEMONADE_COST, LEMONADE_PACK_COST, STRUCTURES, TREES } from '../data/farmExtras';
import { FARM_HANDS } from '../data/farmHands';
import {
  getItemDisplayMeta,
  getMarketMultiplier,
  getNextLandExpansion,
  TRACTOR_UPGRADES,
} from '../data/market';
import { getRibbonEmoji, getRibbonSellMultiplier, getRibbonTier } from '../data/mastery';
import { getSeasonSellMultiplier, SEASON_INFO } from '../data/weather';
import {
  AnimalId,
  CropId,
  FarmHandRole,
  FarmSizeOption,
  GoodId,
  MarketBulletin,
  SeasonType,
  StructureId,
  TractorLevel,
  TreeId,
} from '../types/game';

export type MarketTab = 'sell' | 'buy' | 'extras' | 'build';

interface MarketModalProps {
  initialTab: MarketTab;
  coins: number;
  lemonades: number;
  seeds: Record<CropId, number>;
  harvest: Record<CropId, number>;
  treeSaplings: Record<TreeId, number>;
  structuresBag: Record<StructureId, number>;
  goods: Record<GoodId, number>;
  animalCounts: Record<AnimalId, number>;
  hiredFarmHands: FarmHandRole[];
  worldSize: FarmSizeOption;
  canExpandLand?: boolean;
  siloBonusMult?: number;
  season?: SeasonType;
  tractorLevel: TractorLevel;
  masteryCounts: Record<string, number>;
  marketBulletin: MarketBulletin;
  onBuySeed: (cropId: CropId, qty: number) => void;
  onBuyLemonade: (qty: 1 | 5) => void;
  onBuyAnimal: (animalId: AnimalId) => void;
  onHireFarmHand: (role: FarmHandRole) => void;
  onBuyTree: (treeId: TreeId) => void;
  onBuyStructure: (structureId: StructureId, qty: number) => void;
  onBuyTractor: (level: 2 | 3) => void;
  onExpandLand?: () => void;
  onSellHarvest: (cropId: CropId, qty: number) => void;
  onSellGood: (goodId: GoodId, qty: number) => void;
  onSellAll: () => void;
  onClose: () => void;
}

export const MarketModal: React.FC<MarketModalProps> = ({
  initialTab,
  coins,
  lemonades,
  seeds,
  harvest,
  treeSaplings,
  structuresBag,
  goods,
  animalCounts,
  hiredFarmHands,
  worldSize,
  canExpandLand = true,
  siloBonusMult = 1,
  season = 'spring',
  tractorLevel,
  masteryCounts,
  marketBulletin,
  onBuySeed,
  onBuyLemonade,
  onBuyAnimal,
  onHireFarmHand,
  onBuyTree,
  onBuyStructure,
  onBuyTractor,
  onExpandLand,
  onSellHarvest,
  onSellGood,
  onSellAll,
  onClose,
}) => {
  const [tab, setTab] = useState<MarketTab>(initialTab);

  const getEffectivePrice = (id: CropId | GoodId, basePrice: number, isCrop = false): number => {
    const marketMult = getMarketMultiplier(id, marketBulletin);
    const ribbonMult = getRibbonSellMultiplier(masteryCounts[id] || 0);
    const seasonMult = getSeasonSellMultiplier(id, season);
    return Math.round(
      basePrice * marketMult * ribbonMult * seasonMult * (isCrop ? siloBonusMult : 1),
    );
  };

  const totalCropItems = CROPS.reduce((sum, c) => sum + (harvest[c.id] || 0), 0);
  const totalGoodItems = GOODS.reduce((sum, g) => sum + (goods[g.id] || 0), 0);
  const totalBarnItems = totalCropItems + totalGoodItems;

  const totalBarnValue =
    CROPS.reduce(
      (sum, c) => sum + (harvest[c.id] || 0) * getEffectivePrice(c.id, c.sellPrice, true),
      0,
    ) +
    GOODS.reduce((sum, g) => sum + (goods[g.id] || 0) * getEffectivePrice(g.id, g.sellPrice), 0);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <h2 style={{ margin: 0, fontSize: 22 }}>
              {tab === 'buy'
                ? '🏪 Seed Market'
                : tab === 'extras'
                  ? '🐄 Animals & Orchard Trees'
                  : tab === 'build'
                    ? '🏗️ Coops, Pastures & Fences'
                    : '🏚️ Barn · Sell Produce'}
            </h2>
            <span
              style={{
                background: 'rgba(0,0,0,0.28)',
                padding: '4px 12px',
                borderRadius: 999,
                fontWeight: 800,
                fontSize: 14,
                color: '#fde047',
              }}
            >
              🪙 {coins.toLocaleString()} Coins
            </span>
          </div>
          <button className="btn-wood" style={{ padding: '4px 12px' }} onClick={onClose}>
            ✕
          </button>
        </div>

        <div className="tab-bar">
          <button
            className={`tab-btn ${tab === 'sell' ? 'active' : ''}`}
            onClick={() => setTab('sell')}
          >
            🧺 Sell Barn ({totalBarnItems})
          </button>
          <button
            className={`tab-btn ${tab === 'buy' ? 'active' : ''}`}
            onClick={() => setTab('buy')}
          >
            🌱 Seeds
          </button>
          <button
            className={`tab-btn ${tab === 'extras' ? 'active' : ''}`}
            onClick={() => setTab('extras')}
          >
            🐄 Animals &amp; 🌳 Trees
          </button>
          <button
            className={`tab-btn ${tab === 'build' ? 'active' : ''}`}
            onClick={() => setTab('build')}
          >
            🏗️ Build &amp; Artisan
          </button>
        </div>

        <div className="modal-body">
          {tab === 'sell' && (
            <div>
              {/* Live Dynamic Market Bulletin */}
              <div
                style={{
                  background: '#fefce8',
                  border: '2px solid #eab308',
                  borderRadius: 14,
                  padding: '10px 14px',
                  marginBottom: 12,
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: 8,
                  fontSize: 13,
                  fontWeight: 800,
                }}
              >
                <div>📰 {marketBulletin.title}</div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  {marketBulletin.boomingIds.map((bid) => {
                    const m = getItemDisplayMeta(bid);
                    return (
                      <span
                        key={bid}
                        style={{
                          background: '#dcfce7',
                          color: '#166534',
                          padding: '2px 8px',
                          borderRadius: 999,
                          fontSize: 12,
                        }}
                      >
                        📈 {m.emoji} {m.name} +50%
                      </span>
                    );
                  })}
                  {(() => {
                    const sm = getItemDisplayMeta(marketBulletin.surplusId);
                    return (
                      <span
                        style={{
                          background: '#fee2e2',
                          color: '#991b1b',
                          padding: '2px 8px',
                          borderRadius: 999,
                          fontSize: 12,
                        }}
                      >
                        📉 {sm.emoji} {sm.name} -20%
                      </span>
                    );
                  })()}
                </div>
              </div>

              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  background: '#fffdf7',
                  border: '2px solid #dcc7a1',
                  borderRadius: 16,
                  padding: '12px 16px',
                  marginBottom: 14,
                  flexWrap: 'wrap',
                  gap: 10,
                }}
              >
                <div>
                  <div style={{ fontWeight: 800, fontSize: 15 }}>
                    Harvested Crops, Eggs, Dairy &amp; Orchard Fruit
                  </div>
                  <div style={{ fontSize: 13, color: 'var(--muted)', fontWeight: 700 }}>
                    {totalBarnItems === 0
                      ? 'Harvest crops, collect from animals, or pick orchard fruit to sell here!'
                      : `${totalBarnItems} item${totalBarnItems === 1 ? '' : 's'} worth 🪙 ${totalBarnValue.toLocaleString()} coins`}
                  </div>
                </div>
                <button
                  className="btn-gold"
                  disabled={totalBarnItems === 0}
                  onClick={onSellAll}
                  style={{ padding: '10px 18px', fontSize: 15 }}
                >
                  💰 Sell All (+{totalBarnValue} 🪙)
                </button>
              </div>

              <h3 style={{ margin: '6px 0 10px', fontSize: 15, color: 'var(--wood-dark)' }}>
                🥕 Harvested Vegetables &amp; Fruits
              </h3>
              <div className="crop-grid" style={{ marginBottom: 18 }}>
                {CROPS.map((crop) => {
                  const count = harvest[crop.id] || 0;
                  const effPrice = getEffectivePrice(crop.id, crop.sellPrice, true);
                  const mMult = getMarketMultiplier(crop.id, marketBulletin);
                  const rTier = getRibbonTier(masteryCounts[crop.id] || 0);
                  return (
                    <div
                      key={crop.id}
                      className="crop-card"
                      style={{ opacity: count > 0 ? 1 : 0.6 }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <span style={{ fontSize: 26 }}>{crop.emoji}</span>
                          <div>
                            <div style={{ fontWeight: 800, fontSize: 15 }}>
                              {crop.plural} {rTier !== 'none' ? getRibbonEmoji(rTier) : ''}
                            </div>
                            <div style={{ display: 'flex', gap: 4, alignItems: 'center', flexWrap: 'wrap' }}>
                              <span className={`cat-tag ${crop.category}`}>{crop.category}</span>
                              {mMult > 1 && (
                                <span className="cat-tag" style={{ background: '#dcfce7', color: '#166534' }}>
                                  +50%
                                </span>
                              )}
                              {mMult < 1 && (
                                <span className="cat-tag" style={{ background: '#fee2e2', color: '#991b1b' }}>
                                  -20%
                                </span>
                              )}
                              {getSeasonSellMultiplier(crop.id, season) > 1 && (
                                <span className="cat-tag" style={{ background: '#fef3c7', color: '#92400e' }}>
                                  {SEASON_INFO[season].emoji} +35%
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                        <div style={{ textAlign: 'right' }}>
                          <div style={{ fontWeight: 900, fontSize: 17 }}>×{count}</div>
                          <div style={{ fontSize: 12, color: '#a16207', fontWeight: 800 }}>
                            🪙 {effPrice} each
                          </div>
                        </div>
                      </div>

                      <div style={{ display: 'flex', gap: 8, marginTop: 2 }}>
                        <button
                          className="btn-wood"
                          style={{ flex: 1, padding: '6px 10px', fontSize: 12 }}
                          disabled={count < 1}
                          onClick={() => onSellHarvest(crop.id, 1)}
                        >
                          Sell 1 (+{effPrice} 🪙)
                        </button>
                        <button
                          className="btn-gold"
                          style={{ flex: 1, padding: '6px 10px', fontSize: 12 }}
                          disabled={count < 1}
                          onClick={() => onSellHarvest(crop.id, count)}
                        >
                          Sell All (+{count * effPrice} 🪙)
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              <h3 style={{ margin: '6px 0 10px', fontSize: 15, color: 'var(--wood-dark)' }}>
                🥚 Livestock, 🍎 Orchard &amp; 🧀 Artisan Goods
              </h3>
              <div className="crop-grid">
                {GOODS.map((good) => {
                  const count = goods[good.id] || 0;
                  const effPrice = getEffectivePrice(good.id, good.sellPrice);
                  const mMult = getMarketMultiplier(good.id, marketBulletin);
                  const rTier = getRibbonTier(masteryCounts[good.id] || 0);
                  const tagStyle =
                    good.source === 'artisan'
                      ? { background: '#f3e8ff', color: '#6b21a8' }
                      : good.source === 'animal'
                        ? { background: '#fef3c7', color: '#92400e' }
                        : { background: '#dcfce7', color: '#166534' };
                  const tagLabel =
                    good.source === 'artisan'
                      ? 'Artisan'
                      : good.source === 'animal'
                        ? 'Livestock'
                        : 'Orchard';
                  return (
                    <div
                      key={good.id}
                      className="crop-card"
                      style={{ opacity: count > 0 ? 1 : 0.6 }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <span style={{ fontSize: 26 }}>{good.emoji}</span>
                          <div>
                            <div style={{ fontWeight: 800, fontSize: 15 }}>
                              {good.name} {rTier !== 'none' ? getRibbonEmoji(rTier) : ''}
                            </div>
                            <div style={{ display: 'flex', gap: 4, alignItems: 'center', flexWrap: 'wrap' }}>
                              <span className="cat-tag" style={tagStyle}>
                                {tagLabel}
                              </span>
                              {mMult > 1 && (
                                <span className="cat-tag" style={{ background: '#dcfce7', color: '#166534' }}>
                                  +50%
                                </span>
                              )}
                              {mMult < 1 && (
                                <span className="cat-tag" style={{ background: '#fee2e2', color: '#991b1b' }}>
                                  -20%
                                </span>
                              )}
                              {getSeasonSellMultiplier(good.id, season) > 1 && (
                                <span className="cat-tag" style={{ background: '#fef3c7', color: '#92400e' }}>
                                  {SEASON_INFO[season].emoji} +35%
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                        <div style={{ textAlign: 'right' }}>
                          <div style={{ fontWeight: 900, fontSize: 17 }}>×{count}</div>
                          <div style={{ fontSize: 12, color: '#a16207', fontWeight: 800 }}>
                            🪙 {effPrice} each
                          </div>
                        </div>
                      </div>

                      <div style={{ display: 'flex', gap: 8, marginTop: 2 }}>
                        <button
                          className="btn-wood"
                          style={{ flex: 1, padding: '6px 10px', fontSize: 12 }}
                          disabled={count < 1}
                          onClick={() => onSellGood(good.id, 1)}
                        >
                          Sell 1 (+{effPrice} 🪙)
                        </button>
                        <button
                          className="btn-gold"
                          style={{ flex: 1, padding: '6px 10px', fontSize: 12 }}
                          disabled={count < 1}
                          onClick={() => onSellGood(good.id, count)}
                        >
                          Sell All (+{count * effPrice} 🪙)
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'buy' && (
            <div>
              <div
                style={{
                  background: 'linear-gradient(135deg, #fef9c3, #fef08a)',
                  border: '2px solid #eab308',
                  borderRadius: 16,
                  padding: '12px 14px',
                  marginBottom: 14,
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 12,
                  flexWrap: 'wrap',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <span style={{ fontSize: 32 }}>🍋</span>
                  <div>
                    <div style={{ fontWeight: 900, fontSize: 15, color: '#713f12' }}>
                      Country Lemonade · In Flask: ×{lemonades}
                    </div>
                    <div style={{ fontSize: 12, color: '#854d0e', fontWeight: 700 }}>
                      Press <strong>L</strong> or click the HUD cup anytime for{' '}
                      <strong>+60 ⚡ Stamina</strong>, instant rest recovery &amp;{' '}
                      <strong>15s Sprint (+25% speed)</strong>! (Craft 🍹 Strawberry Lemonade at
                      the Cider Press for Full ⚡ &amp; 25s Sprint!)
                    </div>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button
                    className="btn-gold"
                    style={{ padding: '7px 12px', fontSize: 12 }}
                    disabled={coins < LEMONADE_COST}
                    onClick={() => onBuyLemonade(1)}
                  >
                    Buy 1 ({LEMONADE_COST} 🪙)
                  </button>
                  <button
                    className="btn-green"
                    style={{ padding: '7px 12px', fontSize: 12 }}
                    disabled={coins < LEMONADE_PACK_COST}
                    onClick={() => onBuyLemonade(5)}
                  >
                    Buy 5 ({LEMONADE_PACK_COST} 🪙)
                  </button>
                </div>
              </div>

              <div className="crop-grid">
              {CROPS.map((crop) => {
                const owned = seeds[crop.id] || 0;
                const canBuy1 = coins >= crop.seedCost;
                const canBuy5 = coins >= crop.seedCost * 5;
                const profit = crop.sellPrice - crop.seedCost;
                return (
                  <div key={crop.id} className="crop-card">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span style={{ fontSize: 30 }}>{crop.emoji}</span>
                        <div>
                          <div style={{ fontWeight: 800, fontSize: 16 }}>{crop.name}</div>
                          <div style={{ display: 'flex', gap: 5, alignItems: 'center', marginTop: 2 }}>
                            <span className={`cat-tag ${crop.category}`}>{crop.category}</span>
                            {crop.starter && (
                              <span
                                className="cat-tag"
                                style={{ background: '#fef3c7', color: '#92400e' }}
                              >
                                Starter
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                      <div
                        style={{
                          background: '#f3e4c3',
                          padding: '3px 9px',
                          borderRadius: 999,
                          fontSize: 12,
                          fontWeight: 800,
                        }}
                      >
                        In bag: {owned}
                      </div>
                    </div>

                    <p style={{ margin: 0, fontSize: 12, color: 'var(--muted)', fontWeight: 600 }}>
                      {crop.description}
                    </p>

                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        fontSize: 12,
                        fontWeight: 800,
                        background: '#fdf6e3',
                        padding: '6px 10px',
                        borderRadius: 10,
                      }}
                    >
                      <span>
                        ⏱{' '}
                        {crop.growSeconds >= 60
                          ? `${Math.floor(crop.growSeconds / 60)}m${crop.growSeconds % 60 ? ` ${crop.growSeconds % 60}s` : ''}`
                          : `${crop.growSeconds}s`}
                      </span>
                      <span>💰 Sells {crop.sellPrice}🪙</span>
                      <span style={{ color: '#15803d' }}>+{profit}🪙 profit</span>
                    </div>

                    <div style={{ display: 'flex', gap: 8 }}>
                      <button
                        className="btn-primary"
                        style={{ flex: 1, padding: '8px 10px', fontSize: 13 }}
                        disabled={!canBuy1}
                        onClick={() => onBuySeed(crop.id, 1)}
                      >
                        Buy 1 ({crop.seedCost} 🪙)
                      </button>
                      <button
                        className="btn-gold"
                        style={{ flex: 1, padding: '8px 10px', fontSize: 13 }}
                        disabled={!canBuy5}
                        onClick={() => onBuySeed(crop.id, 5)}
                      >
                        Buy 5 ({crop.seedCost * 5} 🪙)
                      </button>
                    </div>
                  </div>
                );
              })}
              </div>
            </div>
          )}

          {tab === 'extras' && (
            <div>
              <h3 style={{ margin: '2px 0 10px', fontSize: 16, color: 'var(--wood-dark)' }}>
                🐄 Farm Animals — Roam your meadow &amp; produce goods forever
              </h3>
              <div className="crop-grid" style={{ marginBottom: 20 }}>
                {ANIMALS.map((animal) => {
                  const owned = animalCounts[animal.id] || 0;
                  return (
                    <div key={animal.id} className="crop-card">
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <span style={{ fontSize: 30 }}>{animal.emoji}</span>
                          <div>
                            <div style={{ fontWeight: 800, fontSize: 16 }}>{animal.name}</div>
                            <span
                              className="cat-tag"
                              style={{ background: '#fef3c7', color: '#92400e' }}
                            >
                              Produces {animal.productEmoji} {animal.productName}
                            </span>
                          </div>
                        </div>
                        <div
                          style={{
                            background: '#f3e4c3',
                            padding: '3px 9px',
                            borderRadius: 999,
                            fontSize: 12,
                            fontWeight: 800,
                          }}
                        >
                          On farm: {owned}
                        </div>
                      </div>

                      <p style={{ margin: 0, fontSize: 12, color: 'var(--muted)', fontWeight: 600 }}>
                        {animal.description}
                      </p>

                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          fontSize: 12,
                          fontWeight: 800,
                          background: '#fdf6e3',
                          padding: '6px 10px',
                          borderRadius: 10,
                        }}
                      >
                        {animal.id === 'dog' ? (
                          <span style={{ color: '#15803d' }}>
                            🛡️ Chases Crows &amp; PvP Gophers automatically!
                          </span>
                        ) : (
                          <>
                            <span>⏱ Every {animal.produceSeconds}s</span>
                            <span>💰 Sells {animal.sellPrice}🪙</span>
                            <span style={{ color: '#15803d' }}>+{animal.xp} XP</span>
                          </>
                        )}
                      </div>

                      <button
                        className="btn-primary"
                        style={{ padding: '8px 12px', fontSize: 14 }}
                        disabled={coins < animal.cost}
                        onClick={() => onBuyAnimal(animal.id)}
                      >
                        Buy {animal.name} ({animal.cost} 🪙)
                      </button>
                    </div>
                  );
                })}
              </div>

              <h3 style={{ margin: '2px 0 10px', fontSize: 16, color: 'var(--wood-dark)' }}>
                🌳 Orchard Fruit Trees — Plant on grass &amp; regrow fruit endlessly
              </h3>
              <div className="crop-grid">
                {TREES.map((tree) => {
                  const saplings = treeSaplings[tree.id] || 0;
                  return (
                    <div key={tree.id} className="crop-card">
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <span style={{ fontSize: 30 }}>{tree.emoji}</span>
                          <div>
                            <div style={{ fontWeight: 800, fontSize: 16 }}>{tree.name}</div>
                            <span className="cat-tag fruit">Permanent · Never Withers</span>
                          </div>
                        </div>
                        <div
                          style={{
                            background: '#dcfce7',
                            color: '#166534',
                            padding: '3px 9px',
                            borderRadius: 999,
                            fontSize: 12,
                            fontWeight: 800,
                          }}
                        >
                          Saplings: {saplings}
                        </div>
                      </div>

                      <p style={{ margin: 0, fontSize: 12, color: 'var(--muted)', fontWeight: 600 }}>
                        {tree.description}
                      </p>

                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          fontSize: 12,
                          fontWeight: 800,
                          background: '#fdf6e3',
                          padding: '6px 10px',
                          borderRadius: 10,
                        }}
                      >
                        <span>⏱ Regrows {tree.growSeconds}s</span>
                        <span>💰 Sells {tree.sellPrice}🪙</span>
                        <span style={{ color: '#15803d' }}>+{tree.xp} XP</span>
                      </div>

                      <button
                        className="btn-gold"
                        style={{ padding: '8px 12px', fontSize: 14 }}
                        disabled={coins < tree.cost}
                        onClick={() => onBuyTree(tree.id)}
                      >
                        Buy Sapling ({tree.cost} 🪙)
                      </button>
                    </div>
                  );
                })}
              </div>

              <h3 style={{ margin: '20px 0 10px', fontSize: 16, color: 'var(--wood-dark)' }}>
                🧑‍🌾 Hire Specialist Farm Hands — Late-game ranch helpers
              </h3>
              <div className="crop-grid">
                {FARM_HANDS.map((hand) => {
                  const isHired = hiredFarmHands.includes(hand.role);
                  return (
                    <div
                      key={hand.role}
                      className="crop-card"
                      style={{
                        borderColor: isHired ? '#16a34a' : undefined,
                        background: isHired ? '#f0fdf4' : undefined,
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <span style={{ fontSize: 30 }}>{hand.emoji}</span>
                          <div>
                            <div style={{ fontWeight: 800, fontSize: 16 }}>
                              {hand.name} · {hand.title}
                            </div>
                            <div style={{ fontSize: 12, color: '#15803d', fontWeight: 700 }}>
                              {isHired ? '✓ Working on your farm!' : 'Specialist Ranch Helper'}
                            </div>
                          </div>
                        </div>
                        <div
                          style={{
                            background: isHired ? '#dcfce7' : '#fef3c7',
                            color: isHired ? '#166534' : '#92400e',
                            padding: '3px 9px',
                            borderRadius: 999,
                            fontSize: 12,
                            fontWeight: 800,
                          }}
                        >
                          {isHired ? 'Hired' : `${hand.cost.toLocaleString()} 🪙`}
                        </div>
                      </div>

                      <p style={{ margin: 0, fontSize: 12, color: 'var(--muted)', fontWeight: 600 }}>
                        {hand.description}
                      </p>

                      <button
                        className={isHired ? 'btn-wood' : 'btn-gold'}
                        style={{ padding: '8px 12px', fontSize: 14 }}
                        disabled={isHired || coins < hand.cost}
                        onClick={() => onHireFarmHand(hand.role)}
                      >
                        {isHired
                          ? `✓ ${hand.name} is on duty!`
                          : `Hire ${hand.name} (${hand.cost.toLocaleString()} 🪙)`}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'build' && (
            <div>
              {canExpandLand && (() => {
                const nextExp = getNextLandExpansion(worldSize);
                return (
                  <div style={{ marginBottom: 18 }}>
                    <h3 style={{ margin: '0 0 10px', fontSize: 16, color: 'var(--wood-dark)' }}>
                      🗺️ Expand Farmland (Current: {worldSize}×{worldSize})
                    </h3>
                    <div
                      className="crop-card"
                      style={{
                        borderColor: nextExp ? '#16a34a' : '#eab308',
                        background: nextExp ? '#f0fdf4' : '#fefce8',
                        flexDirection: 'row',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        flexWrap: 'wrap',
                        gap: 12,
                      }}
                    >
                      <div>
                        <div style={{ fontWeight: 800, fontSize: 15 }}>
                          {nextExp
                            ? `Upgrade to ${nextExp.label}`
                            : '🏆 Maximum Farm Size Reached (128×128 — 16,384 tiles!)'}
                        </div>
                        <div style={{ fontSize: 12, color: 'var(--muted)', fontWeight: 700, marginTop: 2 }}>
                          {nextExp
                            ? `Adds +${nextExp.tilesGain.toLocaleString()} new meadow tiles (keeps every crop, animal, coop & building intact!)`
                            : 'You own the entire valley!'}
                        </div>
                      </div>
                      {nextExp && onExpandLand && (
                        <button
                          className="btn-primary"
                          style={{ padding: '9px 18px', fontSize: 14, whiteSpace: 'nowrap' }}
                          disabled={coins < nextExp.cost}
                          onClick={onExpandLand}
                        >
                          🗺️ Expand ({nextExp.cost.toLocaleString()} 🪙)
                        </button>
                      )}
                    </div>
                  </div>
                );
              })()}

              <h3 style={{ margin: '0 0 10px', fontSize: 16, color: 'var(--wood-dark)' }}>
                🚜 Tractor &amp; Harvester Upgrades (Area-of-Effect Farming)
              </h3>
              <div className="crop-grid" style={{ marginBottom: 18 }}>
                {TRACTOR_UPGRADES.map((u) => {
                  const owned = tractorLevel >= u.level;
                  const locked = u.level === 3 && tractorLevel < 2;
                  return (
                    <div
                      key={u.level}
                      className="crop-card"
                      style={{
                        borderColor: owned ? '#16a34a' : '#dcc7a1',
                        background: owned ? '#f0fdf4' : '#fffdf7',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <span style={{ fontSize: 28 }}>{u.emoji}</span>
                          <div>
                            <div style={{ fontWeight: 800, fontSize: 15 }}>{u.name}</div>
                            <span
                              className="cat-tag"
                              style={{
                                background: owned ? '#dcfce7' : '#fef3c7',
                                color: owned ? '#166534' : '#92400e',
                              }}
                            >
                              {owned ? 'Unlocked ✓' : locked ? 'Requires 2×2 Tractor' : 'Upgrade'}
                            </span>
                          </div>
                        </div>
                      </div>
                      <p style={{ margin: 0, fontSize: 12, color: 'var(--muted)', fontWeight: 600 }}>
                        {u.description}
                      </p>
                      <button
                        className={owned ? 'btn-wood' : 'btn-gold'}
                        style={{ padding: '8px 12px', fontSize: 13 }}
                        disabled={owned || locked || coins < u.cost}
                        onClick={() => onBuyTractor(u.level)}
                      >
                        {owned ? 'Owned ✓' : `Unlock (${u.cost.toLocaleString()} 🪙)`}
                      </button>
                    </div>
                  );
                })}
              </div>

              {[
                {
                  title: '🐾 Pens, Coops & Fences',
                  ids: ['fence', 'gate', 'coop', 'pasture'] as StructureId[],
                },
                {
                  title: '⚙️ Field Protection & Automation',
                  ids: ['sprinkler', 'scarecrow'] as StructureId[],
                },
                {
                  title: '🧀 Artisan Crafting Buildings',
                  ids: ['creamery', 'bakery', 'press', 'loom'] as StructureId[],
                },
                {
                  title: '🌸 Village Landmarks & Decorations',
                  ids: ['cobble_path', 'flowerbed', 'bench', 'lantern', 'silo', 'windmill'] as StructureId[],
                },
              ].map((section) => (
                <div key={section.title} style={{ marginBottom: 18 }}>
                  <h3 style={{ margin: '0 0 10px', fontSize: 16, color: 'var(--wood-dark)' }}>
                    {section.title}
                  </h3>
                  <div className="crop-grid">
                    {STRUCTURES.filter((st) => section.ids.includes(st.id)).map((st) => {
                      const owned = structuresBag[st.id] || 0;
                      return (
                        <div key={st.id} className="crop-card">
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                              <span style={{ fontSize: 30 }}>{st.emoji}</span>
                              <div>
                                <div style={{ fontWeight: 800, fontSize: 16 }}>{st.name}</div>
                                <span
                                  className="cat-tag"
                                  style={{ background: '#fef3c7', color: '#92400e' }}
                                >
                                  {st.width}×{st.height} · {st.boostLabel}
                                </span>
                              </div>
                            </div>
                            <div
                              style={{
                                background: '#dcfce7',
                                color: '#166534',
                                padding: '3px 9px',
                                borderRadius: 999,
                                fontSize: 12,
                                fontWeight: 800,
                              }}
                            >
                              Ready: {owned}
                            </div>
                          </div>

                          <p style={{ margin: 0, fontSize: 12, color: 'var(--muted)', fontWeight: 600 }}>
                            {st.description}
                          </p>

                          <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
                            <button
                              className="btn-primary"
                              style={{ flex: 1, padding: '8px 10px', fontSize: 13 }}
                              disabled={coins < st.cost}
                              onClick={() => onBuyStructure(st.id, 1)}
                            >
                              Buy 1 ({st.cost} 🪙)
                            </button>
                            {(st.id === 'fence' || st.id === 'cobble_path') && (
                              <button
                                className="btn-gold"
                                style={{ flex: 1, padding: '8px 10px', fontSize: 13 }}
                                disabled={coins < st.cost * 5}
                                onClick={() => onBuyStructure(st.id, 5)}
                              >
                                Buy 5 ({st.cost * 5} 🪙)
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
