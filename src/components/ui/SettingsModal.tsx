import { RotateCcw, Volume2, VolumeX, X } from 'lucide-react';
import type { GameSettings, GraphicsQuality } from '../../game/types';

interface SettingsModalProps {
  settings: GameSettings;
  onUpdateSettings: (partial: Partial<GameSettings>) => void;
  onResetProgress: () => void;
  onClose: () => void;
}

export function SettingsModal({
  settings,
  onUpdateSettings,
  onResetProgress,
  onClose,
}: SettingsModalProps) {
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/70 p-4">
      <div className="w-full max-w-md rounded-2xl border border-white/15 bg-slate-950/95 p-6 shadow-2xl">
        <div className="flex items-center justify-between">
          <h2
            className="text-xl font-bold tracking-wider text-white"
            style={{ fontFamily: '"Chakra Petch", sans-serif' }}
          >
            SETTINGS
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 bg-slate-900 text-slate-300 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-5 space-y-4">
          {/* Audio Mute Toggle */}
          <div className="flex items-center justify-between rounded-xl border border-white/10 bg-slate-900/80 px-4 py-3">
            <span className="text-sm font-medium text-slate-200">Sound Audio</span>
            <button
              type="button"
              onClick={() => onUpdateSettings({ muted: !settings.muted })}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold ${
                settings.muted
                  ? 'bg-rose-500/20 text-rose-300 border border-rose-400/40'
                  : 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40'
              }`}
            >
              {settings.muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
              <span>{settings.muted ? 'Muted' : 'Enabled'}</span>
            </button>
          </div>

          {/* Volume Sliders */}
          <div className="space-y-3 rounded-xl border border-white/10 bg-slate-900/80 p-4">
            <label className="block">
              <div className="flex justify-between text-xs font-medium text-slate-300">
                <span>Master Volume</span>
                <span className="tabular-nums">{Math.round(settings.masterVolume * 100)}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={settings.masterVolume}
                onChange={(e) => onUpdateSettings({ masterVolume: parseFloat(e.target.value) })}
                className="mt-1.5 w-full accent-violet-500"
              />
            </label>

            <label className="block">
              <div className="flex justify-between text-xs font-medium text-slate-300">
                <span>Music Volume</span>
                <span className="tabular-nums">{Math.round(settings.musicVolume * 100)}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={settings.musicVolume}
                onChange={(e) => onUpdateSettings({ musicVolume: parseFloat(e.target.value) })}
                className="mt-1.5 w-full accent-cyan-400"
              />
            </label>

            <label className="block">
              <div className="flex justify-between text-xs font-medium text-slate-300">
                <span>SFX Volume</span>
                <span className="tabular-nums">{Math.round(settings.sfxVolume * 100)}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={settings.sfxVolume}
                onChange={(e) => onUpdateSettings({ sfxVolume: parseFloat(e.target.value) })}
                className="mt-1.5 w-full accent-violet-500"
              />
            </label>
          </div>

          {/* Graphics Quality */}
          <div className="rounded-xl border border-white/10 bg-slate-900/80 p-4">
            <div className="text-xs font-medium text-slate-300">Graphics Quality</div>
            <div className="mt-2 grid grid-cols-3 gap-2">
              {(['auto', 'high', 'medium'] as GraphicsQuality[]).map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => onUpdateSettings({ graphicsQuality: q })}
                  className={`rounded-lg py-1.5 text-xs font-semibold capitalize transition-colors ${
                    settings.graphicsQuality === q
                      ? 'bg-violet-600 text-white'
                      : 'bg-slate-800 text-slate-300 hover:text-white'
                  }`}
                >
                  {q}
                </button>
              ))}
            </div>
          </div>

          {/* Gameplay Toggles */}
          <div className="space-y-2 rounded-xl border border-white/10 bg-slate-900/80 p-4">
            <label className="flex cursor-pointer items-center justify-between text-sm text-slate-200">
              <span>Double Jump</span>
              <input
                type="checkbox"
                checked={settings.doubleJumpEnabled}
                onChange={(e) => onUpdateSettings({ doubleJumpEnabled: e.target.checked })}
                className="h-4 w-4 accent-violet-500"
              />
            </label>
            <label className="flex cursor-pointer items-center justify-between text-sm text-slate-200">
              <span>Impact Camera Shake</span>
              <input
                type="checkbox"
                checked={settings.cameraShakeEnabled}
                onChange={(e) => onUpdateSettings({ cameraShakeEnabled: e.target.checked })}
                className="h-4 w-4 accent-violet-500"
              />
            </label>
          </div>

          <button
            type="button"
            onClick={onResetProgress}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-rose-500/30 bg-rose-950/30 px-4 py-2.5 text-xs font-semibold text-rose-300 transition-colors hover:bg-rose-900/40"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset Saved Progress</span>
          </button>
        </div>
      </div>
    </div>
  );
}
