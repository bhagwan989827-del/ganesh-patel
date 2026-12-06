import { CarCategory, CarSpec, CarUpgrades } from './types';

interface CarSeed {
  name: string;
  primary: string;
  secondary: string;
  caliper: string;
  rim: CarSpec['rimStyle'];
  livery: CarSpec['livery'];
  num?: string;
}

const SPORTS_SEEDS: CarSeed[] = [
  { name: 'Veloce GT-R', primary: '#E11D48', secondary: '#111827', caliper: '#F59E0B', rim: 'black', livery: 'stripe' },
  { name: 'Kurogane RX-7', primary: '#F59E0B', secondary: '#18181B', caliper: '#EF4444', rim: 'black', livery: 'two-tone' },
  { name: 'Bavaria M4 Coupe', primary: '#0284C7', secondary: '#F8FAFC', caliper: '#F59E0B', rim: 'silver', livery: 'stripe' },
  { name: 'Solara 370Z', primary: '#EA580C', secondary: '#0F172A', caliper: '#38BDF8', rim: 'black', livery: 'solid' },
  { name: 'Sirocco Type-S', primary: '#10B981', secondary: '#064E3B', caliper: '#FBBF24', rim: 'gold', livery: 'stripe' },
  { name: 'Tornado Mustang V8', primary: '#1D4ED8', secondary: '#FFFFFF', caliper: '#EF4444', rim: 'silver', livery: 'stripe' },
  { name: 'Mirage Supra RZ', primary: '#F8FAFC', secondary: '#EF4444', caliper: '#EF4444', rim: 'black', livery: 'two-tone' },
  { name: 'Stingray C8 Track', primary: '#EAB308', secondary: '#1E293B', caliper: '#EF4444', rim: 'black', livery: 'stripe' },
  { name: 'Alpinist Cayman GTS', primary: '#6366F1', secondary: '#0F172A', caliper: '#F59E0B', rim: 'silver', livery: 'solid' },
  { name: 'crimson Fury Silvia', primary: '#BE123C', secondary: '#FCA5A5', caliper: '#FDE047', rim: 'gold', livery: 'two-tone' },
];

const SUPERCAR_SEEDS: CarSeed[] = [
  { name: 'Aventis V12', primary: '#F97316', secondary: '#111827', caliper: '#FACC15', rim: 'black', livery: 'two-tone' },
  { name: 'Monza Stradale', primary: '#DC2626', secondary: '#FEF08A', caliper: '#FACC15', rim: 'gold', livery: 'stripe' },
  { name: 'Valkyrie Apex', primary: '#06B6D4', secondary: '#090D16', caliper: '#22D3EE', rim: 'black', livery: 'two-tone' },
  { name: 'Huracan Evo X', primary: '#84CC16', secondary: '#18181B', caliper: '#EF4444', rim: 'black', livery: 'stripe' },
  { name: 'Centenario Carbon', primary: '#334155', secondary: '#F59E0B', caliper: '#F59E0B', rim: 'gold', livery: 'stripe' },
  { name: 'Zephyr 765LT', primary: '#8B5CF6', secondary: '#1E1B4B', caliper: '#F43F5E', rim: 'black', livery: 'two-tone' },
  { name: 'Chiron Pur Sport', primary: '#0369A1', secondary: '#0F172A', caliper: '#38BDF8', rim: 'chrome', livery: 'two-tone' },
  { name: 'Jesko Absolut', primary: '#F1F5F9', secondary: '#06B6D4', caliper: '#F97316', rim: 'black', livery: 'stripe' },
  { name: 'Pagani Huayra R', primary: '#B91C1C', secondary: '#D4AF37', caliper: '#D4AF37', rim: 'gold', livery: 'two-tone' },
  { name: 'Solaris Hyperion', primary: '#FACC15', secondary: '#09090B', caliper: '#EF4444', rim: 'black', livery: 'stripe' },
];

const SUV_SEEDS: CarSeed[] = [
  { name: 'Titan G63 AMG', primary: '#1E293B', secondary: '#94A3B8', caliper: '#EF4444', rim: 'black', livery: 'solid' },
  { name: 'Outlander Raptor', primary: '#B45309', secondary: '#1C1917', caliper: '#F59E0B', rim: 'black', livery: 'two-tone' },
  { name: 'Kodiak Trailhawk', primary: '#15803D', secondary: '#052E16', caliper: '#F97316', rim: 'black', livery: 'two-tone' },
  { name: 'Atlas Defender 110', primary: '#64748B', secondary: '#F8FAFC', caliper: '#EF4444', rim: 'silver', livery: 'two-tone' },
  { name: 'Urus Performante', primary: '#EAB308', secondary: '#18181B', caliper: '#EF4444', rim: 'black', livery: 'stripe' },
  { name: 'Summit Cayenne Turbo', primary: '#991B1B', secondary: '#1E293B', caliper: '#FACC15', rim: 'silver', livery: 'solid' },
  { name: 'Goliath Hummer EV', primary: '#E2E8F0', secondary: '#0F172A', caliper: '#06B6D4', rim: 'black', livery: 'two-tone' },
  { name: 'Sierra Rover SVR', primary: '#0F766E', secondary: '#111827', caliper: '#F59E0B', rim: 'silver', livery: 'solid' },
  { name: 'Yukon Denali Beast', primary: '#312E81', secondary: '#CBD5E1', caliper: '#EF4444', rim: 'chrome', livery: 'solid' },
  { name: 'Dune Escalade V', primary: '#09090B', secondary: '#D97706', caliper: '#EF4444', rim: 'gold', livery: 'stripe' },
];

