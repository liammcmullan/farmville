import React, { useEffect, useState } from 'react';
import { CROP_MAP } from '../data/crops';
import { GOOD_MAP } from '../data/farmExtras';
import { canFulfillOrder } from '../data/orders';
import { CropId, GoodId, TownOrder } from '../types/game';

interface OrderBoardModalProps {
  orders: TownOrder[];
  orderStreak: number;
  harvest: Record<CropId, number>;
  goods: Record<GoodId, number>;
  onDeliverOrder: (orderId: number) => void;
  onSkipOrder: (orderId: number) => void;
  onClose: () => void;
}

function formatTimer(msLeft: number): string {
  const sec = Math.max(0, Math.ceil(msLeft / 1000));
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export const OrderBoardModal: React.FC<OrderBoardModalProps> = ({
  orders,
  orderStreak,
  harvest,
  goods,
  onDeliverOrder,
  onSkipOrder,
  onClose,
}) => {
  const [now, setNow] = useState(() => Date.now());
  const streakBonusPct = Math.min(50, orderStreak * 10);
  const streakMult = 1 + streakBonusPct / 100;

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" style={{ maxWidth: 680 }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <h2 style={{ margin: 0, fontSize: 22 }}>📋 Town Order Board</h2>
            <span
              style={{
                background: orderStreak > 0 ? '#fef08a' : '#dcfce7',
                color: orderStreak > 0 ? '#9a3412' : '#166534',
                border: orderStreak > 0 ? '2px solid #f97316' : 'none',
                padding: '3px 10px',
                borderRadius: 999,
                fontSize: 12,
                fontWeight: 900,
              }}
            >
              {orderStreak > 0
                ? `🔥 ${orderStreak}× Streak (+${streakBonusPct}% Bonus!)`
                : '+55% Contract Bonus!'}
            </span>
          </div>
          <button className="btn-wood" style={{ padding: '4px 12px' }} onClick={onClose}>
            ✕
          </button>
        </div>

        <div className="modal-body">
          <p style={{ margin: '0 0 14px', fontSize: 13, color: 'var(--muted)', fontWeight: 700 }}>
            Fulfill timed town deliveries before the clock runs out to build a{' '}
            <strong>🔥 Delivery Streak (+10% extra coins per order, up to +50%!)</strong>. Letting an
            order expire resets your streak and charges a <strong>-25 🪙 Town Late Fee</strong> (skipping
            costs <strong>-10 🪙</strong>).
          </p>

          <div style={{ display: 'grid', gap: 12 }}>
            {orders.map((order) => {
              const ready = canFulfillOrder(order, harvest, goods);
              const msLeft = Math.max(0, order.expiresAt - now);
              const urgent = msLeft < 45_000;
              const payoutCoins = Math.round(order.rewardCoins * streakMult);

              return (
                <div
                  key={order.id}
                  className="crop-card"
                  style={{
                    borderColor: ready ? '#16a34a' : urgent ? '#ef4444' : '#dcc7a1',
                    background: ready ? '#f0fdf4' : '#fffdf7',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: 8,
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span style={{ fontSize: 26 }}>{order.customerEmoji}</span>
                      <div>
                        <div style={{ fontWeight: 800, fontSize: 16 }}>{order.customer}</div>
                        <div style={{ fontSize: 12, fontWeight: 800, color: '#15803d' }}>
                          Reward: 🪙 {payoutCoins.toLocaleString()}
                          {streakBonusPct > 0 ? ` (🔥 +${streakBonusPct}%)` : ''} · ⭐ +{order.rewardXp} XP
                        </div>
                      </div>
                    </div>

                    <div
                      style={{
                        background: urgent ? '#fee2e2' : '#fef3c7',
                        color: urgent ? '#b91c1c' : '#92400e',
                        padding: '4px 11px',
                        borderRadius: 999,
                        fontSize: 13,
                        fontWeight: 900,
                      }}
                    >
                      ⏱ {formatTimer(msLeft)}
                    </div>
                  </div>

                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, margin: '4px 0' }}>
                    {order.requirements.map((req) => {
                      const have =
                        req.itemType === 'crop'
                          ? harvest[req.id as CropId] || 0
                          : goods[req.id as GoodId] || 0;
                      const met = have >= req.qty;
                      const emoji =
                        req.itemType === 'crop'
                          ? CROP_MAP[req.id as CropId].emoji
                          : GOOD_MAP[req.id as GoodId].emoji;
                      const name =
                        req.itemType === 'crop'
                          ? CROP_MAP[req.id as CropId].plural
                          : GOOD_MAP[req.id as GoodId].name;

                      return (
                        <div
                          key={`${req.itemType}:${req.id}`}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 6,
                            padding: '5px 11px',
                            borderRadius: 12,
                            fontSize: 13,
                            fontWeight: 800,
                            background: met ? '#dcfce7' : '#f3e4c3',
                            color: met ? '#166534' : '#4a2b13',
                            border: `2px solid ${met ? '#4ade80' : '#d4bc92'}`,
                          }}
                        >
                          <span>{emoji}</span>
                          <span>{name}</span>
                          <span>
                            {have}/{req.qty} {met ? '✓' : ''}
                          </span>
                        </div>
                      );
                    })}
                  </div>

                  <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                    <button
                      className="btn-wood"
                      style={{ padding: '7px 14px', fontSize: 13 }}
                      onClick={() => onSkipOrder(order.id)}
                      title="Cancel this order (-10 🪙 fee & resets Order Streak)"
                    >
                      ↻ Skip (-10 🪙)
                    </button>
                    <button
                      className="btn-primary"
                      style={{ padding: '8px 18px', fontSize: 14 }}
                      disabled={!ready}
                      onClick={() => onDeliverOrder(order.id)}
                    >
                      🚚 Deliver (+{payoutCoins.toLocaleString()} 🪙)
                    </button>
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
