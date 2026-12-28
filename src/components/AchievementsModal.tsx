import { useEffect, useMemo } from 'react';
import { Award, Check, Lock, X } from 'lucide-react';
import { useShallow } from 'zustand/react/shallow';
import { useGameStore } from '../store/gameStore';
import { ACHIEVEMENTS } from '../engine/data/achievements';
import {
  countUnlockedAchievementsMap,
  getAchievementMultiplierByCount,
} from '../engine/math';
import { ModalDialog } from './ModalDialog';

function AchievementsContent() {
  const { achievements, hasQuantum } = useGameStore(
    useShallow((s) => ({
      achievements: s.achievements,
      hasQuantum: s.kernelNodes.k_quantum,
    })),
  );

  const { count, mult } = useMemo(() => {
    const unlocked = countUnlockedAchievementsMap(achievements);
    return {
      count: unlocked,
      mult: getAchievementMultiplierByCount(unlocked, hasQuantum),
    };
  }, [achievements, hasQuantum]);

  return (
    <div className="flex flex-col gap-3">
      <div className="bracket-panel rounded-sm border border-accent-emerald/40 bg-accent-emerald/10 px-3 py-2.5 flex items-center justify-between gap-2 font-mono text-xs">
        <div className="flex flex-col gap-0.5">
          <span className="text-[10px] text-text-muted uppercase tracking-wider">
            Badge Matrix Progress ({count}/{ACHIEVEMENTS.length})
          </span>
          <span className="text-[11px] text-text-primary">
            +{hasQuantum ? 8 : 4}% compounding global BPS per badge
          </span>
        </div>
        <span className="tabular-nums font-bold text-sm text-accent-emerald shrink-0">
          ×{mult.toNumber().toFixed(2)} BPS
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {ACHIEVEMENTS.map((ach) => {
          const unlocked = achievements[ach.id];
          return (
            <div
              key={ach.id}
              className={`rounded-sm border p-2.5 flex items-start gap-2.5 ${
                unlocked
                  ? 'border-accent-emerald/50 bg-accent-emerald/10'
                  : 'border-border-hairline bg-bg-root opacity-65'
              }`}
            >
              <div className="mt-0.5 shrink-0">
                {unlocked ? (
                  <Check className="w-4 h-4 text-accent-emerald" />
                ) : (
                  <Lock className="w-4 h-4 text-text-muted" />
                )}
              </div>
              <div className="min-w-0">
                <div className="font-mono text-xs font-bold text-text-primary truncate">
                  {ach.title}
                </div>
                <div className="text-[11px] text-text-muted mt-0.5 leading-snug">
                  {ach.description}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function AchievementsModal() {
  const open = useGameStore((s) => s.achievementsOpen);
  const setOpen = useGameStore((s) => s.setAchievementsOpen);

  return (
    <ModalDialog
      open={open}
      onClose={() => setOpen(false)}
      title="ACHIEVEMENTS // BADGE MATRIX"
      subtitle="Unlocked badges grant compounding global BPS"
      accentClass="text-accent-emerald"
      wide
    >
      {open && <AchievementsContent />}
    </ModalDialog>
  );
}

export function AchievementToastStack() {
  const toasts = useGameStore((s) => s.achievementToasts);
  const dismiss = useGameStore((s) => s.dismissAchievementToast);

  useEffect(() => {
    if (toasts.length === 0) return;
    const timers = toasts.map((toast) =>
      window.setTimeout(() => {
        dismiss(toast.id);
      }, 4500),
    );
    return () => {
      for (const tid of timers) window.clearTimeout(tid);
    };
  }, [toasts, dismiss]);

  if (toasts.length === 0) return null;

  const visibleToasts = toasts.slice(-2);

  return (
    <div
      className="fixed bottom-[136px] right-2.5 sm:bottom-4 sm:right-4 z-40 flex flex-col gap-2 w-[min(90vw,19rem)] pointer-events-none"
      aria-live="polite"
    >
      {visibleToasts.map((toast) => (
        <div
          key={toast.id}
          className="animate-toast-in pointer-events-auto rounded-sm border border-accent-emerald/70 bg-bg-card/95 shadow-xl p-2.5 flex items-start gap-2"
        >
          <Award className="w-4 h-4 text-accent-emerald shrink-0 mt-0.5" />
          <div className="min-w-0 flex-1">
            <div className="font-mono text-[10px] font-bold uppercase text-accent-emerald tracking-wider">
              Achievement Unlocked
            </div>
            <div className="font-mono text-xs font-bold text-text-primary truncate">
              {toast.title}
            </div>
            <div className="text-[11px] text-text-muted truncate">{toast.description}</div>
          </div>
          <button
            type="button"
            onClick={() => dismiss(toast.id)}
            aria-label="Dismiss notification"
            className="min-w-[44px] min-h-[44px] w-11 h-11 rounded-sm flex items-center justify-center text-text-muted hover:text-text-primary cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      ))}
    </div>
  );
}
