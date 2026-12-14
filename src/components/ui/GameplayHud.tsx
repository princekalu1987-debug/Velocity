import { Coins, Gem, Pause, Shield, Sparkles, Volume2, VolumeX, Zap } from 'lucide-react';
import type { HudSnapshot, PowerUpKind } from '../../game/types';

interface GameplayHudProps {
  hud: HudSnapshot;
  muted: boolean;
  onPause: () => void;
  onToggleMute: () => void;
}

const POWERUP_META: Record<PowerUpKind, { label: string; colorClass: string; barClass: string }> = {
  magnet: { label: 'MAGNET', colorClass: 'text-pink-300', barClass: 'bg-pink-500' },
  shield: { label: 'SHIELD', colorClass: 'text-sky-300', barClass: 'bg-sky-400' },
  speedBoost: { label: 'OVERDRIVE', colorClass: 'text-orange-300', barClass: 'bg-orange-500' },
  coinMultiplier: { label: '2X SCORE', colorClass: 'text-amber-300', barClass: 'bg-amber-400' },
  hoverboard: { label: 'HOVERBOARD', colorClass: 'text-violet-300', barClass: 'bg-violet-500' },
};

export function GameplayHud({ hud, muted, onPause, onToggleMute }: GameplayHudProps) {
  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-4 sm:p-6">
      {/* Top Bar: Score/Distance Left · Wallet/Controls Right */}
      <div className="flex items-start justify-between gap-4">
        <div className="flex flex-col gap-2">
          <div className="rounded-xl border border-white/15 bg-slate-950/88 px-4 py-2.5 shadow-xl">
            <div className="flex items-baseline gap-3">
              <span
                className="text-2xl sm:text-3xl font-bold tracking-wider text-white tabular-nums"
                style={{ fontFamily: '"Chakra Petch", sans-serif' }}
              >
                {hud.score.toLocaleString()}
              </span>
              {hud.multiplier > 1 && (
                <span className="rounded-md bg-amber-400/20 border border-amber-400/40 px-1.5 py-0.5 text-xs font-bold text-amber-300 tabular-nums">
                  {hud.multiplier}X
                </span>
              )}
              {hud.isNewBest && (
                <span className="rounded-md bg-violet-500/25 border border-violet-400/50 px-1.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-violet-200">
                  Best
                </span>
              )}
            </div>
            <div className="mt-0.5 flex items-center gap-3 text-xs font-medium text-slate-300 tabular-nums">
              <span>{hud.distance.toLocaleString()} m</span>
              <span className="text-slate-500">·</span>
              <span className="text-cyan-300">{hud.speed} m/s</span>
            </div>
          </div>

          {/* Active Power-Up Timers */}
          {hud.activePowerUps.length > 0 && (
            <div className="flex flex-col gap-1.5">
              {hud.activePowerUps.map((p) => {
                const meta = POWERUP_META[p.kind];
                const pct = Math.max(0, Math.min(100, (p.remaining / p.duration) * 100));
                return (
                  <div
                    key={p.kind}
                    className="w-48 rounded-lg border border-white/15 bg-slate-950/88 px-3 py-1.5 shadow-lg"
                  >
                    <div className="flex items-center justify-between text-[11px] font-semibold tracking-wider">
                      <span className={meta.colorClass}>{meta.label}</span>
                      <span className="text-slate-200 tabular-nums">{p.remaining.toFixed(1)}s</span>
                    </div>
                    <div className="mt-1 h-1.5 w-full overflow-hidden rounded-sm bg-slate-800">
                      <div className={`h-full ${meta.barClass}`} style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Top-Right Currency + Audio + Pause */}
        <div className="pointer-events-auto flex items-center gap-2">
          <div className="flex items-center gap-3 rounded-xl border border-white/15 bg-slate-950/88 px-3.5 py-2 text-sm font-semibold text-white shadow-xl tabular-nums">
            <div className="flex items-center gap-1.5 text-amber-300">
              <Coins className="h-4 w-4" />
              <span>{hud.coins}</span>
            </div>
            <div className="h-3.5 w-px bg-white/15" />
            <div className="flex items-center gap-1.5 text-cyan-300">
              <Gem className="h-4 w-4" />
              <span>{hud.crystals}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'Unmute audio' : 'Mute audio'}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 bg-slate-950/88 text-slate-200 transition-colors hover:bg-slate-800 hover:text-white"
          >
            {muted ? <VolumeX className="h-4 w-4 text-rose-400" /> : <Volume2 className="h-4 w-4" />}
          </button>

          <button
            type="button"
            onClick={onPause}
            aria-label="Pause game"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 bg-slate-950/88 text-slate-200 transition-colors hover:bg-violet-600 hover:text-white"
          >
            <Pause className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Bottom Status Strip & Controls Cue */}
      <div className="flex items-end justify-between gap-4">
        <div className="flex items-center gap-2">
          {hud.hasShield && (
            <div className="inline-flex items-center gap-1.5 rounded-lg border border-sky-400/40 bg-slate-950/88 px-2.5 py-1 text-xs font-semibold text-sky-300">
              <Shield className="h-3.5 w-3.5" />
              <span>Shield Active</span>
            </div>
          )}
          {hud.hasHoverboard && (
            <div className="inline-flex items-center gap-1.5 rounded-lg border border-violet-400/40 bg-slate-950/88 px-2.5 py-1 text-xs font-semibold text-violet-300">
              <Zap className="h-3.5 w-3.5" />
              <span>Hoverboard</span>
            </div>
          )}
          {hud.tokens > 0 && (
            <div className="inline-flex items-center gap-1.5 rounded-lg border border-fuchsia-400/40 bg-slate-950/88 px-2.5 py-1 text-xs font-semibold text-fuchsia-300 tabular-nums">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Tokens {hud.tokens}</span>
            </div>
          )}
        </div>

        <div className="hidden sm:block rounded-lg border border-white/10 bg-slate-950/75 px-3 py-1 text-[11px] font-medium text-slate-300">
          A / D or Arrows: Lane · W / Space: Jump · S: Slide · Esc: Pause
        </div>
      </div>
    </div>
  );
}