const POLICE_SEEDS: CarSeed[] = [
  { name: 'Metro Patrol Sedan', primary: '#0F172A', secondary: '#F8FAFC', caliper: '#3B82F6', rim: 'black', livery: 'police', num: '01' },
  { name: 'Highway Interceptor', primary: '#1E293B', secondary: '#FFFFFF', caliper: '#EF4444', rim: 'black', livery: 'police', num: '12' },
  { name: 'State Trooper Charger', primary: '#09090B', secondary: '#E2E8F0', caliper: '#3B82F6', rim: 'silver', livery: 'police', num: '24' },
  { name: 'K9 Tactical SUV', primary: '#111827', secondary: '#CBD5E1', caliper: '#EF4444', rim: 'black', livery: 'police', num: '09' },
  { name: 'Autobahn Pursuit M5', primary: '#1E3A8A', secondary: '#FACC15', caliper: '#EF4444', rim: 'silver', livery: 'police', num: '77' },
  { name: 'Metro SWAT Enforcer', primary: '#18181B', secondary: '#38BDF8', caliper: '#38BDF8', rim: 'black', livery: 'police', num: '44' },
  { name: 'Coastline Pursuit GT', primary: '#0C4A6E', secondary: '#F8FAFC', caliper: '#EF4444', rim: 'black', livery: 'police', num: '33' },
  { name: 'Nightwatch Camaro ZL1', primary: '#020617', secondary: '#F59E0B', caliper: '#EF4444', rim: 'black', livery: 'police', num: '88' },
  { name: 'Apex Interceptor V10', primary: '#0F172A', secondary: '#38BDF8', caliper: '#22D3EE', rim: 'black', livery: 'police', num: '99' },
  { name: 'Federal Hyper Pursuit', primary: '#1E1B4B', secondary: '#FFFFFF', caliper: '#EF4444', rim: 'chrome', livery: 'police', num: '00' },
];

const RACING_SEEDS: CarSeed[] = [
  { name: 'GT3 Cup #07', primary: '#EF4444', secondary: '#FFFFFF', caliper: '#FACC15', rim: 'black', livery: 'racing-number', num: '07' },
  { name: 'Le Mans Prototype #14', primary: '#0284C7', secondary: '#F97316', caliper: '#F97316', rim: 'black', livery: 'racing-number', num: '14' },
  { name: 'Apex DTM Touring #22', primary: '#FACC15', secondary: '#09090B', caliper: '#EF4444', rim: 'black', livery: 'racing-number', num: '22' },
  { name: 'Scuderia Corsa #16', primary: '#B91C1C', secondary: '#FDE047', caliper: '#FACC15', rim: 'gold', livery: 'racing-number', num: '16' },
  { name: 'Silverstone GT1 #03', primary: '#10B981', secondary: '#FFFFFF', caliper: '#F59E0B', rim: 'black', livery: 'racing-number', num: '03' },
  { name: 'Suzuka Endurance #88', primary: '#F8FAFC', secondary: '#E11D48', caliper: '#E11D48', rim: 'gold', livery: 'racing-number', num: '88' },
  { name: 'Monza Carbon LMP #01', primary: '#1E293B', secondary: '#06B6D4', caliper: '#06B6D4', rim: 'black', livery: 'racing-number', num: '01' },
  { name: 'Nurburgring Evo #91', primary: '#EA580C', secondary: '#18181B', caliper: '#FACC15', rim: 'black', livery: 'racing-number', num: '91' },
  { name: 'Spa Turbo RS #55', primary: '#7C3AED', secondary: '#FDE047', caliper: '#F43F5E', rim: 'gold', livery: 'racing-number', num: '55' },
  { name: 'World Champion #10', primary: '#0F172A', secondary: '#F59E0B', caliper: '#F59E0B', rim: 'gold', livery: 'racing-number', num: '10' },
];

