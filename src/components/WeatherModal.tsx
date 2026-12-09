import React, { useEffect, useState } from 'react';
import { SEASON_INFO, WEATHER_INFO } from '../data/weather';
import { WeatherState } from '../types/game';

interface WeatherModalProps {
  weatherState: WeatherState;
  onClose: () => void;
}

function formatCountdown(ms: number): string {
  const sec = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export const WeatherModal: React.FC<WeatherModalProps> = ({ weatherState, onClose }) => {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const season = SEASON_INFO[weatherState.season];
  const current = WEATHER_INFO[weatherState.current];
  const next1 = WEATHER_INFO[weatherState.forecast[0]];
  const next2 = WEATHER_INFO[weatherState.forecast[1]];
  const msLeft = Math.max(0, weatherState.cycleEndsAt - now);

  return (
    <div
      className="modal-backdrop"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-card" style={{ maxWidth: 560 }} onMouseDown={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 style={{ margin: 0, fontSize: 22 }}>
            {season.emoji} {season.name} · Weather Almanac
          </h2>
          <button className="btn-wood" style={{ padding: '4px 12px' }} onClick={onClose}>
            ✕
          </button>
        </div>

        <div className="modal-body">
          {/* Active Season Banner */}
          <div
            className="crop-card"
            style={{
              marginBottom: 14,
              background: '#f0fdf4',
              borderColor: '#16a34a',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <strong style={{ fontSize: 16 }}>
                {season.emoji} Current Season: {season.name}
              </strong>
              <span className="cat-tag" style={{ background: '#dcfce7', color: '#166534' }}>
                Cycle {weatherState.seasonCycle + 1} of 3
              </span>
            </div>
            <div style={{ fontSize: 13, fontWeight: 800, color: '#15803d' }}>
              Seasonal Market Bonus: {season.bonusLabel}
            </div>
          </div>

          {/* 3-Cycle Weather Forecast */}
          <h3 style={{ margin: '0 0 10px', fontSize: 15, color: 'var(--wood-dark)' }}>
            🌤️ 3-Cycle Weather Forecast (Next shift in {formatCountdown(msLeft)})
          </h3>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10, marginBottom: 16 }}>
            {[
              { label: 'Now', meta: current, active: true },
              { label: 'Next', meta: next1, active: false },
              { label: 'Later', meta: next2, active: false },
            ].map((slot) => (
              <div
                key={slot.label}
                className="crop-card"
                style={{
                  textAlign: 'center',
                  alignItems: 'center',
                  borderColor: slot.active ? '#eab308' : '#dcc7a1',
                  background: slot.active ? '#fefce8' : '#fffdf7',
                }}
              >
                <span
                  className="cat-tag"
                  style={{
                    background: slot.active ? '#fef08a' : '#f3e4c3',
                    color: '#713f12',
                  }}
                >
                  {slot.label}
                </span>
                <div style={{ fontSize: 32, lineHeight: 1.1 }}>{slot.meta.emoji}</div>
                <div style={{ fontWeight: 800, fontSize: 14 }}>{slot.meta.name}</div>
                <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--muted)' }}>
                  {slot.meta.effectShort}
                </div>
              </div>
            ))}
          </div>

          {/* Current Weather Strategic Tip */}
          <div
            style={{
              background: '#fffdf7',
              border: '2px solid #dcc7a1',
              borderRadius: 14,
              padding: '10px 14px',
              fontSize: 13,
              fontWeight: 700,
              color: 'var(--muted)',
            }}
          >
            <strong>{current.emoji} Right Now:</strong> {current.description}
          </div>
        </div>
      </div>
    </div>
  );
};
