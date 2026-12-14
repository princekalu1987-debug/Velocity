import { Coins, Gem, Home, RotateCcw, Route, Trophy } from 'lucide-react';
import type { HudSnapshot, SaveData } from '../../game/types';

interface GameOverModalProps {
  hud: HudSnapshot;
  save: SaveData;
  onRetry: () => void;
  onMainMenu: () => void;
}

export function GameOverModal({ hud, save, onRetry, onMainMenu }: GameOverModalProps) {
  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-slate-950/60 p-4">
      <div className="w-full max-w-md rounded-2xl border border-white/15 bg-slate-950/95 p-6 shadow-2xl">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-rose-400">
              Run Terminated
            </p>
            <h2
              className="text-2xl font-bold tracking-wider text-white"
              style={{ fontFamily: '"Chakra Petch", sans-serif' }}
            >
              RUN SUMMARY
            </h2>
          </div>

          {hud.isNewBest && (
            <span className="rounded-lg border border-amber-400/50 bg-amber-400/20 px-2.5 py-1 text-xs font-bold tracking-wider text-amber-300">
              NEW BEST
            </span>
          )}
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3">
          <div className="rounded-xl border border-white/10 bg-slate-900/90 p-3.5">
            <div className="text-xs text-slate-400">Final Score</div>
            <div
              className="mt-1 text-2xl font-bold text-white tabular-nums"
              style={{ fontFamily: '"Chakra Petch", sans-serif' }}
            >
              {hud.score.toLocaleString()}
            </div>
          </div>

          <div className="rounded-xl border border-white/10 bg-slate-900/90 p-3.5">
            <div className="flex items-center gap-1.5 text-xs text-violet-300">
              <Trophy className="h-3.5 w-3.5" />
              <span>All-Time Best</span>
            </div>
            <div
              className="mt-1 text-2xl font-bold text-violet-200 tabular-nums"
              style={{ fontFamily: '"Chakra Petch", sans-serif' }}
            >
              {save.bestScore.toLocaleString()}
            </div>
          </div>

          <div className="rounded-xl border border-white/10 bg-slate-900/90 p-3.5">
            <div className="flex items-center gap-1.5 text-xs text-cyan-300">
              <Route className="h-3.5 w-3.5" />
              <span>Distance</span>
            </div>
            <div className="mt-1 text-lg font-bold text-white tabular-nums">
              {hud.distance.toLocaleString()} m
            </div>
          </div>

          <div className="rounded-xl border border-white/10 bg-slate-900/90 p-3.5">
            <div className="text-xs text-slate-400">Collected</div>
            <div className="mt-1 flex items-center gap-3 text-base font-bold tabular-nums">
              <span className="flex items-center gap-1 text-amber-300">
                <Coins className="h-4 w-4" />
                {hud.coins}
              </span>
              <span className="flex items-center gap-1 text-cyan-300">
                <Gem className="h-4 w-4" />
                {hud.crystals}
              </span>
            </div>
          </div>
        </div>

        <div className="mt-6 flex gap-3">
          <button
            type="button"
            onClick={onMainMenu}
            className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-white/15 bg-slate-900 px-4 py-3 text-sm font-semibold text-slate-200 transition-colors hover:bg-slate-800 hover:text-white"
          >
            <Home className="h-4 w-4" />
            <span>Menu</span>
          </button>

          <button
            type="button"
            onClick={onRetry}
            className="flex flex-[1.6] items-center justify-center gap-2 rounded-xl bg-violet-600 px-5 py-3 text-sm font-bold tracking-wider text-white transition-colors hover:bg-violet-500"
          >
            <RotateCcw className="h-4 w-4" />
            <span>RETRY RUN</span>
          </button>
        </div>
      </div>
    </div>
  );
}
