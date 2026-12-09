import React from 'react';
import { CROPS } from '../data/crops';
import { GOODS } from '../data/farmExtras';
import {
  getNextRibbonTarget,
  getRibbonEmoji,
  getRibbonSellMultiplier,
  getRibbonSpeedMultiplier,
  getRibbonTier,
} from '../data/mastery';

interface RibbonsModalProps {
  masteryCounts: Record<string, number>;
  onClose: () => void;
}

export const RibbonsModal: React.FC<RibbonsModalProps> = ({ masteryCounts, onClose }) => {
  const allItems = [
    ...CROPS.map((c) => ({ id: c.id, name: c.plural, emoji: c.emoji, group: 'Crop' })),
    ...GOODS.map((g) => ({
      id: g.id,
      name: g.name,
      emoji: g.emoji,
      group: g.source === 'artisan' ? 'Artisan' : g.source === 'animal' ? 'Livestock' : 'Orchard',
    })),
  ];

  const earnedCount = allItems.reduce((sum, item) => {
    const tier = getRibbonTier(masteryCounts[item.id] || 0);
    return sum + (tier === 'gold' ? 3 : tier === 'silver' ? 2 : tier === 'bronze' ? 1 : 0);
  }, 0);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" style={{ maxWidth: 740 }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <h2 style={{ margin: 0, fontSize: 22 }}>🏅 Farm Mastery Ribbons</h2>
            <span
              style={{
                background: 'rgba(0,0,0,0.28)',
                color: '#fde047',
                padding: '4px 12px',
                borderRadius: 999,
                fontSize: 13,
                fontWeight: 800,
              }}
            >
              {earnedCount} / {allItems.length * 3} Earned
            </span>
          </div>
          <button className="btn-wood" style={{ padding: '4px 12px' }} onClick={onClose}>
            ✕
          </button>
        </div>

        <div className="modal-body">
          <div
            style={{
              background: '#fffdf7',
              border: '2px solid #dcc7a1',
              borderRadius: 14,
              padding: '10px 14px',
              marginBottom: 14,
              fontSize: 12,
              fontWeight: 700,
              color: 'var(--muted)',
              display: 'flex',
              justifyContent: 'space-around',
              flexWrap: 'wrap',
              gap: 8,
            }}
          >
            <span>🥉 Bronze (10): +10% Value</span>
            <span>🥈 Silver (30): +20% Value &amp; +10% Speed</span>
            <span>🥇 Gold (75): +35% Value &amp; +20% Speed</span>
          </div>

          <div className="crop-grid">
            {allItems.map((item) => {
              const count = masteryCounts[item.id] || 0;
              const tier = getRibbonTier(count);
              const next = getNextRibbonTarget(count);
              const sellPct = Math.round((getRibbonSellMultiplier(count) - 1) * 100);
              const speedPct = Math.round((getRibbonSpeedMultiplier(count) - 1) * 100);
              const pct = next ? Math.min(100, Math.round((count / next.target) * 100)) : 100;

              return (
                <div
                  key={item.id}
                  className="crop-card"
                  style={{
                    borderColor:
                      tier === 'gold'
                        ? '#eab308'
                        : tier === 'silver'
                          ? '#94a3b8'
                          : tier === 'bronze'
                            ? '#d97706'
                            : '#dcc7a1',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span style={{ fontSize: 24 }}>{item.emoji}</span>
                      <div>
                        <div style={{ fontWeight: 800, fontSize: 14 }}>{item.name}</div>
                        <span
                          className="cat-tag"
                          style={{ background: '#f3e4c3', color: '#6b4e35' }}
                        >
                          {item.group}
                        </span>
                      </div>
                    </div>
                    <div style={{ fontSize: 22 }} title={`Current tier: ${tier}`}>
                      {getRibbonEmoji(tier)}
                    </div>
                  </div>

                  <div className="progress-track" style={{ background: 'rgba(0,0,0,0.1)' }}>
                    <div className="progress-fill" style={{ width: `${pct}%` }} />
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      fontSize: 11,
                      fontWeight: 800,
                      color: 'var(--muted)',
                    }}
                  >
                    <span>
                      {next ? `${count} / ${next.target} to ${next.tier}` : `${count} · Mastered!`}
                    </span>
                    <span style={{ color: '#15803d' }}>
                      {sellPct > 0 ? `+${sellPct}%🪙` : 'No perk yet'}
                      {speedPct > 0 ? ` · +${speedPct}%⚡` : ''}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
