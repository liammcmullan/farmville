import React, { useEffect, useRef, useState } from 'react';
import { CROP_MAP } from '../data/crops';
import { GOOD_MAP } from '../data/farmExtras';
import { sound } from '../engine/sound';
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
  const [fiveMinBanner, setFiveMinBanner] = useState(false);
  const warned5Ref = useRef(false);
  const warned2Ref = useRef(false);
  const lastTickSecRef = useRef<number>(99);

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(id);
  }, []);

  const msLeft = room.endsAt ? Math.max(0, room.endsAt - now) : 0;
  const secLeft = Math.ceil(msLeft / 1000);
  const isUnderFiveMin = room.status === 'playing' && msLeft > 0 && msLeft <= 300_000;
  const isGoldenFrenzy = room.status === 'playing' && msLeft > 0 && msLeft <= 120_000;
  const isFinal30 = isGoldenFrenzy && secLeft <= 30;

  // Trigger dramatic 5-minute warning banner + 2-minute Golden Frenzy bell + final 10-second ticks!
  useEffect(() => {
    if (room.status !== 'playing' || msLeft <= 0) return;
    if (msLeft <= 300_000 && msLeft > 120_000 && !warned5Ref.current) {
      warned5Ref.current = true;
      setFiveMinBanner(true);
      sound.playWarningBell();
      const t = window.setTimeout(() => setFiveMinBanner(false), 7500);
      return () => window.clearTimeout(t);
    }
    if (msLeft <= 120_000 && !warned2Ref.current) {
      warned2Ref.current = true;
      setFiveMinBanner(false);
      sound.playWarningBell();
    }
    if (secLeft > 0 && secLeft <= 10 && secLeft !== lastTickSecRef.current) {
      lastTickSecRef.current = secLeft;
      sound.playTick();
    }
  }, [msLeft, room.status, secLeft]);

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
      {fiveMinBanner && !isGoldenFrenzy && (
        <div
          style={{
            background: 'linear-gradient(90deg, #b45309, #ea580c, #b45309)',
            color: '#fffbeb',
            border: '2.5px solid #fde047',
            borderRadius: 999,
            padding: '6px 20px',
            fontSize: 13.5,
            fontWeight: 900,
            letterSpacing: '0.03em',
            boxShadow: '0 6px 20px rgba(234, 88, 12, 0.55)',
            animation: 'pvpUrgentPulse 1.4s ease-in-out infinite',
          }}
        >
          ⏰ 5 MINUTES REMAINING! Finish planting &amp; stock up for the final sprint!
        </div>
      )}

      {isGoldenFrenzy && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            background: isFinal30
              ? 'linear-gradient(90deg, #7f1d1d, #dc2626, #991b1b)'
              : 'linear-gradient(90deg, #b91c1c, #ea580c, #ca8a04)',
            color: '#fef08a',
            border: `2.5px solid ${isFinal30 ? '#ffffff' : '#fde047'}`,
            borderRadius: 999,
            padding: '4px 18px',
            fontSize: 12.5,
            fontWeight: 900,
            letterSpacing: '0.04em',
            boxShadow: '0 6px 20px rgba(220, 38, 38, 0.55)',
            animation: isFinal30 ? 'pvpUrgentPulse 0.75s ease-in-out infinite' : undefined,
          }}
        >
          <span>
            {isFinal30
              ? '🚨 FINAL SECONDS · SELL EVERYTHING! 🚨'
              : '⚡ FINAL 2 MINUTES · GOLDEN FRENZY (2× GROWTH & 2× GOLD RUSH)!'}
          </span>
          <span
            style={{
              background: '#111827',
              color: isFinal30 ? '#f87171' : '#fde047',
              border: `2px solid ${isFinal30 ? '#f87171' : '#facc15'}`,
              borderRadius: 10,
              padding: '2px 11px',
              fontSize: 18,
              fontWeight: 900,
              fontVariantNumeric: 'tabular-nums',
              letterSpacing: '0.06em',
            }}
          >
            ⏱ {formatClock(msLeft)}
          </span>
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
            background: isGoldenFrenzy ? '#dc2626' : isUnderFiveMin ? '#ea580c' : '#ca8a04',
            color: '#fff',
            padding: '3px 10px',
            borderRadius: 999,
            fontSize: 13,
            fontWeight: 900,
            fontVariantNumeric: 'tabular-nums',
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
