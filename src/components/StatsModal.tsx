import React from 'react';
import { ACHIEVEMENTS, AchievementContext } from '../data/achievements';
import { FarmStats } from '../types/game';

interface StatsModalProps {
  farmName: string;
  farmerName: string;
  totalHarvested: number;
  totalEarned: number;
  structureCount: number;
  animalCount: number;
  stats: FarmStats;
  onClose: () => void;
}

export const StatsModal: React.FC<StatsModalProps> = ({
  farmName,
  farmerName,
  totalHarvested,
  totalEarned,
  structureCount,
  animalCount,
  stats,
  onClose,
}) => {
  const ctx: AchievementContext = {
    totalHarvested,
    totalEarned,
    structureCount,
    animalCount,
    stats,
  };

  const unlockedCount = ACHIEVEMENTS.filter((a) => a.getProgress(ctx) >= a.target).length;

  const statTiles = [
    { emoji: '💰', label: 'Lifetime Profit', value: `${totalEarned.toLocaleString()} 🪙` },
    { emoji: '🌾', label: 'Total Harvests', value: totalHarvested.toLocaleString() },
    { emoji: '🐦‍⬛', label: 'Crows Shooed', value: stats.crowsShooed.toLocaleString() },
    { emoji: '🛸', label: 'Golden UFO Crops', value: stats.goldenHarvests.toLocaleString() },
    { emoji: '📋', label: 'Orders Delivered', value: stats.ordersCompleted.toLocaleString() },
    { emoji: '🧀', label: 'Artisan Crafted', value: stats.artisanCrafted.toLocaleString() },
    { emoji: '❤️', label: 'Animals Petted', value: stats.animalsPetted.toLocaleString() },
    { emoji: '🍋', label: 'Lemonades Sipped', value: stats.lemonadesSipped.toLocaleString() },
    {
      emoji: '⚔️',
      label: 'PvP Record',
      value: `${stats.pvpWins}W / ${stats.pvpPlayed} Played`,
    },
  ];

  return (
    <div
      className="modal-backdrop"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-card" style={{ maxWidth: 680 }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <h2 style={{ margin: 0, fontSize: 22 }}>📊 Farm Stats &amp; Achievements</h2>
            <div style={{ fontSize: 12, opacity: 0.9, fontWeight: 700, marginTop: 2 }}>
              {farmName} · Farmer {farmerName} · 🏆 {unlockedCount} / {ACHIEVEMENTS.length} Unlocked
            </div>
          </div>
          <button className="btn-wood" style={{ padding: '5px 12px' }} onClick={onClose}>
            ✕
          </button>
        </div>

        <div className="modal-body" style={{ maxHeight: '72vh', overflowY: 'auto' }}>
          {/* Lifetime Stats Summary Grid */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(175px, 1fr))',
              gap: 10,
              marginBottom: 18,
            }}
          >
            {statTiles.map((s) => (
              <div
                key={s.label}
                style={{
                  background: '#fffdf7',
                  border: '2px solid #e7d8b9',
                  borderRadius: 14,
                  padding: '10px 12px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                }}
              >
                <span style={{ fontSize: 24 }}>{s.emoji}</span>
                <div>
                  <div style={{ fontSize: 11, color: 'var(--muted)', fontWeight: 800 }}>
                    {s.label}
                  </div>
                  <div style={{ fontSize: 16, fontWeight: 900, color: 'var(--wood-dark)' }}>
                    {s.value}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Achievements Section */}
          <h3 style={{ margin: '4px 0 10px', fontSize: 16, color: 'var(--wood-dark)' }}>
            🏆 Homestead Achievement Log ({unlockedCount}/{ACHIEVEMENTS.length})
          </h3>
          <div style={{ display: 'grid', gap: 10 }}>
            {ACHIEVEMENTS.map((ach) => {
              const prog = ach.getProgress(ctx);
              const unlocked = prog >= ach.target;
              const pct = Math.min(100, Math.round((prog / ach.target) * 100));
              return (
                <div
                  key={ach.id}
                  style={{
                    background: unlocked ? 'linear-gradient(135deg, #f0fdf4, #fefce8)' : '#fffdf7',
                    border: `2px solid ${unlocked ? '#22c55e' : '#e5d5b5'}`,
                    borderRadius: 14,
                    padding: '10px 14px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 12,
                  }}
                >
                  <div
                    style={{
                      fontSize: 28,
                      width: 44,
                      height: 44,
                      borderRadius: 12,
                      background: unlocked ? '#dcfce7' : '#f3ead8',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                      filter: unlocked ? 'none' : 'grayscale(0.65)',
                    }}
                  >
                    {ach.emoji}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: 8,
                      }}
                    >
                      <span style={{ fontWeight: 900, fontSize: 14, color: 'var(--wood-dark)' }}>
                        {ach.title}
                      </span>
                      <span
                        style={{
                          fontSize: 11,
                          fontWeight: 900,
                          padding: '2px 8px',
                          borderRadius: 999,
                          background: unlocked ? '#16a34a' : '#e7d8b9',
                          color: unlocked ? '#fff' : '#78350f',
                        }}
                      >
                        {unlocked ? '✓ UNLOCKED' : `${Math.min(prog, ach.target)} / ${ach.target}`}
                      </span>
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--muted)', fontWeight: 700, marginTop: 2 }}>
                      {ach.description}
                    </div>
                    <div
                      style={{
                        marginTop: 6,
                        height: 6,
                        borderRadius: 999,
                        background: '#e7dfd0',
                        overflow: 'hidden',
                      }}
                    >
                      <div
                        style={{
                          width: `${pct}%`,
                          height: '100%',
                          background: unlocked ? '#16a34a' : '#eab308',
                          borderRadius: 999,
                          transition: 'width 0.3s ease',
                        }}
                      />
                    </div>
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
