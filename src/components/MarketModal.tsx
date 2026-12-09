import React, { useState } from 'react';
import { CROPS } from '../data/crops';
import { CropId } from '../types/game';

interface MarketModalProps {
  initialTab: 'sell' | 'buy';
  coins: number;
  seeds: Record<CropId, number>;
  harvest: Record<CropId, number>;
  onBuySeed: (cropId: CropId, qty: number) => void;
  onSellHarvest: (cropId: CropId, qty: number) => void;
  onSellAll: () => void;
  onClose: () => void;
}

export const MarketModal: React.FC<MarketModalProps> = ({
  initialTab,
  coins,
  seeds,
  harvest,
  onBuySeed,
  onSellHarvest,
  onSellAll,
  onClose,
}) => {
  const [tab, setTab] = useState<'sell' | 'buy'>(initialTab);

  const totalHarvestItems = CROPS.reduce((sum, c) => sum + (harvest[c.id] || 0), 0);
  const totalHarvestValue = CROPS.reduce((sum, c) => sum + (harvest[c.id] || 0) * c.sellPrice, 0);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <h2 style={{ margin: 0, fontSize: 22 }}>
              {tab === 'buy' ? '🏪 Seed Market' : '🏚️ Barn · Sell Harvest'}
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
            🧺 Sell Harvest ({totalHarvestItems})
          </button>
          <button
            className={`tab-btn ${tab === 'buy' ? 'active' : ''}`}
            onClick={() => setTab('buy')}
          >
            🌱 Buy Vegetable &amp; Fruit Seeds
          </button>
        </div>

        <div className="modal-body">
          {tab === 'sell' ? (
            <div>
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
                    Harvested Produce in Your Barn
                  </div>
                  <div style={{ fontSize: 13, color: 'var(--muted)', fontWeight: 700 }}>
                    {totalHarvestItems === 0
                      ? 'Harvest ripe crops from your farm to sell them here for coins!'
                      : `${totalHarvestItems} item${totalHarvestItems === 1 ? '' : 's'} worth 🪙 ${totalHarvestValue.toLocaleString()} coins`}
                  </div>
                </div>
                <button
                  className="btn-gold"
                  disabled={totalHarvestItems === 0}
                  onClick={onSellAll}
                  style={{ padding: '10px 18px', fontSize: 15 }}
                >
                  💰 Sell All (+{totalHarvestValue} 🪙)
                </button>
              </div>

              <div className="crop-grid">
                {CROPS.map((crop) => {
                  const count = harvest[crop.id] || 0;
                  return (
                    <div
                      key={crop.id}
                      className="crop-card"
                      style={{ opacity: count > 0 ? 1 : 0.65 }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <span style={{ fontSize: 28 }}>{crop.emoji}</span>
                          <div>
                            <div style={{ fontWeight: 800, fontSize: 15 }}>{crop.plural}</div>
                            <span className={`cat-tag ${crop.category}`}>{crop.category}</span>
                          </div>
                        </div>
                        <div style={{ textAlign: 'right' }}>
                          <div style={{ fontWeight: 900, fontSize: 18 }}>×{count}</div>
                          <div style={{ fontSize: 12, color: '#a16207', fontWeight: 800 }}>
                            🪙 {crop.sellPrice} each
                          </div>
                        </div>
                      </div>

                      <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
                        <button
                          className="btn-wood"
                          style={{ flex: 1, padding: '7px 10px', fontSize: 13 }}
                          disabled={count < 1}
                          onClick={() => onSellHarvest(crop.id, 1)}
                        >
                          Sell 1 (+{crop.sellPrice} 🪙)
                        </button>
                        <button
                          className="btn-gold"
                          style={{ flex: 1, padding: '7px 10px', fontSize: 13 }}
                          disabled={count < 1}
                          onClick={() => onSellHarvest(crop.id, count)}
                        >
                          Sell All (+{count * crop.sellPrice} 🪙)
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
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
                      <span>⏱ {crop.growSeconds}s</span>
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
          )}
        </div>
      </div>
    </div>
  );
};
