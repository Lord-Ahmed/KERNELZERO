import { useShallow } from 'zustand/react/shallow';
import { Crosshair, Lock, ShieldCheck } from 'lucide-react';
import { useGameStore } from '../store/gameStore';
import { TARGETS } from '../engine/data/targets';
import {
  getTargetMaxHp,
  getTargetRewardForCount,
  isTargetBreachUnlocked,
} from '../engine/math';
import { formatBytes, formatNumber } from '../engine/decimal';

export function NetworkTab({ compact = false }: { compact?: boolean }) {
  const selectTarget = useGameStore((s) => s.selectTarget);
  const { activeTargetId, targets, hasAutoHopper, hasExploit } = useGameStore(
    useShallow((s) => ({
      activeTargetId: s.activeTargetId,
      targets: s.targets,
      hasAutoHopper: s.kernelNodes.k_auto_t,
      hasExploit: s.kernelNodes.k_exploit,
    })),
  );

  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex items-center justify-between gap-2 pb-1 border-b border-border-hairline">
        <div className="min-w-0">
          <h2 className="font-mono text-xs font-bold tracking-widest uppercase text-accent-cyan">
            NETWORK // TARGETS
          </h2>
          {!compact && (
            <p className="text-[11px] text-text-muted mt-0.5">
              Passive BPS &amp; payload clicks erode active firewall HP to extract 0x Shards.
            </p>
          )}
        </div>
        {hasAutoHopper && (
          <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded border border-accent-violet/50 bg-accent-violet/15 text-accent-violet shrink-0">
            AUTO-HOP
          </span>
        )}
      </div>

      <div className="flex flex-col gap-2">
        {TARGETS.map((def, idx) => {
          const unlocked = isTargetBreachUnlocked(targets, idx);
          const tState = targets[def.id];
          const maxHp = getTargetMaxHp(def.id, tState.breachCount);
          const reward = getTargetRewardForCount(def.id, tState.breachCount, hasExploit);
          const remainingHp = maxHp.sub(tState.currentDamage);
          const clampedRemaining = remainingHp.lt(0) ? maxHp.mul(0) : remainingHp;
          const dmgPct = maxHp.gt(0)
            ? Math.min(100, Math.max(0, tState.currentDamage.div(maxHp).toNumber() * 100))
            : 0;
          const integrityPct = Math.max(0, 100 - dmgPct);
          const isActive = activeTargetId === def.id;

          if (compact && !unlocked && idx > 0) return null;

          return (
            <button
              key={def.id}
              type="button"
              onClick={() => selectTarget(def.id)}
              disabled={!unlocked}
              className={`min-h-[68px] w-full text-left rounded-lg border p-3 flex flex-col gap-2 transition-all cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                isActive
                  ? 'border-accent-cyan bg-accent-cyan/10 shadow-[inset_0_1px_0_rgba(6,182,212,0.25)]'
                  : unlocked
                    ? 'border-border-hairline hover:border-slate-700 bg-bg-card hover:bg-bg-elevated'
                    : 'border-border-hairline bg-bg-root'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {!unlocked ? (
                      <Lock className="w-3.5 h-3.5 text-text-muted shrink-0" />
                    ) : isActive ? (
                      <Crosshair className="w-3.5 h-3.5 text-accent-cyan shrink-0" />
                    ) : tState.breachCount > 0 ? (
                      <ShieldCheck className="w-3.5 h-3.5 text-accent-emerald shrink-0" />
                    ) : null}
                    <span className="font-mono text-xs font-bold text-text-primary truncate">
                      {def.label}
                    </span>
                    <span
                      className={`font-mono tabular-nums text-[9px] font-bold px-1.5 py-0.5 rounded border ${
                        isActive
                          ? 'border-accent-cyan/50 bg-accent-cyan/15 text-accent-cyan'
                          : 'border-border-hairline bg-bg-elevated text-text-muted'
                      }`}
                    >
                      SEC LV {String(tState.breachCount + 1).padStart(2, '0')}
                    </span>
                  </div>
                  <div className="font-mono tabular-nums text-[10px] text-text-muted truncate mt-0.5">
                    IP: {def.host} · TIER 0{def.tier}
                  </div>
                  {unlocked && (
                    <div className="mt-1 flex items-center gap-1.5 flex-wrap">
                      <span className="font-mono text-[9px] font-bold px-1.5 py-0.5 rounded-xs border border-accent-amber/50 bg-accent-amber/10 text-accent-amber">
                        ICE: {def.iceTag}
                      </span>
                      <span className="font-mono text-[10px] text-text-muted">
                        {def.iceDescription}
                      </span>
                    </div>
                  )}
                </div>

                <div className="text-right shrink-0">
                  <span className="font-mono tabular-nums text-[11px] font-bold px-1.5 py-0.5 rounded bg-bg-root border border-accent-cyan/40 text-accent-cyan">
                    +{formatNumber(reward)} 0x
                  </span>
                </div>
              </div>

              {unlocked ? (
                <div className="rounded bg-bg-root/90 border border-border-hairline/80 p-2 flex flex-col gap-1.5">
                  <div className="flex items-center justify-between gap-2 font-mono tabular-nums text-[10px]">
                    <span
                      className={`font-bold uppercase ${
                        isActive ? 'text-accent-cyan' : 'text-text-muted'
                      }`}
                    >
                      {isActive
                        ? `ACTIVE VECTOR · ${integrityPct.toFixed(0)}% HP`
                        : `${tState.breachCount} BREACH${tState.breachCount === 1 ? '' : 'ES'}`}
                    </span>
                    <span className="text-text-primary font-semibold">
                      {formatBytes(clampedRemaining)} / {formatBytes(maxHp)}
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-sm bg-bg-card border border-border-hairline overflow-hidden">
                    <div
                      className={`h-full transition-[width] duration-150 ${
                        isActive ? 'bg-accent-cyan' : 'bg-slate-500'
                      }`}
                      style={{ width: `${dmgPct}%` }}
                    />
                  </div>
                </div>
              ) : (
                <div className="font-mono text-[10px] text-text-muted px-2 py-1 rounded bg-bg-elevated/60 border border-border-hairline">
                  LOCKED · Breach {TARGETS[idx - 1].label} to unlock vector.
                </div>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
