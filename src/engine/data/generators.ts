import type { GeneratorId } from '../types';

export interface GeneratorDef {
  id: GeneratorId;
  tier: number;
  label: string;
  shortLabel: string;
  description: string;
  baseCost: number;
  growth: number;
  baseProd: number;
}

export interface MilestoneDef {
  count: number;
  mult: number;
}

export const MILESTONES: readonly MilestoneDef[] = [
  { count: 10, mult: 1.5 },
  { count: 25, mult: 2.0 },
  { count: 50, mult: 2.0 },
  { count: 100, mult: 3.0 },
  { count: 150, mult: 3.0 },
  { count: 200, mult: 4.0 },
];

export const GENERATORS: readonly GeneratorDef[] = [
  {
    id: 'macro',
    tier: 1,
    label: 'Auto-Exploit Macro',
    shortLabel: 'T1',
    description: 'Scripted shell loop harvesting low-hanging bytes.',
    baseCost: 15,
    growth: 1.13,
    baseProd: 0.4,
  },
  {
    id: 'scanner',
    tier: 2,
    label: 'Port Scanner Daemon',
    shortLabel: 'T2',
    description: 'Sweeps open subnets for exposed endpoints.',
    baseCost: 180,
    growth: 1.14,
    baseProd: 3.2,
  },
  {
    id: 'sniffer',
    tier: 3,
    label: 'Packet Sniffer Array',
    shortLabel: 'T3',
    description: 'Captures unencrypted traffic streams passively.',
    baseCost: 2500,
    growth: 1.15,
    baseProd: 25,
  },
  {
    id: 'botnet',
    tier: 4,
    label: 'IoT Botnet Cluster',
    shortLabel: 'T4',
    description: 'Mesh of commandeered embedded nodes.',
    baseCost: 42000,
    growth: 1.15,
    baseProd: 220,
  },
  {
    id: 'fuzzer',
    tier: 5,
    label: 'Zero-Day Fuzzer Farm',
    shortLabel: 'T5',
    description: 'Mutates binary inputs to surface live exploits.',
    baseCost: 800000,
    growth: 1.16,
    baseProd: 2200,
  },
  {
    id: 'proxy',
    tier: 6,
    label: 'Darknet Proxy Backbone',
    shortLabel: 'T6',
    description: 'Encrypted relay fabric multiplying exfil throughput.',
    baseCost: 20000000,
    growth: 1.16,
    baseProd: 25000,
  },
  {
    id: 'quantum',
    tier: 7,
    label: 'Quantum Decryptor Rig',
    shortLabel: 'T7',
    description: 'Cryo-cooled qubit lattice cracking legacy keys.',
    baseCost: 650000000,
    growth: 1.17,
    baseProd: 340000,
  },
  {
    id: 'aicore',
    tier: 8,
    label: 'Autonomous AI Singularity',
    shortLabel: 'T8',
    description: 'Self-optimizing intrusion core scaling globally.',
    baseCost: 28000000000,
    growth: 1.18,
    baseProd: 5200000,
  },
];

export const GENERATOR_MAP: Record<GeneratorId, GeneratorDef> = Object.fromEntries(
  GENERATORS.map((g) => [g.id, g]),
) as Record<GeneratorId, GeneratorDef>;