const LUXURY_SEEDS: CarSeed[] = [
  { name: 'Sovereign S680', primary: '#1E293B', secondary: '#CBD5E1', caliper: '#94A3B8', rim: 'chrome', livery: 'two-tone' },
  { name: 'Mayfair Ghost Black', primary: '#09090B', secondary: '#D4AF37', caliper: '#D4AF37', rim: 'gold', livery: 'two-tone' },
  { name: 'Continental Flying B', primary: '#065F46', secondary: '#D1FAE5', caliper: '#D4AF37', rim: 'chrome', livery: 'solid' },
  { name: 'Panamera Executive', primary: '#334155', secondary: '#E2E8F0', caliper: '#EF4444', rim: 'silver', livery: 'solid' },
  { name: 'Aston Rapide Luxe', primary: '#475569', secondary: '#F59E0B', caliper: '#F59E0B', rim: 'silver', livery: 'solid' },
  { name: 'Maserati Quattroporte', primary: '#1E3A8A', secondary: '#E2E8F0', caliper: '#EF4444', rim: 'chrome', livery: 'solid' },
  { name: 'Grand Imperial V12', primary: '#581C87', secondary: '#FDE68A', caliper: '#D4AF37', rim: 'gold', livery: 'two-tone' },
  { name: 'Lucid Sapphire GT', primary: '#0369A1', secondary: '#94A3B8', caliper: '#38BDF8', rim: 'chrome', livery: 'solid' },
  { name: 'Bentayga Mulliner', primary: '#78350F', secondary: '#FEF3C7', caliper: '#D4AF37', rim: 'chrome', livery: 'two-tone' },
  { name: 'Spectre Royal Coupe', primary: '#E2E8F0', secondary: '#0F172A', caliper: '#38BDF8', rim: 'chrome', livery: 'two-tone' },
];

function buildCategoryCars(
  category: CarCategory,
  seeds: CarSeed[],
  baseIndex: number,
  baseSpeed: number,
  speedStep: number,
  baseAccel: number,
  baseHandling: number,
  baseBraking: number,
  baseNitro: number,
  basePrice: number,
): CarSpec[] {
  return seeds.map((seed, i) => {
    const idx = baseIndex + i;
    const tier = i;
    const price = idx === 1 ? 0 : Math.round((basePrice + tier * tier * 420 + tier * 650) / 50) * 50;
    const unlockLevel = idx === 1 ? 1 : Math.min(58, Math.max(1, Math.floor((idx - 1) * 0.92)));
    return {
      id: `car_${String(idx).padStart(2, '0')}`,
      index: idx,
      name: seed.name,
      category,
      primaryColor: seed.primary,
      secondaryColor: seed.secondary,
      caliperColor: seed.caliper,
      rimStyle: seed.rim,
      livery: seed.livery,
      racingNumber: seed.num,
      topSpeed: Math.round(baseSpeed + tier * speedStep),
      acceleration: Math.min(99, Math.round(baseAccel + tier * 2.4)),
      handling: Math.min(99, Math.round(baseHandling + tier * 2.1)),
      braking: Math.min(99, Math.round(baseBraking + tier * 2.0)),
      nitroPower: Math.min(100, Math.round(baseNitro + tier * 2.3)),
      price,
      unlockLevel,
    };
  });
}

export const ALL_CARS: CarSpec[] = [
  ...buildCategoryCars('sports', SPORTS_SEEDS, 1, 185, 8.5, 58, 66, 62, 60, 1200),
  ...buildCategoryCars('suv', SUV_SEEDS, 11, 175, 7.5, 54, 58, 66, 56, 2200),
  ...buildCategoryCars('luxury', LUXURY_SEEDS, 21, 200, 8.0, 62, 68, 70, 64, 3800),
  ...buildCategoryCars('police', POLICE_SEEDS, 31, 215, 9.2, 68, 72, 74, 72, 4800),
  ...buildCategoryCars('supercar', SUPERCAR_SEEDS, 41, 245, 9.5, 75, 76, 76, 78, 7500),
  ...buildCategoryCars('racing', RACING_SEEDS, 51, 265, 10.5, 78, 80, 80, 80, 11000),
];

export const CATEGORY_LABELS: Record<CarCategory, string> = {
  sports: 'Sports Cars',
  supercar: 'Supercars',
  suv: 'SUVs',
  police: 'Police Cars',
  racing: 'Racing Cars',
  luxury: 'Luxury Cars',
};

export function getCarById(id: string): CarSpec {
  return ALL_CARS.find((c) => c.id === id) ?? ALL_CARS[0];
}

export function getEffectiveCarStats(car: CarSpec, upgrades?: CarUpgrades) {
  const u = upgrades ?? { engine: 1, tires: 1, nitro: 1, brakes: 1 };
  return {
    topSpeed: Math.round(car.topSpeed + (u.engine - 1) * 14),
    acceleration: Math.min(100, car.acceleration + (u.engine - 1) * 4),
    handling: Math.min(100, car.handling + (u.tires - 1) * 5),
    braking: Math.min(100, car.braking + (u.brakes - 1) * 5),
    nitroPower: Math.min(100, car.nitroPower + (u.nitro - 1) * 5),
  };
}

export function getUpgradeCost(currentLevel: number): number {
  if (currentLevel >= 5) return 0;
  return 650 * currentLevel * currentLevel;
}
