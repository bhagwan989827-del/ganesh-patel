import { useEffect, useRef, useState } from 'react';
import {
  Camera,
  ChevronLeft,
  ChevronRight,
  Coins,
  Flame,
  Megaphone,
  Pause,
  Play,
  RotateCcw,
  Star,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { RacingEngine } from '../game/RacingEngine';
import {
  CameraMode,
  CarSpec,
  CarUpgrades,
  GameSettings,
  LevelSpec,
  RaceResult,
  RaceTelemetry,
} from '../game/types';

interface RaceViewProps {
  car: CarSpec;
  upgrades?: CarUpgrades;
  level: LevelSpec;
  settings: GameSettings;
  onToggleSound: () => void;
  onChangeCamera: (mode: CameraMode) => void;
  onCompleteRace: (result: RaceResult) => void;
  onNextLevel: () => void;
  onOpenGarage: () => void;
  onExitToMenu: () => void;
}

export function RaceView({
  car,
  upgrades,
  level,
  settings,
  onToggleSound,
  onChangeCamera,
  onCompleteRace,
  onNextLevel,
  onOpenGarage,
  onExitToMenu,
}: RaceViewProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<RacingEngine | null>(null);
  const onCompleteRef = useRef(onCompleteRace);
  onCompleteRef.current = onCompleteRace;

  const [runSeed, setRunSeed] = useState(0);
  const [paused, setPaused] = useState(false);
  const [result, setResult] = useState<RaceResult | null>(null);
  const [telemetry, setTelemetry] = useState<RaceTelemetry>({
    speedKmh: 0,
    maxSpeedKmh: 0,
    gear: 1,
    rpmRatio: 0,
    nitro: 100,
    nitroActive: false,
    distance: 0,
    targetDistance: level.targetDistance,
    timeRemaining: level.timeLimit,
    elapsedTime: 0,
    score: 0,
    coinsCollected: 0,
    overtakes: 0,
    overtakeTarget: level.overtakeTarget,
    nearMisses: 0,
    isBraking: false,
    isCrashed: false,
  });

  // Visual pressed states for touch & keyboard feedback
  const [pressed, setPressed] = useState({
    left: false,
    right: false,
    accelerate: false,
    brake: false,
    nitro: false,
    horn: false,
  });

  // Initialize Three.js RacingEngine once per run
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    setPaused(false);
    setResult(null);

    const engine = new RacingEngine({
      container,
      car,
      upgrades,
      level,
      quality: settings.graphicsQuality,
      cameraMode: settings.cameraMode,
      steeringSensitivity: settings.steeringSensitivity,
      steeringAssist: settings.steeringAssist,
      onTelemetry: (t) => setTelemetry(t),
      onFinish: (res) => {
        setResult(res);
        onCompleteRef.current(res);
      },
    });
    engineRef.current = engine;

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
    // Only recreate engine on level change, car change, graphics quality change, or restart
  }, [car, upgrades, level, settings.graphicsQuality, runSeed]);

  // Live-update camera & steering settings without restarting race
  useEffect(() => {
    engineRef.current?.updateSettings({
      cameraMode: settings.cameraMode,
      steeringSensitivity: settings.steeringSensitivity,
      steeringAssist: settings.steeringAssist,
    });
  }, [settings.cameraMode, settings.steeringSensitivity, settings.steeringAssist]);

  // Pause sync
  useEffect(() => {
    engineRef.current?.setPaused(paused);
  }, [paused]);

  // Keyboard Controls
  useEffect(() => {
    const setControl = (key: keyof typeof pressed, active: boolean) => {
      if (engineRef.current) {
        engineRef.current.input[key] = active;
      }
      setPressed((prev) => (prev[key] === active ? prev : { ...prev, [key]: active }));
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      switch (e.code) {
        case 'ArrowLeft':
        case 'KeyA':
          setControl('left', true);
          break;
        case 'ArrowRight':
        case 'KeyD':
          setControl('right', true);
          break;
        case 'ArrowUp':
        case 'KeyW':
          setControl('accelerate', true);
          break;
        case 'ArrowDown':
        case 'KeyS':
        case 'Space':
          e.preventDefault();
          setControl('brake', true);
          break;
        case 'ShiftLeft':
        case 'ShiftRight':
        case 'KeyN':
          setControl('nitro', true);
          break;
        case 'KeyH':
          setControl('horn', true);
          break;
        case 'Escape':
        case 'KeyP':
          if (!result) setPaused((p) => !p);
          break;
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      switch (e.code) {
        case 'ArrowLeft':
        case 'KeyA':
          setControl('left', false);
          break;
        case 'ArrowRight':
        case 'KeyD':
          setControl('right', false);
          break;
        case 'ArrowUp':
        case 'KeyW':
          setControl('accelerate', false);
          break;
        case 'ArrowDown':
        case 'KeyS':
        case 'Space':
          setControl('brake', false);
          break;
        case 'ShiftLeft':
        case 'ShiftRight':
        case 'KeyN':
          setControl('nitro', false);
          break;
        case 'KeyH':
          setControl('horn', false);
          break;
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [result]);

  const bindTouchButton = (control: keyof typeof pressed) => ({
    onPointerDown: (e: React.PointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      e.currentTarget.setPointerCapture(e.pointerId);
      if (engineRef.current) engineRef.current.input[control] = true;
      setPressed((p) => ({ ...p, [control]: true }));
    },
    onPointerUp: (e: React.PointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      if (engineRef.current) engineRef.current.input[control] = false;
      setPressed((p) => ({ ...p, [control]: false }));
    },
    onPointerCancel: () => {
      if (engineRef.current) engineRef.current.input[control] = false;
      setPressed((p) => ({ ...p, [control]: false }));
    },
  });

  const cycleCamera = () => {
    const order: CameraMode[] = ['chase', 'far', 'hood'];
    const next = order[(order.indexOf(settings.cameraMode) + 1) % order.length];
    onChangeCamera(next);
  };

  const progressPct = Math.min(100, (telemetry.distance / telemetry.targetDistance) * 100);
  const speedPct = Math.min(1, telemetry.speedKmh / 360);
  const arcLength = 188.5; // half-circle r=60 -> pi*60

  return (
    <div className="fixed inset-0 z-20 bg-[#0B0D12] overflow-hidden select-none">
      {/* Isolated WebGL Mount Container */}
      <div ref={containerRef} className="w-full h-full" />

      {/* Top Racing HUD (Zero backdrop-blur over WebGL) */}
      <div className="absolute top-0 left-0 right-0 z-10 flex items-start justify-between gap-3 p-3 md:p-4 pointer-events-none">
        {/* Left HUD: Level & Progress */}
        <div className="pointer-events-auto bg-[#0B0D12]/85 border border-white/15 rounded-xl px-3.5 py-2 min-w-[180px] sm:min-w-[230px]">
          <div className="flex items-center justify-between gap-3 text-[11px] text-slate-300">
            <span className="font-display font-bold text-amber-400">
              LVL {level.id} · {level.name}
            </span>
            <span className="font-mono-num text-white">
              {telemetry.distance}m / {telemetry.targetDistance}m
            </span>
          </div>
          <div className="mt-1.5 h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-amber-500 to-cyan-400 transition-[width] duration-75"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          {level.challengeType === 'overtake' && (
            <div className="mt-1 text-[11px] text-cyan-300 font-mono-num">
              Overtakes: {telemetry.overtakes} / {level.overtakeTarget}
            </div>
          )}
        </div>

        {/* Center HUD: Timer, Score & Coins */}
        <div className="pointer-events-auto flex items-center gap-4 md:gap-6 bg-[#0B0D12]/85 border border-white/15 rounded-xl px-4 py-2">
          <div className="text-center">
            <div className="text-[10px] uppercase tracking-wider text-slate-400">Time</div>
            <div
              className={`font-mono-num text-base md:text-lg font-bold ${
                telemetry.timeRemaining < 10 ? 'text-red-400' : 'text-white'
              }`}
            >
              {telemetry.timeRemaining.toFixed(1)}s
            </div>
          </div>
          <div className="w-px h-7 bg-white/15" />
          <div className="text-center">
            <div className="text-[10px] uppercase tracking-wider text-slate-400">Score</div>
            <div className="font-mono-num text-base md:text-lg font-bold text-cyan-400">
              {telemetry.score.toLocaleString()}
            </div>
          </div>
          <div className="w-px h-7 bg-white/15 hidden sm:block" />
          <div className="text-center hidden sm:block">
            <div className="text-[10px] uppercase tracking-wider text-slate-400">Coins</div>
            <div className="flex items-center gap-1 font-mono-num text-base md:text-lg font-bold text-amber-400">
              <Coins className="w-3.5 h-3.5" />
              {telemetry.coinsCollected}
            </div>
          </div>
        </div>

        {/* Right HUD: Camera, Sound, Pause */}
        <div className="pointer-events-auto flex items-center gap-2">
          <button
            onClick={cycleCamera}
            title="Switch Camera"
            className="flex items-center gap-1.5 px-3 py-2.5 rounded-xl bg-[#0B0D12]/85 hover:bg-[#161B26] border border-white/15 text-xs font-semibold text-white cursor-pointer"
          >
            <Camera className="w-4 h-4 text-cyan-400" />
            <span className="hidden md:inline uppercase">{settings.cameraMode}</span>
          </button>
          <button
            onClick={onToggleSound}
            title="Toggle Sound"
            className="p-2.5 rounded-xl bg-[#0B0D12]/85 hover:bg-[#161B26] border border-white/15 text-white cursor-pointer"
          >
            {settings.soundEnabled ? (
              <Volume2 className="w-4 h-4 text-emerald-400" />
            ) : (
              <VolumeX className="w-4 h-4 text-slate-400" />
            )}
          </button>
          <button
            onClick={() => setPaused(true)}
            title="Pause"
            className="p-2.5 rounded-xl bg-[#0B0D12]/85 hover:bg-[#161B26] border border-white/15 text-white cursor-pointer"
          >
            <Pause className="w-4 h-4 text-amber-400" />
          </button>
        </div>
      </div>

      {/* Bottom Controls Layer (Ergonomic Landscape Touch Controls + Speedometer) */}
      {!result && !paused && (
        <div className="absolute bottom-0 left-0 right-0 z-10 flex items-end justify-between p-3 sm:p-5 pointer-events-none">
          {/* Bottom-Left: LEFT & RIGHT Steering Buttons */}
          <div className="pointer-events-auto flex items-center gap-3">
            <button
              aria-label="Steer Left"
              {...bindTouchButton('left')}
              className={`touch-control flex items-center justify-center w-16 h-16 sm:w-20 sm:h-20 rounded-2xl border-2 transition-transform ${
                pressed.left
                  ? 'bg-amber-500 text-slate-950 border-amber-300 scale-95'
                  : 'bg-[#0B0D12]/85 text-white border-white/20 hover:border-white/40'
              }`}
            >
              <ChevronLeft className="w-9 h-9" />
            </button>

            <button
              aria-label="Steer Right"
              {...bindTouchButton('right')}
              className={`touch-control flex items-center justify-center w-16 h-16 sm:w-20 sm:h-20 rounded-2xl border-2 transition-transform ${
                pressed.right
                  ? 'bg-amber-500 text-slate-950 border-amber-300 scale-95'
                  : 'bg-[#0B0D12]/85 text-white border-white/20 hover:border-white/40'
              }`}
            >
              <ChevronRight className="w-9 h-9" />
            </button>
          </div>

          {/* Center-Bottom: Speedometer & Nitro Gauge */}
          <div className="hidden sm:flex flex-col items-center bg-[#0B0D12]/85 border border-white/15 rounded-2xl px-4 py-2 pointer-events-none">
            <div className="relative w-32 h-16 flex items-end justify-center">
              <svg viewBox="0 0 140 74" className="w-full h-full overflow-visible">
                <path
                  d="M 10 68 A 60 60 0 0 1 130 68"
                  fill="none"
                  stroke="rgba(255,255,255,0.12)"
                  strokeWidth="8"
                  strokeLinecap="round"
                />
                <path
                  d="M 10 68 A 60 60 0 0 1 130 68"
                  fill="none"
                  stroke={telemetry.nitroActive ? '#06B6D4' : '#F59E0B'}
                  strokeWidth="8"
                  strokeLinecap="round"
                  strokeDasharray={arcLength}
                  strokeDashoffset={arcLength * (1 - speedPct)}
                />
              </svg>
              <div className="absolute bottom-0 text-center">
                <div className="font-mono-num text-2xl font-bold text-white leading-none">
                  {telemetry.speedKmh}
                </div>
                <div className="text-[10px] text-slate-400 tracking-wider">
                  KM/H · G{telemetry.gear}
                </div>
              </div>
            </div>
            <div className="mt-1.5 w-28 h-1.5 rounded-full bg-white/10 overflow-hidden">
              <div
                className="h-full bg-cyan-400 transition-[width] duration-75"
                style={{ width: `${telemetry.nitro}%` }}
              />
            </div>
          </div>

          {/* Bottom-Right: HORN, NITRO, BRAKE & ACCELERATOR */}
          <div className="pointer-events-auto flex items-end gap-2.5 sm:gap-3">
            {/* Compact Mobile Speed Readout */}
            <div className="sm:hidden flex flex-col items-end mr-1 bg-[#0B0D12]/85 border border-white/15 rounded-xl px-2.5 py-1.5">
              <span className="font-mono-num text-lg font-bold text-white leading-none">
                {telemetry.speedKmh}
              </span>
              <span className="text-[9px] text-slate-400">KM/H</span>
            </div>

            <div className="flex flex-col gap-2">
              <button
                aria-label="Horn"
                {...bindTouchButton('horn')}
                className={`touch-control flex items-center justify-center w-12 h-11 rounded-xl border transition-transform ${
                  pressed.horn
                    ? 'bg-amber-400 text-slate-950 border-amber-200 scale-95'
                    : 'bg-[#0B0D12]/85 text-amber-400 border-white/20'
                }`}
              >
                <Megaphone className="w-5 h-5" />
              </button>

              <button
                aria-label="Nitro Boost"
                {...bindTouchButton('nitro')}
                className={`touch-control flex flex-col items-center justify-center w-12 h-14 rounded-xl border transition-transform ${
                  pressed.nitro
                    ? 'bg-cyan-400 text-slate-950 border-cyan-200 scale-95'
                    : 'bg-[#0B0D12]/85 text-cyan-400 border-cyan-500/40'
                }`}
              >
                <Flame className="w-5 h-5" />
                <span className="text-[9px] font-bold">NOS</span>
              </button>
            </div>

            {/* BRAKE Pedal */}
            <button
              aria-label="Brake"
              {...bindTouchButton('brake')}
              className={`touch-control flex flex-col items-center justify-center w-16 h-20 sm:w-20 sm:h-24 rounded-2xl border-2 font-display font-bold transition-transform ${
                pressed.brake
                  ? 'bg-red-500 text-white border-red-300 scale-95'
                  : 'bg-[#0B0D12]/85 text-red-400 border-red-500/45'
              }`}
            >
              <span className="text-xs sm:text-sm tracking-wide">BRAKE</span>
            </button>

            {/* ACCELERATOR Pedal */}
            <button
              aria-label="Accelerator"
              {...bindTouchButton('accelerate')}
              className={`touch-control flex flex-col items-center justify-center w-16 h-24 sm:w-20 sm:h-28 rounded-2xl border-2 font-display font-bold transition-transform ${
                pressed.accelerate
                  ? 'bg-emerald-500 text-slate-950 border-emerald-300 scale-95'
                  : 'bg-[#0B0D12]/85 text-emerald-400 border-emerald-500/50'
              }`}
            >
              <span className="text-xs sm:text-sm tracking-wide">GAS</span>
            </button>
          </div>
        </div>
      )}

      {/* Pause Modal */}
      {paused && !result && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/80 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-[#11141D] border border-white/15 p-6 text-center space-y-4">
            <h3 className="font-display text-2xl font-bold text-white">RACE PAUSED</h3>
            <p className="text-xs text-slate-400">
              Level {level.id} · {level.name}
            </p>
            <div className="space-y-2.5 pt-2">
              <button
                onClick={() => setPaused(false)}
                className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-display font-bold text-sm cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" />
                RESUME RACE
              </button>
              <button
                onClick={() => setRunSeed((s) => s + 1)}
                className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-white/10 hover:bg-white/15 text-white font-display font-bold text-sm cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                RESTART LEVEL
              </button>
              <button
                onClick={onExitToMenu}
                className="w-full py-3 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 font-semibold text-sm cursor-pointer"
              >
                MAIN MENU
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Race Result (Victory / Crash / Timeout) Modal */}
      {result && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/85 p-4">
          <div className="w-full max-w-md rounded-2xl bg-[#11141D] border border-white/15 p-6 text-center">
            <div
              className={`text-xs font-bold uppercase tracking-widest ${
                result.victory ? 'text-emerald-400' : 'text-red-400'
              }`}
            >
              {result.victory
                ? 'Level Complete'
                : result.reason === 'crashed'
                  ? 'Collision Wreck'
                  : 'Time Expired'}
            </div>
            <h3 className="mt-1 font-display text-2xl md:text-3xl font-bold text-white">
              {result.victory ? `LEVEL ${result.levelId} CLEARED` : 'RACE OVER'}
            </h3>

            {result.victory && (
              <div className="mt-3 flex items-center justify-center gap-2">
                {[1, 2, 3].map((s) => (
                  <Star
                    key={s}
                    className={`w-8 h-8 ${
                      s <= result.stars ? 'text-amber-400 fill-amber-400' : 'text-slate-700'
                    }`}
                  />
                ))}
              </div>
            )}

            <div className="mt-5 grid grid-cols-2 gap-2.5 text-left bg-white/[0.03] border border-white/10 rounded-xl p-3.5 text-xs">
              <div>
                <div className="text-slate-400">Final Score</div>
                <div className="font-mono-num text-base font-bold text-cyan-400">
                  {result.score.toLocaleString()}
                </div>
              </div>
              <div>
                <div className="text-slate-400">Coins Earned</div>
                <div className="flex items-center gap-1 font-mono-num text-base font-bold text-amber-400">
                  <Coins className="w-4 h-4" />+{result.coinsEarned.toLocaleString()}
                </div>
              </div>
              <div>
                <div className="text-slate-400">Top Speed</div>
                <div className="font-mono-num font-semibold text-white">
                  {result.maxSpeedKmh} km/h
                </div>
              </div>
              <div>
                <div className="text-slate-400">Overtakes / Near Misses</div>
                <div className="font-mono-num font-semibold text-white">
                  {result.overtakes} / {result.nearMisses}
                </div>
              </div>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-2.5">
              {result.victory && level.id < 60 && (
                <button
                  onClick={onNextLevel}
                  className="col-span-2 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-display font-bold text-sm tracking-wide cursor-pointer"
                >
                  NEXT LEVEL ({level.id + 1})
                </button>
              )}
              <button
                onClick={() => setRunSeed((s) => s + 1)}
                className="flex items-center justify-center gap-2 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-white font-display font-bold text-sm cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                RETRY
              </button>
              <button
                onClick={onOpenGarage}
                className="py-2.5 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-300 font-display font-bold text-sm cursor-pointer"
              >
                GARAGE
              </button>
              <button
                onClick={onExitToMenu}
                className="col-span-2 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 font-semibold text-xs cursor-pointer"
              >
                BACK TO MAIN MENU
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
