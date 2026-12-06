/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useMemo, useState } from 'react';
import { App as CapApp } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { StatusBar } from '@capacitor/status-bar';
import {
  Car,
  Coins,
  MapPin,
  Play,
  Power,
  Settings,
  Star,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { GarageModal } from './components/GarageModal';
import { LevelSelectModal } from './components/LevelSelectModal';
import { RaceView } from './components/RaceView';
import { SettingsModal } from './components/SettingsModal';
import { ShowroomCanvas3D } from './components/ShowroomCanvas3D';
import { CATEGORY_LABELS, getCarById, getEffectiveCarStats } from './game/carsData';
import { getLevelById } from './game/levelsData';
import { soundEngine } from './game/soundEngine';
import {
  clearSaveData,
  DEFAULT_UPGRADES,
  loadSaveData,
  persistSaveData,
} from './game/storage';
import {
  CameraMode,
  CarSpec,
  CarUpgrades,
  GameSettings,
  LevelSpec,
  RaceResult,
  SaveData,
} from './game/types';

type ScreenView = 'menu' | 'race' | 'garage' | 'levels' | 'exited';

export default function App() {
  const [saveData, setSaveData] = useState<SaveData>(() => loadSaveData());
  const [screen, setScreen] = useState<ScreenView>('menu');
  const [showSettings, setShowSettings] = useState(false);
  const [selectedLevelId, setSelectedLevelId] = useState<number>(() =>
    loadSaveData().highestUnlockedLevel,
  );

  // Sync audio state & save persistence
  useEffect(() => {
    soundEngine.setEnabled(saveData.settings.soundEnabled);
    persistSaveData(saveData);
  }, [saveData]);

  // Native Android StatusBar & Hardware Back Button Integration
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    StatusBar.hide().catch(() => {});

    const listenerPromise = CapApp.addListener('backButton', () => {
      if (showSettings) {
        setShowSettings(false);
        return;
      }
      if (screen === 'garage' || screen === 'levels' || screen === 'race') {
        setScreen('menu');
        return;
      }
      CapApp.exitApp();
    });

    return () => {
      listenerPromise.then((handle) => handle.remove()).catch(() => {});
    };
  }, [screen, showSettings]);

  const activeCar = useMemo(
    () => getCarById(saveData.selectedCarId),
    [saveData.selectedCarId],
  );
  const activeUpgrades = saveData.upgrades[activeCar.id] ?? DEFAULT_UPGRADES;
  const activeStats = useMemo(
    () => getEffectiveCarStats(activeCar, activeUpgrades),
    [activeCar, activeUpgrades],
  );
  const activeLevel = useMemo(
    () => getLevelById(selectedLevelId),
    [selectedLevelId],
  );

  const totalStars = useMemo(
    () =>
      Object.values(saveData.levelProgress).reduce((sum, p) => sum + p.stars, 0),
    [saveData.levelProgress],
  );

  const toggleSound = () => {
    setSaveData((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        soundEnabled: !prev.settings.soundEnabled,
      },
    }));
  };

  const updateSettings = (next: GameSettings) => {
    setSaveData((prev) => ({
      ...prev,
      settings: next,
    }));
  };

  const handleChangeCamera = (mode: CameraMode) => {
    setSaveData((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        cameraMode: mode,
      },
    }));
  };

  const handleSelectCar = (carId: string) => {
    setSaveData((prev) => ({
      ...prev,
      selectedCarId: carId,
    }));
  };

  const handleBuyCar = (car: CarSpec) => {
    setSaveData((prev) => {
      if (prev.ownedCarIds.includes(car.id) || prev.coins < car.price) {
        return prev;
      }
      return {
        ...prev,
        coins: prev.coins - car.price,
        ownedCarIds: [...prev.ownedCarIds, car.id],
        selectedCarId: car.id,
        upgrades: {
          ...prev.upgrades,
          [car.id]: prev.upgrades[car.id] ?? { ...DEFAULT_UPGRADES },
        },
      };
    });
  };

  const handleUpgradeCar = (
    carId: string,
    stat: keyof CarUpgrades,
    cost: number,
  ) => {
    setSaveData((prev) => {
      const current = prev.upgrades[carId] ?? { ...DEFAULT_UPGRADES };
      if (current[stat] >= 5 || prev.coins < cost) return prev;
      return {
        ...prev,
        coins: prev.coins - cost,
        upgrades: {
          ...prev.upgrades,
          [carId]: {
            ...current,
            [stat]: current[stat] + 1,
          },
        },
      };
    });
  };

  const handleCompleteRace = (result: RaceResult) => {
    setSaveData((prev) => {
      const existing = prev.levelProgress[result.levelId];
      const nextStars = Math.max(existing?.stars ?? 0, result.stars);
      const nextBestScore = Math.max(existing?.bestScore ?? 0, result.score);
      const nextBestTime =
        result.victory && existing?.bestTime != null
          ? Math.min(existing.bestTime, result.elapsedTime)
          : result.victory
            ? result.elapsedTime
            : existing?.bestTime ?? null;

      const nextUnlocked = result.victory
        ? Math.min(60, Math.max(prev.highestUnlockedLevel, result.levelId + 1))
        : prev.highestUnlockedLevel;

      return {
        ...prev,
        coins: prev.coins + result.coinsEarned,
        totalScore: prev.totalScore + result.score,
        highestUnlockedLevel: nextUnlocked,
        levelProgress: {
          ...prev.levelProgress,
          [result.levelId]: {
            completed: Boolean(existing?.completed || result.victory),
            stars: nextStars,
            bestScore: nextBestScore,
            bestTime: nextBestTime,
          },
        },
      };
    });
  };

  const handleStartLevel = (lvl: LevelSpec) => {
    setSelectedLevelId(lvl.id);
    setScreen('race');
  };

  const handleNextLevel = () => {
    const nextId = Math.min(60, selectedLevelId + 1);
    setSelectedLevelId(nextId);
  };

  const handleResetProgress = () => {
    const fresh = clearSaveData();
    setSaveData(fresh);
    setSelectedLevelId(1);
  };

  if (screen === 'race') {
    return (
      <RaceView
        car={activeCar}
        upgrades={activeUpgrades}
        level={activeLevel}
        settings={saveData.settings}
        onToggleSound={toggleSound}
        onChangeCamera={handleChangeCamera}
        onCompleteRace={handleCompleteRace}
        onNextLevel={handleNextLevel}
        onOpenGarage={() => setScreen('garage')}
        onExitToMenu={() => setScreen('menu')}
      />
    );
  }

  if (screen === 'exited') {
    return (
      <div className="fixed inset-0 flex flex-col items-center justify-center bg-[#0B0D12] text-slate-100 p-6 text-center">
        <h1 className="font-display text-3xl md:text-4xl font-bold tracking-wide text-white">
          RJ CAR RACING 3D
        </h1>
        <p className="mt-2 text-sm text-slate-400">
          Progress saved locally. Ready whenever you want to hit the highway again.
        </p>
        <button
          onClick={() => setScreen('menu')}
          className="mt-6 flex items-center gap-2 px-6 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-display font-bold text-sm tracking-wide cursor-pointer"
        >
          <Play className="w-4 h-4 fill-current" />
          RETURN TO GAME
        </button>
      </div>
    );
  }

  return (
    <div className="relative w-full h-full bg-[#0B0D12] text-slate-100 overflow-hidden">
      {/* Live 3D Showroom Backdrop of Player's Selected Car */}
      {screen === 'menu' && (
        <div className="absolute inset-0 z-0">
          <ShowroomCanvas3D car={activeCar} interactive={true} offsetX={1.25} />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#0B0D12]/90 via-[#0B0D12]/35 to-transparent" />
        </div>
      )}

      {/* Main Menu Foreground */}
      {screen === 'menu' && (
        <div className="relative z-10 h-full flex flex-col justify-between p-5 sm:p-8 pointer-events-none">
          {/* Top Bar */}
          <div className="flex items-center justify-between gap-4 pointer-events-auto">
            <div>
              <h1 className="font-display text-2xl sm:text-4xl font-bold tracking-wider text-white">
                RJ CAR RACING 3D
              </h1>
              <p className="text-xs sm:text-sm text-slate-400">
                60 Cars · 60 Career Levels · 5 Dynamic Environments
              </p>
            </div>

            <div className="flex items-center gap-4 bg-[#11141D]/90 border border-white/10 rounded-xl px-4 py-2 text-sm font-mono-num">
              <div className="flex items-center gap-1.5 text-amber-400 font-bold">
                <Coins className="w-4 h-4" />
                <span>{saveData.coins.toLocaleString()}</span>
              </div>
              <div className="w-px h-4 bg-white/15" />
              <div className="flex items-center gap-1.5 text-cyan-400 font-bold">
                <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                <span>{totalStars}/180</span>
              </div>
            </div>
          </div>

          {/* Left-Aligned Menu Stack */}
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <nav className="pointer-events-auto w-full max-w-xs space-y-2.5">
              <button
                onClick={() => setScreen('race')}
                className="w-full flex items-center justify-between px-5 py-3.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-display font-bold text-base tracking-wider transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-3">
                  <Play className="w-5 h-5 fill-current" />
                  PLAY
                </span>
                <span className="font-mono-num text-xs bg-black/15 px-2 py-0.5 rounded">
                  LVL {activeLevel.id}
                </span>
              </button>

              <button
                onClick={() => setScreen('garage')}
                className="w-full flex items-center justify-between px-5 py-3 rounded-xl bg-[#131722]/90 hover:bg-[#1B2130] border border-white/15 text-white font-display font-bold text-sm tracking-wider transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-3">
                  <Car className="w-5 h-5 text-cyan-400" />
                  GARAGE
                </span>
                <span className="font-mono-num text-xs text-slate-400">
                  {saveData.ownedCarIds.length}/60
                </span>
              </button>

              <button
                onClick={() => setScreen('levels')}
                className="w-full flex items-center justify-between px-5 py-3 rounded-xl bg-[#131722]/90 hover:bg-[#1B2130] border border-white/15 text-white font-display font-bold text-sm tracking-wider transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-3">
                  <MapPin className="w-5 h-5 text-amber-400" />
                  LEVEL SELECT
                </span>
                <span className="font-mono-num text-xs text-slate-400">
                  {saveData.highestUnlockedLevel}/60
                </span>
              </button>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  onClick={() => setShowSettings(true)}
                  className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-[#131722]/90 hover:bg-[#1B2130] border border-white/15 text-white font-display font-bold text-xs tracking-wider transition-colors cursor-pointer"
                >
                  <Settings className="w-4 h-4 text-slate-300" />
                  SETTINGS
                </button>

                <button
                  onClick={toggleSound}
                  className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-[#131722]/90 hover:bg-[#1B2130] border border-white/15 text-white font-display font-bold text-xs tracking-wider transition-colors cursor-pointer"
                >
                  {saveData.settings.soundEnabled ? (
                    <>
                      <Volume2 className="w-4 h-4 text-emerald-400" />
                      SOUND ON
                    </>
                  ) : (
                    <>
                      <VolumeX className="w-4 h-4 text-red-400" />
                      SOUND OFF
                    </>
                  )}
                </button>
              </div>

              <button
                onClick={() => {
                  if (Capacitor.isNativePlatform()) {
                    CapApp.exitApp();
                  } else {
                    setScreen('exited');
                  }
                }}
                className="w-full flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-white/5 hover:bg-red-500/20 border border-white/10 text-slate-300 hover:text-red-300 font-display font-bold text-xs tracking-wider transition-colors cursor-pointer"
              >
                <Power className="w-4 h-4" />
                EXIT
              </button>
            </nav>

            {/* Active Vehicle & Next Level Summary */}
            <div className="pointer-events-auto hidden sm:block bg-[#11141D]/90 border border-white/15 rounded-2xl p-4 max-w-xs">
              <div className="text-[11px] text-amber-400 font-semibold tracking-wide">
                ACTIVE VEHICLE · {CATEGORY_LABELS[activeCar.category]}
              </div>
              <div className="font-display text-lg font-bold text-white">
                {activeCar.name}
              </div>
              <div className="mt-2 flex items-center gap-4 text-xs text-slate-300 font-mono-num">
                <span>{activeStats.topSpeed} KM/H</span>
                <span>·</span>
                <span>ACC {activeStats.acceleration}</span>
                <span>·</span>
                <span>NOS {activeStats.nitroPower}</span>
              </div>
              <div className="mt-3 pt-2.5 border-t border-white/10 text-xs text-slate-400">
                Next: <strong className="text-slate-200">Lvl {activeLevel.id} — {activeLevel.name}</strong>
              </div>
            </div>
          </div>
        </div>
      )}

      {screen === 'garage' && (
        <GarageModal
          saveData={saveData}
          onSelectCar={handleSelectCar}
          onBuyCar={handleBuyCar}
          onUpgradeCar={handleUpgradeCar}
          onClose={() => setScreen('menu')}
          onPlayNow={() => setScreen('race')}
        />
      )}

      {screen === 'levels' && (
        <LevelSelectModal
          saveData={saveData}
          selectedLevelId={selectedLevelId}
          onStartLevel={handleStartLevel}
          onClose={() => setScreen('menu')}
        />
      )}

      {showSettings && (
        <SettingsModal
          settings={saveData.settings}
          onUpdateSettings={updateSettings}
          onResetProgress={handleResetProgress}
          onClose={() => setShowSettings(false)}
        />
      )}
    </div>
  );
}
