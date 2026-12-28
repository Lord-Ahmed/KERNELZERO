import { useState } from 'react';
import { Check, Lock, RotateCcw, Sparkles } from 'lucide-react';
import { useGameStore } from '../store/gameStore';
import {
  KERNEL_NODES,
  countOwnedInRow,
  isKernelNodeUnlocked,
} from '../engine/data/kernelTree';
import {
  computeClaimableRoot,
  computeNextRootBytes,
  getPrestigePassiveMultiplier,
} from '../engine/math';
import { formatBytes, formatDuration, formatNumber } from '../engine/decimal';
import { ModalDialog } from './ModalDialog';

const ROWS: readonly (1 | 2 | 3 | 4)[] = [1, 2, 3, 4];

const ROW_CONFIG: Record<
  1 | 2 | 3 | 4,
  {
    title: string;
    requiresRow?: 1 | 2 | 3;
    requiresCount?: number;
  }
> = {
  1: { title: 'ROW 1 — CORE FOUNDATION' },
  2: { title: 'ROW 2 — SUBSYSTEMS', requiresRow: 1, requiresCount: 1 },
  3: { title: 'ROW 3 — PROTOCOLS', requiresRow: 2, requiresCount: 2 },
  4: { title: 'ROW 4 — CAPSTONE', requiresRow: 3, requiresCount: 2 },
};

function RowConnector({
  fromRow,
  toRow,
  reqCount,
  ownedCount,
}: {
  fromRow: 1 | 2 | 3;
  toRow: 2 | 3 | 4;
  reqCount: number;
  ownedCount: number;
}) {
  const met = ownedCount >= reqCount;

  return (
    <div
      className="flex flex-col items-center justify-center py-0.5 select-none"
      aria-label={`Row ${toRow} prerequisite: ${ownedCount} of ${reqCount} Row ${fromRow} nodes`}
    >
      {/* Top vertical stem */}
      <div
        className={`w-0.5 h-3 transition-colors ${
          met ? 'bg-accent-violet' : 'bg-slate-700'
        }`}
      />

      {/* Gate status pill + branch rail */}
      <div className="w-full flex items-center justify-center gap-2 px-4">
        <div
          className={`flex-1 max-w-[120px] h-px transition-colors ${
            met ? 'bg-accent-violet/70' : 'bg-slate-700/80'
          }`}
        />
        <span
          className={`font-mono tabular-nums text-[10px] font-bold px-2 py-0.5 rounded border transition-colors ${
            met
              ? 'border-accent-violet/60 bg-accent-violet/15 text-accent-violet'
              : 'border-slate-700 bg-bg-root text-text-muted'
          }`}
        >
          {met
            ? `LINKED · ${ownedCount}/${reqCount} ROW ${fromRow}`
            : `LOCKED · ${ownedCount}/${reqCount} ROW ${fromRow}`}
        </span>
        <div
          className={`flex-1 max-w-[120px] h-px transition-colors ${
            met ? 'bg-accent-violet/70' : 'bg-slate-700/80'
          }`}
        />
      </div>

      {/* Bottom vertical stem */}
      <div
        className={`w-0.5 h-3 transition-colors ${
          met ? 'bg-accent-violet' : 'bg-slate-700'
        }`}
      />
    </div>
  );
}

