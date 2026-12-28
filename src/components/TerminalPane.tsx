import { useEffect, useRef } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { useGameStore } from '../store/gameStore';
import { FACTION_MAP } from '../engine/data/factions';
import { getNextGoal } from './goalHelper';
import { SignalToast } from './SignalToast';
import type { LogLevel } from '../engine/types';

const LOG_COLORS: Record<LogLevel, string> = {
  sys: 'text-text-muted',
  ok: 'text-accent-emerald',
  cyan: 'text-accent-cyan',
  warn: 'text-accent-amber',
  alert: 'text-accent-red',
  root: 'text-accent-violet',
};

export function TerminalPane() {
  const logs = useGameStore((s) => s.logs);
  const factions = useGameStore((s) => s.factions);
  const unlockedAct = useGameStore((s) => s.unlockedAct);
  const goal = useGameStore(
    useShallow((s) => getNextGoal(s)),
  );
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [logs.length]);

  const primaryFaction = factions.length > 0 ? FACTION_MAP[factions[0]] : null;
  const borderStyle = primaryFaction
    ? { borderColor: `${primaryFaction.accentHex}66` }
    : undefined;

  return (
    <section
      className="flex flex-col flex-1 min-h-0 rounded-lg border border-border-hairline bg-[#070A0F] overflow-hidden"
      style={borderStyle}
      aria-label="System terminal"
    >
      {/* Terminal header */}
      <div className="flex items-center justify-between gap-2 px-3 py-1.5 border-b border-border-hairline bg-bg-card shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <span className="w-2 h-2 rounded-full bg-accent-emerald" />
          <span className="font-mono text-[11px] font-semibold tracking-wider text-text-muted truncate">
            root@kernelzero:~/tty0
          </span>
        </div>
        <span className="font-mono text-[10px] font-semibold tracking-wider text-text-muted uppercase shrink-0">
          ACT {unlockedAct}
          {primaryFaction ? ` · ${primaryFaction.label}` : ''}
        </span>
      </div>

      {/* Zero-Day signal inline chip (Act III+) */}
      <div className="px-2.5 pt-2 empty:hidden shrink-0">
        <SignalToast />
      </div>

      {/* Log stream (max 40 entries in circular buffer) */}
      <div
        ref={scrollRef}
        className="scroller flex-1 min-h-0 overflow-y-auto px-3 py-2 font-mono text-[11px] leading-relaxed space-y-1"
      >
        {logs.map((entry) => (
          <div key={entry.id} className="flex items-start gap-2 break-words">
            <span className="text-slate-600 tabular-nums shrink-0">{entry.ts}</span>
            <span className={LOG_COLORS[entry.level]}>{entry.text}</span>
          </div>
        ))}
      </div>

      {/* Goal Gradient bar */}
      <div className="px-3 py-2 border-t border-border-hairline bg-bg-card/80 shrink-0">
        <div className="flex items-center justify-between gap-2 mb-1">
          <span className={`font-mono text-[10px] font-semibold uppercase tracking-wider truncate ${goal.accentClass}`}>
            {goal.label}
          </span>
          <span className="font-mono tabular-nums text-[10px] text-text-muted shrink-0">
            {goal.currentText} / {goal.targetText}
          </span>
        </div>
        <div className="h-1.5 w-full rounded-full bg-bg-root overflow-hidden">
          <div
            className={`h-full transition-[width] duration-150 ${goal.barClass}`}
            style={{ width: `${Math.max(2, Math.min(100, goal.pct))}%` }}
          />
        </div>
      </div>
    </section>
  );
}
