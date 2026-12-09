import React, { useEffect, useState } from 'react';
import { AboutModal } from './components/AboutModal';
import { FarmCanvas } from './components/FarmCanvas';
import { FarmerCreator } from './components/FarmerCreator';
import { MainMenu } from './components/MainMenu';
import { music } from './engine/music';
import {
  createNewGameState,
  DEFAULT_FARMER,
  hasSavedGame,
  loadGameState,
  saveGameState,
} from './state/storage';
import { FarmerConfig, GameSaveState } from './types/game';

type Screen = 'menu' | 'creator-new' | 'creator-edit' | 'game';

export const App: React.FC = () => {
  const [screen, setScreen] = useState<Screen>('menu');
  const [saveData, setSaveData] = useState<GameSaveState | null>(() => loadGameState());
  const [showAbout, setShowAbout] = useState(false);

  // Unlock background music smoothly on the first user click or keypress
  useEffect(() => {
    const unlock = () => music.unlockAndPlay();
    window.addEventListener('pointerdown', unlock, { passive: true });
    window.addEventListener('keydown', unlock, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, []);

  const handleContinue = () => {
    const loaded = loadGameState();
    if (loaded) {
      setSaveData(loaded);
      setScreen('game');
    } else {
      setScreen('creator-new');
    }
  };

  const handleCreateNewFarmer = (farmer: FarmerConfig) => {
    const fresh = createNewGameState(farmer);
    saveGameState(fresh);
    setSaveData(fresh);
    setScreen('game');
  };

  const handleUpdateFarmer = (farmer: FarmerConfig) => {
    const latest = loadGameState() || saveData;
    if (latest) {
      const updated: GameSaveState = { ...latest, farmer };
      saveGameState(updated);
      setSaveData(updated);
    }
    setScreen('game');
  };

  return (
    <>
      {screen === 'menu' && (
        <MainMenu
          hasSave={hasSavedGame()}
          savedFarmName={saveData?.farmer.farmName}
          onContinue={handleContinue}
          onNewGame={() => setScreen('creator-new')}
          onAbout={() => setShowAbout(true)}
        />
      )}

      {screen === 'creator-new' && (
        <FarmerCreator
          initialConfig={DEFAULT_FARMER}
          submitLabel="Start Farming!"
          onSubmit={handleCreateNewFarmer}
          onCancel={() => setScreen('menu')}
        />
      )}

      {screen === 'creator-edit' && saveData && (
        <FarmerCreator
          initialConfig={saveData.farmer}
          submitLabel="Save Farmer"
          onSubmit={handleUpdateFarmer}
          onCancel={() => setScreen('game')}
        />
      )}

      {screen === 'game' && saveData && (
        <FarmCanvas
          key={saveData.savedAt}
          initialSave={saveData}
          farmerConfig={saveData.farmer}
          onCustomizeFarmer={() => {
            const latest = loadGameState();
            if (latest) setSaveData(latest);
            setScreen('creator-edit');
          }}
          onAbout={() => setShowAbout(true)}
          onMainMenu={() => {
            const latest = loadGameState();
            if (latest) setSaveData(latest);
            setScreen('menu');
          }}
        />
      )}

      {showAbout && <AboutModal onClose={() => setShowAbout(false)} />}
    </>
  );
};

export default App;
