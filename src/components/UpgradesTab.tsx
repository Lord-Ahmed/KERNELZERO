import { Check } from 'lucide-react';
import { useGameStore } from '../store/gameStore';
import { UPGRADES } from '../engine/data/upgrades';
import { D, formatBytes } from '../engine/decimal';

export function UpgradesTab() {
  const bytes = useGameStore((s) => s.bytes);
  const upgrades = useGameStore((s) => s.upgrades);
  const buyUpgrade = useGameStore((s) => s.buyUpgrade);

  const ownedCount = UPGRADES.filter((u) => upgrades[u.id]).length;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="font-mono text-xs font-bold tracking-widest uppercase text-accent-emerald">
            RESEARCH // EXPLOIT COMPILER
          </h2>
          <p className="text-[11px] text-text-muted mt-0.5">
            One-time byte upgrades that multiply nodes, clicks, or global BPS.
          </p>
        </div>
        <span className="font-mono tabular-nums text-xs font-bold text-text-muted shrink-0">
          {ownedCount}/{UPGRADES.length}
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {UPGRADES.map((u) => {
          const owned = upgrades[u.id];
          const cost = D(u.cost);
          const affordable = !owned && bytes.gte(cost);

          return (
            <button
              key={u.id}
              type="button"
              onClick={() => buyUpgrade(u.id)}
              disabled={owned || !affordable}
              className={`min-h-[82px] text-left rounded-lg border p-3 flex flex-col justify-between gap-1.5 transition-all cursor-pointer disabled:cursor-not-allowed ${
                owned
                  ? 'border-accent-emerald/35 bg-accent-emerald/10 opacity-80'
                  : affordable
                    ? 'border-accent-emerald/70 bg-bg-card hover:bg-bg-elevated active:scale-[0.99]'
                    : 'border-border-hairline bg-bg-card opacity-55'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="font-mono text-xs font-bold text-text-primary truncate">
                    {u.label}
                  </div>
                  <div className="text-[11px] text-text-muted leading-snug mt-0.5">
                    {u.description}
                  </div>
                </div>
                {owned && (
                  <Check className="w-4 h-4 text-accent-emerald shrink-0 mt-0.5" />
                )}
              </div>

              <div className="flex items-center justify-between gap-2 pt-1 border-t border-border-hairline/60">
                <span className="font-mono text-[10px] font-bold text-accent-emerald uppercase">
                  {u.effectLabel}
                </span>
                <span
                  className={`font-mono tabular-nums text-[11px] font-bold ${
                    owned
                      ? 'text-accent-emerald'
                      : affordable
                        ? 'text-text-primary'
                        : 'text-text-muted'
                  }`}
                >
                  {owned ? 'COMPILED' : formatBytes(cost)}
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
