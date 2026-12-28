import type { FactionId } from '../types';

export interface FactionDef {
  id: FactionId;
  label: string;
  tagline: string;
  accentHex: string;
  perks: readonly string[];
}

export const FACTIONS: readonly FactionDef[] = [
  {
    id: 'ghost_net',
    label: 'GHOST_NET',
    tagline: 'Stealth / Idle',
    accentHex: '#06B6D4',
    perks: [
      '+40% passive BPS',
      '-40% Heat gain per click',
      '+30% offline Overclock Flux rate',
    ],
  },
  {
    id: 'red_line',
    label: 'RED_LINE',
    tagline: 'Active / Overclock',
    accentHex: '#F59E0B',
    perks: [
      '+100% manual click power',
      'Redline zone 60%–96%, +25pp bonus',
      '-30% Breach Matrix cooldown (63s)',
    ],
  },
  {
    id: 'swarm_ai',
    label: 'SWARM_AI',
    tagline: 'Botnet / Synergy',
    accentHex: '#10B981',
    perks: [
      '-10% base cost on T4–T8 nodes',
      'Each T4–T8 unit boosts tier below +0.5%',
      'Stacks with Botnet Hive Link (+1.5%/unit)',
    ],
  },
];

export const FACTION_MAP: Record<FactionId, FactionDef> = Object.fromEntries(
  FACTIONS.map((f) => [f.id, f]),
) as Record<FactionId, FactionDef>;
