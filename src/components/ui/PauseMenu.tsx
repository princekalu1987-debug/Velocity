import { Home, Play, RotateCcw, Settings } from 'lucide-react';

interface PauseMenuProps {
  onResume: () => void;
  onRestart: () => void;
  onOpenSettings: () => void;
  onMainMenu: () => void;
}

export function PauseMenu({
  onResume,
  onRestart,
  onOpenSettings,
  onMainMenu,
}: PauseMenuProps) {
  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-slate-950/65 p-4">
      <div className="w-full max-w-sm rounded-2xl border border-white/15 bg-slate-950/95 p-6 shadow-2xl">
        <h2
          className="text-center text-2xl font-bold tracking-widest text-white"
          style={{ fontFamily: '"Chakra Petch", sans-serif' }}
        >
          PAUSED
        </h2>
        <p className="mt-1 text-center text-xs text-slate-400">
          Press Escape or Resume to return to the street.
        </p>

        <div className="mt-6 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onResume}
            className="flex items-center justify-center gap-2.5 rounded-xl bg-violet-600 px-5 py-3 text-sm font-bold tracking-wider text-white transition-colors hover:bg-violet-500"
          >
            <Play className="h-4 w-4 fill-current" />
            <span>RESUME RUN</span>
          </button>

          <button
            type="button"
            onClick={onRestart}
            className="flex items-center justify-center gap-2.5 rounded-xl border border-white/15 bg-slate-900 px-5 py-3 text-sm font-semibold text-slate-100 transition-colors hover:bg-slate-800"
          >
            <RotateCcw className="h-4 w-4 text-cyan-400" />
            <span>Restart Run</span>
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            className="flex items-center justify-center gap-2.5 rounded-xl border border-white/15 bg-slate-900 px-5 py-3 text-sm font-semibold text-slate-100 transition-colors hover:bg-slate-800"
          >
            <Settings className="h-4 w-4 text-slate-300" />
            <span>Settings</span>
          </button>

          <button
            type="button"
            onClick={onMainMenu}
            className="flex items-center justify-center gap-2.5 rounded-xl border border-white/15 bg-slate-900 px-5 py-3 text-sm font-semibold text-slate-300 transition-colors hover:bg-slate-800 hover:text-white"
          >
            <Home className="h-4 w-4" />
            <span>Main Menu</span>
          </button>
        </div>
      </div>
    </div>
  );
}
