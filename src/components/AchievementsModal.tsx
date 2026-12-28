import { useMemo } from 'react';
import { Award, Check, Lock, X } from 'lucide-react';
import { useGameStore } from '../store/gameStore';
import { ACHIEVEMENTS } from '../engine/data/achievements';
import { countUnlockedAchievements, getAchievementMultiplier } from '../engine/math';
import { ModalDialog } from './ModalDialog';

export function AchievementsModal() {
  const open = useGameStore((s) => s.achievementsOpen);
  const setOpen = useGameStore((s) => s.setAchievementsOpen);
  const achievements = useGameStore((s) => s.achievements);
  const hasQuantum = useGameStore((s) => s.kernelNodes.k_quantum);
  const state = useGameStore((s) => s);
  const { count, mult } = useMemo(
    () => ({
      count: countUnlockedAchievements(state),
      mult: getAchievementMultiplier(state),
    }),
    [state],
  );

  return (
    <ModalDialog
      open={open}
      onClose={() => setOpen(false)}
      title={`ACHIEVEMENTS (${count}/${ACHIEVEMENTS.length})`}
      subtitle={`Each unlocked badge grants +${hasQuantum ? 8 : 4}% compounding global BPS`}
      accentClass="text-accent-emerald"
      wide
    >
      <div className="flex flex-col gap-3">
        <div className="rounded-md border border-accent-emerald/40 bg-accent-emerald/10 px-3 py-2 flex items-center justify-between font-mono text-xs">
          <span className="text-text-muted uppercase">Active Bonus</span>
          <span className="tabular-nums font-bold text-accent-emerald">
            ×{mult.toNumber().toFixed(2)} Global BPS
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {ACHIEVEMENTS.map((ach) => {
            const unlocked = achievements[ach.id];
            return (
              <div
                key={ach.id}
                className={`rounded-md border p-2.5 flex items-start gap-2.5 ${
                  unlocked
                    ? 'border-accent-emerald/50 bg-accent-emerald/10'
                    : 'border-border-hairline bg-bg-root opacity-60'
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
    </ModalDialog>
  );
}

export function AchievementToastStack() {
  const toasts = useGameStore((s) => s.achievementToasts);
  const dismiss = useGameStore((s) => s.dismissAchievementToast);

  if (toasts.length === 0) return null;

  return (
    <div
      className="fixed top-14 right-3 z-40 flex flex-col gap-2 w-[min(90vw,19rem)] pointer-events-none"
      aria-live="polite"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className="animate-toast-in pointer-events-auto rounded-lg border border-accent-emerald/70 bg-bg-card/95 shadow-xl p-2.5 flex items-start gap-2"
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
            className="w-8 h-8 rounded flex items-center justify-center text-text-muted hover:text-text-primary cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
}
