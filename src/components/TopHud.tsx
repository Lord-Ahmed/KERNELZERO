import { useMemo } from 'react';
import { Activity, Award, HelpCircle, Settings, Terminal, Zap } from 'lucide-react';
import { useShallow } from 'zustand/react/shallow';
import { useGameStore } from '../store/gameStore';
import { formatBytes, formatDuration, formatNumber, formatRate } from '../engine/decimal';
import {
  computeProductionFromInput,
  countUnlockedAchievementsMap,
  getTotalMasteryStars,
  isRedlineActive,
} from '../engine/math';
import { ACHIEVEMENTS } from '../engine/data/achievements';

export function TopHud() {
  const {
    bytes,
    shards,
    rootTokens,
    unlockedAct,
    fluxSeconds,
    fluxActive,
    breachSurgeActive,
    breachSurgeSecCeil,
    signalOverclockActive,
    signalOverclockSecCeil,
    generators,
    upgrades,
    totalEarnedRoot,
    achievements,
    kernelNodes,
    factions,
    shardItems,
    isThrottled,
    redlineActive,
    equippedHardware,
    siphonHeat,
    masteryStars,
    toggleFlux,
    setAchievementsOpen,
    setSettingsOpen,
    setTelemetryOpen,
    setManualOpen,
  } = useGameStore(
    useShallow((s) => ({
      bytes: s.bytes,
      shards: s.shards,
      rootTokens: s.rootTokens,
      unlockedAct: s.unlockedAct,
      fluxSeconds: s.fluxSeconds,
      fluxActive: s.fluxActive,
      breachSurgeActive: s.breachSurgeSec > 0,
      breachSurgeSecCeil: Math.ceil(s.breachSurgeSec),
      signalOverclockActive: s.signalOverclockSec > 0,
      signalOverclockSecCeil: Math.ceil(s.signalOverclockSec),
      generators: s.generators,
      upgrades: s.upgrades,
      totalEarnedRoot: s.totalEarnedRoot,
      achievements: s.achievements,
      kernelNodes: s.kernelNodes,
      factions: s.factions,
      shardItems: s.shardItems,
      isThrottled: s.isThrottled,
      redlineActive: isRedlineActive(s),
      equippedHardware: s.equippedHardware,
      siphonHeat: s.equippedHardware.cooling === 'cool_siphon' ? Math.round(s.heat) : 0,
      masteryStars: getTotalMasteryStars(s.targets),
      toggleFlux: s.toggleFlux,
      setAchievementsOpen: s.setAchievementsOpen,
      setSettingsOpen: s.setSettingsOpen,
      setTelemetryOpen: s.setTelemetryOpen,
      setManualOpen: s.setManualOpen,
    })),
  );

  const { totalBps, prodRedlineActive, redlineMult, unlockedAchCount } = useMemo(() => {
    const prod = computeProductionFromInput({
      generators,
      upgrades,
      totalEarnedRoot,
      achievements,
      kernelNodes,
      factions,
      shardItems,
      isThrottled,
      breachSurgeActive,
      signalOverclockActive,
      redlineActive,
      equippedHardware,
      siphonHeat,
      masteryStars,
    });
    return {
      totalBps: prod.totalBps,
      prodRedlineActive: prod.redlineActive,
      redlineMult: prod.redlineMult,
      unlockedAchCount: countUnlockedAchievementsMap(achievements),
    };
  }, [
    generators,
    upgrades,
    totalEarnedRoot,
    achievements,
    kernelNodes,
    factions,
    shardItems,
    isThrottled,
    breachSurgeActive,
    signalOverclockActive,
    redlineActive,
    equippedHardware,
    siphonHeat,
    masteryStars,
  ]);

  return (
    <header className="w-full shrink-0 border-b border-border-hairline bg-bg-card/95 px-2.5 sm:px-4 py-1.5 flex flex-col md:flex-row md:items-center md:justify-between gap-1.5 md:gap-3">
      {/* Row 1 on mobile (Brand + Controls), or Brand + Metrics on md+ */}
      <div className="flex items-center justify-between gap-2 md:hidden">
        <div className="flex items-center gap-1.5 px-2 py-1 rounded-xs border border-border-active bg-bg-root shrink-0">
          <Terminal className="w-3.5 h-3.5 text-accent-emerald" />
          <span className="font-mono text-[11px] font-bold tracking-wider text-text-primary">
            KERNEL<span className="text-accent-emerald">//</span>ZERO
          </span>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={toggleFlux}
            disabled={!fluxActive && fluxSeconds <= 0}
            aria-pressed={fluxActive}
            title="Toggle 2× Overclock Flux speed"
            className={`min-w-[44px] min-h-[44px] px-2 rounded-sm border font-mono tabular-nums text-[11px] font-bold flex items-center justify-center gap-1 transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
              fluxActive
                ? 'border-accent-amber bg-accent-amber/20 text-accent-amber'
                : 'border-border-hairline bg-bg-elevated text-text-muted hover:text-text-primary hover:border-slate-500'
            }`}
          >
            <Zap className="w-3.5 h-3.5 shrink-0" />
            <span>{fluxSeconds > 0 ? formatDuration(fluxSeconds) : '0s'}</span>
          </button>

          <button
            type="button"
            onClick={() => setAchievementsOpen(true)}
            aria-label={`Achievements (${unlockedAchCount}/${ACHIEVEMENTS.length})`}
            title={`Achievements (${unlockedAchCount}/${ACHIEVEMENTS.length})`}
            className="min-w-[44px] min-h-[44px] rounded-sm border border-border-hairline bg-bg-elevated text-text-muted hover:text-accent-emerald hover:border-accent-emerald/40 transition-colors flex items-center justify-center cursor-pointer"
          >
            <Award className="w-4 h-4 shrink-0" />
          </button>

          <button
            type="button"
            onClick={() => setManualOpen(true)}
            aria-label="Open Tactical Manual"
            title="Tactical Manual"
            className="min-w-[44px] min-h-[44px] rounded-sm border border-border-hairline bg-bg-elevated text-text-muted hover:text-accent-cyan hover:border-accent-cyan/40 transition-colors flex items-center justify-center cursor-pointer"
          >
            <HelpCircle className="w-4 h-4 shrink-0" />
          </button>

          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            aria-label="Settings"
            title="Settings"
            className="min-w-[44px] min-h-[44px] rounded-sm border border-border-hairline bg-bg-elevated text-text-muted hover:text-text-primary hover:border-slate-500 transition-colors flex items-center justify-center cursor-pointer"
          >
            <Settings className="w-4 h-4 shrink-0" />
          </button>
        </div>
      </div>

      {/* Metrics Cluster (Row 2 on mobile, Left side on md+) */}
      <div className="flex items-center justify-between md:justify-start gap-2 sm:gap-3 min-w-0 flex-1">
        <div className="hidden md:flex items-center gap-1.5 px-2.5 py-1.5 rounded-xs border border-border-active bg-bg-root shrink-0">
          <Terminal className="w-3.5 h-3.5 text-accent-emerald" />
          <span className="font-mono text-xs font-bold tracking-widest text-text-primary">
            KERNEL<span className="text-accent-emerald">//</span>ZERO
          </span>
        </div>

        <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-wrap">
          {/* Bytes */}
          <div className="flex flex-col leading-tight px-2 py-1 rounded-xs border border-border-hairline bg-bg-root shrink-0">
            <span className="font-mono text-[9px] text-text-muted uppercase tracking-wider">
              Bytes
            </span>
            <span className="font-mono tabular-nums text-xs sm:text-sm font-bold text-accent-emerald">
              {formatBytes(bytes)}
            </span>
          </div>

          {/* Clickable Rate / BPS Telemetry Pill */}
          <button
            type="button"
            onClick={() => setTelemetryOpen(true)}
            aria-label="Open System Telemetry & BPS Breakdown"
            title="Open System Telemetry & BPS Breakdown"
            className="min-h-[44px] px-2.5 py-1 rounded-sm border border-border-active bg-bg-elevated hover:border-accent-cyan/70 transition-colors flex items-center gap-1.5 cursor-pointer shrink-0"
          >
            <Activity className="w-3.5 h-3.5 text-accent-cyan shrink-0" />
            <div className="flex flex-col items-start leading-tight">
              <span className="font-mono text-[9px] text-accent-cyan uppercase tracking-wider">
                Rate · Telemetry
              </span>
              <span className="font-mono tabular-nums text-xs sm:text-sm font-bold text-text-primary">
                {formatRate(totalBps)}
              </span>
            </div>
          </button>

          {/* 0x Shards (Act II+) */}
          {unlockedAct >= 2 && (
            <div className="flex flex-col leading-tight px-2 py-1 rounded-xs border border-border-hairline bg-bg-root shrink-0">
              <span className="font-mono text-[9px] text-text-muted uppercase tracking-wider">
                Shards
              </span>
              <span className="font-mono tabular-nums text-xs sm:text-sm font-bold text-accent-cyan">
                {formatNumber(shards)} 0x
              </span>
            </div>
          )}

          {/* #ROOT Tokens (Act IV+) */}
          {unlockedAct >= 4 && (
            <div className="flex flex-col leading-tight px-2 py-1 rounded-xs border border-border-hairline bg-bg-root shrink-0">
              <span className="font-mono text-[9px] text-text-muted uppercase tracking-wider">
                Kernel
              </span>
              <span className="font-mono tabular-nums text-xs sm:text-sm font-bold text-accent-violet">
                {formatNumber(rootTokens)} #ROOT
              </span>
            </div>
          )}

          {/* Active buff chips on wider screens */}
          <div className="hidden xl:flex items-center gap-1.5 shrink-0">
            {prodRedlineActive && (
              <span className="font-mono tabular-nums text-[10px] font-bold px-2 py-0.5 rounded-xs border border-accent-amber/50 bg-accent-amber/15 text-accent-amber">
                REDLINE ×{redlineMult.toFixed(2)}
              </span>
            )}
            {breachSurgeActive && (
              <span className="font-mono tabular-nums text-[10px] font-bold px-2 py-0.5 rounded-xs border border-accent-cyan/50 bg-accent-cyan/15 text-accent-cyan">
                SURGE ×2 ({breachSurgeSecCeil}s)
              </span>
            )}
            {signalOverclockActive && (
              <span className="font-mono tabular-nums text-[10px] font-bold px-2 py-0.5 rounded-xs border border-accent-amber/50 bg-accent-amber/15 text-accent-amber">
                0DAY ×2.5 ({signalOverclockSecCeil}s)
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Desktop Right controls (md+) */}
      <div className="hidden md:flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          onClick={toggleFlux}
          disabled={!fluxActive && fluxSeconds <= 0}
          aria-pressed={fluxActive}
          title="Toggle 2× Overclock Flux speed"
          className={`min-h-[44px] px-2.5 rounded-sm border font-mono tabular-nums text-[11px] font-bold flex items-center gap-1 transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
            fluxActive
              ? 'border-accent-amber bg-accent-amber/20 text-accent-amber'
              : 'border-border-hairline bg-bg-elevated text-text-muted hover:text-text-primary hover:border-slate-500'
          }`}
        >
          <Zap className="w-3.5 h-3.5 shrink-0" />
          <span>2×</span>
          <span>{fluxSeconds > 0 ? formatDuration(fluxSeconds) : '0s'}</span>
        </button>

        <button
          type="button"
          onClick={() => setAchievementsOpen(true)}
          aria-label={`Achievements (${unlockedAchCount}/${ACHIEVEMENTS.length})`}
          title={`Achievements (${unlockedAchCount}/${ACHIEVEMENTS.length})`}
          className="min-w-[44px] min-h-[44px] px-2.5 rounded-sm border border-border-hairline bg-bg-elevated text-text-muted hover:text-accent-emerald hover:border-accent-emerald/40 transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <Award className="w-4 h-4 shrink-0" />
          <span className="font-mono tabular-nums text-[11px]">
            {unlockedAchCount}/{ACHIEVEMENTS.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setManualOpen(true)}
          aria-label="Open Tactical Manual"
          title="Tactical Manual"
          className="min-w-[44px] min-h-[44px] rounded-sm border border-border-hairline bg-bg-elevated text-text-muted hover:text-accent-cyan hover:border-accent-cyan/40 transition-colors flex items-center justify-center cursor-pointer"
        >
          <HelpCircle className="w-4 h-4 shrink-0" />
        </button>

        <button
          type="button"
          onClick={() => setSettingsOpen(true)}
          aria-label="Settings"
          title="Settings"
          className="min-w-[44px] min-h-[44px] rounded-sm border border-border-hairline bg-bg-elevated text-text-muted hover:text-text-primary hover:border-slate-500 transition-colors flex items-center justify-center cursor-pointer"
        >
          <Settings className="w-4 h-4 shrink-0" />
        </button>
      </div>
    </header>
  );
}