export function KernelTab() {
  const [confirmOpen, setConfirmOpen] = useState(false);

  const lifetimeBytes = useGameStore((s) => s.lifetimeBytes);
  const rootTokens = useGameStore((s) => s.rootTokens);
  const totalEarnedRoot = useGameStore((s) => s.totalEarnedRoot);
  const prestigeCount = useGameStore((s) => s.prestigeCount);
  const kernelNodes = useGameStore((s) => s.kernelNodes);
  const singularityCompleted = useGameStore((s) => s.singularityCompleted);
  const singularityModalShown = useGameStore((s) => s.singularityModalShown);
  const totalPlaySec = useGameStore((s) => s.stats.totalPlaySec);
  const totalBreaches = useGameStore((s) => s.stats.totalBreaches);
  const buyKernelNode = useGameStore((s) => s.buyKernelNode);
  const wipeAndReboot = useGameStore((s) => s.wipeAndReboot);
  const dismissSingularityModal = useGameStore((s) => s.dismissSingularityModal);

  const claimable = computeClaimableRoot(lifetimeBytes, totalEarnedRoot);
  const nextRoot = computeNextRootBytes(lifetimeBytes, totalEarnedRoot);
  const passiveMult = getPrestigePassiveMultiplier(totalEarnedRoot);

  const nextRootPct = nextRoot.targetLifetimeBytes.gt(0)
    ? Math.min(
        100,
        Math.max(
          0,
          nextRoot.targetLifetimeBytes
            .sub(nextRoot.remainingBytes)
            .div(nextRoot.targetLifetimeBytes)
            .toNumber() * 100,
        ),
      )
    : 0;

  const rowOwnedCounts: Record<1 | 2 | 3 | 4, number> = {
    1: countOwnedInRow(kernelNodes, 1),
    2: countOwnedInRow(kernelNodes, 2),
    3: countOwnedInRow(kernelNodes, 3),
    4: countOwnedInRow(kernelNodes, 4),
  };

  const handleConfirmWipe = () => {
    setConfirmOpen(false);
    wipeAndReboot();
  };

  return (
    <div className="flex flex-col gap-4">
      {/* Wipe & Reboot Panel */}
      <section className="rounded-lg border border-accent-violet/55 bg-bg-card p-3.5 flex flex-col gap-3">
        <div className="flex flex-wrap items-start justify-between gap-2 pb-2 border-b border-border-hairline">
          <div>
            <h2 className="font-mono text-xs font-bold tracking-widest uppercase text-accent-violet">
              KERNEL // WIPE &amp; REBOOT
            </h2>
            <p className="text-[11px] text-text-muted mt-0.5">
              Every earned #ROOT grants +8% passive BPS &amp; click power permanently (even after spending).
            </p>
          </div>
          <div className="text-right font-mono tabular-nums px-2 py-1 rounded bg-bg-root border border-accent-violet/40">
            <div className="text-sm font-bold text-accent-violet">
              {formatNumber(rootTokens)} #ROOT
            </div>
            <div className="text-[10px] text-text-muted">
              Passive ×{passiveMult.toNumber().toFixed(2)} ({totalEarnedRoot} total)
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 font-mono tabular-nums text-[11px]">
          <div className="rounded-md bg-bg-root border border-border-hairline p-2.5">
            <div className="text-[10px] text-text-muted uppercase">Lifetime Bytes</div>
            <div className="font-bold text-text-primary mt-0.5">
              {formatBytes(lifetimeBytes)}
            </div>
          </div>
          <div className="rounded-md bg-bg-root border border-accent-violet/40 p-2.5">
            <div className="text-[10px] text-accent-violet uppercase">Claimable #ROOT</div>
            <div className="font-bold text-accent-violet mt-0.5">+{claimable}</div>
          </div>
          <div className="rounded-md bg-bg-root border border-border-hairline p-2.5 col-span-2 sm:col-span-1">
            <div className="text-[10px] text-text-muted uppercase">
              Next +1 #ROOT At
            </div>
            <div className="font-bold text-text-primary mt-0.5">
              {formatBytes(nextRoot.targetLifetimeBytes)}
            </div>
            <div className="text-[10px] text-text-muted">
              {formatBytes(nextRoot.remainingBytes)} remaining
            </div>
          </div>
        </div>

        {/* Next +1 #ROOT Progress Bar */}
        <div className="rounded-md bg-bg-root border border-border-hairline p-2.5 flex flex-col gap-1.5">
          <div className="flex items-center justify-between font-mono tabular-nums text-[10px]">
            <span className="text-text-muted uppercase">
              Next #ROOT Progress (Target #{nextRoot.nextTotalRoot})
            </span>
            <span className="text-accent-violet font-bold">
              {nextRootPct.toFixed(1)}%
            </span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-bg-card border border-border-hairline overflow-hidden">
            <div
              className="h-full bg-accent-violet transition-[width] duration-150"
              style={{ width: `${nextRootPct}%` }}
            />
          </div>
        </div>

        <button
          type="button"
          onClick={() => setConfirmOpen(true)}
          disabled={claimable < 1}
          className="min-h-[48px] w-full rounded-md border border-accent-violet bg-accent-violet/20 hover:bg-accent-violet/30 text-purple-100 font-mono text-xs font-bold tracking-wider flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
        >
          <RotateCcw className="w-4 h-4" />
          <span>
            {claimable >= 1
              ? `WIPE & REBOOT (+${claimable} #ROOT)`
              : 'REQUIRES 25 MB LIFETIME FOR FIRST #ROOT'}
          </span>
        </button>
      </section>

      {/* Hierarchical Kernel Tree */}
      <section className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2 pb-1 border-b border-border-hairline">
          <div>
            <h2 className="font-mono text-xs font-bold tracking-widest uppercase text-accent-violet">
              KERNEL // ROOT ACCESS TREE
            </h2>
            <p className="text-[11px] text-text-muted mt-0.5">
              Permanent architectural nodes persisting across all Wipe &amp; Reboot cycles.
            </p>
          </div>
          {singularityCompleted && (
            <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded border border-accent-emerald/50 bg-accent-emerald/15 text-accent-emerald shrink-0">
              SINGULARITY ACHIEVED
            </span>
          )}
        </div>

        <div className="flex flex-col">
          {ROWS.map((row) => {
            const cfg = ROW_CONFIG[row];
            const rowNodes = KERNEL_NODES.filter((n) => n.row === row);
            const reqRow = cfg.requiresRow;
            const reqCount = cfg.requiresCount;
            const reqOwned = reqRow ? rowOwnedCounts[reqRow] : 0;
            const rowUnlocked = !reqRow || !reqCount || reqOwned >= reqCount;
            const rowOwned = rowOwnedCounts[row];

            return (
              <div key={row} className="flex flex-col">
                {reqRow && reqCount && (
                  <RowConnector
                    fromRow={reqRow}
                    toRow={row as 2 | 3 | 4}
                    reqCount={reqCount}
                    ownedCount={reqOwned}
                  />
                )}

                <div
                  className={`rounded-lg border p-3 flex flex-col gap-2.5 transition-colors ${
                    rowUnlocked
                      ? 'border-border-hairline bg-bg-card/70'
                      : 'border-border-hairline/60 bg-bg-root/70'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-[10px] font-bold tracking-wider text-text-muted uppercase">
                      {cfg.title}
                    </span>

                    <div className="flex items-center gap-1.5 font-mono tabular-nums text-[10px] font-bold">
                      {!rowUnlocked && reqRow && reqCount ? (
                        <span className="px-1.5 py-0.5 rounded border border-slate-700 bg-bg-root text-text-muted flex items-center gap-1">
                          <Lock className="w-3 h-3" />
                          LOCKED · {reqOwned}/{reqCount} ROW {reqRow}
                        </span>
                      ) : (
                        <span className="px-1.5 py-0.5 rounded border border-accent-violet/45 bg-accent-violet/10 text-accent-violet">
                          {rowOwned}/{rowNodes.length} INSTALLED
                        </span>
                      )}
                    </div>
                  </div>

                  <div
                    className={`grid gap-2 ${
                      row === 4
                        ? 'grid-cols-1'
                        : row === 3
                          ? 'grid-cols-1 sm:grid-cols-3'
                          : 'grid-cols-1 sm:grid-cols-2'
                    }`}
                  >
                    {rowNodes.map((node) => {
                      const owned = kernelNodes[node.id];
                      const unlocked = isKernelNodeUnlocked(kernelNodes, node.id);
                      const affordable = !owned && unlocked && rootTokens >= node.cost;
                      const isCapstone = node.id === 'k_singul';

                      return (
                        <button
                          key={node.id}
                          type="button"
                          onClick={() => buyKernelNode(node.id)}
                          disabled={owned || !unlocked || !affordable}
                          className={`min-h-[92px] text-left rounded-lg border p-3 flex flex-col justify-between gap-2 transition-all cursor-pointer disabled:cursor-not-allowed ${
                            owned
                              ? 'border-accent-violet/65 bg-accent-violet/15'
                              : isCapstone && affordable
                                ? 'border-accent-amber bg-accent-amber/15 hover:bg-accent-amber/25'
                                : affordable
                                  ? 'border-accent-violet/80 bg-bg-card hover:bg-bg-elevated'
                                  : unlocked
                                    ? 'border-border-hairline bg-bg-card opacity-70'
                                    : 'border-border-hairline bg-bg-root opacity-50'
                          }`}
                        >
                          <div>
                            <div className="flex items-start justify-between gap-2">
                              <span className="font-mono text-xs font-bold text-text-primary flex items-center gap-1.5">
                                {isCapstone && (
                                  <Sparkles className="w-3.5 h-3.5 text-accent-amber shrink-0" />
                                )}
                                {!unlocked && (
                                  <Lock className="w-3 h-3 text-text-muted shrink-0" />
                                )}
                                <span>{node.label}</span>
                              </span>
                              {owned && (
                                <Check className="w-4 h-4 text-accent-violet shrink-0" />
                              )}
                            </div>
                            <p className="text-[11px] text-text-muted mt-1 leading-snug">
                              {node.description}
                            </p>
                          </div>

                          <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-border-hairline/60 font-mono text-[10px]">
                            <span className="text-text-muted uppercase">
                              {!unlocked && node.requiresRow && node.requiresCount
                                ? `LOCKED · ${reqOwned}/${node.requiresCount} ROW ${node.requiresRow}`
                                : node.branch}
                            </span>
                            <span
                              className={`tabular-nums font-bold shrink-0 ${
                                owned
                                  ? 'text-accent-violet'
                                  : affordable
                                    ? 'text-text-primary'
                                    : 'text-text-muted'
                              }`}
                            >
                              {owned ? 'INSTALLED' : `${formatNumber(node.cost)} #ROOT`}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Wipe Confirmation Modal */}
      <ModalDialog
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        title="CONFIRM WIPE & REBOOT"
        subtitle={`Exfiltrate +${claimable} #ROOT permanent tokens`}
        accentClass="text-accent-violet"
      >
        <div className="flex flex-col gap-3 text-xs">
          <div className="rounded-md border border-accent-red/40 bg-accent-red/10 p-3">
            <div className="font-mono font-bold text-accent-red uppercase mb-1">
              Will Reset
            </div>
            <p className="text-text-primary/90 leading-relaxed">
              Current Bytes, generators (T1–T8), Research Upgrades, Network Target progress,
              0x Shards, Factions, and Heat.
              {!kernelNodes.k_persist &&
                ' Shard Shop items (including Cron Auto-Buyers) also reset.'}
            </p>
          </div>
          <div className="rounded-md border border-accent-emerald/40 bg-accent-emerald/10 p-3">
            <div className="font-mono font-bold text-accent-emerald uppercase mb-1">
              Will Keep Forever
            </div>
            <p className="text-text-primary/90 leading-relaxed">
              All #ROOT tokens (+{claimable} new, total {totalEarnedRoot + claimable}),
              Kernel Tree nodes, Achievements, Lifetime Bytes, Overclock Flux bank,
              and all 4 Acts unlocked immediately.
              {kernelNodes.k_persist &&
                ' Immutable Cron: unlocked Cron Auto-Buyers persist!'}
            </p>
          </div>

          <div className="flex items-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => setConfirmOpen(false)}
              autoFocus
              className="flex-1 min-h-[44px] rounded-md border border-border-hairline bg-bg-elevated text-text-primary font-mono text-xs font-bold cursor-pointer"
            >
              CANCEL
            </button>
            <button
              type="button"
              onClick={handleConfirmWipe}
              className="flex-1 min-h-[44px] rounded-md border border-accent-violet bg-accent-violet/25 hover:bg-accent-violet/35 text-purple-100 font-mono text-xs font-bold cursor-pointer"
            >
              WIPE (+{claimable} #ROOT)
            </button>
          </div>
        </div>
      </ModalDialog>

      {/* Project Singularity Victory Modal */}
      <ModalDialog
        open={singularityModalShown}
        onClose={dismissSingularityModal}
        title="PROJECT SINGULARITY // COMPLETE"
        subtitle="Global kernel override achieved"
        accentClass="text-accent-amber"
      >
        <div className="flex flex-col gap-3 text-xs">
          <p className="text-text-primary leading-relaxed">
            You breached the global backbone and activated autonomous kernel control.
            The <span className="font-mono font-bold text-accent-amber">×5.0</span> capstone
            multiplier is now live.
          </p>
          <div className="grid grid-cols-2 gap-2 font-mono tabular-nums">
            <div className="rounded-md bg-bg-root border border-border-hairline p-2.5">
              <div className="text-[10px] text-text-muted">LIFETIME BYTES</div>
              <div className="text-sm font-bold text-accent-emerald mt-0.5">
                {formatBytes(lifetimeBytes)}
              </div>
            </div>
            <div className="rounded-md bg-bg-root border border-border-hairline p-2.5">
              <div className="text-[10px] text-text-muted">TOTAL #ROOT</div>
              <div className="text-sm font-bold text-accent-violet mt-0.5">
                {formatNumber(totalEarnedRoot)}
              </div>
            </div>
            <div className="rounded-md bg-bg-root border border-border-hairline p-2.5">
              <div className="text-[10px] text-text-muted">REBOOTS</div>
              <div className="text-sm font-bold text-text-primary mt-0.5">{prestigeCount}</div>
            </div>
            <div className="rounded-md bg-bg-root border border-border-hairline p-2.5">
              <div className="text-[10px] text-text-muted">TIME / BREACHES</div>
              <div className="text-sm font-bold text-accent-cyan mt-0.5">
                {formatDuration(totalPlaySec)} · {totalBreaches}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={dismissSingularityModal}
            className="min-h-[48px] w-full rounded-md border border-accent-emerald bg-accent-emerald/20 hover:bg-accent-emerald/30 text-emerald-100 font-mono text-xs font-bold tracking-wider cursor-pointer"
          >
            CONTINUE IN ENDLESS MODE
          </button>
        </div>
      </ModalDialog>
    </div>
  );
}
