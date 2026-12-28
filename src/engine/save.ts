import { D } from './decimal';
import { createInitialState } from './defaults';
import { GENERATORS } from './data/generators';
import { UPGRADES } from './data/upgrades';
import { TARGETS, TARGET_MAP } from './data/targets';
import { CRON_TIERS, SHARD_SHOP_ITEMS } from './data/shardShop';
import { KERNEL_NODES } from './data/kernelTree';
import { FACTIONS } from './data/factions';
import { ACHIEVEMENTS } from './data/achievements';
import type {
  CronTier,
  FactionId,
  GameState,
  GeneratorId,
  KernelNodeId,
  ShardItemId,
  TargetId,
  TerminalLogEntry,
  UpgradeId,
  ZeroDaySignal,
} from './types';

export const SAVE_VERSION = 2;

interface SerializedGenerator {
  boughtCount: number;
  freeCount: number;
}

interface SerializedTarget {
  breachCount: number;
  currentDamage: string;
}

export interface SerializedStats {
  totalClicks: number;
  totalBreaches: number;
  perfectBreaches: number;
  ghostEvasions: number;
  redlineReached: boolean;
  signalsClaimed: number;
  startedAt: number;
  totalPlaySec: number;
  maxBps: string;
}

export interface SerializedSave {
  version: typeof SAVE_VERSION;
  bytes: string;
  runBytes: string;
  lifetimeBytes: string;
  shards: number;
  totalEarnedShards: number;
  rootTokens: number;
  totalEarnedRoot: number;
  prestigeCount: number;
  generators: Record<GeneratorId, SerializedGenerator>;
  upgrades: Record<UpgradeId, boolean>;
  targets: Record<TargetId, SerializedTarget>;
  activeTargetId: TargetId;
  shardItems: Record<ShardItemId, boolean>;
  permanentCrons: Record<CronTier, boolean>;
  cronEnabled: Record<CronTier, boolean>;
  cronTimers: Record<CronTier, number>;
  botnetTimer: number;
  factions: FactionId[];
  kernelNodes: Record<KernelNodeId, boolean>;
  achievements: Record<string, boolean>;
  heat: number;
  isThrottled: boolean;
  throttleRemainingSec: number;
  scrubberProgressSec: number;
  breachCooldownSec: number;
  breachSurgeSec: number;
  signalOverclockSec: number;
  fluxSeconds: number;
  fluxActive: boolean;
  unlockedAct: 1 | 2 | 3 | 4;
  researchUnlocked: boolean;
  activeSignal: ZeroDaySignal | null;
  nextSignalSec: number;
  singularityCompleted: boolean;
  singularityModalShown: boolean;
  stats: SerializedStats;
  logs: TerminalLogEntry[];
  nextLogId: number;
  lastSavedAt: number;
  settings: GameState['settings'];
}

export type SerializedSaveV1 = SerializedSave;

interface Base64Envelope {
  v: number;
  d: SerializedSave;
  c: string;
}

function safeNumber(value: unknown, fallback = 0, min = -Infinity, max = Infinity): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, value));
}

function safeBool(value: unknown, fallback = false): boolean {
  return typeof value === 'boolean' ? value : fallback;
}

