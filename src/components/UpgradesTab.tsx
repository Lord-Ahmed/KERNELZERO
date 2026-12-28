import { useMemo, useState } from 'react';
import { Check, Eye, EyeOff, Terminal, Zap } from 'lucide-react';
import { useGameStore } from '../store/gameStore';
import { UPGRADES, type UpgradeDef } from '../engine/data/upgrades';
import { D, formatBytes } from '../engine/decimal';

type UpgradeFilter = 'ALL' | 'NODES' | 'GLOBAL' | 'ACTIVE';

const FILTERS: readonly UpgradeFilter[] = ['ALL', 'NODES', 'GLOBAL', 'ACTIVE'];

function matchesFilter(u: UpgradeDef, filter: UpgradeFilter): boolean {
  switch (filter) {
    case 'ALL':
      return true;
    case 'NODES':
      return u.effect.kind === 'generator';
    case 'GLOBAL':
      return u.effect.kind === 'all_bps';
    case 'ACTIVE':
      return (
        u.effect.kind === 'click' ||
        u.effect.kind === 'crit_chance' ||
        u.effect.kind === 'combo_step'
      );
  }
}

export function UpgradesTab() {
  const [hideCompiled, setHideCompiled] = useState(false);
  const [filter, setFilter] = useState<UpgradeFilter>('ALL');

  const bytes = useGameStore((s) => s.bytes);
  const upgrades = useGameStore((s) => s.upgrades);
  const buyUpgrade = useGameStore((s) => s.buyUpgrade);
  const buyAllAffordableUpgrades = useGameStore((s) => s.buyAllAffordableUpgrades);

  const ownedCount = useMemo(
    () => UPGRADES.reduce((acc, u) => (upgrades[u.id] ? acc + 1 : acc), 0),
    [upgrades],
  );

  // Sequential ascending-cost simulation across ALL upgrades matching buyAllAffordableUpgrades()
  const { affordableCount, totalCost } = useMemo(() => {
    const sorted = [...UPGRADES].sort((a, b) => a.cost - b.cost);
    let remaining = bytes;
    let spent = D(0);
    let count = 0;

    for (const u of sorted) {
      if (upgrades[u.id]) continue;
      const cost = D(u.cost);
      if (remaining.gte(cost)) {
        remaining = remaining.sub(cost);
        spent = spent.add(cost);
        count += 1;
      }
    }

    return { affordableCount: count, totalCost: spent };
  }, [bytes, upgrades]);

  const visibleUpgrades = useMemo(
    () =>
      UPGRADES.filter(
        (u) => matchesFilter(u, filter) && (!hideCompiled || !upgrades[u.id]),
      ),
    [filter, hideCompiled, upgrades],
  );

  const allCompiled = ownedCount === UPGRADES.length;

  return (
    <div className="flex flex-col gap-3">
      {/* Header + Action Controls */}
      <div className="flex flex-col gap-2.5 pb-2 border-b border-border-hairline">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h2 className="font-mono text-xs font-bold tracking-widest uppercase text-accent-emerald">
                RESEARCH // EXPLOIT COMPILER
              </h2>
              <span className="font-mono tabular-nums text-[10px] font-bold px-1.5 py-0.5 rounded bg-bg-root border border-border-hairline text-text-muted">
                {ownedCount}/{UPGRADES.length}
              </span>
            </div>
            <p className="text-[11px] text-text-muted mt-0.5">
              One-time byte subroutines that amplify nodes, active exploits, or global BPS.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setHideCompiled((prev) => !prev)}
              aria-pressed={hideCompiled}
              className={`min-h-[44px] min-w-[44px] px-3 rounded-md border font-mono text-[11px] font-bold flex items-center gap-1.5 transition-colors cursor-pointer ${
                hideCompiled
                  ? 'border-accent-emerald/60 bg-accent-emerald/15 text-accent-emerald'
                  : 'border-slate-700/80 bg-bg-elevated text-text-muted hover:text-text-primary'
              }`}
            >
              {hideCompiled ? (
                <EyeOff className="w-3.5 h-3.5 shrink-0" />
              ) : (
                <Eye className="w-3.5 h-3.5 shrink-0" />
              )}
              <span>HIDE COMPILED</span>
            </button>

            <button
              type="button"
              onClick={() => buyAllAffordableUpgrades()}
              disabled={affordableCount === 0}
              className={`min-h-[44px] min-w-[44px] px-3 rounded-md border font-mono tabular-nums text-[11px] font-bold flex items-center gap-1.5 transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                affordableCount > 0
                  ? 'border-accent-emerald bg-accent-emerald/20 hover:bg-accent-emerald/30 text-emerald-100 active:scale-[0.98]'
                  : 'border-border-hairline bg-bg-elevated text-text-muted'
              }`}
            >
              <Zap className="w-3.5 h-3.5 shrink-0" />
              <span>
                {affordableCount > 0
                  ? `COMPILE ALL (${affordableCount} · ${formatBytes(totalCost)})`
                  : 'COMPILE ALL (0)'}
              </span>
            </button>
          </div>
        </div>

        {/* Category Filter Bar */}
        <div
          className="flex flex-wrap items-center gap-1.5"
          role="group"
          aria-label="Research category filter"
        >
          {FILTERS.map((cat) => {
            const active = filter === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setFilter(cat)}
                aria-pressed={active}
                className={`min-h-[44px] min-w-[44px] px-3 rounded-md border font-mono text-[11px] font-bold tracking-wider transition-colors cursor-pointer ${
                  active
                    ? 'border-accent-emerald/70 bg-accent-emerald/15 text-accent-emerald'
                    : 'border-border-hairline bg-bg-root text-text-muted hover:text-text-primary hover:bg-bg-elevated'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </div>

      {/* Empty state when Hide Compiled hides all visible items */}
      {visibleUpgrades.length === 0 ? (
        <div className="rounded-lg border border-accent-emerald/40 bg-bg-card p-6 flex flex-col items-center justify-center text-center gap-2.5">
          <div className="w-10 h-10 rounded-md border border-accent-emerald/50 bg-accent-emerald/15 flex items-center justify-center text-accent-emerald">
            <Terminal className="w-5 h-5" />
          </div>
          <div className="font-mono text-xs font-bold tracking-widest uppercase text-accent-emerald">
            {allCompiled || filter === 'ALL'
              ? 'ALL EXPLOITS COMPILED'
              : `ALL ${filter} EXPLOITS COMPILED`}
          </div>
          <p className="text-[11px] text-text-muted max-w-sm">
            {allCompiled || filter === 'ALL'
              ? `All ${UPGRADES.length}/${UPGRADES.length} zero-day research subroutines are active in this run.`
              : `Every subroutine in the ${filter} category is compiled. Switch filters to inspect remaining exploits.`}
          </p>
          {!allCompiled && filter !== 'ALL' && (
            <button
              type="button"
              onClick={() => setFilter('ALL')}
              className="min-h-[44px] min-w-[44px] px-3.5 rounded-md border border-accent-emerald/60 bg-accent-emerald/15 hover:bg-accent-emerald/25 text-accent-emerald font-mono text-[11px] font-bold uppercase cursor-pointer"
            >
              SHOW ALL CATEGORIES
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {visibleUpgrades.map((u) => {
            const owned = upgrades[u.id];
            const cost = D(u.cost);
            const affordable = !owned && bytes.gte(cost);

            return (
              <button
                key={u.id}
                type="button"
                onClick={() => buyUpgrade(u.id)}
                disabled={owned || !affordable}
                className={`min-h-[88px] text-left rounded-lg border p-3 flex flex-col justify-between gap-2 transition-all cursor-pointer disabled:cursor-not-allowed ${
                  owned
                    ? 'border-accent-emerald/35 bg-accent-emerald/10 opacity-80'
                    : affordable
                      ? 'border-accent-emerald/75 bg-bg-card hover:bg-bg-elevated hover:border-accent-emerald active:scale-[0.99]'
                      : 'border-border-hairline bg-bg-card opacity-60'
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
                    <span className="w-5 h-5 rounded bg-accent-emerald/20 border border-accent-emerald/40 flex items-center justify-center shrink-0">
                      <Check className="w-3.5 h-3.5 text-accent-emerald" />
                    </span>
                  )}
                </div>

                <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-border-hairline/70">
                  <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-bg-root border border-accent-emerald/30 text-accent-emerald uppercase">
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
      )}
    </div>
  );
}
