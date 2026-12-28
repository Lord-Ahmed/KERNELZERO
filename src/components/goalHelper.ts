import { D, formatBytes } from '../engine/decimal';
import { computeClaimableRoot } from '../engine/math';
import type { GameState } from '../engine/types';

export interface NextGoalInfo {
  label: string;
  currentText: string;
  targetText: string;
  pct: number;
  accentClass: string;
  barClass: string;
}

export function getNextGoal(state: GameState): NextGoalInfo {
  if (!state.researchUnlocked && state.prestigeCount === 0) {
    const pct = Math.min(100, (state.lifetimeBytes.toNumber() / 35) * 100);
    return {
      label: 'Unlock RESEARCH module',
      currentText: formatBytes(state.lifetimeBytes),
      targetText: '35 B',
      pct,
      accentClass: 'text-accent-emerald',
      barClass: 'bg-accent-emerald',
    };
  }
  if (state.unlockedAct < 2) {
    const pct = Math.min(100, (state.lifetimeBytes.toNumber() / 500) * 100);
    return {
      label: 'Unlock ACT II: NETWORK & TRACE',
      currentText: formatBytes(state.lifetimeBytes),
      targetText: '500 B',
      pct,
      accentClass: 'text-accent-cyan',
      barClass: 'bg-accent-cyan',
    };
  }
  if (state.unlockedAct < 3) {
    const bytePct = Math.min(100, (state.lifetimeBytes.toNumber() / 15000) * 100);
    const shardPct = Math.min(100, (state.shards / 5) * 100);
    const useShards = shardPct >= bytePct;
    return {
      label: 'Unlock ACT III: DARKNET & FACTIONS',
      currentText: useShards ? `${state.shards} 0x` : formatBytes(state.lifetimeBytes),
      targetText: useShards ? '5 0x' : '15 KB',
      pct: Math.max(bytePct, shardPct),
      accentClass: 'text-accent-cyan',
      barClass: 'bg-accent-cyan',
    };
  }
  if (state.unlockedAct < 4) {
    const claimable = computeClaimableRoot(state.lifetimeBytes, state.totalEarnedRoot);
    const pct = Math.min(100, (state.lifetimeBytes.div(1e7).toNumber()) * 100);
    return {
      label: claimable > 0 ? 'Unlock ACT IV: KERNEL TREE' : 'Unlock ACT IV: KERNEL (10 MB)',
      currentText: formatBytes(state.lifetimeBytes),
      targetText: '10 MB',
      pct,
      accentClass: 'text-accent-violet',
      barClass: 'bg-accent-violet',
    };
  }
  if (!state.kernelNodes.k_singul) {
    const target = D(2.5e7);
    if (state.prestigeCount === 0 && state.lifetimeBytes.lt(target)) {
      const pct = Math.min(100, state.lifetimeBytes.div(target).toNumber() * 100);
      return {
        label: 'First WIPE & REBOOT (+5 #ROOT)',
        currentText: formatBytes(state.lifetimeBytes),
        targetText: '25 MB',
        pct,
        accentClass: 'text-accent-violet',
        barClass: 'bg-accent-violet',
      };
    }
    const pct = Math.min(100, (state.totalEarnedRoot / 500) * 100);
    return {
      label: 'Goal: PROJECT SINGULARITY',
      currentText: `${state.totalEarnedRoot} #ROOT`,
      targetText: '500 #ROOT',
      pct,
      accentClass: 'text-accent-violet',
      barClass: 'bg-accent-violet',
    };
  }
  return {
    label: 'ENDLESS MODE — Keep Scaling',
    currentText: formatBytes(state.lifetimeBytes),
    targetText: `${state.totalEarnedRoot} #ROOT`,
    pct: 100,
    accentClass: 'text-accent-emerald',
    barClass: 'bg-accent-emerald',
  };
}
