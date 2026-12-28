import type { AchievementId, GameState } from '../types';
import { GENERATORS } from './generators';
import { HARDWARE_MODULES, HARDWARE_SLOTS } from './hardware';
import { CRON_TIERS } from './shardShop';
import { getTotalMasteryStars } from './targets';
import { UPGRADES } from './upgrades';

export interface AchievementDef {
  id: AchievementId;
  title: string;
  description: string;
  check: (state: GameState) => boolean;
}

function maxGenCount(state: GameState): number {
  let max = 0;
  for (const g of GENERATORS) {
    const gen = state.generators[g.id];
    const total = gen.boughtCount + gen.freeCount;
    if (total > max) max = total;
  }
  return max;
}

export const ACHIEVEMENTS: readonly AchievementDef[] = [
  {
    id: 'first_click',
    title: 'First Injection',
    description: 'Execute your first INJECT PAYLOAD.',
    check: (s) => s.stats.totalClicks >= 1,
  },
  {
    id: 'first_macro',
    title: 'Script Kiddie',
    description: 'Deploy an Auto-Exploit Macro (T1).',
    check: (s) => s.generators.macro.boughtCount + s.generators.macro.freeCount >= 1,
  },
  {
    id: 'gen_10',
    title: 'Small Botnet',
    description: 'Reach 10 units of any node tier.',
    check: (s) => maxGenCount(s) >= 10,
  },
  {
    id: 'gen_50',
    title: 'Cluster Admin',
    description: 'Reach 50 units of any node tier.',
    check: (s) => maxGenCount(s) >= 50,
  },
  {
    id: 'gen_100',
    title: 'Centurion Node',
    description: 'Reach 100 units of any node tier.',
    check: (s) => maxGenCount(s) >= 100,
  },
  {
    id: 'all_gens',
    title: 'Full Stack Intrusion',
    description: 'Own at least 1 unit of every node tier (T1–T8).',
    check: (s) =>
      GENERATORS.every(
        (g) => s.generators[g.id].boughtCount + s.generators[g.id].freeCount >= 1,
      ),
  },
  {
    id: 'redline_first',
    title: 'Living on the Edge',
    description: 'Enter the REDLINE overclock zone.',
    check: (s) => s.stats.redlineReached,
  },
  {
    id: 'ghost_evasion',
    title: 'Ghost in the Shell',
    description: 'Trigger GHOST EVASION during an active alarm.',
    check: (s) => s.stats.ghostEvasions >= 1,
  },
  {
    id: 'target_1',
    title: 'Door Breached',
    description: 'Breach your first network target.',
    check: (s) => s.stats.totalBreaches >= 1,
  },
  {
    id: 'target_5',
    title: 'Civic Penetration',
    description: 'Breach the Civic Registry Mainframe (T5).',
    check: (s) => s.targets.gov_db.breachCount >= 1,
  },
  {
    id: 'target_8',
    title: 'Backbone Owner',
    description: 'Breach the Global BGP Root Backbone (T8).',
    check: (s) => s.targets.global_spine.breachCount >= 1,
  },
  {
    id: 'breach_perfect',
    title: 'Hex Master',
    description: 'Upload all 3 daemons in one Breach Matrix run.',
    check: (s) => s.stats.perfectBreaches >= 1,
  },
  {
    id: 'bytes_1mb',
    title: 'Megabyte Heist',
    description: 'Exfiltrate 1 MB lifetime bytes.',
    check: (s) => s.lifetimeBytes.gte(1e6),
  },
  {
    id: 'bytes_1gb',
    title: 'Gigabyte Exfil',
    description: 'Exfiltrate 1 GB lifetime bytes.',
    check: (s) => s.lifetimeBytes.gte(1e9),
  },
  {
    id: 'bytes_1tb',
    title: 'Terabyte Vault',
    description: 'Exfiltrate 1 TB lifetime bytes.',
    check: (s) => s.lifetimeBytes.gte(1e12),
  },
  {
    id: 'shards_500',
    title: 'Zero-Day Broker',
    description: 'Earn 500 total 0x Shards.',
    check: (s) => s.totalEarnedShards >= 500,
  },
  {
    id: 'faction_join',
    title: 'Pledge Allegiance',
    description: 'Align with a Hacker Faction in Darknet.',
    check: (s) => s.factions.length >= 1,
  },
  {
    id: 'cron_auto',
    title: 'Hands-Free Ops',
    description: 'Unlock any Cron Auto-Buyer.',
    check: (s) => CRON_TIERS.some((t) => s.shardItems[t] || s.permanentCrons[t]),
  },
  {
    id: 'first_wipe',
    title: 'Kernel Reboot',
    description: 'Execute your first WIPE & REBOOT prestige.',
    check: (s) => s.prestigeCount >= 1,
  },
  {
    id: 'singularity',
    title: 'PROJECT SINGULARITY',
    description: 'Activate the capstone node in the Kernel Tree.',
    check: (s) => s.kernelNodes.k_singul,
  },
  {
    id: 'crit_10',
    title: 'Precision Strike',
    description: 'Land 10 Critical Exploits.',
    check: (s) => s.stats.totalCrits >= 10,
  },
  {
    id: 'crit_100',
    title: 'Zero-Day Surgeon',
    description: 'Land 100 Critical Exploits.',
    check: (s) => s.stats.totalCrits >= 100,
  },
  {
    id: 'contracts_5',
    title: 'Freelance Operator',
    description: 'Complete 5 Tactical Contracts.',
    check: (s) => s.stats.contractsCompleted >= 5,
  },
  {
    id: 'contracts_25',
    title: 'Shadow Broker',
    description: 'Complete 25 Tactical Contracts.',
    check: (s) => s.stats.contractsCompleted >= 25,
  },
  {
    id: 'streak_5',
    title: 'Flawless Intrusion',
    description: 'Reach a 5/5 Breach Matrix Streak.',
    check: (s) => s.breachStreak >= 5,
  },
  {
    id: 'mastery_3',
    title: 'Veteran Pentester',
    description: 'Earn 3 Target Mastery Stars.',
    check: (s) => getTotalMasteryStars(s.targets) >= 3,
  },
  {
    id: 'mastery_12',
    title: 'Network Overlord',
    description: 'Earn 12 Target Mastery Stars.',
    check: (s) => getTotalMasteryStars(s.targets) >= 12,
  },
  {
    id: 'hardware_1',
    title: 'Custom Silicon',
    description: 'Unlock your first Cyberdeck Hardware module.',
    check: (s) => HARDWARE_MODULES.some((m) => s.unlockedHardware[m.id]),
  },
  {
    id: 'hardware_4',
    title: 'Full Rig Online',
    description: 'Equip a hardware module in all 4 Cyberdeck slots.',
    check: (s) => HARDWARE_SLOTS.every((slot) => s.equippedHardware[slot] !== null),
  },
  {
    id: 'research_all',
    title: 'Complete Compiler',
    description: 'Compile all 28 Research Exploits in one run.',
    check: (s) => UPGRADES.every((u) => s.upgrades[u.id]),
  },
  {
    id: 'bytes_1pb',
    title: 'Petabyte Dominion',
    description: 'Exfiltrate 1 PB lifetime bytes.',
    check: (s) => s.lifetimeBytes.gte(1e15),
  },
  {
    id: 'root_100',
    title: 'Kernel Architect',
    description: 'Earn 100 total #ROOT across wipes.',
    check: (s) => s.totalEarnedRoot >= 100,
  },
];

export const ACHIEVEMENT_MAP: Record<AchievementId, AchievementDef> = Object.fromEntries(
  ACHIEVEMENTS.map((a) => [a.id, a]),
) as Record<AchievementId, AchievementDef>;
