import { useShallow } from 'zustand/react/shallow';
import { Award, Settings, Terminal, Zap } from 'lucide-react';
import { useGameStore } from '../store/gameStore';
import { formatBytes, formatDuration, formatNumber, formatRate } from '../engine/decimal';
import { computeProduction, countUnlockedAchievements } from '../engine/math';
import { ACHIEVEMENTS } from '../engine/data/achievements';

export function TopHud() {
  const bytes = useGameStore((s) => s.bytes);
  const shards = useGameStore((s) => s.shards);
  const rootTokens = useGameStore((s) => s.rootTokens);
  const unlockedAct = useGameStore((s) => s.unlockedAct);
  const fluxSeconds = useGameStore((s) => s.fluxSeconds);
  const fluxActive = useGameStore((s) => s.fluxActive);
  const breachSurgeSec = useGameStore((s) => s.breachSurgeSec);
  const signalOverclockSec = useGameStore((s) => s.signalOverclockSec);
  const toggleFlux = useGameStore((s) => s.toggleFlux);
  const setAchievementsOpen = useGameStore((s) => s.setAchievementsOpen);
  const setSettingsOpen = useGameStore((s) => s.setSettingsOpen);

  const { totalBps, redlineActive, redlineMult, unlockedAchCount } = useGameStore(
    useShallow((s) => {
      const prod = computeProduction(s);
      return {
        totalBps: prod.totalBps,
        redlineActive: prod.redlineActive,
        redlineMult: prod.redlineMult,
        unlockedAchCount: countUnlockedAchievements(s),
      };
    }),
  );

  return (
    <header className="w-full shrink-0 border-b border-border-hairline bg-bg-card/95 px-2.5 sm:px-4 py-1.5 flex items-center justify-between gap-2">
      {/* Brand + Primary Counters */}
      <div className="flex items-center gap-2.5 sm:gap-4 min-w-0 flex-1">
        <div className="hidden sm:flex items-center gap-1.5 shrink-0">
          <Terminal className="w-4 h-4 text-accent-emerald" />
          <span className="font-mono text-xs font-bold tracking-widest text-text-primary">
            KERNEL<span className="text-accent-emerald">//</span>ZERO
          </span>
        </div>

        <div className="flex items-center gap-3 sm:gap-4 min-w-0 overflow-x-auto no-scrollbar">
          {/* Bytes */}
          <div className="flex flex-col leading-tight shrink-0">
            <span className="font-mono text-[10px] text-text-muted uppercase tracking-wider">
              Bytes
            </span>
            <span className="font-mono tabular-nums text-sm sm:text-base font-bold text-accent-emerald">
              {formatBytes(bytes)}
            </span>
          </div>

          {/* BPS */}
          <div className="flex flex-col leading-tight shrink-0">
            <span className="font-mono text-[10px] text-text-muted uppercase tracking-wider">
              Rate
            </span>
            <span className="font-mono tabular-nums text-xs sm:text-sm font-semibold text-text-primary">
              {formatRate(totalBps)}
            </span>
          </div>

          {/* 0x Shards (Act II+) */}
          {unlockedAct >= 2 && (
            <div className="flex flex-col leading-tight shrink-0">
              <span className="font-mono text-[10px] text-text-muted uppercase tracking-wider">
                Shards
              </span>
              <span className="font-mono tabular-nums text-xs sm:text-sm font-bold text-accent-cyan">
                {formatNumber(shards)} 0x
              </span>
            </div>
          )}

          {/* #ROOT Tokens (Act IV+) */}
          {unlockedAct >= 4 && (
            <div className="flex flex-col leading-tight shrink-0">
              <span className="font-mono text-[10px] text-text-muted uppercase tracking-wider">
                Kernel
              </span>
              <span className="font-mono tabular-nums text-xs sm:text-sm font-bold text-accent-violet">
                {formatNumber(rootTokens)} #ROOT
              </span>
            </div>
          )}

          {/* Active buff chips */}
          <div className="hidden md:flex items-center gap-1.5 shrink-0">
            {redlineActive && (
              <span className="font-mono tabular-nums text-[10px] font-bold px-1.5 py-0.5 rounded border border-accent-amber/50 bg-accent-amber/15 text-accent-amber">
                REDLINE ×{redlineMult.toFixed(2)}
              </span>
            )}
            {breachSurgeSec > 0 && (
              <span className="font-mono tabular-nums text-[10px] font-bold px-1.5 py-0.5 rounded border border-accent-cyan/50 bg-accent-cyan/15 text-accent-cyan">
                SURGE ×2 ({Math.ceil(breachSurgeSec)}s)
              </span>
            )}
            {signalOverclockSec > 0 && (
              <span className="font-mono tabular-nums text-[10px] font-bold px-1.5 py-0.5 rounded border border-accent-amber/50 bg-accent-amber/15 text-accent-amber">
                0DAY ×2.5 ({Math.ceil(signalOverclockSec)}s)
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Right controls */}
      <div className="flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          onClick={toggleFlux}
          disabled={!fluxActive && fluxSeconds <= 0}
          aria-pressed={fluxActive}
          title="Toggle 2× Overclock Flux speed"
          className={`min-h-[44px] px-2 sm:px-2.5 rounded-md border font-mono tabular-nums text-[11px] font-bold flex items-center gap-1 transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
            fluxActive
              ? 'border-accent-amber bg-accent-amber/20 text-accent-amber'
              : 'border-border-hairline bg-bg-elevated text-text-muted hover:text-text-primary hover:border-slate-500'
          }`}
        >
          <Zap className="w-3.5 h-3.5 shrink-0" />
          <span className="hidden xs:inline">2×</span>
          <span>{fluxSeconds > 0 ? formatDuration(fluxSeconds) : '0s'}</span>
        </button>

        <button
          type="button"
          onClick={() => setAchievementsOpen(true)}
          aria-label={`Achievements (${unlockedAchCount}/${ACHIEVEMENTS.length})`}
          title={`Achievements (${unlockedAchCount}/${ACHIEVEMENTS.length})`}
          className="min-w-[44px] min-h-[44px] px-2 rounded-md border border-border-hairline bg-bg-elevated text-text-muted hover:text-accent-emerald hover:border-accent-emerald/40 transition-colors flex items-center justify-center gap-1 cursor-pointer"
        >
          <Award className="w-4 h-4 shrink-0" />
          <span className="hidden sm:inline font-mono tabular-nums text-[11px]">
            {unlockedAchCount}/{ACHIEVEMENTS.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setSettingsOpen(true)}
          aria-label="Settings"
          title="Settings"
          className="w-11 h-11 rounded-md border border-border-hairline bg-bg-elevated text-text-muted hover:text-text-primary hover:border-slate-500 transition-colors flex items-center justify-center cursor-pointer"
        >
          <Settings className="w-4 h-4" />
        </button>
      </div>
    </header>
  );
}
