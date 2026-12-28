import { CheckCircle2, ClipboardCheck, RefreshCw } from 'lucide-react';
import { useShallow } from 'zustand/react/shallow';
import { useGameStore } from '../store/gameStore';
import { D, formatBytes, formatDuration, formatNumber } from '../engine/decimal';
import type { ContractCategory, ContractSlot } from '../engine/types';

function getCategoryClasses(category: ContractCategory): string {
  switch (category) {
    case 'RECON':
      return 'border-accent-emerald/50 bg-accent-emerald/15 text-accent-emerald';
    case 'INTRUSION':
      return 'border-accent-cyan/50 bg-accent-cyan/15 text-accent-cyan';
    case 'OVERCLOCK':
      return 'border-accent-amber/50 bg-accent-amber/15 text-accent-amber';
  }
}

function getProgressBarClass(category: ContractCategory, completed: boolean): string {
  if (completed) return 'bg-accent-emerald';
  switch (category) {
    case 'RECON':
      return 'bg-accent-emerald/85';
    case 'INTRUSION':
      return 'bg-accent-cyan/85';
    case 'OVERCLOCK':
      return 'bg-accent-amber/85';
  }
}

function getContractProgressMetrics(slot: ContractSlot): {
  pct: number;
  label: string;
} {
  if (slot.kind === 'earn_bytes') {
    const targetBytes = slot.targetBytes ?? D(0);
    const progressBytes = slot.progressBytes ?? D(0);

    let pct = 0;
    if (slot.completed || targetBytes.lte(0) || progressBytes.gte(targetBytes)) {
      pct = 100;
    } else {
      const ratio = progressBytes.div(targetBytes).mul(100).toNumber();
      pct = Number.isFinite(ratio) ? Math.min(99.9, Math.max(0, ratio)) : 0;
    }

    const displayProgress =
      targetBytes.gt(0) && progressBytes.gt(targetBytes) ? targetBytes : progressBytes;

    return {
      pct,
      label: `${formatBytes(displayProgress)} / ${formatBytes(targetBytes)}`,
    };
  }

  const pct =
    slot.completed || slot.targetValue <= 0
      ? 100
      : Math.min(100, Math.max(0, (slot.progress / slot.targetValue) * 100));

  const unitSuffix = slot.kind === 'hold_redline' ? 's' : '';
  return {
    pct,
    label: `${Math.floor(slot.progress)} / ${slot.targetValue}${unitSuffix}`,
  };
}

