import { useCallback, useEffect, useRef, useState } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { Cpu, Flame, ShieldAlert, Terminal, Trash2 } from 'lucide-react';
import { useGameStore } from '../store/gameStore';
import { computeProduction, getHeatParams } from '../engine/math';
import { formatBytes } from '../engine/decimal';

interface FloatPopup {
  id: number;
  text: string;
  xPct: number;
}

export function ActionDock() {
  const unlockedAct = useGameStore((s) => s.unlockedAct);
  const heat = useGameStore((s) => s.heat);
  const isThrottled = useGameStore((s) => s.isThrottled);
  const throttleRemainingSec = useGameStore((s) => s.throttleRemainingSec);
  const breachCooldownSec = useGameStore((s) => s.breachCooldownSec);
  const hasScrubber = useGameStore((s) => s.shardItems.scrubber);
  const injectPayload = useGameStore((s) => s.injectPayload);
  const flushLogs = useGameStore((s) => s.flushLogs);
  const setBreachOpen = useGameStore((s) => s.setBreachOpen);

  const { clickPower, redlineMin, redlineMax, redlineBonus, isInRedline } = useGameStore(
    useShallow((s) => {
      const prod = computeProduction(s);
      const hp = getHeatParams(s);
      return {
        clickPower: prod.clickPower,
        redlineMin: hp.redlineMin,
        redlineMax: hp.redlineMax,
        redlineBonus: hp.redlineBonus,
        isInRedline: hp.isInRedline,
      };
    }),
  );

  // Local high-frequency floating numbers (never stored in Zustand)
  const [popups, setPopups] = useState<FloatPopup[]>([]);
  const nextPopupId = useRef(1);
  const timeoutsRef = useRef<number[]>([]);

  useEffect(() => {
    const timers = timeoutsRef.current;
    return () => {
      for (const id of timers) window.clearTimeout(id);
    };
  }, []);

  const handleInject = useCallback(() => {
    const res = injectPayload();
    const id = nextPopupId.current;
    nextPopupId.current += 1;
    const xPct = 28 + Math.random() * 44;
    setPopups((prev) => [...prev.slice(-6), { id, text: `+${res.gained}`, xPct }]);
    const tid = window.setTimeout(() => {
      setPopups((prev) => prev.filter((p) => p.id !== id));
    }, 700);
    timeoutsRef.current.push(tid);
  }, [injectPayload]);

  const handleFlush = useCallback(() => {
    const res = flushLogs();
    const id = nextPopupId.current;
    nextPopupId.current += 1;
    setPopups((prev) => [
      ...prev.slice(-6),
      {
        id,
        text: res.ghostEvasion ? `GHOST +${res.bonusBytes}` : '-35% TRACE',
        xPct: 50,
      },
    ]);
    const tid = window.setTimeout(() => {
      setPopups((prev) => prev.filter((p) => p.id !== id));
    }, 850);
    timeoutsRef.current.push(tid);
  }, [flushLogs]);

  const breachReady = unlockedAct >= 2 && breachCooldownSec <= 0;
  const heatRounded = Math.round(heat);

  return (
    <div className="w-full shrink-0 border-t lg:border-t-0 border-border-hairline bg-bg-card lg:bg-transparent px-2.5 py-2 lg:px-0 lg:py-0 lg:pt-2.5 flex flex-col gap-2">
      {/* Trace / Heat Bar (Act II+) */}
      {unlockedAct >= 2 && (
        <div className="rounded-md border border-border-hairline bg-bg-card p-2">
          <div className="flex items-center justify-between gap-2 mb-1">
            <div className="flex items-center gap-1.5 min-w-0">
              {isThrottled ? (
                <ShieldAlert className="w-3.5 h-3.5 text-accent-red shrink-0" />
              ) : isInRedline ? (
                <Flame className="w-3.5 h-3.5 text-accent-amber shrink-0" />
              ) : (
                <Flame className="w-3.5 h-3.5 text-text-muted shrink-0" />
              )}
              <span
                className={`font-mono text-[10px] font-bold uppercase tracking-wider truncate ${
                  isThrottled
                    ? 'text-accent-red'
                    : isInRedline
                      ? 'text-accent-amber'
                      : 'text-text-muted'
                }`}
              >
                {isThrottled
                  ? `THROTTLE -50% (${Math.ceil(throttleRemainingSec)}s${hasScrubber ? ' · SCRUB' : ''})`
                  : isInRedline
                    ? `REDLINE OVERCLOCK ACTIVE (+${Math.round(redlineBonus * 100)}%)`
                    : `TRACE / HEAT · REDLINE ${redlineMin}–${redlineMax}%`}
              </span>
            </div>
            <span
              className={`font-mono tabular-nums text-[11px] font-bold shrink-0 ${
                isThrottled
                  ? 'text-accent-red'
                  : isInRedline
                    ? 'text-accent-amber'
                    : 'text-text-primary'
              }`}
            >
              {heatRounded}%
            </span>
          </div>
          <div className="relative h-2 w-full rounded-full bg-bg-root overflow-hidden">
            {/* Highlighted Redline zone marker */}
            <div
              className="absolute inset-y-0 bg-accent-amber/20 border-x border-accent-amber/50"
              style={{
                left: `${redlineMin}%`,
                width: `${redlineMax - redlineMin}%`,
              }}
              aria-hidden="true"
            />
            <div
              className={`h-full transition-[width] duration-100 ${
                isThrottled
                  ? 'bg-accent-red'
                  : isInRedline
                    ? 'bg-accent-amber'
                    : 'bg-accent-emerald'
              }`}
              style={{ width: `${Math.min(100, Math.max(0, heat))}%` }}
            />
          </div>
        </div>
      )}

      {/* Action Buttons Row */}
      <div className="relative flex items-stretch gap-2">
        {/* Local floating popups */}
        <div
          className="pointer-events-none absolute -top-2 left-0 right-0 h-0 overflow-visible z-20"
          aria-hidden="true"
        >
          {popups.map((p) => (
            <span
              key={p.id}
              className="animate-float-up absolute bottom-0 font-mono tabular-nums text-xs font-bold text-accent-emerald drop-shadow-[0_1px_4px_rgba(0,0,0,0.9)] whitespace-nowrap"
              style={{ left: `${p.xPct}%` }}
            >
              {p.text}
            </span>
          ))}
        </div>

        {/* Primary Action: INJECT PAYLOAD or FLUSH LOGS when throttled */}
        {isThrottled ? (
          <>
            <button
              type="button"
              onClick={handleFlush}
              className="flex-1 min-h-[50px] rounded-md border border-accent-red bg-accent-red/20 hover:bg-accent-red/30 active:scale-[0.98] transition-all flex items-center justify-center gap-2 font-mono text-xs sm:text-sm font-bold tracking-wider text-red-200 cursor-pointer"
            >
              <Trash2 className="w-4 h-4 shrink-0" />
              <span>FLUSH LOGS (-35%)</span>
            </button>
            <button
              type="button"
              onClick={handleInject}
              title="Inject payload"
              className="min-h-[50px] min-w-[68px] px-2.5 rounded-md border border-border-hairline bg-bg-elevated hover:border-accent-emerald/50 active:scale-[0.98] transition-all flex flex-col items-center justify-center font-mono text-[10px] font-bold text-accent-emerald cursor-pointer"
            >
              <Terminal className="w-3.5 h-3.5" />
              <span className="tabular-nums">+{formatBytes(clickPower)}</span>
            </button>
          </>
        ) : (
          <button
            type="button"
            onClick={handleInject}
            className={`flex-1 min-h-[50px] rounded-md border active:scale-[0.98] transition-all flex items-center justify-center gap-2 font-mono text-xs sm:text-sm font-bold tracking-wider cursor-pointer ${
              isInRedline
                ? 'border-accent-amber bg-accent-amber/20 hover:bg-accent-amber/30 text-amber-200'
                : 'border-accent-emerald/70 bg-accent-emerald/15 hover:bg-accent-emerald/25 text-emerald-200'
            }`}
          >
            <Terminal className="w-4 h-4 shrink-0" />
            <span>INJECT PAYLOAD</span>
            <span className="tabular-nums text-[11px] opacity-90">
              (+{formatBytes(clickPower)})
            </span>
          </button>
        )}

        {/* Secondary Flush button when Heat > 20% and not throttled */}
        {unlockedAct >= 2 && !isThrottled && heat >= 20 && (
          <button
            type="button"
            onClick={handleFlush}
            aria-label="Flush logs"
            title="Flush logs (-35% Heat)"
            className="min-h-[50px] min-w-[48px] px-2.5 rounded-md border border-border-hairline bg-bg-elevated hover:border-accent-cyan/60 text-text-muted hover:text-accent-cyan active:scale-[0.98] transition-all flex flex-col items-center justify-center font-mono text-[10px] font-bold cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
            <span>FLUSH</span>
          </button>
        )}

        {/* BREACH MATRIX trigger (Act II+) */}
        {unlockedAct >= 2 && (
          <button
            type="button"
            onClick={() => setBreachOpen(true)}
            disabled={!breachReady}
            aria-label={
              breachReady
                ? 'Open Breach Matrix minigame'
                : `Breach cooldown ${Math.ceil(breachCooldownSec)}s`
            }
            className={`relative min-h-[50px] min-w-[82px] px-2.5 rounded-md border font-mono text-[11px] font-bold tracking-wider flex flex-col items-center justify-center transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
              breachReady
                ? 'border-accent-cyan bg-accent-cyan/15 hover:bg-accent-cyan/25 text-accent-cyan active:scale-[0.98]'
                : 'border-border-hairline bg-bg-elevated text-text-muted'
            }`}
          >
            {breachReady && (
              <span
                className="animate-pulse-dot absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-accent-cyan"
                aria-hidden="true"
              />
            )}
            <Cpu className="w-4 h-4 mb-0.5" />
            <span className="tabular-nums">
              {breachReady ? 'BREACH' : `${Math.ceil(breachCooldownSec)}s`}
            </span>
          </button>
        )}
      </div>
    </div>
  );
}
