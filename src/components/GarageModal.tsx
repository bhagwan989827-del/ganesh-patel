import { useMemo, useState } from 'react';
import { ArrowLeft, Check, Coins, Lock, Shield, Wrench, Zap } from 'lucide-react';
import {
  ALL_CARS,
  CATEGORY_LABELS,
  getEffectiveCarStats,
  getUpgradeCost,
} from '../game/carsData';
import { DEFAULT_UPGRADES } from '../game/storage';
import { CarCategory, CarSpec, CarUpgrades, SaveData } from '../game/types';
import { ShowroomCanvas3D } from './ShowroomCanvas3D';

interface GarageModalProps {
  saveData: SaveData;
  onSelectCar: (carId: string) => void;
  onBuyCar: (car: CarSpec) => void;
  onUpgradeCar: (carId: string, stat: keyof CarUpgrades, cost: number) => void;
  onClose: () => void;
  onPlayNow: () => void;
}

const CATEGORIES: Array<'all' | CarCategory> = [
  'all',
  'sports',
  'supercar',
  'suv',
  'police',
  'racing',
  'luxury',
];

export function GarageModal({
  saveData,
  onSelectCar,
  onBuyCar,
  onUpgradeCar,
  onClose,
  onPlayNow,
}: GarageModalProps) {
  const [category, setCategory] = useState<'all' | CarCategory>('all');
  const [inspectId, setInspectId] = useState<string>(saveData.selectedCarId);

  const filteredCars = useMemo(() => {
    if (category === 'all') return ALL_CARS;
    return ALL_CARS.filter((c) => c.category === category);
  }, [category]);

  const inspectedCar = useMemo(
    () => ALL_CARS.find((c) => c.id === inspectId) ?? ALL_CARS[0],
    [inspectId],
  );

  const isOwned = saveData.ownedCarIds.includes(inspectedCar.id);
  const isSelected = saveData.selectedCarId === inspectedCar.id;
  const levelUnlocked = saveData.highestUnlockedLevel >= inspectedCar.unlockLevel;
  const canAfford = saveData.coins >= inspectedCar.price;
  const upgrades = saveData.upgrades[inspectedCar.id] ?? DEFAULT_UPGRADES;
  const stats = getEffectiveCarStats(inspectedCar, upgrades);

  return (
    <div className="fixed inset-0 z-30 flex flex-col bg-[#0B0D12] text-slate-100">
      {/* Header Bar */}
      <header className="flex items-center justify-between gap-4 px-5 py-3 border-b border-white/10 bg-[#11141D] shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <button
            onClick={onClose}
            className="flex items-center gap-2 px-3 py-2 rounded-lg bg-white/5 hover:bg-white/10 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Menu</span>
          </button>
          <h2 className="font-display text-lg md:text-xl font-bold tracking-wide truncate">
            GARAGE · 60 VEHICLES
          </h2>
        </div>

        <div className="flex items-center gap-4 shrink-0">
          <div className="flex items-center gap-2 text-amber-400 font-mono-num text-sm md:text-base font-bold">
            <Coins className="w-4 h-4" />
            <span>{saveData.coins.toLocaleString()}</span>
          </div>
          <button
            onClick={onPlayNow}
            className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-display font-bold text-sm tracking-wide transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            RACE NOW
          </button>
        </div>
      </header>

      {/* Main Split Workspace */}
      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12">
        {/* Left: 3D Showroom + Stats & Upgrades */}
        <div className="lg:col-span-7 flex flex-col min-h-0 border-b lg:border-b-0 lg:border-r border-white/10">
          <div className="relative flex-1 min-h-[200px] bg-[#0B0D12]">
            <ShowroomCanvas3D car={inspectedCar} interactive={true} />

            {/* Top-left Car Identity Overlay */}
            <div className="absolute top-3 left-4 pointer-events-none">
              <div className="text-xs text-amber-400 font-medium tracking-wide">
                #{String(inspectedCar.index).padStart(2, '0')} ·{' '}
                {CATEGORY_LABELS[inspectedCar.category]}
              </div>
              <h3 className="font-display text-xl md:text-2xl font-bold text-white">
                {inspectedCar.name}
              </h3>
            </div>

            {/* Action Bar Bottom Overlay */}
            <div className="absolute bottom-3 left-4 right-4 flex flex-wrap items-center justify-between gap-3 bg-[#0B0D12]/90 border border-white/10 rounded-xl px-4 py-2.5">
              <div className="flex items-center gap-4 text-xs text-slate-300">
                <span>
                  Top Speed:{' '}
                  <strong className="font-mono-num text-white">{stats.topSpeed} km/h</strong>
                </span>
                <span className="hidden sm:inline">·</span>
                <span className="hidden sm:inline">
                  Unlock Level:{' '}
                  <strong className="font-mono-num text-white">
                    {inspectedCar.unlockLevel}
                  </strong>
                </span>
              </div>

              {isOwned ? (
                <button
                  onClick={() => onSelectCar(inspectedCar.id)}
                  disabled={isSelected}
                  className={`flex items-center gap-1.5 px-4 py-2 rounded-lg font-display font-bold text-xs md:text-sm tracking-wide transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isSelected
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 cursor-default'
                      : 'bg-cyan-500 hover:bg-cyan-400 text-slate-950'
                  }`}
                >
                  <Check className="w-4 h-4" />
                  <span>{isSelected ? 'SELECTED' : 'SELECT CAR'}</span>
                </button>
              ) : (
                <button
                  onClick={() => onBuyCar(inspectedCar)}
                  disabled={!canAfford}
                  className={`flex items-center gap-2 px-4 py-2 rounded-lg font-display font-bold text-xs md:text-sm tracking-wide transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    canAfford
                      ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                      : 'bg-white/10 text-slate-400 cursor-not-allowed'
                  }`}
                >
                  {!levelUnlocked && !canAfford && <Lock className="w-3.5 h-3.5" />}
                  <Coins className="w-4 h-4" />
                  <span>BUY · {inspectedCar.price.toLocaleString()}</span>
                </button>
              )}
            </div>
          </div>

          {/* Performance Stats & Upgrades Strip */}
          <div className="p-4 bg-[#11141D] border-t border-white/10 grid grid-cols-1 md:grid-cols-2 gap-4 shrink-0">
            {/* Stat Bars */}
            <div className="space-y-2">
              <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                Vehicle Performance
              </div>
              <StatRow label="Top Speed" value={Math.round((stats.topSpeed / 390) * 100)} display={`${stats.topSpeed} km/h`} />
              <StatRow label="Acceleration" value={stats.acceleration} display={`${stats.acceleration}`} />
              <StatRow label="Handling" value={stats.handling} display={`${stats.handling}`} />
              <StatRow label="Braking" value={stats.braking} display={`${stats.braking}`} />
              <StatRow label="Nitro Boost" value={stats.nitroPower} display={`${stats.nitroPower}`} />
            </div>

            {/* Upgrades Grid */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-400 uppercase tracking-wider">
                <span>Performance Upgrades</span>
                {!isOwned && <span className="text-amber-400">Own car to upgrade</span>}
              </div>
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    { key: 'engine', label: 'Engine', icon: Zap },
                    { key: 'tires', label: 'Tires', icon: Shield },
                    { key: 'nitro', label: 'Nitro', icon: Zap },
                    { key: 'brakes', label: 'Brakes', icon: Wrench },
                  ] as const
                ).map(({ key, label, icon: Icon }) => {
                  const lvl = upgrades[key];
                  const cost = getUpgradeCost(lvl);
                  const maxed = lvl >= 5;
                  const affordable = saveData.coins >= cost;
                  return (
                    <button
                      key={key}
                      disabled={!isOwned || maxed || !affordable}
                      onClick={() => onUpgradeCar(inspectedCar.id, key, cost)}
                      className={`flex flex-col items-start justify-between p-2.5 rounded-lg border text-left transition-colors cursor-pointer ${
                        !isOwned || maxed || !affordable
                          ? 'bg-white/[0.03] border-white/10 opacity-65 cursor-not-allowed'
                          : 'bg-white/[0.05] hover:bg-white/[0.1] border-white/15'
                      }`}
                    >
                      <div className="flex items-center justify-between w-full">
                        <span className="flex items-center gap-1.5 text-xs font-semibold text-white">
                          <Icon className="w-3.5 h-3.5 text-amber-400" />
                          {label}
                        </span>
                        <span className="font-mono-num text-[11px] text-cyan-400">
                          Lv {lvl}/5
                        </span>
                      </div>
                      <div className="mt-1.5 text-[11px] font-mono-num text-amber-400">
                        {maxed ? 'MAXED' : `Upgrade · ${cost.toLocaleString()}`}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Right: Category Tabs & 60-Car Grid */}
        <div className="lg:col-span-5 flex flex-col min-h-0 bg-[#0E1118]">
          <div className="flex items-center gap-1.5 px-3 py-2.5 border-b border-white/10 overflow-x-auto custom-scroll shrink-0">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                onClick={() => setCategory(cat)}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  category === cat
                    ? 'bg-amber-500 text-slate-950'
                    : 'bg-white/5 text-slate-300 hover:bg-white/10'
                }`}
              >
                {cat === 'all' ? `All (${ALL_CARS.length})` : CATEGORY_LABELS[cat]}
              </button>
            ))}
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto custom-scroll p-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2 gap-2.5 content-start">
            {filteredCars.map((car) => {
              const owned = saveData.ownedCarIds.includes(car.id);
              const selected = saveData.selectedCarId === car.id;
              const active = inspectId === car.id;
              return (
                <button
                  key={car.id}
                  onClick={() => setInspectId(car.id)}
                  className={`flex items-center justify-between gap-3 p-3 rounded-lg border text-left transition-colors cursor-pointer ${
                    active
                      ? 'bg-amber-500/15 border-amber-400'
                      : 'bg-white/[0.03] hover:bg-white/[0.06] border-white/10'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className="w-4 h-9 rounded-sm shrink-0 border border-white/20"
                      style={{
                        background: `linear-gradient(135deg, ${car.primaryColor} 55%, ${car.secondaryColor} 55%)`,
                      }}
                    />
                    <div className="min-w-0">
                      <div className="text-[11px] text-slate-400 truncate">
                        #{String(car.index).padStart(2, '0')} · {CATEGORY_LABELS[car.category]}
                      </div>
                      <div className="font-display font-bold text-sm text-white truncate">
                        {car.name}
                      </div>
                      <div className="text-[11px] font-mono-num text-slate-300">
                        {car.topSpeed} km/h
                      </div>
                    </div>
                  </div>

                  <div className="shrink-0 text-right">
                    {selected ? (
                      <span className="text-[11px] font-bold text-emerald-400">ACTIVE</span>
                    ) : owned ? (
                      <span className="text-[11px] font-semibold text-cyan-400">OWNED</span>
                    ) : (
                      <span className="flex items-center gap-1 text-[11px] font-mono-num font-bold text-amber-400">
                        <Coins className="w-3 h-3" />
                        {car.price.toLocaleString()}
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

function StatRow({
  label,
  value,
  display,
}: {
  label: string;
  value: number;
  display: string;
}) {
  return (
    <div className="flex items-center gap-3 text-xs">
      <span className="w-24 text-slate-400 shrink-0">{label}</span>
      <div className="flex-1 h-2 rounded-full bg-white/10 overflow-hidden">
        <div
          className="h-full bg-gradient-to-r from-amber-500 to-cyan-400 rounded-full"
          style={{ width: `${Math.min(100, Math.max(6, value))}%` }}
        />
      </div>
      <span className="w-16 text-right font-mono-num text-slate-200 shrink-0">{display}</span>
    </div>
  );
}
