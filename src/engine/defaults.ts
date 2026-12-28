import { D } from './decimal';
import { GENERATORS } from './data/generators';
import { UPGRADES } from './data/upgrades';
import { TARGETS } from './data/targets';
import { CRON_TIERS, SHARD_SHOP_ITEMS } from './data/shardShop';
import { KERNEL_NODES } from './data/kernelTree';
import { ACHIEVEMENTS } from './data/achievements';
import { HARDWARE_MODULES, HARDWARE_SLOTS } from './data/hardware';
import { generateInitialContracts } from './data/contracts';
import type {
  AchievementId,
  CronTier,
  GameState,
  GeneratorId,
  GeneratorState,
  HardwareModuleId,
  HardwareSlot,
  KernelNodeId,
  ShardItemId,
  TargetId,
  TargetState,
  UpgradeId,
} from './types';

export function formatLogTimestamp(date = new Date()): string {
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  const ss = String(date.getSeconds()).padStart(2, '0');
  return `${hh}:${mm}:${ss}`;
}

export function createEmptyGenerators(): Record<GeneratorId, GeneratorState> {
  return Object.fromEntries(
    GENERATORS.map((g) => [g.id, { boughtCount: 0, freeCount: 0 }]),
  ) as Record<GeneratorId, GeneratorState>;
}

export function createEmptyUpgrades(): Record<UpgradeId, boolean> {
  return Object.fromEntries(UPGRADES.map((u) => [u.id, false])) as Record<
    UpgradeId,
    boolean
  >;
}

export function createEmptyTargets(): Record<TargetId, TargetState> {
  return Object.fromEntries(
    TARGETS.map((t) => [t.id, { breachCount: 0, currentDamage: D(0) }]),
  ) as Record<TargetId, TargetState>;
}

export function createEmptyShardItems(): Record<ShardItemId, boolean> {
  return Object.fromEntries(
    SHARD_SHOP_ITEMS.map((i) => [i.id, false]),
  ) as Record<ShardItemId, boolean>;
}

export function createEmptyCronRecord<T extends boolean | number>(
  value: T,
): Record<CronTier, T> {
  return Object.fromEntries(CRON_TIERS.map((t) => [t, value])) as Record<
    CronTier,
    T
  >;
}

export function createEmptyKernelNodes(): Record<KernelNodeId, boolean> {
  return Object.fromEntries(KERNEL_NODES.map((n) => [n.id, false])) as Record<
    KernelNodeId,
    boolean
  >;
}

export function createEmptyAchievements(): Record<AchievementId, boolean> {
  return Object.fromEntries(ACHIEVEMENTS.map((a) => [a.id, false])) as Record<
    AchievementId,
    boolean
  >;
}

export function createEmptyUnlockedHardware(): Record<HardwareModuleId, boolean> {
  return Object.fromEntries(HARDWARE_MODULES.map((m) => [m.id, false])) as Record<
    HardwareModuleId,
    boolean
  >;
}

export function createEmptyEquippedHardware(): Record<HardwareSlot, HardwareModuleId | null> {
  return Object.fromEntries(HARDWARE_SLOTS.map((slot) => [slot, null])) as Record<
    HardwareSlot,
    HardwareModuleId | null
  >;
}

export function createInitialState(now = Date.now()): GameState {
  const ts = formatLogTimestamp(new Date(now));
  const base: GameState = {
    bytes: D(0),
    runBytes: D(0),
    lifetimeBytes: D(0),

    shards: 0,
    totalEarnedShards: 0,

    rootTokens: 0,
    totalEarnedRoot: 0,
    prestigeCount: 0,

    generators: createEmptyGenerators(),
    upgrades: createEmptyUpgrades(),
    targets: createEmptyTargets(),
    activeTargetId: 'home_router',

    shardItems: createEmptyShardItems(),
    permanentCrons: createEmptyCronRecord(false),
    cronEnabled: createEmptyCronRecord(true),
    cronTimers: createEmptyCronRecord(0),
    botnetTimer: 0,

    factions: [],
    kernelNodes: createEmptyKernelNodes(),
    achievements: createEmptyAchievements(),

    unlockedHardware: createEmptyUnlockedHardware(),
    equippedHardware: createEmptyEquippedHardware(),

    heat: 0,
    isThrottled: false,
    throttleRemainingSec: 0,
    scrubberProgressSec: 0,

    breachCooldownSec: 0,
    breachSurgeSec: 0,
    signalOverclockSec: 0,

    comboCount: 0,
    comboTimerSec: 0,
    breachStreak: 0,

    contracts: [],
    nextContractId: 1,

    fluxSeconds: 0,
    fluxActive: false,

    unlockedAct: 1,
    researchUnlocked: false,

    activeSignal: null,
    nextSignalSec: 75,

    singularityCompleted: false,
    singularityModalShown: false,

    stats: {
      totalClicks: 0,
      totalCrits: 0,
      totalBreaches: 0,
      perfectBreaches: 0,
      ghostEvasions: 0,
      redlineReached: false,
      signalsClaimed: 0,
      contractsCompleted: 0,
      startedAt: now,
      totalPlaySec: 0,
      maxBps: D(0),
    },

    logs: [
      { id: 1, ts, text: 'KERNEL//ZERO v1.0 booted on tty0.', level: 'sys' },
      {
        id: 2,
        ts,
        text: 'Shell ready. Execute INJECT PAYLOAD to harvest bytes.',
        level: 'cyan',
      },
    ],
    nextLogId: 3,
    lastSavedAt: now,

    settings: {
      soundEnabled: true,
      hapticsEnabled: true,
      reducedMotion: false,
    },
  };

  const initial = generateInitialContracts(base, 1);
  base.contracts = initial.contracts;
  base.nextContractId = initial.nextContractId;
  return base;
}