function computeChecksum(payload: string): string {
  // Deterministic FNV-1a 32-bit hash for save integrity checking
  let hash = 0x811c9dc5;
  for (let i = 0; i < payload.length; i += 1) {
    hash ^= payload.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

function utf8ToBase64(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function base64ToUtf8(b64: string): string {
  const binary = atob(b64.trim());
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

export function serializeState(state: GameState): SerializedSave {
  const generators = Object.fromEntries(
    GENERATORS.map((g) => [
      g.id,
      {
        boughtCount: Math.max(0, Math.floor(state.generators[g.id].boughtCount)),
        freeCount: Math.max(0, Math.floor(state.generators[g.id].freeCount)),
      },
    ]),
  ) as Record<GeneratorId, SerializedGenerator>;

  const targets = Object.fromEntries(
    TARGETS.map((t) => [
      t.id,
      {
        breachCount: Math.max(0, Math.floor(state.targets[t.id].breachCount)),
        currentDamage: state.targets[t.id].currentDamage.toString(),
      },
    ]),
  ) as Record<TargetId, SerializedTarget>;

  return {
    version: SAVE_VERSION,
    bytes: state.bytes.toString(),
    runBytes: state.runBytes.toString(),
    lifetimeBytes: state.lifetimeBytes.toString(),
    shards: Math.max(0, Math.floor(state.shards)),
    totalEarnedShards: Math.max(0, Math.floor(state.totalEarnedShards)),
    rootTokens: Math.max(0, Math.floor(state.rootTokens)),
    totalEarnedRoot: Math.max(0, Math.floor(state.totalEarnedRoot)),
    prestigeCount: Math.max(0, Math.floor(state.prestigeCount)),
    generators,
    upgrades: { ...state.upgrades },
    targets,
    activeTargetId: state.activeTargetId,
    shardItems: { ...state.shardItems },
    permanentCrons: { ...state.permanentCrons },
    cronEnabled: { ...state.cronEnabled },
    cronTimers: { ...state.cronTimers },
    botnetTimer: state.botnetTimer,
    factions: [...state.factions],
    kernelNodes: { ...state.kernelNodes },
    achievements: { ...state.achievements },
    heat: state.heat,
    isThrottled: state.isThrottled,
    throttleRemainingSec: state.throttleRemainingSec,
    scrubberProgressSec: state.scrubberProgressSec,
    breachCooldownSec: state.breachCooldownSec,
    breachSurgeSec: state.breachSurgeSec,
    signalOverclockSec: state.signalOverclockSec,
    fluxSeconds: state.fluxSeconds,
    fluxActive: state.fluxActive,
    unlockedAct: state.unlockedAct,
    researchUnlocked: state.researchUnlocked,
    activeSignal: state.activeSignal ? { ...state.activeSignal } : null,
    nextSignalSec: state.nextSignalSec,
    singularityCompleted: state.singularityCompleted,
    singularityModalShown: state.singularityModalShown,
    stats: {
      totalClicks: state.stats.totalClicks,
      totalBreaches: state.stats.totalBreaches,
      perfectBreaches: state.stats.perfectBreaches,
      ghostEvasions: state.stats.ghostEvasions,
      redlineReached: state.stats.redlineReached,
      signalsClaimed: state.stats.signalsClaimed,
      startedAt: state.stats.startedAt,
      totalPlaySec: state.stats.totalPlaySec,
      maxBps: state.stats.maxBps.toString(),
    },
    logs: state.logs.slice(-40),
    nextLogId: state.nextLogId,
    lastSavedAt: state.lastSavedAt,
    settings: { ...state.settings },
  };
}

export function migrateSave(raw: unknown): Record<string, unknown> | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const obj = { ...(raw as Record<string, unknown>) };
  const version = typeof obj.version === 'number' ? obj.version : 0;

  if (version > SAVE_VERSION) {
    // Reject saves from incompatible future versions gracefully
    return null;
  }

  // Migration pipeline hook for v0 -> v1
  if (version < 1) {
    obj.version = 1;
  }

  // Migration v1 -> v2: ensure stats.maxBps exists without mutating input
  if (version < 2) {
    if (obj.stats && typeof obj.stats === 'object' && !Array.isArray(obj.stats)) {
      const clonedStats = { ...(obj.stats as Record<string, unknown>) };
      if (clonedStats.maxBps === undefined) {
        clonedStats.maxBps = '0';
      }
      obj.stats = clonedStats;
    } else {
      obj.stats = { maxBps: '0' };
    }
    obj.version = 2;
  }

  return obj;
}

export function deserializeState(raw: unknown): GameState | null {
  const migrated = migrateSave(raw);
  if (!migrated) return null;

  const base = createInitialState();

  const bytes = D(typeof migrated.bytes === 'string' || typeof migrated.bytes === 'number' ? migrated.bytes : 0);
  const runBytes = D(typeof migrated.runBytes === 'string' || typeof migrated.runBytes === 'number' ? migrated.runBytes : 0);
  const lifetimeBytes = D(typeof migrated.lifetimeBytes === 'string' || typeof migrated.lifetimeBytes === 'number' ? migrated.lifetimeBytes : 0);

  base.bytes = bytes.lt(0) ? D(0) : bytes;
  base.runBytes = runBytes.lt(0) ? D(0) : runBytes;
  base.lifetimeBytes = lifetimeBytes.lt(0) ? D(0) : lifetimeBytes;

  base.shards = Math.floor(safeNumber(migrated.shards, 0, 0));
  base.totalEarnedShards = Math.floor(safeNumber(migrated.totalEarnedShards, base.shards, 0));
  base.rootTokens = Math.floor(safeNumber(migrated.rootTokens, 0, 0));
  base.totalEarnedRoot = Math.floor(safeNumber(migrated.totalEarnedRoot, base.rootTokens, 0));
  base.prestigeCount = Math.floor(safeNumber(migrated.prestigeCount, 0, 0));

  const rawGens = migrated.generators as Record<string, Partial<SerializedGenerator>> | undefined;
  if (rawGens && typeof rawGens === 'object') {
    for (const g of GENERATORS) {
      const entry = rawGens[g.id];
      if (entry && typeof entry === 'object') {
        base.generators[g.id] = {
          boughtCount: Math.floor(safeNumber(entry.boughtCount, 0, 0)),
          freeCount: Math.floor(safeNumber(entry.freeCount, 0, 0)),
        };
      }
    }
  }

  const rawUpgs = migrated.upgrades as Record<string, unknown> | undefined;
  if (rawUpgs && typeof rawUpgs === 'object') {
    for (const u of UPGRADES) {
      base.upgrades[u.id] = safeBool(rawUpgs[u.id], false);
    }
  }

  const rawTargets = migrated.targets as Record<string, Partial<SerializedTarget>> | undefined;
  if (rawTargets && typeof rawTargets === 'object') {
    for (const t of TARGETS) {
      const entry = rawTargets[t.id];
      if (entry && typeof entry === 'object') {
        const dmg = D(
          typeof entry.currentDamage === 'string' || typeof entry.currentDamage === 'number'
            ? entry.currentDamage
            : 0,
        );
        base.targets[t.id] = {
          breachCount: Math.floor(safeNumber(entry.breachCount, 0, 0)),
          currentDamage: dmg.lt(0) ? D(0) : dmg,
        };
      }
    }
  }

  if (typeof migrated.activeTargetId === 'string' && migrated.activeTargetId in TARGET_MAP) {
    base.activeTargetId = migrated.activeTargetId as TargetId;
  }

  const rawShardItems = migrated.shardItems as Record<string, unknown> | undefined;
  if (rawShardItems && typeof rawShardItems === 'object') {
    for (const item of SHARD_SHOP_ITEMS) {
      base.shardItems[item.id] = safeBool(rawShardItems[item.id], false);
    }
  }

  const rawPermCrons = migrated.permanentCrons as Record<string, unknown> | undefined;
  const rawCronEnabled = migrated.cronEnabled as Record<string, unknown> | undefined;
  const rawCronTimers = migrated.cronTimers as Record<string, unknown> | undefined;
  for (const tier of CRON_TIERS) {
    base.permanentCrons[tier] = safeBool(rawPermCrons?.[tier], false);
    base.cronEnabled[tier] = safeBool(rawCronEnabled?.[tier], true);
    base.cronTimers[tier] = safeNumber(rawCronTimers?.[tier], 0, 0, 60);
  }
  base.botnetTimer = safeNumber(migrated.botnetTimer, 0, 0, 60);

  const validFactions = new Set<string>(FACTIONS.map((f) => f.id));
  if (Array.isArray(migrated.factions)) {
    const dedup = new Set<FactionId>();
    for (const f of migrated.factions) {
      if (typeof f === 'string' && validFactions.has(f)) {
        dedup.add(f as FactionId);
      }
    }
    base.factions = Array.from(dedup).slice(0, 2);
  }

  const rawKernel = migrated.kernelNodes as Record<string, unknown> | undefined;
  if (rawKernel && typeof rawKernel === 'object') {
    for (const n of KERNEL_NODES) {
      base.kernelNodes[n.id] = safeBool(rawKernel[n.id], false);
    }
  }

  const rawAch = migrated.achievements as Record<string, unknown> | undefined;
  if (rawAch && typeof rawAch === 'object') {
    for (const a of ACHIEVEMENTS) {
      base.achievements[a.id] = safeBool(rawAch[a.id], false);
    }
  }

  base.heat = safeNumber(migrated.heat, 0, 0, 100);
  base.isThrottled = safeBool(migrated.isThrottled, false);
  base.throttleRemainingSec = safeNumber(migrated.throttleRemainingSec, 0, 0, 60);
  base.scrubberProgressSec = safeNumber(migrated.scrubberProgressSec, 0, 0, 60);
  base.breachCooldownSec = safeNumber(migrated.breachCooldownSec, 0, 0, 120);
  base.breachSurgeSec = safeNumber(migrated.breachSurgeSec, 0, 0, 600);
  base.signalOverclockSec = safeNumber(migrated.signalOverclockSec, 0, 0, 600);
  base.fluxSeconds = safeNumber(migrated.fluxSeconds, 0, 0, 8 * 3600);
  base.fluxActive = safeBool(migrated.fluxActive, false);

  const act = Math.floor(safeNumber(migrated.unlockedAct, 1, 1, 4));
  base.unlockedAct = (act === 2 ? 2 : act === 3 ? 3 : act === 4 ? 4 : 1);
  base.researchUnlocked = safeBool(migrated.researchUnlocked, false);

  base.nextSignalSec = safeNumber(migrated.nextSignalSec, 75, 0, 300);
  base.activeSignal = null;

  base.singularityCompleted = safeBool(migrated.singularityCompleted, base.kernelNodes.k_singul);
  base.singularityModalShown = safeBool(migrated.singularityModalShown, false);

  const rawStats = migrated.stats as Partial<SerializedStats> | undefined;
  if (rawStats && typeof rawStats === 'object') {
    const rawMaxBps = (rawStats as Record<string, unknown>).maxBps;
    const parsedMaxBps = D(
      typeof rawMaxBps === 'string' || typeof rawMaxBps === 'number' ? rawMaxBps : 0,
    );
    base.stats = {
      totalClicks: Math.floor(safeNumber(rawStats.totalClicks, 0, 0)),
      totalBreaches: Math.floor(safeNumber(rawStats.totalBreaches, 0, 0)),
      perfectBreaches: Math.floor(safeNumber(rawStats.perfectBreaches, 0, 0)),
      ghostEvasions: Math.floor(safeNumber(rawStats.ghostEvasions, 0, 0)),
      redlineReached: safeBool(rawStats.redlineReached, false),
      signalsClaimed: Math.floor(safeNumber(rawStats.signalsClaimed, 0, 0)),
      startedAt: safeNumber(rawStats.startedAt, base.stats.startedAt, 0),
      totalPlaySec: safeNumber(rawStats.totalPlaySec, 0, 0),
      maxBps: parsedMaxBps.lt(0) ? D(0) : parsedMaxBps,
    };
  }

  if (Array.isArray(migrated.logs) && migrated.logs.length > 0) {
    base.logs = migrated.logs
      .slice(-40)
      .filter(
        (l): l is TerminalLogEntry =>
          Boolean(l) &&
          typeof l === 'object' &&
          typeof (l as TerminalLogEntry).text === 'string' &&
          typeof (l as TerminalLogEntry).ts === 'string',
      )
      .map((l, idx) => ({
        id: safeNumber(l.id, idx + 1, 1),
        ts: l.ts,
        text: l.text,
        level:
          l.level === 'ok' ||
          l.level === 'warn' ||
          l.level === 'alert' ||
          l.level === 'root' ||
          l.level === 'cyan'
            ? l.level
            : 'sys',
      }));
  }

  base.nextLogId = Math.floor(safeNumber(migrated.nextLogId, base.logs.length + 1, 1));
  base.lastSavedAt = safeNumber(migrated.lastSavedAt, Date.now(), 0);

  const rawSettings = migrated.settings as Partial<GameState['settings']> | undefined;
  if (rawSettings && typeof rawSettings === 'object') {
    base.settings = {
      soundEnabled: safeBool(rawSettings.soundEnabled, true),
      hapticsEnabled: safeBool(rawSettings.hapticsEnabled, true),
      reducedMotion: safeBool(rawSettings.reducedMotion, false),
    };
  }

  return base;
}

export function exportSaveBase64(state: GameState): string {
  const data = serializeState(state);
  const dataJson = JSON.stringify(data);
  const envelope: Base64Envelope = {
    v: SAVE_VERSION,
    d: data,
    c: computeChecksum(dataJson),
  };
  return utf8ToBase64(JSON.stringify(envelope));
}

export function importSaveBase64(
  encoded: string,
): { ok: true; state: GameState } | { ok: false; error: string } {
  const trimmed = encoded.trim();
  if (!trimmed) {
    return { ok: false, error: 'Save string is empty.' };
  }

  try {
    const jsonText = base64ToUtf8(trimmed);
    const parsed = JSON.parse(jsonText) as Partial<Base64Envelope>;

    if (!parsed || typeof parsed !== 'object' || !parsed.d || typeof parsed.c !== 'string') {
      return { ok: false, error: 'Invalid save envelope format.' };
    }

    const expectedChecksum = computeChecksum(JSON.stringify(parsed.d));
    if (parsed.c !== expectedChecksum) {
      return { ok: false, error: 'Checksum mismatch — save data may be corrupted.' };
    }

    const state = deserializeState(parsed.d);
    if (!state) {
      return { ok: false, error: 'Unsupported or corrupted save version.' };
    }

    return { ok: true, state };
  } catch {
    return { ok: false, error: 'Could not decode Base64 save string.' };
  }
}
