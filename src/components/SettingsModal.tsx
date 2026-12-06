import { useState } from 'react';
import { ArrowLeft, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { CameraMode, GameSettings, GraphicsQuality } from '../game/types';

interface SettingsModalProps {
  settings: GameSettings;
  onUpdateSettings: (next: GameSettings) => void;
  onResetProgress: () => void;
  onClose: () => void;
}

export function SettingsModal({
  settings,
  onUpdateSettings,
  onResetProgress,
  onClose,
}: SettingsModalProps) {
  const [confirmReset, setConfirmReset] = useState(false);

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/80 p-4">
      <div className="w-full max-w-lg rounded-2xl bg-[#11141D] border border-white/15 p-6 text-slate-100 shadow-2xl max-h-[92vh] overflow-y-auto custom-scroll">
        <div className="flex items-center justify-between pb-4 border-b border-white/10">
          <h2 className="font-display text-xl font-bold tracking-wide">GAME SETTINGS</h2>
          <button
            onClick={onClose}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-xs font-semibold cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            Back
          </button>
        </div>

        <div className="mt-5 space-y-5">
          {/* Sound Toggle */}
          <div className="flex items-center justify-between gap-4">
            <div>
              <div className="text-sm font-semibold text-white">Sound Effects & Engine Audio</div>
              <div className="text-xs text-slate-400">Engine RPM, horn, brakes, nitro, and crashes</div>
            </div>
            <button
              onClick={() =>
                onUpdateSettings({ ...settings, soundEnabled: !settings.soundEnabled })
              }
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                settings.soundEnabled
                  ? 'bg-emerald-500 text-slate-950'
                  : 'bg-white/10 text-slate-300'
              }`}
            >
              {settings.soundEnabled ? (
                <Volume2 className="w-4 h-4" />
              ) : (
                <VolumeX className="w-4 h-4" />
              )}
              <span>{settings.soundEnabled ? 'ON' : 'OFF'}</span>
            </button>
          </div>

          {/* Graphics Quality */}
          <div>
            <div className="text-sm font-semibold text-white mb-2">Graphics Quality</div>
            <div className="grid grid-cols-3 gap-2">
              {(['low', 'medium', 'high'] as GraphicsQuality[]).map((q) => (
                <button
                  key={q}
                  onClick={() => onUpdateSettings({ ...settings, graphicsQuality: q })}
                  className={`py-2 rounded-lg text-xs font-bold uppercase transition-colors cursor-pointer ${
                    settings.graphicsQuality === q
                      ? 'bg-amber-500 text-slate-950'
                      : 'bg-white/5 text-slate-300 hover:bg-white/10'
                  }`}
                >
                  {q}
                </button>
              ))}
            </div>
          </div>

          {/* Camera Angle */}
          <div>
            <div className="text-sm font-semibold text-white mb-2">Default Camera Angle</div>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: 'chase', label: 'Chase 3rd' },
                  { id: 'far', label: 'Far Chase' },
                  { id: 'hood', label: 'Hood Cam' },
                ] as Array<{ id: CameraMode; label: string }>
              ).map((c) => (
                <button
                  key={c.id}
                  onClick={() => onUpdateSettings({ ...settings, cameraMode: c.id })}
                  className={`py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                    settings.cameraMode === c.id
                      ? 'bg-cyan-500 text-slate-950'
                      : 'bg-white/5 text-slate-300 hover:bg-white/10'
                  }`}
                >
                  {c.label}
                </button>
              ))}
            </div>
          </div>

          {/* Steering Sensitivity */}
          <div>
            <div className="flex items-center justify-between text-sm font-semibold text-white mb-2">
              <span>Steering Sensitivity</span>
              <span className="font-mono-num text-amber-400">
                {settings.steeringSensitivity.toFixed(1)}x
              </span>
            </div>
            <input
              type="range"
              min="0.6"
              max="1.5"
              step="0.1"
              value={settings.steeringSensitivity}
              onChange={(e) =>
                onUpdateSettings({
                  ...settings,
                  steeringSensitivity: parseFloat(e.target.value),
                })
              }
              className="w-full accent-amber-500 cursor-pointer"
            />
          </div>

          {/* Lane Assist */}
          <div className="flex items-center justify-between gap-4">
            <div>
              <div className="text-sm font-semibold text-white">Lane Centering Assist</div>
              <div className="text-xs text-slate-400">Gently stabilizes car inside lanes when released</div>
            </div>
            <button
              onClick={() =>
                onUpdateSettings({ ...settings, steeringAssist: !settings.steeringAssist })
              }
              className={`px-4 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                settings.steeringAssist
                  ? 'bg-cyan-500 text-slate-950'
                  : 'bg-white/10 text-slate-300'
              }`}
            >
              {settings.steeringAssist ? 'ENABLED' : 'OFF'}
            </button>
          </div>

          {/* Reset Save Progress */}
          <div className="pt-4 border-t border-white/10">
            {!confirmReset ? (
              <button
                onClick={() => setConfirmReset(true)}
                className="flex items-center gap-2 px-4 py-2 rounded-lg bg-red-500/15 hover:bg-red-500/25 text-red-400 text-xs font-bold transition-colors cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Reset Career Progress</span>
              </button>
            ) : (
              <div className="flex items-center justify-between gap-3 p-3 rounded-lg bg-red-500/15 border border-red-500/30">
                <span className="text-xs text-red-200">Erase all unlocked cars and levels?</span>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => setConfirmReset(false)}
                    className="px-3 py-1.5 rounded bg-white/10 text-xs font-semibold cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={() => {
                      onResetProgress();
                      setConfirmReset(false);
                    }}
                    className="px-3 py-1.5 rounded bg-red-600 text-white text-xs font-bold cursor-pointer"
                  >
                    Confirm
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
