import React, { useEffect, useState } from 'react';
import { CROP_MAP } from '../data/crops';
import { GOOD_MAP } from '../data/farmExtras';
import { CropId, GoodId } from '../types/game';
import { PrankType, PvpRoomState } from '../types/pvp';

export const PRANK_CATALOG: Record<
  PrankType,
  { id: PrankType; label: string; emoji: string; cost: number; desc: string }
> = {
  crows: {
    id: 'crows',
    label: 'Crows',
    emoji: '🐦‍⬛',
    cost: 150,
    desc: 'Send 3 Pesky Crows to rival’s farm',
  },
  gopher: {
    id: 'gopher',
    label: 'Gopher',
    emoji: '🦝',
    cost: 200,
    desc: 'Pop a sneaky gopher into rival’s fields',
  },
  storm_cloud: {
    id: 'storm_cloud',
    label: 'Mud Cloud',
    emoji: '⛈️',
    cost: 180,
    desc: 'Slow rival’s farmer by 40% for 20s',
  },
  gate_caper: {
    id: 'gate_caper',
    label: 'Open Gates',
    emoji: '🚪',
    cost: 250,
    desc: 'Fling open all of rival’s Wooden Gates!',
  },
};

interface PvpHudBarProps {
  room: PvpRoomState;
  clientId: string;
  coins: number;
  harvest: Record<CropId, number>;
  goods: Record<GoodId, number>;
  prankCooldownSec: number;
  eventToast: string | null;
  onClaimGoldRush: () => void;
  onSendPrank: (targetId: string, prankType: PrankType) => void;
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
  const [selectedPrank, setSelectedPrank] = useState<PrankType>('crows');

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 500);
    return () => window.clearInterval(id);
  }, []);

  const msLeft = room.endsAt ? Math.max(0, room.endsAt - now) : 0;
  const isGoldenFrenzy = msLeft > 0 && msLeft <= 120_000;

  const goldRush = room.goldRushOrder;
  const canClaimGoldRush = Boolean(
    goldRush &&
      goldRush.requirements.every((r) => {
        const have = r.itemType === 'crop' ? harvest[r.id as CropId] || 0 : goods[r.id as GoodId] || 0;
        return have >= r.qty;
      }),
  );

  const topRival = room.players.find((p) => p.id !== clientId) || null;
  const prankDef = PRANK_CATALOG[selectedPrank];
  const displayGoldReward = goldRush
    ? isGoldenFrenzy
      ? goldRush.rewardCoins * 2
      : goldRush.rewardCoins
    : 0;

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
        gap: 5,
        pointerEvents: 'none',
        maxWidth: 'calc(100vw - 24px)',
      }}
    >
      {isGoldenFrenzy && (
        <div
          style={{
            background: 'linear-gradient(90deg, #b91c1c, #ea580c, #ca8a04)',
            color: '#fef08a',
            border: '2px solid #fde047',
            borderRadius: 999,
            padding: '3px 16px',
            fontSize: 12,
            fontWeight: 900,
            letterSpacing: '0.04em',
            boxShadow: '0 4px 14px rgba(234, 88, 12, 0.5)',
          }}
        >
          ⚡ FINAL 2 MINUTES · GOLDEN FRENZY! 2× CROP GROWTH &amp; 2× GOLD RUSH! ⚡
        </div>
      )}

      <div
        style={{
          pointerEvents: 'auto',
          display: 'flex',
          alignItems: 'center',
          gap: 7,
          flexWrap: 'wrap',
          justifyContent: 'center',
          background: 'rgba(44, 26, 12, 0.92)',
          border: `3px solid ${isGoldenFrenzy ? '#ef4444' : '#facc15'}`,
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
            background: isGoldenFrenzy ? '#dc2626' : '#ca8a04',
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
            title={`Contested Gold Rush: ${goldRush.title} — First player to deliver wins +${displayGoldReward} coins!`}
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
            <span style={{ color: '#fde047' }}>→ +{displayGoldReward}🪙</span>
          </button>
        )}

        {/* 4-Prank Arsenal Selector + Launch Button */}
        {room.pranksEnabled && topRival && (
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
            <select
              value={selectedPrank}
              onChange={(e) => setSelectedPrank(e.target.value as PrankType)}
              style={{
                background: '#fdf6e3',
                color: '#4a2b13',
                border: '2px solid #ca8a04',
                borderRadius: 999,
                padding: '3px 8px',
                fontSize: 11,
                fontWeight: 800,
                fontFamily: 'inherit',
                cursor: 'pointer',
              }}
            >
              {(Object.keys(PRANK_CATALOG) as PrankType[]).map((pk) => {
                const pr = PRANK_CATALOG[pk];
                return (
                  <option key={pk} value={pk}>
                    {pr.emoji} {pr.label} ({pr.cost}🪙)
                  </option>
                );
              })}
            </select>
            <button
              className="btn-gold"
              style={{ padding: '4px 10px', fontSize: 11, borderRadius: 999 }}
              disabled={coins < prankDef.cost || prankCooldownSec > 0}
              onClick={() => onSendPrank(topRival.id, selectedPrank)}
              title={`${prankDef.desc} → ${topRival.name}`}
            >
              {prankCooldownSec > 0
                ? `⏱ ${prankCooldownSec}s`
                : `Send → ${topRival.name.split(' ')[0]}`}
            </button>
          </div>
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
