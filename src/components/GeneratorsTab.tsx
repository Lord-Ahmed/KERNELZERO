import { useShallow } from 'zustand/react/shallow';
import { useGameStore } from '../store/gameStore';
import { GENERATORS } from '../engine/data/generators';
import { CRON_PAIRS, CRON_TIERS } from '../engine/data/shardShop';
import {
  computeBuyQuantity,
  computeProduction,
  getMilestoneMultiplier,
  getNextMilestone,
  isCronUnlocked,
} from '../engine/math';
import { formatBytes, formatRate } from '../engine/decimal';
import type { BuyMode, CronTier } from '../engine/types';

const BUY_MODES: readonly BuyMode[] = ['1', '10', '25', 'NEXT', 'MAX'];

function findCronForGen(genId: string): CronTier | null {
  for (const tier of CRON_TIERS) {
    if (CRON_PAIRS[tier].includes(genId as (typeof CRON_PAIRS)[CronTier][number])) {
      return tier;
    }
  }
  return null;
}

export function GeneratorsTab() {
  const buyMode = useGameStore((s) => s.buyMode);
  const setBuyMode = useGameStore((s) => s.setBuyMode);
  const buyGenerator = useGameStore((s) => s.buyGenerator);
  const toggleCron = useGameStore((s) => s.toggleCron);

  const snapshot = useGameStore(
    useShallow((s) => {
      const prod = computeProduction(s);
      return {
        bytes: s.bytes,
        perGenerator: prod.perGenerator,
        shares: prod.shares,
        generators: s.generators,
        shardItems: s.shardItems,
        permanentCrons: s.permanentCrons,
        cronEnabled: s.cronEnabled,
        hasDiscount: s.kernelNodes.k_discount,
        hasSwarm: s.factions.includes('swarm_ai'),
        hasDeriv: s.shardItems.deriv_link,
        state: s,
      };
    }),
  );

  return (
    <div className="flex flex-col gap-3">
      {/* Header + Buy Mode Selector */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-mono text-xs font-bold tracking-widest uppercase text-accent-emerald">
            NODES // INFRASTRUCTURE
          </h2>
          <p className="text-[11px] text-text-muted mt-0.5">
            Milestones at 10 / 25 / 50 / 100 / 150 / 200 multiply node output.
          </p>
        </div>

        <div
          className="flex items-center rounded-md border border-border-hairline bg-bg-root p-0.5 gap-0.5"
          role="group"
          aria-label="Buy quantity mode"
        >
          {BUY_MODES.map((mode) => {
            const active = buyMode === mode;
            return (
              <button
                key={mode}
                type="button"
                onClick={() => setBuyMode(mode)}
                aria-pressed={active}
                className={`min-h-[36px] min-w-[40px] px-2 rounded font-mono text-[11px] font-bold transition-colors cursor-pointer ${
                  active
                    ? 'bg-accent-emerald/20 text-accent-emerald border border-accent-emerald/40'
                    : 'text-text-muted hover:text-text-primary border border-transparent'
                }`}
              >
                {mode === '1' || mode === '10' || mode === '25' ? `${mode}×` : mode}
              </button>
            );
          })}
        </div>
      </div>

      {/* Generator cards */}
      <div className="flex flex-col gap-2">
        {GENERATORS.map((def) => {
          const gState = snapshot.generators[def.id];
          const totalCount = gState.boughtCount + gState.freeCount;
          const msMult = getMilestoneMultiplier(totalCount);
          const nextMs = getNextMilestone(totalCount);
          const prodBps = snapshot.perGenerator[def.id];
          const sharePct = snapshot.shares[def.id];
          const buyInfo = computeBuyQuantity(snapshot.state, def.id, buyMode);

          const cronTier = findCronForGen(def.id);
          const cronUnlocked = cronTier ? isCronUnlocked(snapshot.state, cronTier) : false;
          const cronOn = cronTier ? snapshot.cronEnabled[cronTier] : false;

          return (
            <div
              key={def.id}
              className="rounded-lg border border-border-hairline bg-bg-card p-3 flex flex-col gap-2"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-bg-elevated text-text-muted border border-border-hairline">
                      {def.shortLabel}
                    </span>
                    <span className="font-mono text-xs sm:text-sm font-bold text-text-primary truncate">
                      {def.label}
                    </span>
                    {msMult > 1 && (
                      <span className="font-mono tabular-nums text-[10px] font-bold px-1.5 py-0.5 rounded bg-accent-emerald/15 text-accent-emerald border border-accent-emerald/30">
                        ×{msMult % 1 === 0 ? msMult.toFixed(0) : msMult.toFixed(1)}
                      </span>
                    )}
                    {cronTier && cronUnlocked && (
                      <button
                        type="button"
                        onClick={() => toggleCron(cronTier)}
                        className={`font-mono text-[10px] font-bold px-1.5 py-0.5 rounded border cursor-pointer transition-colors ${
                          cronOn
                            ? 'border-accent-cyan/50 bg-accent-cyan/15 text-accent-cyan'
                            : 'border-border-hairline bg-bg-root text-text-muted'
                        }`}
                      >
                        CRON {cronOn ? 'ON' : 'OFF'}
                      </button>
                    )}
                  </div>
                  <p className="text-[11px] text-text-muted mt-0.5">{def.description}</p>
                </div>

                {/* Count badge */}
                <div className="text-right shrink-0">
                  <div className="font-mono tabular-nums text-sm font-bold text-text-primary">
                    {totalCount}
                  </div>
                  {gState.freeCount > 0 && (
                    <div className="font-mono tabular-nums text-[10px] text-accent-violet">
                      {gState.boughtCount} + {gState.freeCount} free
                    </div>
                  )}
                </div>
              </div>

              {/* Milestone progress bar + production stats + buy button */}
              <div className="flex items-center justify-between gap-3">
                <div className="flex-1 min-w-0 flex flex-col gap-1">
                  <div className="flex items-center justify-between gap-2 font-mono tabular-nums text-[10px]">
                    <span className="text-text-muted truncate">
                      {formatRate(prodBps)}
                      {sharePct > 0 ? ` (${sharePct.toFixed(1)}%)` : ''}
                    </span>
                    <span className="text-text-muted shrink-0">
                      {nextMs.next ? `MS ${totalCount}/${nextMs.next}` : 'MS MAX'}
                    </span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-bg-root overflow-hidden">
                    <div
                      className="h-full bg-accent-emerald/80 transition-[width] duration-150"
                      style={{ width: `${nextMs.progressPct}%` }}
                    />
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => buyGenerator(def.id)}
                  disabled={!buyInfo.affordable}
                  className={`min-h-[44px] min-w-[104px] px-3 rounded-md border font-mono tabular-nums text-[11px] font-bold flex flex-col items-center justify-center shrink-0 transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                    buyInfo.affordable
                      ? 'border-accent-emerald/70 bg-accent-emerald/15 hover:bg-accent-emerald/25 text-emerald-200 active:scale-[0.98]'
                      : 'border-border-hairline bg-bg-elevated text-text-muted'
                  }`}
                >
                  <span>BUY +{buyInfo.count}</span>
                  <span className="text-[10px] font-semibold">
                    {formatBytes(buyInfo.cost)}
                  </span>
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
