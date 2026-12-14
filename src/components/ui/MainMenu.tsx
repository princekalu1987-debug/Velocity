import {
  Coins,
  Gem,
  Play,
  Settings,
  Shirt,
  ShoppingBag,
  Target,
  Trophy,
  User,
} from 'lucide-react';
import type { SaveData } from '../../game/types';

export type MenuModalId = 'characters' | 'outfits' | 'missions' | 'shop' | 'settings' | null;

interface MainMenuProps {
  save: SaveData;
  onPlay: () => void;
  onOpenModal: (modal: MenuModalId) => void;
}

export function MainMenu({ save, onPlay, onOpenModal }: MainMenuProps) {
  const claimableCount = save.missions.filter((m) => !m.claimed && m.current >= m.target).length;

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-5 sm:p-8">
      {/* Top Bar: Brand Identity + Player Wallet & Best Score */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="pointer-events-auto rounded-2xl border border-white/15 bg-slate-950/88 px-5 py-3.5 shadow-2xl">
          <h1
            className="text-3xl sm:text-4xl font-bold tracking-[0.14em] text-white"
            style={{ fontFamily: '"Chakra Petch", sans-serif' }}
          >
            VELOCITY
          </h1>
          <p className="mt-0.5 text-xs font-medium tracking-wide text-cyan-300">
            METROPOLITAN ENDLESS RUNNER
          </p>
        </div>

        <div className="pointer-events-auto flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-3 rounded-xl border border-white/15 bg-slate-950/88 px-4 py-2.5 text-sm font-semibold text-white shadow-xl tabular-nums">
            <div className="flex items-center gap-1.5 text-violet-300">
              <Trophy className="h-4 w-4" />
              <span>{save.bestScore.toLocaleString()}</span>
            </div>
            <div className="h-4 w-px bg-white/15" />
            <div className="flex items-center gap-1.5 text-amber-300">
              <Coins className="h-4 w-4" />
              <span>{save.totalCoins.toLocaleString()}</span>
            </div>
            <div className="h-4 w-px bg-white/15" />
            <div className="flex items-center gap-1.5 text-cyan-300">
              <Gem className="h-4 w-4" />
              <span>{save.totalCrystals}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onOpenModal('settings')}
            aria-label="Open settings"
            className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/15 bg-slate-950/88 text-slate-200 shadow-xl transition-colors hover:border-cyan-400/50 hover:bg-slate-900 hover:text-white"
          >
            <Settings className="h-5 w-5" />
          </button>
        </div>
      </div>

      {/* Bottom Bar: Play CTA + Navigation Cards (leaves center 3D runner hero view completely open!) */}
      <div className="pointer-events-auto flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
          <button
            type="button"
            onClick={() => onOpenModal('characters')}
            className="flex items-center gap-2 rounded-xl border border-white/15 bg-slate-950/88 px-4 py-3 text-sm font-semibold text-slate-100 shadow-lg transition-colors hover:border-violet-400/60 hover:bg-slate-900"
          >
            <User className="h-4 w-4 text-violet-400" />
            <span>Runners</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenModal('outfits')}
            className="flex items-center gap-2 rounded-xl border border-white/15 bg-slate-950/88 px-4 py-3 text-sm font-semibold text-slate-100 shadow-lg transition-colors hover:border-violet-400/60 hover:bg-slate-900"
          >
            <Shirt className="h-4 w-4 text-cyan-400" />
            <span>Outfits</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenModal('missions')}
            className="relative flex items-center gap-2 rounded-xl border border-white/15 bg-slate-950/88 px-4 py-3 text-sm font-semibold text-slate-100 shadow-lg transition-colors hover:border-violet-400/60 hover:bg-slate-900"
          >
            <Target className="h-4 w-4 text-emerald-400" />
            <span>Missions</span>
            {claimableCount > 0 && (
              <span className="ml-1 rounded-md bg-emerald-500 px-1.5 py-0.5 text-[11px] font-bold text-slate-950 tabular-nums">
                {claimableCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => onOpenModal('shop')}
            className="flex items-center gap-2 rounded-xl border border-white/15 bg-slate-950/88 px-4 py-3 text-sm font-semibold text-slate-100 shadow-lg transition-colors hover:border-violet-400/60 hover:bg-slate-900"
          >
            <ShoppingBag className="h-4 w-4 text-amber-400" />
            <span>Upgrades</span>
          </button>
        </div>

        <button
          type="button"
          onClick={onPlay}
          className="inline-flex items-center justify-center gap-3 rounded-2xl border border-violet-400/50 bg-violet-600 px-8 py-4 text-lg font-bold tracking-wider text-white shadow-2xl transition-transform hover:bg-violet-500 active:scale-[0.98]"
          style={{ fontFamily: '"Chakra Petch", sans-serif' }}
        >
          <Play className="h-5 w-5 fill-current" />
          <span>RUN NOW</span>
        </button>
      </div>
    </div>
  );
}
