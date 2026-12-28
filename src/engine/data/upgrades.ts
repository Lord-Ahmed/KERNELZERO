import type { GeneratorId, UpgradeId } from '../types';

export type UpgradeEffect =
  | { kind: 'generator'; target: GeneratorId; mult: number }
  | { kind: 'click'; mult: number }
  | { kind: 'all_bps'; mult: number }
  | { kind: 'crit_chance'; add: number }
  | { kind: 'combo_step'; add: number };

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
    id: 'u_keylog',
    label: 'Kernel Keylogger Hook',
    cost: 2500,
    effectLabel: 'Crit +3%',
    description: 'Predicts weak auth windows for +3% Critical Exploit chance.',
    effect: { kind: 'crit_chance', add: 0.03 },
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
    id: 'u_combo_pipe',
    label: 'Pipelined Keystroke Buffer',
    cost: 45000,
    effectLabel: 'Combo +0.03×/hit',
    description: 'Tightens keystroke chaining for +0.03× per combo stack (up to 2.3×).',
    effect: { kind: 'combo_step', add: 0.03 },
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
    id: 'u_macro_2',
    label: 'Daemonized Shell Multiplexer',
    cost: 120000,
    effectLabel: 'Macro ×3',
    description: 'Parallelizes exploit macros across background ttys.',
    effect: { kind: 'generator', target: 'macro', mult: 3 },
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
    id: 'u_scanner_2',
    label: 'eBPF XDP Probe',
    cost: 900000,
    effectLabel: 'Scanner ×3',
    description: 'Driver-level packet sweeps triple port scanner throughput.',
    effect: { kind: 'generator', target: 'scanner', mult: 3 },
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
    id: 'u_sniffer_2',
    label: 'Wiretap Ring Buffer',
    cost: 12000000,
    effectLabel: 'Sniffer ×3',
    description: 'Zero-copy capture rings triple sniffer array output.',
    effect: { kind: 'generator', target: 'sniffer', mult: 3 },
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
    id: 'u_botnet_2',
    label: 'Firmware Worm Propagation',
    cost: 150000000,
    effectLabel: 'Botnet ×3',
    description: 'Self-flashing bootloaders triple IoT botnet yield.',
    effect: { kind: 'generator', target: 'botnet', mult: 3 },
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
    id: 'u_fuzzer_2',
    label: 'Coverage-Guided Hyperfuzzer',
    cost: 3200000000,
    effectLabel: 'Fuzzer ×3',
    description: 'Hardware-traced mutation triples zero-day fuzzer output.',
    effect: { kind: 'generator', target: 'fuzzer', mult: 3 },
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
    id: 'u_proxy_2',
    label: 'Dark-Fiber Exit Relays',
    cost: 85000000000,
    effectLabel: 'Proxy ×3',
    description: 'Private optical tunnels triple Darknet proxy backbone speed.',
    effect: { kind: 'generator', target: 'proxy', mult: 3 },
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
  {
    id: 'u_hyperbus',
    label: 'Hyper-Bus Packet Fabric',
    cost: 1000000000000,
    effectLabel: 'All BPS ×2.0',
    description: 'Interconnects all cluster tiers over dedicated optical lanes.',
    effect: { kind: 'all_bps', mult: 2.0 },
  },
  {
    id: 'u_quantum_2',
    label: 'Topological Qubit Lattice',
    cost: 8000000000000,
    effectLabel: 'Quantum ×3',
    description: 'Error-corrected braids triple Quantum Decryptor throughput.',
    effect: { kind: 'generator', target: 'quantum', mult: 3 },
  },
  {
    id: 'u_exascale',
    label: 'Exascale Mesh Fabric',
    cost: 75000000000000,
    effectLabel: 'All BPS ×2.2',
    description: 'Synchronizes continental intrusion grids at exascale speed.',
    effect: { kind: 'all_bps', mult: 2.2 },
  },
  {
    id: 'u_aicore_2',
    label: 'Recursive Swarm Consciousness',
    cost: 800000000000000,
    effectLabel: 'AI Core ×4',
    description: 'Self-bootstrapping neural cores quadruple Singularity yield.',
    effect: { kind: 'generator', target: 'aicore', mult: 4 },
  },
  {
    id: 'u_rootzero',
    label: 'Root-Zero Singularity Protocol',
    cost: 10000000000000000,
    effectLabel: 'All BPS ×2.5',
    description: 'Subverts the global internet root zone for maximum throughput.',
    effect: { kind: 'all_bps', mult: 2.5 },
  },
];

export const UPGRADE_MAP: Record<UpgradeId, UpgradeDef> = Object.fromEntries(
  UPGRADES.map((u) => [u.id, u]),
) as Record<UpgradeId, UpgradeDef>;
