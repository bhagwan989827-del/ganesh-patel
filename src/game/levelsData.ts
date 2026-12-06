import { ChallengeType, EnvironmentType, LevelSpec, TimeOfDay } from './types';

const ENV_CYCLE: EnvironmentType[] = [
  'highway',
  'mountains',
  'village',
  'city',
  'desert',
];

const ENV_TITLES: Record<EnvironmentType, string[]> = {
  highway: [
    'Sunrise Expressway',
    'Coastal Interstate',
    'Turbo Tollway',
    'Metro Ring Road',
    'Skyline Causeway',
    'Midnight Turnpike',
    'Overdrive Corridor',
    'Grand Pacific Loop',
    'Velocity Parkway',
    'Iron Bridge Run',
    'Apex Autobahn',
    'Horizon Freeway',
  ],
  mountains: [
    'Alpine Ridge Run',
    'Pinecrest Ascent',
    'Cloudbreak Pass',
    'Granite Gorge',
    'Summit Switchback',
    'Timberline Tunnel',
    'Glacier Valley',
    'Eagle Peak Drive',
    'Shadow Crag Dash',
    'Highland Express',
    'Frostline Descent',
    'Titan Summit',
  ],
  village: [
    'Old Mill Bypass',
    'Meadowbrook Lane',
    'Harvest Crossing',
    'Cobble Creek Run',
    'Windmill Trail',
    'Lantern Valley',
    'Riverstone Road',
    'Oakwood Straight',
    'Orchard Sprint',
    'Countryside Dash',
    'Moonlit Hamlet',
    'Golden Barn Circuit',
  ],
  city: [
    'Downtown Boulevard',
    'Neon Financial Mile',
    'Harborfront Drive',
    'Midtown Gridlock',
    'Tower District',
    'Metro Central Dash',
    'Viaduct Express',
    'Plaza Grand Prix',
    'Cyber Avenue',
    'Skyscraper Alley',
    'Nightlife Strip',
    'Capital Apex',
  ],
  desert: [
    'Red Canyon Sprint',
    'Mirage Flats',
    'Saguaro Highway',
    'Scorched Mile',
    'Dune Crest Road',
    'Mesa Valley Dash',
    'Oasis Turnpike',
    'Cactus Corridor',
    'Starlight Badlands',
    'Dust Devil Run',
    'Sunburst Straight',
    'Inferno Basin',
  ],
};

const CHALLENGE_CYCLE: ChallengeType[] = [
  'distance',
  'time_trial',
  'overtake',
  'endurance',
];

function buildDescription(
  challengeType: ChallengeType,
  targetDistance: number,
  overtakeTarget: number,
  env: EnvironmentType,
  timeOfDay: TimeOfDay,
): string {
  const distKm = (targetDistance / 1000).toFixed(1);
  const envName = env.charAt(0).toUpperCase() + env.slice(1);
  const tod = timeOfDay === 'night' ? 'night' : 'daylight';
  switch (challengeType) {
    case 'distance':
      return `Reach the ${distKm} km finish gate through ${tod} ${envName} traffic.`;
    case 'time_trial':
      return `Beat the clock over ${distKm} km on a high-speed ${envName} run.`;
    case 'overtake':
      return `Overtake ${overtakeTarget} vehicles and finish ${distKm} km cleanly.`;
    case 'endurance':
      return `Survive intense ${tod} ${envName} traffic across ${distKm} km.`;
  }
}

export const ALL_LEVELS: LevelSpec[] = Array.from({ length: 60 }, (_, idx) => {
  const id = idx + 1;
  const env = ENV_CYCLE[idx % ENV_CYCLE.length];
  const envOccurrence = Math.floor(idx / ENV_CYCLE.length);
  const timeOfDay: TimeOfDay = idx % 3 === 2 || (id > 30 && idx % 2 === 1) ? 'night' : 'day';
  const challengeType = idx === 0 ? 'distance' : CHALLENGE_CYCLE[idx % CHALLENGE_CYCLE.length];
  const progress = idx / 59; // 0 to 1

  const targetDistance = Math.round((950 + progress * 3250) / 50) * 50;
  const lanes: 3 | 4 = id >= 10 && id % 2 === 0 ? 4 : id >= 35 ? 4 : 3;
  const trafficDensity = Number((0.28 + progress * 0.58).toFixed(2));
  const trafficSpeedMin = Math.round(62 + progress * 58);
  const trafficSpeedMax = Math.round(92 + progress * 85);

  // Generous yet scaling time limits based on expected cruising speed
  const expectedMps = 36 + progress * 34; // ~130 km/h to 250 km/h
  const timeMultiplier = challengeType === 'time_trial' ? 1.18 : 1.48;
  const timeLimit = Math.max(38, Math.round((targetDistance / expectedMps) * timeMultiplier));

  const overtakeTarget =
    challengeType === 'overtake' ? Math.round(6 + progress * 22) : 0;

  const coinReward = Math.round((300 + id * 72) / 25) * 25;
  const titlePool = ENV_TITLES[env];
  const name = titlePool[envOccurrence % titlePool.length];

  return {
    id,
    name,
    environment: env,
    timeOfDay,
    challengeType,
    description: buildDescription(challengeType, targetDistance, overtakeTarget, env, timeOfDay),
    targetDistance,
    timeLimit,
    overtakeTarget,
    lanes,
    trafficDensity,
    trafficSpeedMin,
    trafficSpeedMax,
    coinReward,
  };
});

export function getLevelById(id: number): LevelSpec {
  return ALL_LEVELS.find((l) => l.id === id) ?? ALL_LEVELS[0];
}
