import { Decimal, formatBytes } from '../decimal';
import { computeProduction, getShardMultiplier } from '../math';
import type {
  ActLevel,
  ContractCategory,
  ContractKind,
  ContractSlot,
  GameState,
} from '../types';

export const CONTRACT_SLOT_COUNT = 3;
export const CONTRACT_REROLL_COOLDOWN_SEC = 45;

export const ALL_CONTRACT_KINDS: readonly ContractKind[] = [
  'inject_clicks',
  'earn_bytes',
  'buy_nodes',
  'crit_hits',
  'hold_redline',
  'breach_targets',
  'breach_matrix',
  'claim_signals',
];

interface ContractPoolEntry {
  kind: ContractKind;
  minAct: ActLevel;
  category: ContractCategory;
}

const CONTRACT_POOL: readonly ContractPoolEntry[] = [
  { kind: 'inject_clicks', minAct: 1, category: 'RECON' },
  { kind: 'earn_bytes', minAct: 1, category: 'RECON' },
  { kind: 'buy_nodes', minAct: 1, category: 'INTRUSION' },
  { kind: 'crit_hits', minAct: 1, category: 'OVERCLOCK' },
  { kind: 'hold_redline', minAct: 2, category: 'OVERCLOCK' },
  { kind: 'breach_targets', minAct: 2, category: 'INTRUSION' },
  { kind: 'breach_matrix', minAct: 2, category: 'INTRUSION' },
  { kind: 'claim_signals', minAct: 3, category: 'RECON' },
];

export type ContractProgressEvent =
  | {
      kind:
        | 'inject_clicks'
        | 'buy_nodes'
        | 'crit_hits'
        | 'hold_redline'
        | 'breach_targets'
        | 'breach_matrix'
        | 'claim_signals';
      amount: number;
    }
  | { kind: 'earn_bytes'; bytes: Decimal };

export function getUnlockedContractKinds(unlockedAct: ActLevel): ContractKind[] {
  return CONTRACT_POOL.filter((entry) => unlockedAct >= entry.minAct).map((e) => e.kind);
}

