export type CarCategory =
  | 'sports'
  | 'supercar'
  | 'suv'
  | 'police'
  | 'racing'
  | 'luxury';

export type EnvironmentType =
  | 'highway'
  | 'mountains'
  | 'village'
  | 'city'
  | 'desert';

export type TimeOfDay = 'day' | 'night';

export type ChallengeType = 'distance' | 'time_trial' | 'overtake' | 'endurance';

export type GraphicsQuality = 'high' | 'medium' | 'low';

export type CameraMode = 'chase' | 'far' | 'hood';

export interface CarSpec {
  id: string;
  index: number;
  name: string;
  category: CarCategory;
  primaryColor: string;
  secondaryColor: string;
  caliperColor: string;
  rimStyle: 'silver' | 'black' | 'gold' | 'chrome';
  livery: 'solid' | 'stripe' | 'two-tone' | 'police' | 'racing-number';
  racingNumber?: string;
  topSpeed: number; // km/h
  acceleration: number; // 1 - 100
  handling: number; // 1 - 100
  braking: number; // 1 - 100
  nitroPower: number; // 1 - 100
  price: number;
  unlockLevel: number;
}

export interface CarUpgrades {
  engine: number; // 1 - 5
  tires: number; // 1 - 5
  nitro: number; // 1 - 5
  brakes: number; // 1 - 5
}

export interface LevelSpec {
  id: number;
  name: string;
  environment: EnvironmentType;
  timeOfDay: TimeOfDay;
  challengeType: ChallengeType;
  description: string;
  targetDistance: number; // meters
  timeLimit: number; // seconds
  overtakeTarget: number;
  lanes: 3 | 4;
  trafficDensity: number; // 0.25 - 0.92
  trafficSpeedMin: number; // km/h
  trafficSpeedMax: number; // km/h
  coinReward: number;
}

export interface LevelProgress {
  completed: boolean;
  stars: number; // 0 - 3
  bestScore: number;
  bestTime: number | null;
}

export interface GameSettings {
  soundEnabled: boolean;
  graphicsQuality: GraphicsQuality;
  cameraMode: CameraMode;
  steeringSensitivity: number; // 0.6 - 1.5
  steeringAssist: boolean;
}

export interface SaveData {
  coins: number;
  totalScore: number;
  selectedCarId: string;
  ownedCarIds: string[];
  upgrades: Record<string, CarUpgrades>;
  highestUnlockedLevel: number;
  levelProgress: Record<number, LevelProgress>;
  settings: GameSettings;
}

export interface RaceTelemetry {
  speedKmh: number;
  maxSpeedKmh: number;
  gear: number;
  rpmRatio: number;
  nitro: number; // 0 - 100
  nitroActive: boolean;
  distance: number; // meters
  targetDistance: number;
  timeRemaining: number;
  elapsedTime: number;
  score: number;
  coinsCollected: number;
  overtakes: number;
  overtakeTarget: number;
  nearMisses: number;
  isBraking: boolean;
  isCrashed: boolean;
}

export interface RaceResult {
  victory: boolean;
  reason: 'completed' | 'crashed' | 'timeout';
  levelId: number;
  score: number;
  coinsEarned: number;
  levelReward: number;
  stars: number;
  elapsedTime: number;
  maxSpeedKmh: number;
  overtakes: number;
  nearMisses: number;
}
