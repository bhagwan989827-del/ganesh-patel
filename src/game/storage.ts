import { ALL_CARS } from './carsData';
import { CarUpgrades, GameSettings, SaveData } from './types';

const STORAGE_KEY = 'rj_car_racing_3d_save_v1';

export const DEFAULT_UPGRADES: CarUpgrades = {
  engine: 1,
  tires: 1,
  nitro: 1,
  brakes: 1,
};

export const DEFAULT_SETTINGS: GameSettings = {
  soundEnabled: true,
  graphicsQuality: 'high',
  cameraMode: 'chase',
  steeringSensitivity: 1.0,
  steeringAssist: true,
};

export function createInitialSaveData(): SaveData {
  return {
    coins: 1500,
    totalScore: 0,
    selectedCarId: ALL_CARS[0].id,
    ownedCarIds: [ALL_CARS[0].id],
    upgrades: {
      [ALL_CARS[0].id]: { ...DEFAULT_UPGRADES },
    },
    highestUnlockedLevel: 1,
    levelProgress: {},
    settings: { ...DEFAULT_SETTINGS },
  };
}

export function loadSaveData(): SaveData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialSaveData();
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    const base = createInitialSaveData();
    return {
      coins: typeof parsed.coins === 'number' ? parsed.coins : base.coins,
      totalScore: typeof parsed.totalScore === 'number' ? parsed.totalScore : base.totalScore,
      selectedCarId: parsed.selectedCarId || base.selectedCarId,
      ownedCarIds: Array.isArray(parsed.ownedCarIds) && parsed.ownedCarIds.length > 0
        ? parsed.ownedCarIds
        : base.ownedCarIds,
      upgrades: parsed.upgrades ?? base.upgrades,
      highestUnlockedLevel:
        typeof parsed.highestUnlockedLevel === 'number'
          ? Math.max(1, Math.min(60, parsed.highestUnlockedLevel))
          : 1,
      levelProgress: parsed.levelProgress ?? {},
      settings: {
        ...DEFAULT_SETTINGS,
        ...(parsed.settings ?? {}),
      },
    };
  } catch {
    return createInitialSaveData();
  }
}

export function persistSaveData(data: SaveData): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function clearSaveData(): SaveData {
  const fresh = createInitialSaveData();
  persistSaveData(fresh);
  return fresh;
}
