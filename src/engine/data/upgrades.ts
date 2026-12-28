import type { GeneratorId, UpgradeId } from '../types';

export type UpgradeEffect =
  | { kind: 'generator'; target: GeneratorId; mult: number }
  | { kind: 'click'; mult: number }
  | { kind: 'all_bps'; mult: number };

export interface UpgradeDef {
  id: UpgradeId;
  label: string;
  cost: number;
  effectLabel: string;
  description: string;
  effect: UpgradeEffect;
}

export const UPGRADES: readonly UpgradeDef[] = [
  {
    id: 'u_bash',
    label: 'Bash Alias Loop',
    cost: 60,
    effectLabel: 'Macro ×2',
    description: 'Pipelines shell commands for double macro speed.',
    effect: { kind: 'generator', target: 'macro', mult: 2 },
  },
  {
    id: 'u_keys',
    label: 'Mechanical Keycaps',
    cost: 350,
    effectLabel: 'Click ×2',
    description: 'Tactile feedback doubles manual payload power.',
    effect: { kind: 'click', mult: 2 },
  },
  {
    id: 'u_syn',
    label: 'SYN Stealth Scan',
    cost: 1100,
    effectLabel: 'Scanner ×2',
    description: 'Half-open probes double port scanner throughput.',
    effect: { kind: 'generator', target: 'scanner', mult: 2 },
  },
  {
    id: 'u_async',
    label: 'Async Socket Pipeline',
    cost: 6500,
    effectLabel: 'All BPS ×1.35',
    description: 'Non-blocking I/O boosts every active node.',
    effect: { kind: 'all_bps', mult: 1.35 },
  },
  {
    id: 'u_dpi',
    label: 'Deep Packet Inspection',
    cost: 20000,
    effectLabel: 'Sniffer ×2',
    description: 'Extracts nested payloads from raw captures.',
    effect: { kind: 'generator', target: 'sniffer', mult: 2 },
  },
  {
    id: 'u_bof',
    label: 'Kernel Buffer Overflow',
    cost: 110000,
    effectLabel: 'All BPS ×1.4',
    description: 'Bypasses userland quotas across all nodes.',
    effect: { kind: 'all_bps', mult: 1.4 },
  },
  {
    id: 'u_mirai',
    label: 'Mirai Mesh Routing',
    cost: 380000,
    effectLabel: 'Botnet ×2',
    description: 'Peer-to-peer C2 doubles IoT cluster output.',
    effect: { kind: 'generator', target: 'botnet', mult: 2 },
  },
  {
    id: 'u_poly',
    label: 'Polymorphic Payload',
    cost: 2200000,
    effectLabel: 'All BPS ×1.45',
    description: 'Self-mutating stubs slip past IDS heuristics.',
    effect: { kind: 'all_bps', mult: 1.45 },
  },
  {
    id: 'u_sym',
    label: 'Symbolic Execution Engine',
    cost: 8000000,
    effectLabel: 'Fuzzer ×2',
    description: 'Constraint solvers double zero-day discovery.',
    effect: { kind: 'generator', target: 'fuzzer', mult: 2 },
  },
  {
    id: 'u_ring0',
    label: 'Rootkit Ring-0 Persistence',
    cost: 55000000,
    effectLabel: 'All BPS ×1.5',
    description: 'Direct kernel hooks amplify global exfiltration.',
    effect: { kind: 'all_bps', mult: 1.5 },
  },
  {
    id: 'u_onion',
    label: 'Onion Tor-Cluster',
    cost: 200000000,
    effectLabel: 'Proxy ×2.5',
    description: 'Multi-hop circuits supercharge Darknet proxies.',
    effect: { kind: 'generator', target: 'proxy', mult: 2.5 },
  },
  {
    id: 'u_chain',
    label: 'Zero-Day Chain Exploit',
    cost: 2000000000,
    effectLabel: 'All BPS ×1.6',
    description: 'Chained CVEs multiply total node extraction.',
    effect: { kind: 'all_bps', mult: 1.6 },
  },
  {
    id: 'u_shor',
    label: "Shor's Algorithm Matrix",
    cost: 8000000000,
    effectLabel: 'Quantum ×2.5',
    description: 'Parallel factoring accelerates decryptor rigs.',
    effect: { kind: 'generator', target: 'quantum', mult: 2.5 },
  },
  {
    id: 'u_bgp',
    label: 'Global BGP Hijack',
    cost: 90000000000,
    effectLabel: 'All BPS ×1.8',
    description: 'Reroutes autonomous systems for massive throughput.',
    effect: { kind: 'all_bps', mult: 1.8 },
  },
  {
    id: 'u_weights',
    label: 'Self-Modifying Weights',
    cost: 350000000000,
    effectLabel: 'AI Core ×3.0',
    description: 'Recursive tuning triples Singularity output.',
    effect: { kind: 'generator', target: 'aicore', mult: 3.0 },
  },
];

export const UPGRADE_MAP: Record<UpgradeId, UpgradeDef> = Object.fromEntries(
  UPGRADES.map((u) => [u.id, u]),
) as Record<UpgradeId, UpgradeDef>;
