import type { CronTier, GeneratorId, ShardItemId } from '../types';

export interface ShardItemDef {
  id: ShardItemId;
  label: string;
  cost: number;
  description: string;
  tag: 'STEALTH' | 'CRON' | 'BREACH' | 'SYNERGY';
  cronPair?: readonly [GeneratorId, GeneratorId];
}

export const CRON_TIERS: readonly CronTier[] = ['cron_1', 'cron_2', 'cron_3', 'cron_4'];

export const CRON_PAIRS: Record<CronTier, readonly [GeneratorId, GeneratorId]> = {
  cron_1: ['macro', 'scanner'],
  cron_2: ['sniffer', 'botnet'],
  cron_3: ['fuzzer', 'proxy'],
  cron_4: ['quantum', 'aicore'],
};

export const SHARD_SHOP_ITEMS: readonly ShardItemDef[] = [
  {
    id: 'proxy_1',
    label: 'Proxy Chain v1',
    cost: 5,
    tag: 'STEALTH',
    description: '-15% Heat gain, +2%/s passive cooling.',
  },
  {
    id: 'cron_1',
    label: 'Cron Auto-Buyer: T1–T2',
    cost: 12,
    tag: 'CRON',
    description: 'Every 2s buys cheapest affordable T1/T2 node.',
    cronPair: ['macro', 'scanner'],
  },
  {
    id: 'breach_1',
    label: 'Breach Buffer +1',
    cost: 18,
    tag: 'BREACH',
    description: 'Expands Breach Matrix buffer to 5 slots and timer to 25s.',
  },
  {
    id: 'proxy_2',
    label: 'Tor Relay Mesh',
    cost: 25,
    tag: 'STEALTH',
    description: '-20% Heat gain, +15pp to Redline bonus (+50% → +65%).',
  },
  {
    id: 'cron_2',
    label: 'Cron Auto-Buyer: T3–T4',
    cost: 40,
    tag: 'CRON',
    description: 'Every 2s buys cheapest affordable T3/T4 node.',
    cronPair: ['sniffer', 'botnet'],
  },
  {
    id: 'scrubber',
    label: 'Auto-Log Scrubber',
    cost: 55,
    tag: 'STEALTH',
    description: 'Clears Firewall Throttle in 5s and triggers Ghost Evasion.',
  },
  {
    id: 'cron_3',
    label: 'Cron Auto-Buyer: T5–T6',
    cost: 90,
    tag: 'CRON',
    description: 'Every 2s buys cheapest affordable T5/T6 node.',
    cronPair: ['fuzzer', 'proxy'],
  },
  {
    id: 'deriv_link',
    label: 'Botnet Hive Link',
    cost: 140,
    tag: 'SYNERGY',
    description: 'Each T4–T8 unit boosts the tier directly below by +1%.',
  },
  {
    id: 'cron_4',
    label: 'Cron Auto-Buyer: T7–T8',
    cost: 280,
    tag: 'CRON',
    description: 'Every 2s buys cheapest affordable T7/T8 node.',
    cronPair: ['quantum', 'aicore'],
  },
];

export const SHARD_ITEM_MAP: Record<ShardItemId, ShardItemDef> = Object.fromEntries(
  SHARD_SHOP_ITEMS.map((i) => [i.id, i]),
) as Record<ShardItemId, ShardItemDef>;
