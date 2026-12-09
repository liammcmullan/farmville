import React from 'react';
import { PvpRoomState } from '../types/pvp';

interface PvpResultsModalProps {
  room: PvpRoomState;
  clientId: string;
  onExitToMenu: () => void;
}

export const PvpResultsModal: React.FC<PvpResultsModalProps> = ({
  room,
  clientId,
  onExitToMenu,
}) => {
  const winner = room.players[0];
  const iWon = winner?.id === clientId;

  return (
    <div className="modal-backdrop">
      <div className="modal-card" style={{ maxWidth: 580 }}>
        <div className="modal-header">
          <h2 style={{ margin: 0, fontSize: 24 }}>
            🏆 Harvest Rush Complete!
          </h2>
        </div>
        <div className="modal-body" style={{ textAlign: 'center' }}>
          <div style={{ fontSize: 44, marginBottom: 4 }}>{iWon ? '🏆🎉' : '🌾👏'}</div>
          <h3 style={{ margin: '0 0 6px', fontSize: 24, color: 'var(--wood-dark)' }}>
            {winner ? `${winner.name} Wins the Farm-Off!` : 'Match Finished!'}
          </h3>
          <p style={{ margin: '0 0 18px', fontSize: 14, color: 'var(--muted)', fontWeight: 700 }}>
            {iWon
              ? 'Your homestead strategy conquered the valley!'
              : 'Great farming! Try rotating crops, building Coops, and grabbing Gold Rush Orders next round.'}
          </p>

          <div style={{ display: 'grid', gap: 10, textAlign: 'left', marginBottom: 20 }}>
            {room.players.map((p, idx) => {
              const medal = idx === 0 ? '🥇' : idx === 1 ? '🥈' : '🥉';
              const isMe = p.id === clientId;
              return (
                <div
                  key={p.id}
                  className="crop-card"
                  style={{
                    borderColor: idx === 0 ? '#eab308' : isMe ? '#16a34a' : '#dcc7a1',
                    background: idx === 0 ? '#fefce8' : '#fffdf7',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <strong style={{ fontSize: 16 }}>
                      {medal} {p.name} {isMe ? '(You)' : ''}
                    </strong>
                    <strong style={{ fontSize: 18, color: '#a16207' }}>
                      🪙 {p.totalEarned.toLocaleString()} Profit
                    </strong>
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--muted)', fontWeight: 700 }}>
                    🏡 {p.farmName} · Lvl {p.level} · 🧺 {p.totalHarvested} Harvested · ⚡{' '}
                    {p.goldRushWins} Gold Rush Wins
                  </div>
                </div>
              );
            })}
          </div>

          <button className="btn-primary" style={{ width: '100%' }} onClick={onExitToMenu}>
            🏠 Return to Main Menu
          </button>
        </div>
      </div>
    </div>
  );
};
