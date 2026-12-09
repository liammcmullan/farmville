import React, { useEffect, useState } from 'react';
import { AboutModal } from './components/AboutModal';
import { FarmCanvas } from './components/FarmCanvas';
import { FarmerCreator } from './components/FarmerCreator';
import { MainMenu } from './components/MainMenu';
import { SaveSlotsModal } from './components/SaveSlotsModal';
import { music } from './engine/music';
import {
  createNewGameState,
  DEFAULT_FARMER,
  deleteSlotState,
  getActiveSlotId,
  getAutosaveEnabled,
  listSaveSlots,
  loadSlotState,
  saveSlotState,
  setActiveSlotId,
  setAutosaveEnabled,
} from './state/storage';
import { FarmerConfig, FarmSizeOption, GameSaveState } from './types/game';

type Screen = 'menu' | 'creator-new' | 'creator-edit' | 'game';

export const App: React.FC = () => {
  const [screen, setScreen] = useState<Screen>('menu');
  const [activeSlotId, setActiveSlot] = useState<number>(() => getActiveSlotId());
  const [pendingNewSlotId, setPendingNewSlotId] = useState<number>(() => getActiveSlotId());
  const [saveData, setSaveData] = useState<GameSaveState | null>(() =>
    loadSlotState(getActiveSlotId()),
  );
  const [autosaveEnabled, setAutosaveState] = useState<boolean>(() => getAutosaveEnabled());
  const [showAbout, setShowAbout] = useState(false);
  const [showMenuSlots, setShowMenuSlots] = useState(false);
  const [slotsVersion, setSlotsVersion] = useState(0);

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

  const slots = React.useMemo(() => {
    void slotsVersion;
    return listSaveSlots();
  }, [slotsVersion]);

  const handleToggleAutosave = () => {
    setAutosaveState((prev) => {
      const next = !prev;
      setAutosaveEnabled(next);
      return next;
    });
  };

  const handleContinue = () => {
    const loaded = loadSlotState(activeSlotId);
    if (loaded) {
      setSaveData(loaded);
      setScreen('game');
    } else {
      const firstOccupied = slots.find((s) => s !== null);
      if (firstOccupied) {
        const fallback = loadSlotState(firstOccupied.slotId);
        if (fallback) {
          setActiveSlot(firstOccupied.slotId);
          setActiveSlotId(firstOccupied.slotId);
          setSaveData(fallback);
          setScreen('game');
          return;
        }
      }
      setScreen('creator-new');
    }
  };

  const handleLoadSlot = (slotId: number) => {
    const loaded = loadSlotState(slotId);
    if (!loaded) return;
    setActiveSlot(slotId);
    setActiveSlotId(slotId);
    setSaveData(loaded);
    setShowMenuSlots(false);
    setScreen('game');
  };

  const handleDeleteSlot = (slotId: number) => {
    deleteSlotState(slotId);
    setSlotsVersion((v) => v + 1);
    if (slotId === activeSlotId) {
      setSaveData(null);
    }
  };

  const handleStartNewInSlot = (slotId?: number) => {
    const targetSlot =
      slotId ??
      (() => {
        const emptyIdx = slots.findIndex((s) => s === null);
        return emptyIdx >= 0 ? emptyIdx + 1 : activeSlotId;
      })();
    setPendingNewSlotId(targetSlot);
    setShowMenuSlots(false);
    setScreen('creator-new');
  };

  const handleCreateNewFarmer = (farmer: FarmerConfig, worldSize: FarmSizeOption) => {
    const fresh = createNewGameState(farmer, worldSize);
    saveSlotState(pendingNewSlotId, fresh);
    setActiveSlot(pendingNewSlotId);
    setActiveSlotId(pendingNewSlotId);
    setSaveData(fresh);
    setSlotsVersion((v) => v + 1);
    setScreen('game');
  };

  const handleUpdateFarmer = (farmer: FarmerConfig) => {
    const latest = loadSlotState(activeSlotId) || saveData;
    if (latest) {
      const updated: GameSaveState = { ...latest, farmer };
      saveSlotState(activeSlotId, updated);
      setSaveData(updated);
      setSlotsVersion((v) => v + 1);
    }
    setScreen('game');
  };

  const activeSlotSummary = slots[activeSlotId - 1] || slots.find((s) => s !== null) || null;

  return (
    <>
      {screen === 'menu' && (
        <MainMenu
          hasSave={Boolean(activeSlotSummary)}
          savedFarmName={activeSlotSummary?.farmName}
          activeSlotId={activeSlotSummary?.slotId || activeSlotId}
          onContinue={handleContinue}
          onOpenSaveSlots={() => {
            setSlotsVersion((v) => v + 1);
            setShowMenuSlots(true);
          }}
          onNewGame={() => handleStartNewInSlot()}
          onAbout={() => setShowAbout(true)}
        />
      )}

      {screen === 'creator-new' && (
        <FarmerCreator
          initialConfig={DEFAULT_FARMER}
          initialWorldSize={24}
          showSizePicker={true}
          submitLabel={`Start Farming (Slot ${pendingNewSlotId})`}
          onSubmit={handleCreateNewFarmer}
          onCancel={() => setScreen('menu')}
        />
      )}

      {screen === 'creator-edit' && saveData && (
        <FarmerCreator
          initialConfig={saveData.farmer}
          showSizePicker={false}
          submitLabel="Save Farmer"
          onSubmit={handleUpdateFarmer}
          onCancel={() => setScreen('game')}
        />
      )}

      {screen === 'game' && saveData && (
        <FarmCanvas
          key={`${activeSlotId}-${saveData.savedAt}`}
          activeSlotId={activeSlotId}
          initialSave={saveData}
          farmerConfig={saveData.farmer}
          autosaveEnabled={autosaveEnabled}
          onToggleAutosave={handleToggleAutosave}
          onSwitchSlot={(newSlotId) => {
            setSlotsVersion((v) => v + 1);
            handleLoadSlot(newSlotId);
          }}
          onSlotsMutated={() => setSlotsVersion((v) => v + 1)}
          onCustomizeFarmer={() => {
            const latest = loadSlotState(activeSlotId);
            if (latest) setSaveData(latest);
            setScreen('creator-edit');
          }}
          onAbout={() => setShowAbout(true)}
          onMainMenu={() => {
            setSlotsVersion((v) => v + 1);
            const latest = loadSlotState(activeSlotId);
            if (latest) setSaveData(latest);
            setScreen('menu');
          }}
        />
      )}

      {showMenuSlots && (
        <SaveSlotsModal
          mode="menu"
          slots={slots}
          activeSlotId={activeSlotId}
          autosaveEnabled={autosaveEnabled}
          onToggleAutosave={handleToggleAutosave}
          onLoadSlot={handleLoadSlot}
          onNewInSlot={(slotId) => handleStartNewInSlot(slotId)}
          onDeleteSlot={handleDeleteSlot}
          onClose={() => setShowMenuSlots(false)}
        />
      )}

      {showAbout && <AboutModal onClose={() => setShowAbout(false)} />}
    </>
  );
};

export default App;
