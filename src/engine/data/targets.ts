import type { TargetId } from '../types';

export interface TargetDef {
  id: TargetId;
  tier: number;
  label: string;
  host: string;
  baseHp: number;
  baseReward: number;
}

export const TARGET_HP_GROWTH = 2.5;
export const TARGET_REWARD_GROWTH = 1.5;

export const TARGETS: readonly TargetDef[] = [
  {
    id: 'home_router',
    tier: 1,
    label: 'Suburban Wi-Fi Router',
    host: '192.168.1.1',
    baseHp: 1.2e3,
    baseReward: 2,
  },
  {
    id: 'cafe_pos',
    tier: 2,
    label: 'Metro Cafe POS Server',
    host: 'pos.metrocafe.local',
    baseHp: 1.5e4,
    baseReward: 5,
  },
  {
    id: 'indie_saas',
    tier: 3,
    label: 'CloudStart SaaS Vault',
    host: 'vault.cloudstart.io',
    baseHp: 2.5e5,
    baseReward: 12,
  },
  {
    id: 'reg_bank',
    tier: 4,
    label: 'Meridian Regional Bank',
    host: 'core.meridianbank.net',
    baseHp: 4.5e6,
    baseReward: 28,
  },
  {
    id: 'gov_db',
    tier: 5,
    label: 'Civic Registry Mainframe',
    host: 'reg01.civic.gov',
    baseHp: 8.5e7,
    baseReward: 65,
  },
  {
    id: 'megacorp',
    tier: 6,
    label: 'Aegis Megacorp Core',
    host: 'nexus.aegis-corp.sec',
    baseHp: 2.0e9,
    baseReward: 150,
  },
  {
    id: 'orbital_sat',
    tier: 7,
    label: 'Helios Orbital Sat-Link',
    host: 'uplink.helios.orb',
    baseHp: 6.0e10,
    baseReward: 360,
  },
  {
    id: 'global_spine',
    tier: 8,
    label: 'Global BGP Root Backbone',
    host: 'as0.root-spine.net',
    baseHp: 2.5e12,
    baseReward: 900,
  },
];

export const TARGET_MAP: Record<TargetId, TargetDef> = Object.fromEntries(
  TARGETS.map((t) => [t.id, t]),
) as Record<TargetId, TargetDef>;
