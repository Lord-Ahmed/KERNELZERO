import type { MasteryRank, TargetIceModifier, TargetId, TargetState } from '../types';

export interface TargetDef {
  id: TargetId;
  tier: number;
  label: string;
  host: string;
  baseHp: number;
  baseReward: number;
  iceTag: string;
  iceDescription: string;
  iceMod: TargetIceModifier;
}

export const TARGET_HP_GROWTH = 2.5;
export const TARGET_REWARD_GROWTH = 1.5;
export const MASTERY_THRESHOLDS = [5, 15, 30] as const;

export function getTargetMasteryRank(breachCount: number): MasteryRank {
  if (breachCount >= 30) return 3;
  if (breachCount >= 15) return 2;
  if (breachCount >= 5) return 1;
  return 0;
}

export function getTotalMasteryStars(targets: Record<TargetId, TargetState>): number {
  let total = 0;
  for (const t of TARGETS) {
    total += getTargetMasteryRank(targets[t.id].breachCount);
  }
  return total;
}

export const TARGETS: readonly TargetDef[] = [
  {
    id: 'home_router',
    tier: 1,
    label: 'Suburban Wi-Fi Router',
    host: '192.168.1.1',
    baseHp: 1.2e3,
    baseReward: 2,
    iceTag: 'WEAK_AUTH',
    iceDescription: '+10% Crit Multiplier (3.3×)',
    iceMod: { kind: 'crit_mult', bonus: 0.3 },
  },
  {
    id: 'cafe_pos',
    tier: 2,
    label: 'Metro Cafe POS Server',
    host: 'pos.metrocafe.local',
    baseHp: 1.5e4,
    baseReward: 5,
    iceTag: 'OPEN_PORT',
    iceDescription: '+15% Click Damage to Target',
    iceMod: { kind: 'click_dmg', mult: 1.15 },
  },
  {
    id: 'indie_saas',
    tier: 3,
    label: 'CloudStart SaaS Vault',
    host: 'vault.cloudstart.io',
    baseHp: 2.5e5,
    baseReward: 12,
    iceTag: 'CACHE_LEAK',
    iceDescription: '+20% Target 0x Shards',
    iceMod: { kind: 'target_shards', mult: 1.2 },
  },
  {
    id: 'reg_bank',
    tier: 4,
    label: 'Meridian Regional Bank',
    host: 'core.meridianbank.net',
    baseHp: 4.5e6,
    baseReward: 28,
    iceTag: 'THERMAL_TAP',
    iceDescription: '+25% Target Damage in Redline',
    iceMod: { kind: 'redline_dmg', mult: 1.25 },
  },
  {
    id: 'gov_db',
    tier: 5,
    label: 'Civic Registry Mainframe',
    host: 'reg01.civic.gov',
    baseHp: 8.5e7,
    baseReward: 65,
    iceTag: 'KEY_ESCROW',
    iceDescription: '+15% Breach Matrix 0x Shards',
    iceMod: { kind: 'breach_shards', mult: 1.15 },
  },
  {
    id: 'megacorp',
    tier: 6,
    label: 'Aegis Megacorp Core',
    host: 'nexus.aegis-corp.sec',
    baseHp: 2.0e9,
    baseReward: 150,
    iceTag: 'CORP_VAULT',
    iceDescription: '+25% Target 0x Shards',
    iceMod: { kind: 'target_shards', mult: 1.25 },
  },
  {
    id: 'orbital_sat',
    tier: 7,
    label: 'Helios Orbital Sat-Link',
    host: 'uplink.helios.orb',
    baseHp: 6.0e10,
    baseReward: 360,
    iceTag: 'SIGNAL_RELAY',
    iceDescription: '+25% Surge & 0-Day Overclock Duration',
    iceMod: { kind: 'overclock_dur', mult: 1.25 },
  },
  {
    id: 'global_spine',
    tier: 8,
    label: 'Global BGP Root Backbone',
    host: 'as0.root-spine.net',
    baseHp: 2.5e12,
    baseReward: 900,
    iceTag: 'ROOT_EXFIL',
    iceDescription: '+35% Target 0x Shards',
    iceMod: { kind: 'target_shards', mult: 1.35 },
  },
];

export const TARGET_MAP: Record<TargetId, TargetDef> = Object.fromEntries(
  TARGETS.map((t) => [t.id, t]),
) as Record<TargetId, TargetDef>;
