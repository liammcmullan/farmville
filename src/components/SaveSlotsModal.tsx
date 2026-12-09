import React, { useState } from 'react';
import { getLevelFromXp } from '../data/crops';
import { SaveSlotSummary } from '../types/game';

interface SaveSlotsModalProps {
  mode: 'menu' | 'ingame';
  slots: Array<SaveSlotSummary | null>;
  activeSlotId: number;
  autosaveEnabled: boolean;
  syncStatus?: string;
  onSyncNow?: () => void;
  onToggleAutosave: () => void;
  onLoadSlot: (slotId: number) => void;
  onSaveToSlot?: (slotId: number) => void;
  onNewInSlot?: (slotId: number) => void;
  onDeleteSlot: (slotId: number) => void;
  onClose: () => void;
}

function formatSavedTime(ts: number): string {
  try {
    return new Date(ts).toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return 'Recently';
  }
}

export const SaveSlotsModal: React.FC<SaveSlotsModalProps> = ({
  mode,
  slots,
  activeSlotId,
  autosaveEnabled,
  syncStatus,
  onSyncNow,
  onToggleAutosave,
  onLoadSlot,
  onSaveToSlot,
  onNewInSlot,
  onDeleteSlot,
  onClose,
}) => {
  const [confirmDeleteSlot, setConfirmDeleteSlot] = useState<number | null>(null);

  return (
    <div
      className="modal-backdrop"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-card" style={{ maxWidth: 660 }} onMouseDown={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <h2 style={{ margin: 0, fontSize: 22 }}>💾 Save Game Slots</h2>
            {mode === 'ingame' && (
              <span
                style={{
                  background: 'rgba(0,0,0,0.28)',
                  color: '#fde047',
                  padding: '3px 10px',
                  borderRadius: 999,
                  fontSize: 12,
                  fontWeight: 800,
                }}
              >
                Active: Slot {activeSlotId}
              </span>
            )}
          </div>
          <button className="btn-wood" style={{ padding: '4px 12px' }} onClick={onClose}>
            ✕
          </button>
        </div>

        <div className="modal-body">
          {/* HomeLab Cross-Device Sync Bar */}
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              background: '#f0f9ff',
              border: '2px solid #38bdf8',
              borderRadius: 14,
              padding: '10px 14px',
              marginBottom: 10,
              gap: 10,
              flexWrap: 'wrap',
            }}
          >
            <div>
              <div style={{ fontWeight: 800, fontSize: 14, color: '#0369a1' }}>
                ☁️ DevBox 3 Cross-Device Sync {syncStatus ? `· ${syncStatus}` : ''}
              </div>
              <div style={{ fontSize: 12, color: '#0c4a6e', fontWeight: 700 }}>
                Saves automatically sync across Mac, iPad, and phone via your HomeLab server.
              </div>
            </div>
            {onSyncNow && (
              <button
                className="btn-wood"
                style={{
                  padding: '6px 14px',
                  fontSize: 12,
                  background: '#0284c7',
                  borderColor: '#075985',
                }}
                onClick={onSyncNow}
              >
                🔄 Sync Now
              </button>
            )}
          </div>

          {/* Autosave Toggle Bar */}
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              background: '#fffdf7',
              border: '2px solid #dcc7a1',
              borderRadius: 14,
              padding: '10px 14px',
              marginBottom: 14,
              gap: 10,
              flexWrap: 'wrap',
            }}
          >
            <div>
              <div style={{ fontWeight: 800, fontSize: 14 }}>
                🔄 Automatic Save ({autosaveEnabled ? 'ON' : 'OFF'})
              </div>
              <div style={{ fontSize: 12, color: 'var(--muted)', fontWeight: 700 }}>
                Automatically saves your active slot every 15 seconds and after major farm actions.
              </div>
            </div>
            <button
              className={autosaveEnabled ? 'btn-primary' : 'btn-wood'}
              style={{ padding: '7px 16px', fontSize: 13 }}
              onClick={onToggleAutosave}
            >
              {autosaveEnabled ? '✓ Autosave ON' : 'Autosave OFF'}
            </button>
          </div>

          {/* 4 Save Slots */}
          <div style={{ display: 'grid', gap: 10 }}>
            {slots.map((slot, idx) => {
              const slotNum = idx + 1;
              const isCurrent = mode === 'ingame' && slotNum === activeSlotId;
              const level = slot ? getLevelFromXp(slot.xp).level : 0;

              return (
                <div
                  key={slotNum}
                  className="crop-card"
                  style={{
                    borderColor: isCurrent ? '#16a34a' : '#dcc7a1',
                    background: isCurrent ? '#f0fdf4' : '#fffdf7',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: 10,
                    }}
                  >
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span
                          className="cat-tag"
                          style={{
                            background: isCurrent ? '#dcfce7' : '#f3e4c3',
                            color: isCurrent ? '#166534' : '#6b4e35',
                          }}
                        >
                          Slot {slotNum} {isCurrent ? '· Active' : ''}
                        </span>
                        <strong style={{ fontSize: 16 }}>
                          {slot ? slot.farmName : 'Empty Save Slot'}
                        </strong>
                      </div>
                      {slot ? (
                        <div
                          style={{
                            fontSize: 12,
                            color: 'var(--muted)',
                            fontWeight: 700,
                            marginTop: 4,
                          }}
                        >
                          👨‍🌾 {slot.farmerName} · Lvl {level} · 🪙 {slot.coins.toLocaleString()} · 🗺️{' '}
                          {slot.worldSize}×{slot.worldSize} · Saved {formatSavedTime(slot.savedAt)}
                        </div>
                      ) : (
                        <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 4 }}>
                          Available for a new homestead or Save As copy.
                        </div>
                      )}
                    </div>

                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                      {mode === 'ingame' && onSaveToSlot && (
                        <button
                          className="btn-gold"
                          style={{ padding: '6px 12px', fontSize: 12 }}
                          onClick={() => onSaveToSlot(slotNum)}
                        >
                          💾 {slot ? 'Overwrite' : 'Save Here'}
                        </button>
                      )}
                      {slot && (
                        <button
                          className="btn-primary"
                          style={{ padding: '6px 14px', fontSize: 12 }}
                          onClick={() => onLoadSlot(slotNum)}
                        >
                          ▶ Load
                        </button>
                      )}
                      {!slot && mode === 'menu' && onNewInSlot && (
                        <button
                          className="btn-primary"
                          style={{ padding: '6px 14px', fontSize: 12 }}
                          onClick={() => onNewInSlot(slotNum)}
                        >
                          🌱 New Farm
                        </button>
                      )}
                      {slot && (
                        <button
                          className="btn-wood"
                          style={{
                            padding: '6px 10px',
                            fontSize: 12,
                            background: '#991b1b',
                            borderColor: '#7f1d1d',
                          }}
                          onClick={() => setConfirmDeleteSlot(slotNum)}
                          title={`Delete Slot ${slotNum}`}
                        >
                          🗑️ Delete
                        </button>
                      )}
                    </div>
                  </div>

                  {slot && confirmDeleteSlot === slotNum && (
                    <div
                      style={{
                        marginTop: 8,
                        background: '#fef2f2',
                        border: '2px solid #dc2626',
                        borderRadius: 12,
                        padding: '10px 12px',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 8,
                      }}
                    >
                      <div style={{ fontSize: 13, fontWeight: 900, color: '#991b1b' }}>
                        ⚠️ Permanently delete Slot {slotNum} (“{slot.farmName}”)?
                      </div>
                      <div style={{ fontSize: 12, fontWeight: 700, color: '#7f1d1d' }}>
                        Warning: Deleting a saved game is <strong>permanent and irreversible</strong>.
                        This farm will be erased from both this browser and DevBox 3 HomeLab Sync.
                      </div>
                      <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                        <button
                          className="btn-wood"
                          style={{ padding: '6px 14px', fontSize: 12 }}
                          onClick={() => setConfirmDeleteSlot(null)}
                        >
                          Cancel
                        </button>
                        <button
                          className="btn-wood"
                          style={{
                            padding: '6px 14px',
                            fontSize: 12,
                            background: '#dc2626',
                            borderColor: '#7f1d1d',
                            color: '#ffffff',
                          }}
                          onClick={() => {
                            onDeleteSlot(slotNum);
                            setConfirmDeleteSlot(null);
                          }}
                        >
                          🗑️ Yes, Permanently Delete
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
