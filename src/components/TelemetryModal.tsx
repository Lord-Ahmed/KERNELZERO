import { useMemo } from 'react';
import { Activity, BarChart3, Cpu, MousePointerClick } from 'lucide-react';
import { useShallow } from 'zustand/react/shallow';
import { useGameStore } from '../store/gameStore';
import {
  formatBytes,
  formatDuration,
  formatNumber,
  formatRate,
} from '../engine/decimal';
import { computeProductionBreakdown, getTotalMasteryStars } from '../engine/math';
import { ModalDialog } from './ModalDialog';

function formatMult(val: number): string {
  return `×${val.toFixed(2)}`;
}

function TelemetryContent() {
  const slice = useGameStore(
    useShallow((s) => ({
      generators: s.generators,
      upgrades: s.upgrades,
      totalEarnedRoot: s.totalEarnedRoot,
      achievements: s.achievements,
      kernelNodes: s.kernelNodes,
      factions: s.factions,
      shardItems: s.shardItems,
      heat: s.heat,
      isThrottled: s.isThrottled,
      breachSurgeSec: s.breachSurgeSec,
      signalOverclockSec: s.signalOverclockSec,
      comboCount: s.comboCount,
      activeTargetId: s.activeTargetId,
      breachStreak: s.breachStreak,
      equippedHardware: s.equippedHardware,
      masteryStars: getTotalMasteryStars(s.targets),
      prestigeCount: s.prestigeCount,
      runBytes: s.runBytes,
      lifetimeBytes: s.lifetimeBytes,
      stats: s.stats,
    })),
  );

  const breakdown = useMemo(
    () =>
      computeProductionBreakdown({
        generators: slice.generators,
        upgrades: slice.upgrades,
        totalEarnedRoot: slice.totalEarnedRoot,
        achievements: slice.achievements,
        kernelNodes: slice.kernelNodes,
        factions: slice.factions,
        shardItems: slice.shardItems,
        heat: slice.heat,
        isThrottled: slice.isThrottled,
        breachSurgeSec: slice.breachSurgeSec,
        signalOverclockSec: slice.signalOverclockSec,
        comboCount: slice.comboCount,
        activeTargetId: slice.activeTargetId,
        equippedHardware: slice.equippedHardware,
        masteryStars: slice.masteryStars,
      }),
    [
      slice.generators,
      slice.upgrades,
      slice.totalEarnedRoot,
      slice.achievements,
      slice.kernelNodes,
      slice.factions,
      slice.shardItems,
      slice.heat,
      slice.isThrottled,
      slice.breachSurgeSec,
      slice.signalOverclockSec,
      slice.comboCount,
      slice.activeTargetId,
      slice.equippedHardware,
      slice.masteryStars,
    ],
  );

  const multiplierRows: {
    label: string;
    value: string;
    detail?: string;
    tone?: 'emerald' | 'cyan' | 'amber' | 'red' | 'violet' | 'muted';
  }[] = [
    {
      label: 'Base Node Output',
      value: formatRate(breakdown.rawBaseBps),
      detail: 'Raw T1–T8 base rate',
      tone: 'emerald',
    },
    {
      label: 'Generator Milestones',
      value: formatMult(breakdown.milestoneEffectiveMult),
      detail: '10/25/50/100/150/200 tiers',
      tone: breakdown.milestoneEffectiveMult > 1 ? 'emerald' : 'muted',
    },
    {
      label: 'Derivative Synergy',
      value: formatMult(breakdown.synergyEffectiveMult),
      detail: 'Upper-tier hive link',
      tone: breakdown.synergyEffectiveMult > 1 ? 'cyan' : 'muted',
    },
    {
      label: 'Node Research Upgrades',
      value: `×${formatNumber(breakdown.genUpgradeEffectiveMult)}`,
      detail: 'Per-tier research',
      tone: breakdown.genUpgradeEffectiveMult.gt(1) ? 'emerald' : 'muted',
    },
    {
      label: 'Global Research Upgrades',
      value: `×${formatNumber(breakdown.allBpsResearchMult)}`,
      detail: `Click ×${formatNumber(breakdown.clickResearchMult)}`,
      tone:
        breakdown.allBpsResearchMult.gt(1) || breakdown.clickResearchMult.gt(1)
          ? 'emerald'
          : 'muted',
    },
    {
      label: 'Achievements Bonus',
      value: `×${formatNumber(breakdown.achievementMult)}`,
      detail: `${breakdown.achievementCount} unlocked`,
      tone: breakdown.achievementCount > 0 ? 'emerald' : 'muted',
    },
    {
      label: 'Active Factions',
      value: formatMult(breakdown.factionPassiveMult),
      detail: `Click ${formatMult(breakdown.factionClickMult)}`,
      tone:
        breakdown.factionPassiveMult > 1 || breakdown.factionClickMult > 1
          ? 'cyan'
          : 'muted',
    },
    {
      label: '#ROOT Passive Bonus',
      value: `×${formatNumber(breakdown.prestigeRootMult)}`,
      detail: `${slice.totalEarnedRoot} total #ROOT`,
      tone: breakdown.prestigeRootMult.gt(1) ? 'violet' : 'muted',
    },
    {
      label: 'Kernel Nodes (Boot / Singularity)',
      value: formatMult(breakdown.kernelBootMult * breakdown.kernelSingularityMult),
      detail: `Boot ${formatMult(breakdown.kernelBootMult)} · Singul ${formatMult(breakdown.kernelSingularityMult)}`,
      tone:
        breakdown.kernelBootMult > 1 || breakdown.kernelSingularityMult > 1
          ? 'violet'
          : 'muted',
    },
    {
      label: 'Redline Overclock',
      value: formatMult(breakdown.redlineMult),
      detail: breakdown.redlineActive ? 'ACTIVE' : 'Standby',
      tone: breakdown.redlineActive ? 'amber' : 'muted',
    },
    {
      label: 'Breach Surge',
      value: formatMult(breakdown.breachSurgeMult),
      detail: breakdown.breachSurgeActive
        ? `ACTIVE (${Math.ceil(slice.breachSurgeSec)}s)`
        : 'Standby',
      tone: breakdown.breachSurgeActive ? 'cyan' : 'muted',
    },
    {
      label: 'Zero-Day Signal',
      value: formatMult(breakdown.signalOverclockMult),
      detail: breakdown.signalOverclockActive
        ? `ACTIVE (${Math.ceil(slice.signalOverclockSec)}s)`
        : 'Standby',
      tone: breakdown.signalOverclockActive ? 'amber' : 'muted',
    },
    {
      label: 'Firewall Throttle',
      value: formatMult(breakdown.throttleMult),
      detail: breakdown.throttleActive ? 'THROTTLED (-50%)' : 'Nominal',
      tone: breakdown.throttleActive ? 'red' : 'muted',
    },
    {
      label: 'Keystroke Combo',
      value: formatMult(breakdown.comboMult),
      detail: `${breakdown.comboCount}/10 stacks (+${Math.round(breakdown.comboStepBonus * 100)}%/stack)`,
      tone: breakdown.comboCount > 0 ? 'cyan' : 'muted',
    },
    {
      label: 'Critical Exploit',
      value: `×${breakdown.critMult.toFixed(1)}`,
      detail: `${Math.round(breakdown.critChance * 100)}% chance · +0% Heat`,
      tone: 'amber',
    },
    {
      label: 'Cyberdeck Hardware',
      value: formatMult(breakdown.hardwareBpsMult),
      detail: `Click ${formatMult(breakdown.hardwareClickMult)}`,
      tone:
        breakdown.hardwareBpsMult > 1 || breakdown.hardwareClickMult > 1
          ? 'cyan'
          : 'muted',
    },
    {
      label: 'Thermal Siphon',
      value: formatMult(breakdown.thermalSiphonMult),
      detail: breakdown.thermalSiphonMult > 1 ? `Heat ${Math.round(slice.heat)}%` : 'Standby',
      tone: breakdown.thermalSiphonMult > 1 ? 'amber' : 'muted',
    },
    {
      label: 'Target Mastery',
      value: formatMult(breakdown.masteryBpsMult),
      detail: `${breakdown.masteryStars}/24 ★ (+${breakdown.masteryStars * 5}% BPS)`,
      tone: breakdown.masteryStars > 0 ? 'amber' : 'muted',
    },
  ];

  const toneClass: Record<string, string> = {
    emerald: 'text-accent-emerald',
    cyan: 'text-accent-cyan',
    amber: 'text-accent-amber',
    red: 'text-accent-red',
    violet: 'text-accent-violet',
    muted: 'text-text-muted',
  };

  const statTiles: { label: string; value: string; accent?: string }[] = [
    { label: 'Uptime', value: formatDuration(slice.stats.totalPlaySec) },
    { label: 'Peak BPS', value: formatRate(slice.stats.maxBps), accent: 'text-accent-emerald' },
    { label: 'Run Bytes', value: formatBytes(slice.runBytes), accent: 'text-accent-emerald' },
    { label: 'Lifetime Bytes', value: formatBytes(slice.lifetimeBytes), accent: 'text-text-primary' },
    { label: 'Total Injects', value: formatNumber(slice.stats.totalClicks) },
    { label: 'Critical Hits', value: formatNumber(slice.stats.totalCrits), accent: 'text-accent-amber' },
    { label: 'Contracts Done', value: formatNumber(slice.stats.contractsCompleted), accent: 'text-accent-emerald' },
    { label: 'Breach Streak', value: `${slice.breachStreak}/5`, accent: 'text-accent-cyan' },
    { label: 'Mastery Stars', value: `${breakdown.masteryStars}/24 ★`, accent: 'text-accent-amber' },
    { label: 'Total Breaches', value: formatNumber(slice.stats.totalBreaches), accent: 'text-accent-cyan' },
    { label: 'Perfect Breaches', value: formatNumber(slice.stats.perfectBreaches), accent: 'text-accent-cyan' },
    { label: 'Ghost Evasions', value: formatNumber(slice.stats.ghostEvasions), accent: 'text-accent-amber' },
    { label: 'Signals Claimed', value: formatNumber(slice.stats.signalsClaimed), accent: 'text-accent-cyan' },
    { label: 'Kernel Wipes', value: formatNumber(slice.prestigeCount), accent: 'text-accent-violet' },
  ];

  return (
    <div className="flex flex-col gap-4 text-xs">
      {/* Effective Output Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <div className="bracket-panel rounded-sm border border-accent-emerald/50 bg-bg-root p-3 flex flex-col gap-1">
          <div className="flex items-center gap-1.5 font-mono text-[10px] text-accent-emerald uppercase tracking-wider">
            <Activity className="w-3.5 h-3.5" />
            <span>Effective Total BPS</span>
          </div>
          <div className="font-mono tabular-nums text-lg font-bold text-accent-emerald">
            {formatRate(breakdown.totalBps)}
          </div>
          <div className="font-mono tabular-nums text-[10px] text-text-muted">
            Base BPS (pre-Redline/Throttle): {formatRate(breakdown.baseBps)}
          </div>
        </div>

        <div className="bracket-panel rounded-sm border border-accent-cyan/50 bg-bg-root p-3 flex flex-col gap-1">
          <div className="flex items-center gap-1.5 font-mono text-[10px] text-accent-cyan uppercase tracking-wider">
            <MousePointerClick className="w-3.5 h-3.5" />
            <span>Click Power</span>
          </div>
          <div className="font-mono tabular-nums text-lg font-bold text-text-primary">
            +{formatBytes(breakdown.clickPower)}
          </div>
          <div className="font-mono tabular-nums text-[10px] text-text-muted">
            Flat {formatBytes(breakdown.flatClickPower)} + 2.5% BPS ({formatBytes(breakdown.bpsClickSynergy)})
          </div>
        </div>
      </div>

      {/* Multiplicative Stack */}
      <section className="flex flex-col gap-2">
        <div className="flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-text-muted">
          <Cpu className="w-3.5 h-3.5 text-accent-emerald" />
          <span>Multiplicative BPS &amp; Click Stack</span>
        </div>
        <div className="rounded-sm border border-border-hairline bg-bg-root divide-y divide-border-hairline">
          {multiplierRows.map((row) => (
            <div
              key={row.label}
              className="px-3 py-2 flex items-center justify-between gap-2 font-mono"
            >
              <div className="min-w-0">
                <div className="text-[11px] font-semibold text-text-primary truncate">
                  {row.label}
                </div>
                {row.detail && (
                  <div className="text-[10px] text-text-muted truncate">{row.detail}</div>
                )}
              </div>
              <span
                className={`tabular-nums text-xs font-bold shrink-0 ${
                  toneClass[row.tone ?? 'muted']
                }`}
              >
                {row.value}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* Run & Lifetime Statistics */}
      <section className="flex flex-col gap-2">
        <div className="flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-text-muted">
          <BarChart3 className="w-3.5 h-3.5 text-accent-cyan" />
          <span>Run &amp; Lifetime Telemetry</span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 font-mono tabular-nums">
          {statTiles.map((stat) => (
            <div
              key={stat.label}
              className="rounded-sm border border-border-hairline bg-bg-root p-2.5 flex flex-col gap-0.5"
            >
              <span className="text-[10px] text-text-muted uppercase">{stat.label}</span>
              <span className={`text-xs font-bold ${stat.accent ?? 'text-text-primary'}`}>
                {stat.value}
              </span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

export function TelemetryModal() {
  const open = useGameStore((s) => s.telemetryOpen);
  const setOpen = useGameStore((s) => s.setTelemetryOpen);

  return (
    <ModalDialog
      open={open}
      onClose={() => setOpen(false)}
      title="SYSTEM TELEMETRY // DIAGNOSTICS"
      subtitle="Live multiplier stack, throughput breakdown & run metrics"
      accentClass="text-accent-emerald"
      wide
    >
      {open && <TelemetryContent />}
    </ModalDialog>
  );
}
