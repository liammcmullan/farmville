import React, { useEffect, useState } from 'react';
import { AboutModal } from './components/AboutModal';
import { FarmCanvas } from './components/FarmCanvas';
import { FarmerCreator } from './components/FarmerCreator';
import { MainMenu } from './components/MainMenu';
import { PvpLobbyModal } from './components/PvpLobbyModal';
import { SaveSlotsModal } from './components/SaveSlotsModal';
import { music } from './engine/music';
import { pvpClient } from './engine/pvpClient';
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
  syncAllSlotsFromServer,
} from './state/storage';
import { FarmerConfig, FarmSizeOption, GameSaveState } from './types/game';
import { PvpRoomState } from './types/pvp';

type Screen = 'menu' | 'creator-new' | 'creator-edit' | 'game' | 'pvp' | 'tutorial';
const FARMER_MAKEOVER_COST = 1500;

export const App: React.FC = () => {
  const [screen, setScreen] = useState<Screen>('menu');
  const [activeSlotId, setActiveSlot] = useState<number>(() => getActiveSlotId());
  const [pendingNewSlotId, setPendingNewSlotId] = useState<number>(() => getActiveSlotId());
  const [saveData, setSaveData] = useState<GameSaveState | null>(() =>
    loadSlotState(getActiveSlotId()),
  );
  const [autosaveEnabled, setAutosaveState] = useState<boolean>(() => getAutosaveEnabled());
  const [syncStatus, setSyncStatus] = useState<string>('Syncing…');
  const [showAbout, setShowAbout] = useState(false);
  const [showMenuSlots, setShowMenuSlots] = useState(false);
  const [showPvpLobby, setShowPvpLobby] = useState(false);
  const [showPvpFarmerEditor, setShowPvpFarmerEditor] = useState(false);
  const [tutorialSave, setTutorialSave] = useState<GameSaveState | null>(null);
  const [tutorialCompletedBanner, setTutorialCompletedBanner] = useState(false);
  const [pvpSession, setPvpSession] = useState<{
    room: PvpRoomState;
    clientId: string;
    initialSave: GameSaveState;
    farmer: FarmerConfig;
  } | null>(null);
  const [slotsVersion, setSlotsVersion] = useState(0);

  const runHomeLabSync = React.useCallback(async () => {
    setSyncStatus('Syncing…');
    const result = await syncAllSlotsFromServer();
    if (result.ok) {
      setSlotsVersion((v) => v + 1);
      setSaveData((prev) => {
        if (!prev || result.pulledSlots.includes(activeSlotId)) {
          return loadSlotState(activeSlotId) || prev;
        }
        return prev;
      });
      setSyncStatus('Synced ✓');
    } else {
      setSyncStatus('Offline (Local)');
    }
  }, [activeSlotId]);

  // Automatic Cross-Device HomeLab Sync on app boot
  useEffect(() => {
    void runHomeLabSync();
  }, [runHomeLabSync]);

  // Switch seamlessly between menu-theme.mp3 (Menu/Creator) and MorningDew.mp3 (In-Game)
  useEffect(() => {
    music.setScene(screen === 'game' || screen === 'pvp' ? 'farm' : 'menu');
  }, [screen]);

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

  const handleStartTutorial = () => {
    setTutorialCompletedBanner(false);
    // Pure in-memory sandbox farm — never saves or overwrites any save slot!
    const sandbox = createNewGameState(
      { ...DEFAULT_FARMER, name: 'Sunny', farmName: 'Tutorial Meadow' },
      24,
    );
    setTutorialSave(sandbox);
    setScreen('tutorial');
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
      const prev = latest.farmer;
      const changed =
        farmer.name !== prev.name ||
        farmer.farmName !== prev.farmName ||
        (farmer.gender || 'boy') !== (prev.gender || 'boy') ||
        farmer.skinTone !== prev.skinTone ||
        farmer.hairStyle !== prev.hairStyle ||
        farmer.hairColor !== prev.hairColor ||
        farmer.hat !== prev.hat ||
        farmer.shirtColor !== prev.shirtColor ||
        farmer.overallsColor !== prev.overallsColor;

      if (changed) {
        if (latest.coins < FARMER_MAKEOVER_COST) return;
        const updated: GameSaveState = {
          ...latest,
          coins: latest.coins - FARMER_MAKEOVER_COST,
          farmer,
          savedAt: Date.now(),
        };
        saveSlotState(activeSlotId, updated);
        setSaveData(updated);
        setSlotsVersion((v) => v + 1);
      }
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
          tutorialCompletedBanner={tutorialCompletedBanner}
          onContinue={() => {
            setTutorialCompletedBanner(false);
            handleContinue();
          }}
          onOpenPvp={() => {
            setTutorialCompletedBanner(false);
            setShowPvpLobby(true);
          }}
          onOpenSaveSlots={() => {
            void runHomeLabSync();
            setShowMenuSlots(true);
          }}
          onNewGame={() => {
            setTutorialCompletedBanner(false);
            handleStartNewInSlot();
          }}
          onStartTutorial={handleStartTutorial}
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
          editCost={FARMER_MAKEOVER_COST}
          currentCoins={saveData.coins}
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

      {screen === 'tutorial' && tutorialSave && (
        <FarmCanvas
          key={`tutorial-${tutorialSave.savedAt}`}
          activeSlotId={activeSlotId}
          initialSave={tutorialSave}
          farmerConfig={tutorialSave.farmer}
          autosaveEnabled={false}
          startTutorial={true}
          tutorialSandbox={true}
          onTutorialFinished={() => {
            setTutorialCompletedBanner(true);
            setScreen('menu');
          }}
          onToggleAutosave={handleToggleAutosave}
          onSwitchSlot={(newSlotId) => handleLoadSlot(newSlotId)}
          onSlotsMutated={() => setSlotsVersion((v) => v + 1)}
          onCustomizeFarmer={() => {}}
          onAbout={() => setShowAbout(true)}
          onMainMenu={() => setScreen('menu')}
        />
      )}

      {screen === 'pvp' && pvpSession && (
        <FarmCanvas
          key={`pvp-${pvpSession.room.code}-${pvpSession.room.startedAt}`}
          activeSlotId={activeSlotId}
          initialSave={pvpSession.initialSave}
          farmerConfig={pvpSession.farmer}
          autosaveEnabled={false}
          pvpSession={{ room: pvpSession.room, clientId: pvpSession.clientId }}
          onToggleAutosave={handleToggleAutosave}
          onSwitchSlot={(newSlotId) => {
            pvpClient.leaveRoom();
            setPvpSession(null);
            setShowPvpFarmerEditor(false);
            handleLoadSlot(newSlotId);
          }}
          onSlotsMutated={() => setSlotsVersion((v) => v + 1)}
          onCustomizeFarmer={() => setShowPvpFarmerEditor(true)}
          onAbout={() => setShowAbout(true)}
          onMainMenu={() => {
            pvpClient.leaveRoom();
            setPvpSession(null);
            setShowPvpFarmerEditor(false);
            setScreen('menu');
          }}
        />
      )}

      {screen === 'pvp' && pvpSession && showPvpFarmerEditor && (
        <div
          className="modal-backdrop"
          style={{ zIndex: 60 }}
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setShowPvpFarmerEditor(false);
          }}
        >
          <div onMouseDown={(e) => e.stopPropagation()} style={{ width: '100%', maxWidth: 820 }}>
            <FarmerCreator
              initialConfig={pvpSession.farmer}
              showSizePicker={false}
              submitLabel="Save Farmer"
              onSubmit={(updatedFarmer) => {
                setPvpSession((prev) => (prev ? { ...prev, farmer: updatedFarmer } : prev));
                pvpClient.send({
                  type: 'update_profile',
                  farmerName: updatedFarmer.name,
                  farmName: updatedFarmer.farmName,
                });
                setShowPvpFarmerEditor(false);
              }}
              onCancel={() => setShowPvpFarmerEditor(false)}
            />
          </div>
        </div>
      )}

      {showPvpLobby && (
        <PvpLobbyModal
          farmer={saveData?.farmer || DEFAULT_FARMER}
          onMatchStarted={(room, clientId) => {
            const me = room.players.find((p) => p.id === clientId);
            const baseFarmer = {
              ...(saveData?.farmer || DEFAULT_FARMER),
              name: me?.name || saveData?.farmer.name || DEFAULT_FARMER.name,
              farmName: me?.farmName || saveData?.farmer.farmName || DEFAULT_FARMER.farmName,
            };
            const pvpStartSave = createNewGameState(baseFarmer, 24);
            pvpStartSave.coins = 100;
            pvpStartSave.marketBulletin = room.marketBulletin;
            setPvpSession({ room, clientId, initialSave: pvpStartSave, farmer: baseFarmer });
            setShowPvpLobby(false);
            setScreen('pvp');
          }}
          onClose={() => setShowPvpLobby(false)}
        />
      )}

      {showMenuSlots && (
        <SaveSlotsModal
          mode="menu"
          slots={slots}
          activeSlotId={activeSlotId}
          autosaveEnabled={autosaveEnabled}
          syncStatus={syncStatus}
          onSyncNow={() => void runHomeLabSync()}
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
