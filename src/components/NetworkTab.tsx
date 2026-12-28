import { useShallow } from 'zustand/react/shallow';
import { Crosshair, Lock, ShieldCheck } from 'lucide-react';
import { useGameStore } from '../store/gameStore';
import { TARGETS } from '../engine/data/targets';
import {
  getTargetMaxHp,
  getTargetReward,
  isTargetUnlocked,
} from '../engine/math';
import { formatBytes, formatNumber } from '../engine/decimal';

export function NetworkTab({ compact = false }: { compact?: boolean }) {
  const selectTarget = useGameStore((s) => s.selectTarget);
  const { activeTargetId, targets, hasAutoHopper, state } = useGameStore(
    useShallow((s) => ({
      activeTargetId: s.activeTargetId,
      targets: s.targets,
      hasAutoHopper: s.kernelNodes.k_auto_t,
      state: s,
    })),
  );

  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <h2 className="font-mono text-xs font-bold tracking-widest uppercase text-accent-cyan">
            NETWORK // TARGETS
          </h2>
          {!compact && (
            <p className="text-[11px] text-text-muted mt-0.5">
              Passive BPS & clicks damage the active firewall to extract 0x Shards.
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
          const unlocked = isTargetUnlocked(state, idx);
          const tState = targets[def.id];
          const maxHp = getTargetMaxHp(def.id, tState.breachCount);
          const reward = getTargetReward(state, def.id, tState.breachCount);
          const remainingHp = maxHp.sub(tState.currentDamage);
          const dmgPct = maxHp.gt(0)
            ? Math.min(100, Math.max(0, tState.currentDamage.div(maxHp).toNumber() * 100))
            : 0;
          const isActive = activeTargetId === def.id;

          if (compact && !unlocked && idx > 0) return null;

          return (
            <button
              key={def.id}
              type="button"
              onClick={() => selectTarget(def.id)}
              disabled={!unlocked}
              className={`min-h-[60px] w-full text-left rounded-lg border p-2.5 flex flex-col gap-1.5 transition-all cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                isActive
                  ? 'border-accent-cyan bg-accent-cyan/10'
                  : unlocked
                    ? 'border-border-hairline bg-bg-card hover:bg-bg-elevated'
                    : 'border-border-hairline bg-bg-root'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    {!unlocked ? (
                      <Lock className="w-3.5 h-3.5 text-text-muted shrink-0" />
                    ) : isActive ? (
                      <Crosshair className="w-3.5 h-3.5 text-accent-cyan shrink-0" />
                    ) : tState.breachCount > 0 ? (
                      <ShieldCheck className="w-3.5 h-3.5 text-accent-emerald shrink-0" />
                    ) : null}
                    <span className="font-mono text-[11px] font-bold text-text-primary truncate">
                      {def.label}
                    </span>
                  </div>
                  <div className="font-mono text-[10px] text-text-muted truncate mt-0.5">
                    {def.host} · Sec Lv.{tState.breachCount + 1}
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <span className="font-mono tabular-nums text-[11px] font-bold text-accent-cyan">
                    +{formatNumber(reward)} 0x
                  </span>
                </div>
              </div>

              {unlocked ? (
                <div className="flex flex-col gap-1">
                  <div className="flex items-center justify-between font-mono tabular-nums text-[10px] text-text-muted">
                    <span>
                      {isActive ? 'ACTIVE' : `${tState.breachCount} breaches`}
                    </span>
                    <span>
                      {formatBytes(remainingHp.lt(0) ? maxHp.mul(0) : remainingHp)} /{' '}
                      {formatBytes(maxHp)}
                    </span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-bg-root overflow-hidden">
                    <div
                      className={`h-full transition-[width] duration-150 ${
                        isActive ? 'bg-accent-cyan' : 'bg-slate-500'
                      }`}
                      style={{ width: `${dmgPct}%` }}
                    />
                  </div>
                </div>
              ) : (
                <span className="font-mono text-[10px] text-text-muted">
                  Breach {TARGETS[idx - 1].label} first to unlock.
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