export function generateContractSlot(
  id: number,
  state: GameState,
  avoidKinds: readonly ContractKind[] = [],
): ContractSlot {
  const unlockedPool = CONTRACT_POOL.filter((entry) => state.unlockedAct >= entry.minAct);
  const avoidSet = new Set<ContractKind>(avoidKinds);
  const preferred = unlockedPool.filter((entry) => !avoidSet.has(entry.kind));
  const pool = preferred.length > 0 ? preferred : unlockedPool;

  const chosen = pool[Math.floor(Math.random() * pool.length)] ?? unlockedPool[0];

  const prod = computeProduction(state);
  const shardMult = getShardMultiplier(state);
  const baseBytes = Decimal.max(120, prod.baseBps.mul(35).add(prod.clickPower.mul(12)));

  const scaleShards = (baseShards: number): number => {
    if (state.unlockedAct < 2) return 0;
    const scaled = Math.min(14, Math.max(2, baseShards + (state.unlockedAct - 2) * 2));
    return scaled * shardMult;
  };

  let baseSlot: ContractSlot;

  switch (chosen.kind) {
    case 'inject_clicks': {
      const targetValue = 18 + state.unlockedAct * 7;
      baseSlot = {
        id,
        kind: 'inject_clicks',
        category: chosen.category,
        title: 'Keystroke Flood',
        description: `Execute ${targetValue} manual INJECT PAYLOAD hits.`,
        targetValue,
        progress: 0,
        rewardBytes: baseBytes,
        rewardShards: scaleShards(2),
        rewardFluxSec: 90,
        rerollCooldownSec: 0,
        completed: false,
      };
      break;
    }

    case 'earn_bytes': {
      const targetBytes = Decimal.max(250, prod.baseBps.mul(45).add(prod.clickPower.mul(18)));
      baseSlot = {
        id,
        kind: 'earn_bytes',
        category: chosen.category,
        title: 'Bandwidth Exfiltration',
        description: `Harvest ${formatBytes(targetBytes)} total bytes.`,
        targetValue: 100,
        progress: 0,
        targetBytes,
        progressBytes: Decimal.dZero,
        rewardBytes: baseBytes.mul(1.35),
        rewardShards: scaleShards(3),
        rewardFluxSec: 120,
        rerollCooldownSec: 0,
        completed: false,
      };
      break;
    }

    case 'buy_nodes': {
      const targetValue = 4 + state.unlockedAct * 2;
      baseSlot = {
        id,
        kind: 'buy_nodes',
        category: chosen.category,
        title: 'Botnet Expansion',
        description: `Deploy ${targetValue} hardware or daemon nodes.`,
        targetValue,
        progress: 0,
        rewardBytes: baseBytes.mul(1.15),
        rewardShards: scaleShards(3),
        rewardFluxSec: 120,
        rerollCooldownSec: 0,
        completed: false,
      };
      break;
    }

    case 'crit_hits': {
      const targetValue = 2 + state.unlockedAct;
      baseSlot = {
        id,
        kind: 'crit_hits',
        category: chosen.category,
        title: 'Zero-Day Precision',
        description: `Land ${targetValue} Critical Exploits (+0% Heat).`,
        targetValue,
        progress: 0,
        rewardBytes: baseBytes.mul(1.25),
        rewardShards: scaleShards(4),
        rewardFluxSec: 150,
        rerollCooldownSec: 0,
        completed: false,
      };
      break;
    }

    case 'hold_redline': {
      const targetValue = 10 + state.unlockedAct * 3;
      baseSlot = {
        id,
        kind: 'hold_redline',
        category: chosen.category,
        title: 'Thermal Edgework',
        description: `Sustain REDLINE overclock for ${targetValue}s.`,
        targetValue,
        progress: 0,
        rewardBytes: baseBytes.mul(1.5),
        rewardShards: scaleShards(5),
        rewardFluxSec: 180,
        rerollCooldownSec: 0,
        completed: false,
      };
      break;
    }

    case 'breach_targets': {
      const targetValue = 1 + Math.floor(state.unlockedAct / 2);
      baseSlot = {
        id,
        kind: 'breach_targets',
        category: chosen.category,
        title: 'Firewall Penetration',
        description: `Breach ${targetValue} Network Target firewalls.`,
        targetValue,
        progress: 0,
        rewardBytes: baseBytes.mul(1.6),
        rewardShards: scaleShards(6),
        rewardFluxSec: 180,
        rerollCooldownSec: 0,
        completed: false,
      };
      break;
    }

    case 'breach_matrix': {
      const targetValue = 1;
      baseSlot = {
        id,
        kind: 'breach_matrix',
        category: chosen.category,
        title: 'Hex Matrix Run',
        description: 'Complete 1 Breach Matrix sequence with ≥1 daemon.',
        targetValue,
        progress: 0,
        rewardBytes: baseBytes.mul(1.8),
        rewardShards: scaleShards(8),
        rewardFluxSec: 240,
        rerollCooldownSec: 0,
        completed: false,
      };
      break;
    }

    case 'claim_signals': {
      const targetValue = 1;
      baseSlot = {
        id,
        kind: 'claim_signals',
        category: chosen.category,
        title: 'Zero-Day Intercept',
        description: 'Intercept and claim 1 encrypted Zero-Day Signal.',
        targetValue,
        progress: 0,
        rewardBytes: baseBytes.mul(1.75),
        rewardShards: scaleShards(7),
        rewardFluxSec: 210,
        rerollCooldownSec: 0,
        completed: false,
      };
      break;
    }
  }

  if (state.equippedHardware?.cpu === 'cpu_neural') {
    return {
      ...baseSlot,
      rewardBytes: baseSlot.rewardBytes.mul(1.25),
      rewardShards: baseSlot.rewardShards > 0 ? Math.round(baseSlot.rewardShards * 1.25) : 0,
      rewardFluxSec: Math.round(baseSlot.rewardFluxSec * 1.25),
    };
  }

  return baseSlot;
}

