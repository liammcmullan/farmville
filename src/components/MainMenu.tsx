import React from 'react';

interface MainMenuProps {
  hasSave: boolean;
  savedFarmName?: string;
  activeSlotId: number;
  onContinue: () => void;
  onOpenSaveSlots: () => void;
  onNewGame: () => void;
  onAbout: () => void;
}

export const MainMenu: React.FC<MainMenuProps> = ({
  hasSave,
  savedFarmName,
  activeSlotId,
  onContinue,
  onOpenSaveSlots,
  onNewGame,
  onAbout,
}) => {
  return (
    <div className="menu-screen">
      <div className="menu-card">
        <div className="menu-badge">🌾 Isometric Country Farming</div>
        <h1 className="menu-title">Sunny Acres</h1>
        <p className="menu-subtitle">
          Plant, grow, harvest &amp; trade vegetables and fruits across your sprawling homestead!
        </p>

        <div style={{ fontSize: 34, marginBottom: 20, letterSpacing: 6 }}>
          👨‍🌾 🥕 🍅 🌽 🍓 🎃 🍉
        </div>

        <div className="menu-actions">
          {hasSave && (
            <button className="btn-primary" onClick={onContinue}>
              🚜 Continue Slot {activeSlotId}
              {savedFarmName ? ` — “${savedFarmName}”` : ''}
            </button>
          )}
          <button className={hasSave ? 'btn-gold' : 'btn-primary'} onClick={onNewGame}>
            🌱 {hasSave ? 'Start New Farm' : 'Create Your Farmer & Play'}
          </button>
          <button className="btn-wood" onClick={onOpenSaveSlots}>
            💾 Save Slots &amp; Autosave
          </button>
          <button className="btn-wood" onClick={onAbout}>
            ℹ️ About
          </button>
        </div>

        <div className="menu-footer">
          <span>
            v{__APP_VERSION__} · {__BUILD_DATE__}
          </span>
          <strong>A Liam&apos;s HomeLab App</strong>
        </div>
      </div>
    </div>
  );
};
