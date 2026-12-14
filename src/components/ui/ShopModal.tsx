import { ArrowUpCircle, Coins, X } from 'lucide-react';
import { UPGRADE_CATALOG } from '../../game/catalog';
import type { SaveData } from '../../game/types';

interface ShopModalProps {
  save: SaveData;
  onBuyUpgrade: (id: string) => void;
  onClose: () => void;
}

export function ShopModal({ save, onBuyUpgrade, onClose }: ShopModalProps) {
  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-slate-950/65 p-4">
      <div className="flex max-h-[86vh] w-full max-w-lg flex-col rounded-2xl border border-white/15 bg-slate-950/95 p-6 shadow-2xl">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2
              className="text-xl font-bold tracking-wider text-white"
              style={{ fontFamily: '"Chakra Petch", sans-serif' }}
            >
              POWER-UP UPGRADES
            </h2>
            <p className="text-xs text-slate-400">Extend active duration & magnet reach across runs.</p>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1.5 rounded-lg border border-amber-400/30 bg-slate-900 px-3 py-1.5 text-xs font-bold text-amber-300 tabular-nums">
              <Coins className="h-3.5 w-3.5" />
              <span>{save.totalCoins.toLocaleString()}</span>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close upgrades shop"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 bg-slate-900 text-slate-300 hover:bg-slate-800 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="mt-5 flex-1 space-y-3 overflow-y-auto pr-1">
          {UPGRADE_CATALOG.map((u) => {
            const level = save.upgrades[u.id] ?? 1;
            const maxed = level >= u.maxLevel;
            const cost = u.baseCost * level;
            const canAfford = !maxed && save.totalCoins >= cost;

            return (
              <div
                key={u.id}
                className="flex flex-col gap-3 rounded-xl border border-white/12 bg-slate-900/85 p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-white">{u.name}</span>
                    <span className="rounded-md bg-violet-500/20 border border-violet-400/40 px-1.5 py-0.5 text-[11px] font-semibold text-violet-200 tabular-nums">
                      LVL {level}/{u.maxLevel}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-400">{u.description}</p>
                  <div className="mt-2 flex gap-1">
                    {Array.from({ length: u.maxLevel }).map((_, i) => (
                      <div
                        key={`pip-${i}`}
                        className={`h-1.5 flex-1 rounded-sm ${
                          i < level ? 'bg-cyan-400' : 'bg-slate-700'
                        }`}
                      />
                    ))}
                  </div>
                </div>

                {maxed ? (
                  <span className="rounded-lg border border-emerald-400/40 bg-emerald-500/15 px-3.5 py-2 text-center text-xs font-bold text-emerald-300">
                    MAXED
                  </span>
                ) : (
                  <button
                    type="button"
                    disabled={!canAfford}
                    onClick={() => onBuyUpgrade(u.id)}
                    className={`inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold tabular-nums transition-colors ${
                      canAfford
                        ? 'bg-amber-500 text-slate-950 hover:bg-amber-400'
                        : 'cursor-not-allowed bg-slate-800 text-slate-500'
                    }`}
                  >
                    <ArrowUpCircle className="h-4 w-4" />
                    <span>Upgrade · {cost}</span>
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
