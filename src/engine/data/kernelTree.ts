import type { KernelNodeId } from '../types';

export type KernelBranch = 'Core' | 'Automation' | 'Active' | 'Idle' | 'Capstone';

export interface KernelNodeDef {
  id: KernelNodeId;
  row: 1 | 2 | 3 | 4;
  cost: number;
  branch: KernelBranch;
  label: string;
  description: string;
  requiresRow?: 1 | 2 | 3;
  requiresCount?: number;
}

export const KERNEL_NODES: readonly KernelNodeDef[] = [
  // Row 1 (available after 1st wipe / when earning #ROOT)
  {
    id: 'k_boot',
    row: 1,
    cost: 3,
    branch: 'Core',
    label: 'Cold-Boot Kernel',
    description: 'Start each run with 250 B and grant ×1.5 global BPS.',
  },
  {
    id: 'k_persist',
    row: 1,
    cost: 5,
    branch: 'Automation',
    label: 'Immutable Cron',
    description: 'Unlocked Cron Auto-Buyers (T1–T8) persist through wipes.',
  },
  {
    id: 'k_overclk',
    row: 1,
    cost: 4,
    branch: 'Active',
    label: 'Redline Injection',
    description: '+35pp to Redline bonus (stacks with Tor Relay & RED_LINE).',
  },
  {
    id: 'k_offline',
    row: 1,
    cost: 4,
    branch: 'Idle',
    label: 'Cryo-Cache Capacitor',
    description: '+50% offline Flux rate and doubles max Flux bank (4h → 8h).',
  },
  // Row 2 (requires >= 1 node from Row 1)
  {
    id: 'k_swarm',
    row: 2,
    cost: 15,
    branch: 'Automation',
    label: 'Self-Replicating Botnet',
    description: 'Every IoT Botnet (T4) spawns 1 free T1 Macro every 10s.',
    requiresRow: 1,
    requiresCount: 1,
  },
  {
    id: 'k_exploit',
    row: 2,
    cost: 18,
    branch: 'Active',
    label: 'Zero-Day Foundry',
    description: '+100% 0x Shards from targets, Breach Matrix, and signals.',
    requiresRow: 1,
    requiresCount: 1,
  },
  {
    id: 'k_stealth',
    row: 2,
    cost: 15,
    branch: 'Idle',
    label: 'Ghost Routing',
    description: '-30% Heat gain and +50% passive cooling speed.',
    requiresRow: 1,
    requiresCount: 1,
  },
  {
    id: 'k_discount',
    row: 2,
    cost: 25,
    branch: 'Core',
    label: 'Black-Market Supply',
    description: '-12% cost across all generators (T1–T8).',
    requiresRow: 1,
    requiresCount: 1,
  },
  // Row 3 (requires >= 2 nodes from Row 2)
  {
    id: 'k_auto_t',
    row: 3,
    cost: 50,
    branch: 'Automation',
    label: 'Autonomous Target Hopper',
    description: 'Auto-advances attack to the next unlocked server on first breach.',
    requiresRow: 2,
    requiresCount: 2,
  },
  {
    id: 'k_dual',
    row: 3,
    cost: 65,
    branch: 'Core',
    label: 'Double-Agent Protocol',
    description: 'Run 2 Hacker Factions simultaneously per cycle.',
    requiresRow: 2,
    requiresCount: 2,
  },
  {
    id: 'k_quantum',
    row: 3,
    cost: 80,
    branch: 'Core',
    label: 'Quantum Entanglement',
    description: 'Each unlocked achievement gives +8% BPS instead of +4%.',
    requiresRow: 2,
    requiresCount: 2,
  },
  // Row 4 (requires >= 2 nodes from Row 3)
  {
    id: 'k_singul',
    row: 4,
    cost: 500,
    branch: 'Capstone',
    label: 'PROJECT SINGULARITY',
    description: '×5.0 global multiplier. Unlocks campaign victory & Endless mode.',
    requiresRow: 3,
    requiresCount: 2,
  },
];

export const KERNEL_NODE_MAP: Record<KernelNodeId, KernelNodeDef> = Object.fromEntries(
  KERNEL_NODES.map((n) => [n.id, n]),
) as Record<KernelNodeId, KernelNodeDef>;

export function countOwnedInRow(
  kernelNodes: Record<KernelNodeId, boolean>,
  row: 1 | 2 | 3 | 4,
): number {
  let count = 0;
  for (const node of KERNEL_NODES) {
    if (node.row === row && kernelNodes[node.id]) count += 1;
  }
  return count;
}

export function isKernelNodeUnlocked(
  kernelNodes: Record<KernelNodeId, boolean>,
  nodeId: KernelNodeId,
): boolean {
  const def = KERNEL_NODE_MAP[nodeId];
  if (!def.requiresRow || !def.requiresCount) return true;
  return countOwnedInRow(kernelNodes, def.requiresRow) >= def.requiresCount;
}