export function generateInitialContracts(
  state: GameState,
  startId = 1,
): { contracts: ContractSlot[]; nextContractId: number } {
  const contracts: ContractSlot[] = [];
  const avoidKinds: ContractKind[] = [];
  let nextId = Math.max(1, Math.floor(startId));

  for (let i = 0; i < CONTRACT_SLOT_COUNT; i += 1) {
    const slot = generateContractSlot(nextId, state, avoidKinds);
    contracts.push(slot);
    avoidKinds.push(slot.kind);
    nextId += 1;
  }

  return { contracts, nextContractId: nextId };
}

export function advanceContractProgress(
  contracts: ContractSlot[],
  events: readonly ContractProgressEvent[],
): { contracts: ContractSlot[]; changed: boolean; newlyCompleted: ContractSlot[] } {
  if (events.length === 0 || contracts.length === 0) {
    return { contracts, changed: false, newlyCompleted: [] };
  }

  let nextContracts: ContractSlot[] | null = null;
  const newlyCompleted: ContractSlot[] = [];

  for (let i = 0; i < contracts.length; i += 1) {
    const slot = contracts[i];
    if (slot.completed) continue;

    if (slot.kind === 'earn_bytes') {
      let addedBytes = Decimal.dZero;
      for (const ev of events) {
        if (ev.kind === 'earn_bytes' && ev.bytes.gt(0)) {
          addedBytes = addedBytes.add(ev.bytes);
        }
      }
      if (addedBytes.lte(0)) continue;

      const targetBytes = slot.targetBytes ?? Decimal.dZero;
      const rawNextBytes = (slot.progressBytes ?? Decimal.dZero).add(addedBytes);

      let pct = 0;
      let completed = false;
      let clampedBytes = rawNextBytes;

      if (targetBytes.lte(0) || rawNextBytes.gte(targetBytes)) {
        pct = 100;
        completed = true;
        if (targetBytes.gt(0)) {
          clampedBytes = targetBytes;
        }
      } else {
        const ratio = rawNextBytes.div(targetBytes).mul(100).toNumber();
        pct = Number.isFinite(ratio) ? Math.min(99.9999, Math.max(0, ratio)) : 0;
      }

      if (!nextContracts) {
        nextContracts = [...contracts];
      }
      const updated: ContractSlot = {
        ...slot,
        progressBytes: clampedBytes,
        progress: pct,
        completed,
      };
      nextContracts[i] = updated;
      if (completed) {
        newlyCompleted.push(updated);
      }
    } else {
      let addedAmount = 0;
      for (const ev of events) {
        if (ev.kind !== 'earn_bytes' && ev.kind === slot.kind && ev.amount > 0) {
          addedAmount += ev.amount;
        }
      }
      if (addedAmount <= 0) continue;

      const rawNext = slot.progress + addedAmount;
      const completed = rawNext >= slot.targetValue;
      const clampedProgress = completed ? slot.targetValue : rawNext;

      if (!nextContracts) {
        nextContracts = [...contracts];
      }
      const updated: ContractSlot = {
        ...slot,
        progress: clampedProgress,
        completed,
      };
      nextContracts[i] = updated;
      if (completed) {
        newlyCompleted.push(updated);
      }
    }
  }

  if (!nextContracts) {
    return { contracts, changed: false, newlyCompleted: [] };
  }

  return { contracts: nextContracts, changed: true, newlyCompleted };
}

export function tickContractCooldowns(
  contracts: ContractSlot[],
  dtSec: number,
): { contracts: ContractSlot[]; changed: boolean } {
  if (dtSec <= 0 || contracts.length === 0) {
    return { contracts, changed: false };
  }

  let nextContracts: ContractSlot[] | null = null;
  for (let i = 0; i < contracts.length; i += 1) {
    const slot = contracts[i];
    if (slot.rerollCooldownSec <= 0) continue;

    if (!nextContracts) {
      nextContracts = [...contracts];
    }
    nextContracts[i] = {
      ...slot,
      rerollCooldownSec: Math.max(0, slot.rerollCooldownSec - dtSec),
    };
  }

  if (!nextContracts) {
    return { contracts, changed: false };
  }

  return { contracts: nextContracts, changed: true };
}
