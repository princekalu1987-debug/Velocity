import { Check, Coins, Lock, X } from 'lucide-react';
import { CHARACTER_PERSONAS, OUTFIT_CATALOG } from '../../game/catalog';
import type { SaveData } from '../../game/types';

interface CustomizeModalProps {
  mode: 'characters' | 'outfits';
  save: SaveData;
  onSelectOrUnlockCharacter: (id: string) => void;
  onSelectOrUnlockOutfit: (id: string) => void;
  onSwitchMode: (mode: 'characters' | 'outfits') => void;
  onClose: () => void;
}

export function CustomizeModal({
  mode,
  save,
  onSelectOrUnlockCharacter,
  onSelectOrUnlockOutfit,
  onSwitchMode,
  onClose,
}: CustomizeModalProps) {
  return (
    <div className="pointer-events-auto fixed inset-y-4 right-4 z-30 flex w-[calc(100vw-2rem)] max-w-md flex-col rounded-2xl border border-white/15 bg-slate-950/92 p-5 shadow-2xl">
      {/* Header */}
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2
            className="text-xl font-bold tracking-wider text-white"
            style={{ fontFamily: '"Chakra Petch", sans-serif' }}
          >
            {mode === 'characters' ? 'SELECT RUNNER' : 'OUTFIT STUDIO'}
          </h2>
          <p className="text-xs text-slate-400">Live 3D preview updates immediately on stage.</p>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 rounded-lg border border-amber-400/30 bg-slate-900 px-2.5 py-1 text-xs font-bold text-amber-300 tabular-nums">
            <Coins className="h-3.5 w-3.5" />
            <span>{save.totalCoins.toLocaleString()}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close customization panel"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 bg-slate-900 text-slate-300 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Mode Switch Tabs */}
      <div className="mt-4 grid grid-cols-2 gap-2 rounded-xl bg-slate-900/90 p-1">
        <button
          type="button"
          onClick={() => onSwitchMode('characters')}
          className={`rounded-lg py-2 text-xs font-semibold transition-colors ${
            mode === 'characters'
              ? 'bg-violet-600 text-white'
              : 'text-slate-300 hover:text-white'
          }`}
        >
          Runners
        </button>
        <button
          type="button"
          onClick={() => onSwitchMode('outfits')}
          className={`rounded-lg py-2 text-xs font-semibold transition-colors ${
            mode === 'outfits'
              ? 'bg-violet-600 text-white'
              : 'text-slate-300 hover:text-white'
          }`}
        >
          Outfits
        </button>
      </div>

      {/* Scrollable Items */}
      <div className="mt-4 flex-1 space-y-2.5 overflow-y-auto pr-1">
        {mode === 'characters'
          ? CHARACTER_PERSONAS.map((char) => {
              const unlocked = save.unlockedCharacters.includes(char.id);
              const selected = save.selectedCharacterId === char.id;
              const canAfford = save.totalCoins >= char.cost;

              return (
                <div
                  key={char.id}
                  className={`rounded-xl border p-4 transition-colors ${
                    selected
                      ? 'border-violet-400 bg-violet-950/35'
                      : 'border-white/12 bg-slate-900/80'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span
                          className="text-base font-bold text-white"
                          style={{ fontFamily: '"Chakra Petch", sans-serif' }}
                        >
                          {char.name}
                        </span>
                      </div>
                      <p className="text-xs font-medium text-cyan-300">{char.title}</p>
                      <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                        {char.description}
                      </p>
                    </div>
                  </div>

                  <div className="mt-3 flex justify-end">
                    {selected ? (
                      <span className="inline-flex items-center gap-1.5 rounded-lg bg-violet-600/30 border border-violet-400/50 px-3 py-1.5 text-xs font-semibold text-violet-200">
                        <Check className="h-3.5 w-3.5" />
                        Equipped
                      </span>
                    ) : unlocked ? (
                      <button
                        type="button"
                        onClick={() => onSelectOrUnlockCharacter(char.id)}
                        className="rounded-lg bg-slate-800 px-4 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-violet-600"
                      >
                        Select
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={!canAfford}
                        onClick={() => onSelectOrUnlockCharacter(char.id)}
                        className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-1.5 text-xs font-bold tabular-nums transition-colors ${
                          canAfford
                            ? 'bg-amber-500 text-slate-950 hover:bg-amber-400'
                            : 'cursor-not-allowed bg-slate-800 text-slate-500'
                        }`}
                      >
                        <Lock className="h-3.5 w-3.5" />
                        <span>Unlock · {char.cost}</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          : OUTFIT_CATALOG.map((outfit) => {
              const unlocked = save.unlockedOutfits.includes(outfit.id);
              const selected = save.selectedOutfitId === outfit.id;
              const canAfford = save.totalCoins >= outfit.cost;

              return (
                <div
                  key={outfit.id}
                  className={`flex items-center justify-between gap-3 rounded-xl border p-3.5 transition-colors ${
                    selected
                      ? 'border-cyan-400 bg-cyan-950/25'
                      : 'border-white/12 bg-slate-900/80'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div
                      className="h-10 w-10 shrink-0 rounded-lg border border-white/20"
                      style={{
                        background: `linear-gradient(135deg, ${outfit.jacketPrimary} 50%, ${outfit.accentGlow} 50%)`,
                      }}
                    />
                    <div>
                      <div className="text-sm font-bold text-white">{outfit.name}</div>
                      <div className="text-xs text-slate-400">{outfit.subtitle}</div>
                    </div>
                  </div>

                  {selected ? (
                    <span className="inline-flex items-center gap-1 rounded-lg bg-cyan-500/20 border border-cyan-400/50 px-3 py-1.5 text-xs font-semibold text-cyan-200">
                      <Check className="h-3.5 w-3.5" />
                      Equipped
                    </span>
                  ) : unlocked ? (
                    <button
                      type="button"
                      onClick={() => onSelectOrUnlockOutfit(outfit.id)}
                      className="rounded-lg bg-slate-800 px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-cyan-600"
                    >
                      Equip
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={!canAfford}
                      onClick={() => onSelectOrUnlockOutfit(outfit.id)}
                      className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-bold tabular-nums transition-colors ${
                        canAfford
                          ? 'bg-amber-500 text-slate-950 hover:bg-amber-400'
                          : 'cursor-not-allowed bg-slate-800 text-slate-500'
                      }`}
                    >
                      <Coins className="h-3.5 w-3.5" />
                      <span>{outfit.cost}</span>
                    </button>
                  )}
                </div>
              );
            })}
      </div>
    </div>
  );
}
