import { Radio } from 'lucide-react';
import { useGameStore } from '../store/gameStore';

export function SignalToast() {
  const activeSignal = useGameStore((s) => s.activeSignal);
  const claimSignal = useGameStore((s) => s.claimSignal);

  if (!activeSignal) return null;

  const pct = Math.max(0, Math.min(100, (activeSignal.remainingSec / activeSignal.totalSec) * 100));
  const rewardHint =
    activeSignal.rewardKind === 'bytes'
      ? '25s BPS Cache'
      : activeSignal.rewardKind === 'shards'
        ? '0x Shard Drop'
        : '20s ×2.5 Overclock';

  return (
    <button
      type="button"
      onClick={() => claimSignal()}
      className="animate-toast-in w-full min-h-[44px] text-left rounded-md border border-accent-cyan/70 bg-accent-cyan/15 hover:bg-accent-cyan/25 transition-colors p-2.5 cursor-pointer overflow-hidden relative"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <Radio className="w-4 h-4 text-accent-cyan shrink-0 animate-pulse-dot" />
          <span className="font-mono text-[11px] font-bold tracking-wider text-accent-cyan truncate">
            [SIGNAL DETECTED: ZERO-DAY DROP]
          </span>
        </div>
        <span className="font-mono tabular-nums text-[11px] font-semibold text-text-primary shrink-0">
          {Math.ceil(activeSignal.remainingSec)}s
        </span>
      </div>
      <div className="flex items-center justify-between mt-1 text-[11px] text-text-muted">
        <span>Tap to decrypt packet</span>
        <span className="font-mono text-accent-cyan">{rewardHint}</span>
      </div>
      <div className="mt-1.5 h-1 w-full bg-bg-root rounded-full overflow-hidden">
        <div
          className="h-full bg-accent-cyan transition-[width] duration-100"
          style={{ width: `${pct}%` }}
        />
      </div>
    </button>
  );
}
