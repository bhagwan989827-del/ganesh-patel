import { useMemo, useState } from 'react';
import { ArrowLeft, Coins, Lock, Moon, Play, Star, Sun } from 'lucide-react';
import { ALL_LEVELS } from '../game/levelsData';
import { EnvironmentType, LevelSpec, SaveData } from '../game/types';

interface LevelSelectModalProps {
  saveData: SaveData;
  selectedLevelId: number;
  onStartLevel: (level: LevelSpec) => void;
  onClose: () => void;
}

const ENV_FILTERS: Array<'all' | EnvironmentType> = [
  'all',
  'highway',
  'mountains',
  'village',
  'city',
  'desert',
];

export function LevelSelectModal({
  saveData,
  selectedLevelId,
  onStartLevel,
  onClose,
}: LevelSelectModalProps) {
  const [envFilter, setEnvFilter] = useState<'all' | EnvironmentType>('all');

  const filteredLevels = useMemo(() => {
    if (envFilter === 'all') return ALL_LEVELS;
    return ALL_LEVELS.filter((l) => l.environment === envFilter);
  }, [envFilter]);

  const totalStars = useMemo(() => {
    return Object.values(saveData.levelProgress).reduce((sum, p) => sum + p.stars, 0);
  }, [saveData.levelProgress]);

  return (
    <div className="fixed inset-0 z-30 flex flex-col bg-[#0B0D12] text-slate-100">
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
            CAREER LEVELS · 1 TO 60
          </h2>
        </div>

        <div className="flex items-center gap-5 shrink-0 text-sm font-mono-num">
          <div className="flex items-center gap-1.5 text-amber-400 font-bold">
            <Star className="w-4 h-4 fill-amber-400" />
            <span>{totalStars} / 180</span>
          </div>
          <div className="flex items-center gap-1.5 text-slate-200 font-bold">
            <Coins className="w-4 h-4 text-amber-400" />
            <span>{saveData.coins.toLocaleString()}</span>
          </div>
        </div>
      </header>

      {/* Environment Filter Bar */}
      <div className="flex items-center gap-2 px-5 py-2.5 border-b border-white/10 bg-[#0E1118] overflow-x-auto custom-scroll shrink-0">
        {ENV_FILTERS.map((env) => (
          <button
            key={env}
            onClick={() => setEnvFilter(env)}
            className={`px-3.5 py-1.5 rounded-md text-xs font-semibold capitalize transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              envFilter === env
                ? 'bg-amber-500 text-slate-950'
                : 'bg-white/5 text-slate-300 hover:bg-white/10'
            }`}
          >
            {env === 'all' ? 'All Environments (60)' : env}
          </button>
        ))}
      </div>

      {/* 60-Level Grid */}
      <div className="flex-1 min-h-0 overflow-y-auto custom-scroll p-4 md:p-6">
        <div className="max-w-7xl mx-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
          {filteredLevels.map((lvl) => {
            const unlocked = lvl.id <= saveData.highestUnlockedLevel;
            const prog = saveData.levelProgress[lvl.id];
            const stars = prog?.stars ?? 0;
            const isCurrent = lvl.id === selectedLevelId;

            return (
              <div
                key={lvl.id}
                className={`flex flex-col justify-between p-4 rounded-xl border transition-colors ${
                  !unlocked
                    ? 'bg-white/[0.02] border-white/5 opacity-60'
                    : isCurrent
                      ? 'bg-amber-500/10 border-amber-400/70'
                      : 'bg-[#121621] border-white/10 hover:border-white/25'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-400 mb-1">
                    <span className="font-mono-num font-bold text-amber-400">
                      LEVEL {String(lvl.id).padStart(2, '0')}
                    </span>
                    <span className="flex items-center gap-1 capitalize">
                      {lvl.timeOfDay === 'night' ? (
                        <Moon className="w-3.5 h-3.5 text-cyan-400" />
                      ) : (
                        <Sun className="w-3.5 h-3.5 text-amber-300" />
                      )}
                      {lvl.environment} · {lvl.lanes} Lanes
                    </span>
                  </div>

                  <h3 className="font-display font-bold text-base text-white truncate">
                    {lvl.name}
                  </h3>
                  <p className="mt-1 text-xs text-slate-400 line-clamp-2">{lvl.description}</p>
                </div>

                <div className="mt-3 pt-3 border-t border-white/10 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <div className="flex items-center gap-0.5">
                      {[1, 2, 3].map((s) => (
                        <Star
                          key={s}
                          className={`w-3.5 h-3.5 ${
                            s <= stars ? 'text-amber-400 fill-amber-400' : 'text-slate-600'
                          }`}
                        />
                      ))}
                    </div>
                    <span className="text-xs font-mono-num text-amber-400">
                      +{lvl.coinReward}
                    </span>
                  </div>

                  {unlocked ? (
                    <button
                      onClick={() => onStartLevel(lvl)}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-display font-bold text-xs tracking-wide transition-colors cursor-pointer"
                    >
                      <Play className="w-3.5 h-3.5 fill-current" />
                      <span>RACE</span>
                    </button>
                  ) : (
                    <span className="flex items-center gap-1 text-xs text-slate-500 font-medium">
                      <Lock className="w-3.5 h-3.5" />
                      Locked
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
