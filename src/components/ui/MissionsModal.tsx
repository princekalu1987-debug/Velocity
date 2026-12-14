import { CheckCircle2, Coins, Gift, X } from 'lucide-react';
import type { SaveData } from '../../game/types';

interface MissionsModalProps {
  save: SaveData;
  onClaimMission: (id: string) => void;
  onClose: () => void;
}

export function MissionsModal({ save, onClaimMission, onClose }: MissionsModalProps) {
  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-slate-950/65 p-4">
      <div className="flex max-h-[86vh] w-full max-w-lg flex-col rounded-2xl border border-white/15 bg-slate-950/95 p-6 shadow-2xl">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2
              className="text-xl font-bold tracking-wider text-white"
              style={{ fontFamily: '"Chakra Petch", sans-serif' }}
            >
              CITY MISSIONS
            </h2>
            <p className="text-xs text-slate-400">Complete objectives across runs to earn coin bonuses.</p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close missions modal"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 bg-slate-900 text-slate-300 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-5 flex-1 space-y-3 overflow-y-auto pr-1">
          {save.missions.map((m) => {
            const pct = Math.min(100, Math.round((m.current / m.target) * 100));
            const ready = !m.claimed && m.current >= m.target;

            return (
              <div
                key={m.id}
                className="flex flex-col gap-3 rounded-xl border border-white/12 bg-slate-900/85 p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex-1">
                  <div className="text-sm font-semibold text-white">{m.title}</div>
                  <div className="mt-2 flex items-center gap-3">
                    <div className="h-2 flex-1 overflow-hidden rounded-sm bg-slate-800">
                      <div
                        className={`h-full ${m.claimed ? 'bg-emerald-500' : 'bg-violet-500'}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="text-xs font-medium text-slate-300 tabular-nums">
                      {m.current.toLocaleString()} / {m.target.toLocaleString()}
                    </span>
                  </div>
                </div>

                {m.claimed ? (
                  <span className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-400/30 bg-emerald-500/15 px-3 py-1.5 text-xs font-semibold text-emerald-300">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Claimed
                  </span>
                ) : ready ? (
                  <button
                    type="button"
                    onClick={() => onClaimMission(m.id)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-bold text-slate-950 transition-colors hover:bg-emerald-400 tabular-nums"
                  >
                    <Gift className="h-3.5 w-3.5" />
                    <span>Claim +{m.rewardCoins}</span>
                  </button>
                ) : (
                  <div className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-slate-950 px-3 py-1.5 text-xs font-semibold text-amber-300 tabular-nums">
                    <Coins className="h-3.5 w-3.5" />
                    <span>+{m.rewardCoins}</span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
