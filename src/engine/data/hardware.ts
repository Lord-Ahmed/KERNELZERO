import type { HardwareModuleId, HardwareSlot } from '../types';

export const HARDWARE_SLOTS: readonly HardwareSlot[] = [
  'cpu',
  'nic',
  'cooling',
  'decryptor',
];

export interface HardwareModuleDef {
  id: HardwareModuleId;
  slot: HardwareSlot;
  label: string;
  tag: string;
  cost: number;
  description: string;
}

export const HARDWARE_MODULES: readonly HardwareModuleDef[] = [
  {
    id: 'cpu_overclock',
    slot: 'cpu',
    label: 'Overclocked Core',
    tag: 'OVERCLOCK',
    cost: 10,
    description: '+35% Click Power & +5% Crit Chance.',
  },
  {
    id: 'cpu_threadripper',
    slot: 'cpu',
    label: 'Threadripper Array',
    tag: 'THROUGHPUT',
    cost: 30,
    description: '+45% Global BPS.',
  },
  {
    id: 'cpu_neural',
    slot: 'cpu',
    label: 'Neural Co-Processor',
    tag: 'NEURAL',
    cost: 75,
    description: '+25% Contract Rewards & +0.5× Crit Multiplier.',
  },
  {
    id: 'nic_dual',
    slot: 'nic',
    label: 'Dual-Band Injector NIC',
    tag: 'INTRUSION',
    cost: 12,
    description: '+25% Firewall Damage to Targets.',
  },
  {
    id: 'nic_ghost',
    slot: 'nic',
    label: 'Ghost MAC Spoofer',
    tag: 'STEALTH',
    cost: 32,
    description: '-25% Heat gain per click.',
  },
  {
    id: 'nic_harvester',
    slot: 'nic',
    label: 'Zero-Day Harvester NIC',
    tag: 'HARVEST',
    cost: 80,
    description: '+35% Signal & Breach Surge duration.',
  },
  {
    id: 'cool_vapor',
    slot: 'cooling',
    label: 'Vapor Chamber Cooler',
    tag: 'COOLING',
    cost: 15,
    description: '+4.0%/s passive Heat cooling.',
  },
  {
    id: 'cool_redline',
    slot: 'cooling',
    label: 'Redline Cryo Manifold',
    tag: 'REDLINE',
    cost: 40,
    description: '+20pp Redline bonus & Redline max +2% (97%/98%).',
  },
  {
    id: 'cool_siphon',
    slot: 'cooling',
    label: 'Thermal Siphon Loop',
    tag: 'SIPHON',
    cost: 90,
    description: 'Thermal Siphon: +0.4% BPS per 1% current Heat (up to +40% BPS even outside Redline).',
  },
  {
    id: 'dec_matrix',
    slot: 'decryptor',
    label: 'Matrix Solver FPGA',
    tag: 'BREACH',
    cost: 16,
    description: '+20% Breach Matrix 0x Shards & +3s Breach timer.',
  },
  {
    id: 'dec_rootkit',
    slot: 'decryptor',
    label: 'Rootkit Exfil ASIC',
    tag: 'EXFIL',
    cost: 45,
    description: '+25% Target 0x Shard yield.',
  },
  {
    id: 'dec_chronos',
    slot: 'decryptor',
    label: 'Chronos Flux Capacitor',
    tag: 'FLUX',
    cost: 95,
    description: '+30% Offline Overclock Flux rate & +2h Flux bank cap.',
  },
];

export const HARDWARE_MAP: Record<HardwareModuleId, HardwareModuleDef> = Object.fromEntries(
  HARDWARE_MODULES.map((m) => [m.id, m]),
) as Record<HardwareModuleId, HardwareModuleDef>;
