import React, { useEffect, useState } from 'react';
import { CROP_MAP } from '../data/crops';
import { GOOD_MAP } from '../data/farmExtras';
import { CropId, GoodId } from '../types/game';
import { PvpRoomState } from '../types/pvp';

export const CROW_PRANK_COST = 150;

interface PvpHudBarProps {
  room: PvpRoomState;
  clientId: string;
  coins: number;
  harvest: Record<CropId, number>;
  goods: Record<GoodId, number>;
  prankCooldownSec: number;
  eventToast: string | null;
  onClaimGoldRush: () => void;
  onSendPrank: (targetId: string) => void;
}

function formatClock(ms: number): string {
  const sec = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export const PvpHudBar: React.FC<PvpHudBarProps> = ({
  room,
  clientId,
  coins,
  harvest,
  goods,
  prankCooldownSec,
  eventToast,
  onClaimGoldRush,
  onSendPrank,
}) => {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 500);
    return () => window.clearInterval(id);
  }, []);

  const msLeft = room.endsAt ? Math.max(0, room.endsAt - now) : 0;
  const urgent = msLeft > 0 && msLeft < 120_000;

  const goldRush = room.goldRushOrder;
  const canClaimGoldRush = Boolean(
    goldRush &&
      goldRush.requirements.every((r) => {
        const have = r.itemType === 'crop' ? harvest[r.id as CropId] || 0 : goods[r.id as GoodId] || 0;
        return have >= r.qty;
      }),
  );

  // Pick top rival to prank
  const topRival = room.players.find((p) => p.id !== clientId) || null;

  return (
    <div
      style={{
        position: 'absolute',
        top: 66,
        left: '50%',
        transform: 'translateX(-50%)',
        zIndex: 19,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 6,
        pointerEvents: 'none',
        maxWidth: 'calc(100vw - 24px)',
      }}
    >
      <div
        style={{
          pointerEvents: 'auto',
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          flexWrap: 'wrap',
          justifyContent: 'center',
          background: 'rgba(44, 26, 12, 0.92)',
          border: `3px solid ${urgent ? '#ef4444' : '#facc15'}`,
          borderRadius: 16,
          padding: '6px 12px',
          color: '#fff7ed',
          boxShadow: '0 8px 22px rgba(0,0,0,0.35)',
          fontSize: 12,
          fontWeight: 800,
        }}
      >
        {/* Countdown */}
        <span
          style={{
            background: urgent ? '#dc2626' : '#ca8a04',
            color: '#fff',
            padding: '3px 10px',
            borderRadius: 999,
            fontSize: 13,
            fontWeight: 900,
          }}
        >
          ⚔️ {room.code} · ⏱ {formatClock(msLeft)}
        </span>

        {/* Live Ranked Leaderboard */}
        {room.players.map((p, idx) => {
          const isMe = p.id === clientId;
          const medal = idx === 0 ? '🥇' : idx === 1 ? '🥈' : '🥉';
          return (
            <span
              key={p.id}
              style={{
                background: isMe ? 'rgba(74, 222, 128, 0.25)' : 'rgba(255,255,255,0.12)',
                border: isMe ? '1.5px solid #4ade80' : '1px solid rgba(255,255,255,0.2)',
                padding: '3px 9px',
                borderRadius: 999,
              }}
            >
              {medal} {p.name}: <span style={{ color: '#fde047' }}>{p.totalEarned.toLocaleString()} 🪙</span>
            </span>
          );
        })}

        {/* Contested Gold Rush Order */}
        {goldRush && (
          <button
            className={canClaimGoldRush ? 'btn-primary' : 'btn-wood'}
            style={{
              padding: '4px 10px',
              fontSize: 11,
              borderRadius: 999,
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5,
            }}
            disabled={!canClaimGoldRush}
            onClick={onClaimGoldRush}
            title={`Contested Gold Rush: ${goldRush.title} — First player to deliver wins +${goldRush.rewardCoins} coins!`}
          >
            <span>⚡ {goldRush.title}:</span>
            {goldRush.requirements.map((r) => {
              const have =
                r.itemType === 'crop' ? harvest[r.id as CropId] || 0 : goods[r.id as GoodId] || 0;
              const emoji =
                r.itemType === 'crop'
                  ? CROP_MAP[r.id as CropId].emoji
                  : GOOD_MAP[r.id as GoodId].emoji;
              return (
                <span key={`${r.itemType}:${r.id}`}>
                  {emoji}
                  {have}/{r.qty}
                </span>
              );
            })}
            <span style={{ color: '#fde047' }}>→ +{goldRush.rewardCoins}🪙</span>
          </button>
        )}

        {/* Playful Crow Prank Button */}
        {room.pranksEnabled && topRival && (
          <button
            className="btn-gold"
            style={{ padding: '4px 10px', fontSize: 11, borderRadius: 999 }}
            disabled={coins < CROW_PRANK_COST || prankCooldownSec > 0}
            onClick={() => onSendPrank(topRival.id)}
            title={`Send 3 Pesky Crows to ${topRival.name}'s farm (${CROW_PRANK_COST} coins)`}
          >
            🐦‍⬛{' '}
            {prankCooldownSec > 0
              ? `Prank (${prankCooldownSec}s)`
              : `Prank ${topRival.name.split(' ')[0]} (${CROW_PRANK_COST}🪙)`}
          </button>
        )}
      </div>

      {eventToast && (
        <div
          style={{
            background: 'rgba(20, 83, 45, 0.94)',
            color: '#fef08a',
            border: '2px solid #4ade80',
            borderRadius: 999,
            padding: '4px 14px',
            fontSize: 12,
            fontWeight: 800,
            boxShadow: '0 4px 14px rgba(0,0,0,0.3)',
          }}
        >
          {eventToast}
        </div>
      )}
    </div>
  );
};