export function OpsTab() {
  const contractsCompleted = useGameStore((s) => s.stats.contractsCompleted);
  const { contracts, claimContract, rerollContract } = useGameStore(
    useShallow((s) => ({
      contracts: s.contracts,
      claimContract: s.claimContract,
      rerollContract: s.rerollContract,
    })),
  );

  const readyCount = contracts.reduce((acc, c) => (c.completed ? acc + 1 : acc), 0);

  return (
    <div className="flex flex-col gap-3">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-border-hairline">
        <div className="min-w-0">
          <h2 className="font-mono text-xs font-bold tracking-widest uppercase text-accent-cyan flex items-center gap-1.5">
            <ClipboardCheck className="w-4 h-4 shrink-0" />
            <span>OPS // TACTICAL CONTRACTS</span>
          </h2>
          <p className="text-[11px] text-text-muted mt-0.5">
            Complete live intrusion directives to extract Bytes, 0x Shards, and Overclock Flux.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 font-mono tabular-nums text-[10px] font-bold shrink-0">
          <span className="px-2 py-1 rounded bg-bg-root border border-border-hairline text-text-muted">
            COMPLETED: <span className="text-text-primary">{formatNumber(contractsCompleted)}</span>
          </span>
          <span
            className={`px-2 py-1 rounded border ${
              readyCount > 0
                ? 'border-accent-emerald/60 bg-accent-emerald/15 text-accent-emerald'
                : 'border-border-hairline bg-bg-root text-text-muted'
            }`}
          >
            READY: {readyCount}/{contracts.length}
          </span>
        </div>
      </div>

      {/* Contract Cards */}
      <div className="flex flex-col gap-2.5">
        {contracts.map((slot) => {
          const { pct, label } = getContractProgressMetrics(slot);
          const cooldownSec = Math.ceil(Math.max(0, slot.rerollCooldownSec));
          const rerollDisabled = slot.completed || slot.rerollCooldownSec > 0;

          return (
            <article
              key={slot.id}
              className={`rounded-lg border p-3 flex flex-col gap-2.5 transition-colors ${
                slot.completed
                  ? 'bracket-panel border-accent-emerald/80 bg-accent-emerald/5'
                  : 'border-border-hairline hover:border-border-active bg-bg-card'
              }`}
            >
              {/* Card Header */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className={`font-mono text-[10px] font-bold px-1.5 py-0.5 rounded border uppercase shrink-0 ${getCategoryClasses(
                      slot.category,
                    )}`}
                  >
                    {slot.category}
                  </span>
                  <h3 className="font-mono text-xs sm:text-sm font-bold text-text-primary truncate">
                    {slot.title}
                  </h3>
                </div>

                <span
                  className={`font-mono tabular-nums text-[11px] font-bold shrink-0 ${
                    slot.completed ? 'text-accent-emerald' : 'text-text-primary'
                  }`}
                >
                  {label}
                </span>
              </div>

              {/* Description & Status */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-[11px] text-text-muted leading-snug">
                  {slot.description}
                </p>
                <span
                  className={`font-mono text-[10px] font-bold uppercase shrink-0 ${
                    slot.completed ? 'text-accent-emerald' : 'text-text-muted'
                  }`}
                >
                  {slot.completed ? 'READY TO CLAIM' : 'IN PROGRESS'}
                </span>
              </div>

              {/* Progress Meter */}
              <div className="h-2 w-full rounded-sm bg-bg-root border border-border-hairline overflow-hidden">
                <div
                  className={`h-full transition-[width] duration-150 ${getProgressBarClass(
                    slot.category,
                    slot.completed,
                  )}`}
                  style={{ width: `${pct}%` }}
                />
              </div>

              {/* Rewards + Actions */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-border-hairline/70">
                <div className="flex flex-wrap items-center gap-1.5 font-mono tabular-nums text-[10px] font-bold">
                  <span className="px-1.5 py-0.5 rounded bg-bg-root border border-accent-emerald/35 text-accent-emerald">
                    +{formatBytes(slot.rewardBytes)}
                  </span>
                  {slot.rewardShards > 0 && (
                    <span className="px-1.5 py-0.5 rounded bg-bg-root border border-accent-cyan/35 text-accent-cyan">
                      +{formatNumber(slot.rewardShards)} 0x
                    </span>
                  )}
                  {slot.rewardFluxSec > 0 && (
                    <span className="px-1.5 py-0.5 rounded bg-bg-root border border-accent-amber/35 text-accent-amber">
                      +{formatDuration(slot.rewardFluxSec)} FLUX
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => rerollContract(slot.id)}
                    disabled={rerollDisabled}
                    className="min-h-[44px] min-w-[44px] px-3 rounded-md border border-border-active bg-bg-elevated hover:border-accent-cyan text-text-primary font-mono tabular-nums text-[11px] font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    <RefreshCw className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      {cooldownSec > 0 ? `REROLL (${cooldownSec}s)` : 'REROLL'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => claimContract(slot.id)}
                    disabled={!slot.completed}
                    className={`min-h-[44px] min-w-[44px] px-3.5 rounded-md border font-mono text-[11px] font-bold uppercase inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                      slot.completed
                        ? 'border-accent-emerald bg-accent-emerald/25 hover:bg-accent-emerald/35 text-emerald-100 active:scale-[0.98]'
                        : 'border-border-hairline bg-bg-elevated text-text-muted'
                    }`}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                    <span>CLAIM REWARD</span>
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
