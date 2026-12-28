import { useMemo } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { useGameStore } from '../store/gameStore';
import { GENERATORS, MILESTONES } from '../engine/data/generators';
import { CRON_PAIRS, CRON_TIERS } from '../engine/data/shardShop';
import {
  computeBuyQuantityForGen,
  computeProductionFromInput,
  getMilestoneMultiplier,
  getNextMilestone,
  getTotalMasteryStars,
  isRedlineActive,
} from '../engine/math';
import { formatBytes, formatRate } from '../engine/decimal';
import type { BuyMode, CronTier, GeneratorId } from '../engine/types';

const BUY_MODES: readonly BuyMode[] = ['1', '10', '25', 'NEXT', 'MAX'];

function findCronForGen(genId: GeneratorId): CronTier | null {
  for (const tier of CRON_TIERS) {
    if (CRON_PAIRS[tier].includes(genId)) {
      return tier;
    }
  }
  return null;
}

export function GeneratorsTab() {
  const setBuyMode = useGameStore((s) => s.setBuyMode);
  const buyGenerator = useGameStore((s) => s.buyGenerator);
  const toggleCron = useGameStore((s) => s.toggleCron);

  const {
    bytes,
    buyMode,
    generators,
    upgrades,
    totalEarnedRoot,
    achievements,
    kernelNodes,
    factions,
    shardItems,
    permanentCrons,
    cronEnabled,
    isThrottled,
    breachSurgeActive,
    signalOverclockActive,
    redlineActive,
    equippedHardware,
    siphonHeat,
    masteryStars,
  } = useGameStore(
    useShallow((s) => ({
      bytes: s.bytes,
      buyMode: s.buyMode,
      generators: s.generators,
      upgrades: s.upgrades,
      totalEarnedRoot: s.totalEarnedRoot,
      achievements: s.achievements,
      kernelNodes: s.kernelNodes,
      factions: s.factions,
      shardItems: s.shardItems,
      permanentCrons: s.permanentCrons,
      cronEnabled: s.cronEnabled,
      isThrottled: s.isThrottled,
      breachSurgeActive: s.breachSurgeSec > 0,
      signalOverclockActive: s.signalOverclockSec > 0,
      redlineActive: isRedlineActive(s),
      equippedHardware: s.equippedHardware,
      siphonHeat: s.equippedHardware.cooling === 'cool_siphon' ? Math.round(s.heat) : 0,
      masteryStars: getTotalMasteryStars(s.targets),
    })),
  );

  const prod = useMemo(
    () =>
      computeProductionFromInput({
        generators,
        upgrades,
        totalEarnedRoot,
        achievements,
        kernelNodes,
        factions,
        shardItems,
        isThrottled,
        breachSurgeActive,
        signalOverclockActive,
        redlineActive,
        equippedHardware,
        siphonHeat,
        masteryStars,
      }),
    [
      generators,
      upgrades,
      totalEarnedRoot,
      achievements,
      kernelNodes,
      factions,
      shardItems,
      isThrottled,
      breachSurgeActive,
      signalOverclockActive,
      redlineActive,
      equippedHardware,
      siphonHeat,
      masteryStars,
    ],
  );

  return (
    <div className="flex flex-col gap-3">
      {/* Header + Buy Mode Selector */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-1 border-b border-border-hairline">
        <div>
          <h2 className="font-mono text-xs font-bold tracking-widest uppercase text-accent-emerald">
            NODES // INFRASTRUCTURE
          </h2>
          <p className="text-[11px] text-text-muted mt-0.5">
            Milestones at 10 / 25 / 50 / 100 / 150 / 200 multiply node throughput.
          </p>
        </div>

        <div
          className="flex items-center rounded-md border border-slate-700/80 bg-bg-root p-0.5 gap-0.5"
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
                className={`min-h-[44px] min-w-[44px] px-2.5 rounded font-mono text-[11px] font-bold transition-colors cursor-pointer ${
                  active
                    ? 'bg-accent-emerald/20 text-accent-emerald border border-accent-emerald/50'
                    : 'text-text-muted hover:text-text-primary hover:bg-bg-elevated border border-transparent'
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
          const gState = generators[def.id];
          const totalCount = gState.boughtCount + gState.freeCount;
          const msMult = getMilestoneMultiplier(totalCount);
          const nextMs = getNextMilestone(totalCount);
          const unitBps = prod.unitBps[def.id];
          const prodBps = prod.perGenerator[def.id];
          const sharePct = prod.shares[def.id];
          const buyInfo = computeBuyQuantityForGen(
            bytes,
            generators,
            kernelNodes,
            factions,
            def.id,
            buyMode,
          );

          const cronTier = findCronForGen(def.id);
          const cronUnlocked = cronTier
            ? shardItems[cronTier] || permanentCrons[cronTier]
            : false;
          const cronOn = cronTier ? cronEnabled[cronTier] : false;

          return (
            <article
              key={def.id}
              className="rounded-lg border border-border-hairline hover:border-slate-700 bg-bg-card p-3 flex flex-col gap-2.5 transition-colors"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span
                      className={`font-mono text-[10px] font-bold px-1.5 py-0.5 rounded border ${
                        totalCount > 0
                          ? 'bg-accent-emerald/15 text-accent-emerald border-accent-emerald/40'
                          : 'bg-bg-elevated text-text-muted border-border-hairline'
                      }`}
                    >
                      {def.shortLabel}
                    </span>
                    <h3 className="font-mono text-xs sm:text-sm font-bold text-text-primary truncate">
                      {def.label}
                    </h3>
                    {msMult > 1 && (
                      <span className="font-mono tabular-nums text-[10px] font-bold px-1.5 py-0.5 rounded bg-accent-emerald/15 text-accent-emerald border border-accent-emerald/35">
                        ×{msMult % 1 === 0 ? msMult.toFixed(0) : msMult.toFixed(1)}
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-text-muted mt-0.5 leading-snug">
                    {def.description}
                  </p>
                </div>

                {/* Right-aligned Cron toggle + Count badge */}
                <div className="flex items-center gap-2 shrink-0">
                  {cronTier && cronUnlocked && (
                    <button
                      type="button"
                      onClick={() => toggleCron(cronTier)}
                      aria-pressed={cronOn}
                      aria-label={`Toggle Cron auto-buyer for ${def.label}`}
                      className={`min-h-[44px] min-w-[44px] px-2.5 rounded-md border font-mono text-[10px] font-bold cursor-pointer transition-colors ${
                        cronOn
                          ? 'border-accent-cyan/60 bg-accent-cyan/15 text-accent-cyan'
                          : 'border-border-hairline bg-bg-root text-text-muted hover:text-text-primary'
                      }`}
                    >
                      CRON {cronOn ? 'ON' : 'OFF'}
                    </button>
                  )}

                  <div className="text-right min-w-[44px] px-2 py-1 rounded bg-bg-root border border-border-hairline">
                    <div className="font-mono tabular-nums text-sm font-bold text-text-primary leading-tight">
                      ×{totalCount}
                    </div>
                    {gState.freeCount > 0 && (
                      <div className="font-mono tabular-nums text-[10px] text-accent-violet leading-tight">
                        {gState.boughtCount}+{gState.freeCount}f
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Production metrics + 6 Milestone pips + progress bar + buy button */}
              <div className="flex items-end justify-between gap-3">
                <div className="flex-1 min-w-0 flex flex-col gap-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 font-mono tabular-nums text-[10px]">
                    <div className="flex items-center gap-1.5 text-text-muted truncate">
                      <span className="text-text-primary font-semibold">
                        {formatRate(unitBps)} ea
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="text-accent-emerald font-semibold">
                        {formatRate(prodBps)}
                      </span>
                      <span>({sharePct.toFixed(1)}%)</span>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <div
                        className="flex items-center gap-1"
                        aria-label="Milestones 10, 25, 50, 100, 150, 200"
                      >
                        {MILESTONES.map((m) => {
                          const achieved = totalCount >= m.count;
                          const isNext = nextMs.next === m.count;
                          return (
                            <span
                              key={m.count}
                              title={`Milestone ${m.count}: ×${m.mult}`}
                              className={`w-2 h-2 rounded-[1px] transition-colors ${
                                achieved
                                  ? 'bg-accent-emerald'
                                  : isNext
                                    ? 'bg-bg-elevated border border-accent-emerald/60'
                                    : 'bg-bg-root border border-slate-700'
                              }`}
                            />
                          );
                        })}
                      </div>
                      <span className="text-text-muted">
                        {nextMs.next ? `MS ${totalCount}/${nextMs.next}` : 'MS MAX'}
                      </span>
                    </div>
                  </div>

                  <div className="h-1.5 w-full rounded-full bg-bg-root border border-border-hairline/70 overflow-hidden">
                    <div
                      className="h-full bg-accent-emerald/85 transition-[width] duration-150"
                      style={{ width: `${nextMs.progressPct}%` }}
                    />
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => buyGenerator(def.id)}
                  disabled={!buyInfo.affordable}
                  className={`min-h-[44px] min-w-[108px] px-3 rounded-md border font-mono tabular-nums text-[11px] font-bold flex flex-col items-center justify-center shrink-0 transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                    buyInfo.affordable
                      ? 'border-accent-emerald/75 bg-accent-emerald/15 hover:bg-accent-emerald/25 text-emerald-200 active:scale-[0.98]'
                      : 'border-border-hairline bg-bg-elevated text-text-muted'
                  }`}
                >
                  <span>BUY +{buyInfo.count}</span>
                  <span className="text-[10px] font-semibold">
                    {formatBytes(buyInfo.cost)}
                  </span>
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
