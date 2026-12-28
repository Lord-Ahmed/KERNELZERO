import { create } from 'zustand';
import { D, Decimal, formatBytes } from '../engine/decimal';
import {
  createEmptyAchievements,
  createEmptyCronRecord,
  createEmptyGenerators,
  createEmptyKernelNodes,
  createEmptyShardItems,
  createEmptyTargets,
  createEmptyUpgrades,
  createInitialState,
  formatLogTimestamp,
} from '../engine/defaults';
import { GENERATOR_MAP } from '../engine/data/generators';
import { UPGRADES, UPGRADE_MAP } from '../engine/data/upgrades';
import { TARGETS, TARGET_MAP } from '../engine/data/targets';
import { CRON_TIERS, SHARD_ITEM_MAP } from '../engine/data/shardShop';
import { KERNEL_NODE_MAP, isKernelNodeUnlocked } from '../engine/data/kernelTree';
import { FACTION_MAP } from '../engine/data/factions';
import { ACHIEVEMENTS } from '../engine/data/achievements';
import { HARDWARE_MAP } from '../engine/data/hardware';
import {
  CONTRACT_REROLL_COOLDOWN_SEC,
  type ContractProgressEvent,
  advanceContractProgress,
  generateContractSlot,
  generateInitialContracts,
  getUnlockedContractKinds,
  tickContractCooldowns,
} from '../engine/data/contracts';
import {
  BOTNET_INTERVAL_SEC,
  COMBO_DURATION_SEC,
  COMBO_MAX,
  FLUSH_HEAT_DROP,
  SCRUBBER_DURATION_SEC,
  THROTTLE_DURATION_SEC,
  applyTargetDamage,
  computeBuyQuantity,
  computeClaimableRoot,
  computeProduction,
  computeTargetDamageForHit,
  getBreachCooldownDuration,
  getBreachShardIceMultiplier,
  getComboMultiplier,
  getCritChance,
  getCritMultiplier,
  getFluxParams,
  getHeatParams,
  getOverclockDurationIceMultiplier,
  getShardMultiplier,
  getUnlockedTargetTier,
  isRedlineActive,
  isTargetUnlocked,
  runCronAutoBuyers,
  simulateOfflineProgress,
  updateProgressionUnlocks,
} from '../engine/math';
import { deserializeState, exportSaveBase64, importSaveBase64, serializeState } from '../engine/save';
import { SAVE_STORAGE_KEY, storageAdapter } from '../platform/storage';
import { hapticsAdapter } from '../platform/haptics';
import { synth } from '../audio/synth';
import type {
  AchievementToast,
  BuyMode,
  CronTier,
  FactionId,
  GameState,
  GeneratorId,
  HardwareModuleId,
  KernelNodeId,
  LogLevel,
  OfflineReport,
  ShardItemId,
  SignalRewardKind,
  TabId,
  TargetId,
  TerminalLogEntry,
  UpgradeId,
  UserSettings,
} from '../engine/types';
import type { BreachDaemon } from '../engine/breach';

const MAX_LOGS = 40;
const SIGNAL_DURATION_SEC = 18;

function pushLog(
  state: GameState,
  text: string,
  level: LogLevel = 'sys',
): { logs: TerminalLogEntry[]; nextLogId: number } {
  const entry: TerminalLogEntry = {
    id: state.nextLogId,
    ts: formatLogTimestamp(),
    text,
    level,
  };
  const logs = state.logs.length >= MAX_LOGS
    ? [...state.logs.slice(state.logs.length - MAX_LOGS + 1), entry]
    : [...state.logs, entry];
  return { logs, nextLogId: state.nextLogId + 1 };
}

function appendLogInPlace(state: GameState, text: string, level: LogLevel = 'sys'): void {
  const res = pushLog(state, text, level);
  state.logs = res.logs;
  state.nextLogId = res.nextLogId;
}

function applyContractsWithLogs(
  state: GameState,
  events: readonly ContractProgressEvent[],
): void {
  if (events.length === 0) return;
  const res = advanceContractProgress(state.contracts, events);
  if (res.changed) {
    state.contracts = res.contracts;
    for (const completed of res.newlyCompleted) {
      appendLogInPlace(state, `[CONTRACT READY] ${completed.title} — claim in OPS!`, 'ok');
    }
  }
}

function evaluateAchievements(
  state: GameState,
  existingToasts: AchievementToast[],
): AchievementToast[] {
  let newToasts: AchievementToast[] | null = null;
  let achCloned = false;
  for (const ach of ACHIEVEMENTS) {
    if (!state.achievements[ach.id] && ach.check(state)) {
      if (!achCloned) {
        state.achievements = { ...state.achievements };
        achCloned = true;
      }
      if (!newToasts) {
        newToasts = [...existingToasts];
      }
      state.achievements[ach.id] = true;
      appendLogInPlace(state, `[ACHIEVEMENT] ${ach.title} unlocked.`, 'ok');
      newToasts.push({
        id: ach.id,
        title: ach.title,
        description: ach.description,
      });
    }
  }
  return newToasts ? newToasts.slice(-4) : existingToasts;
}

function nextRandomSignalDelay(): number {
  return 60 + Math.random() * 90;
}

function handleUnlockAnnouncements(
  state: GameState,
  prevAct: number,
  prevResearch: boolean,
): void {
  if (!prevResearch && state.researchUnlocked) {
    appendLogInPlace(
      state,
      '>> MODULE UNLOCKED: RESEARCH — Spend bytes on permanent-per-run exploits.',
      'cyan',
    );
  }
  if (state.unlockedAct > prevAct) {
    if (state.unlockedAct >= 2 && prevAct < 2) {
      appendLogInPlace(
        state,
        '>> ACT II: NETWORK & TRACE — Heat meter, NETWORK targets & BREACH online.',
        'warn',
      );
    }
    if (state.unlockedAct >= 3 && prevAct < 3) {
      appendLogInPlace(
        state,
        '>> ACT III: DARKNET — 0x Shard Shop, Factions & Zero-Day Signals online.',
        'cyan',
      );
    }
    if (state.unlockedAct >= 4 && prevAct < 4) {
      appendLogInPlace(
        state,
        '>> ACT IV: KERNEL — WIPE & REBOOT for permanent #ROOT Kernel upgrades.',
        'root',
      );
    }
  }
}

export interface BreachOutcome {
  solvedDaemons: BreachDaemon[];
  failed: boolean;
  bytesGained: string;
  shardsGained: number;
  surgeTriggered: boolean;
  streakAfter: number;
  streakMult: number;
}

export interface GameStore extends GameState {
  buyMode: BuyMode;
  activeTab: TabId;
  breachOpen: boolean;
  achievementsOpen: boolean;
  settingsOpen: boolean;
  telemetryOpen: boolean;
  manualOpen: boolean;
  reconnectReport: OfflineReport | null;
  achievementToasts: AchievementToast[];

  // Actions
  loadFromStorage: () => OfflineReport | null;
  saveNow: () => void;
  tick: (dtSecRaw: number) => void;
  applyOffline: (awaySec: number) => OfflineReport | null;

  injectPayload: (critRoll?: number) => {
    gained: string;
    triggeredRedline: boolean;
    triggeredAlert: boolean;
    isCrit: boolean;
    comboCount: number;
  };
  flushLogs: () => { ghostEvasion: boolean; bonusBytes: string };

  buyGenerator: (id: GeneratorId) => boolean;
  buyUpgrade: (id: UpgradeId) => boolean;
  buyAllAffordableUpgrades: () => number;
  selectTarget: (id: TargetId) => boolean;
  buyShardItem: (id: ShardItemId) => boolean;
  buyHardware: (id: HardwareModuleId) => boolean;
  equipHardware: (id: HardwareModuleId) => boolean;
  toggleCron: (tier: CronTier) => void;
  selectFaction: (id: FactionId) => boolean;
  buyKernelNode: (id: KernelNodeId) => boolean;
  wipeAndReboot: () => boolean;
  toggleFlux: () => void;
  claimSignal: () => string | null;
  claimContract: (id: number) => boolean;
  rerollContract: (id: number) => boolean;

  completeBreach: (solvedDaemons: BreachDaemon[], failed: boolean) => BreachOutcome;

  setBuyMode: (mode: BuyMode) => void;
  setActiveTab: (tab: TabId) => void;
  setBreachOpen: (open: boolean) => void;
  setAchievementsOpen: (open: boolean) => void;
  setSettingsOpen: (open: boolean) => void;
  setTelemetryOpen: (open: boolean) => void;
  setManualOpen: (open: boolean) => void;
  dismissReconnectReport: () => void;
  dismissAchievementToast: (id: string) => void;
  dismissSingularityModal: () => void;

  updateSettings: (partial: Partial<UserSettings>) => void;
  exportSave: () => string;
  importSave: (encoded: string) => { ok: boolean; message: string };
  hardReset: () => void;
}

function extractGameState(s: GameStore): GameState {
  return {
    bytes: s.bytes,
    runBytes: s.runBytes,
    lifetimeBytes: s.lifetimeBytes,
    shards: s.shards,
    totalEarnedShards: s.totalEarnedShards,
    rootTokens: s.rootTokens,
    totalEarnedRoot: s.totalEarnedRoot,
    prestigeCount: s.prestigeCount,
    generators: s.generators,
    upgrades: s.upgrades,
    targets: s.targets,
    activeTargetId: s.activeTargetId,
    shardItems: s.shardItems,
    permanentCrons: s.permanentCrons,
    cronEnabled: s.cronEnabled,
    cronTimers: s.cronTimers,
    botnetTimer: s.botnetTimer,
    factions: s.factions,
    kernelNodes: s.kernelNodes,
    achievements: s.achievements,
    unlockedHardware: s.unlockedHardware,
    equippedHardware: s.equippedHardware,
    heat: s.heat,
    isThrottled: s.isThrottled,
    throttleRemainingSec: s.throttleRemainingSec,
    scrubberProgressSec: s.scrubberProgressSec,
    breachCooldownSec: s.breachCooldownSec,
    breachSurgeSec: s.breachSurgeSec,
    signalOverclockSec: s.signalOverclockSec,
    comboCount: s.comboCount,
    comboTimerSec: s.comboTimerSec,
    breachStreak: s.breachStreak,
    contracts: s.contracts,
    nextContractId: s.nextContractId,
    fluxSeconds: s.fluxSeconds,
    fluxActive: s.fluxActive,
    unlockedAct: s.unlockedAct,
    researchUnlocked: s.researchUnlocked,
    activeSignal: s.activeSignal,
    nextSignalSec: s.nextSignalSec,
    singularityCompleted: s.singularityCompleted,
    singularityModalShown: s.singularityModalShown,
    stats: s.stats,
    logs: s.logs,
    nextLogId: s.nextLogId,
    lastSavedAt: s.lastSavedAt,
    settings: s.settings,
  };
}

export const useGameStore = create<GameStore>((set, get) => ({
  ...createInitialState(),
  buyMode: '1',
  activeTab: 'nodes',
  breachOpen: false,
  achievementsOpen: false,
  settingsOpen: false,
  telemetryOpen: false,
  manualOpen: false,
  reconnectReport: null,
  achievementToasts: [],

  loadFromStorage: () => {
    const rawText = storageAdapter.loadSync(SAVE_STORAGE_KEY);
    if (!rawText) {
      const initial = get();
      synth.setEnabled(initial.settings.soundEnabled);
      hapticsAdapter.setEnabled(initial.settings.hapticsEnabled);
      return null;
    }

    try {
      const parsed = JSON.parse(rawText) as unknown;
      const loaded = deserializeState(parsed);
      if (!loaded) return null;

      synth.setEnabled(loaded.settings.soundEnabled);
      hapticsAdapter.setEnabled(loaded.settings.hapticsEnabled);

      const now = Date.now();
      const awaySec = (now - loaded.lastSavedAt) / 1000;

      if (awaySec >= 15) {
        const { nextState, report } = simulateOfflineProgress(loaded, awaySec);
        nextState.lastSavedAt = now;
        const toasts = evaluateAchievements(nextState, []);
        appendLogInPlace(
          nextState,
          `[RECONNECT] Offline ${Math.floor(report.awaySec)}s: +${formatBytes(report.bytesGained)} harvested.`,
          'cyan',
        );
        set({
          ...nextState,
          reconnectReport: report,
          achievementToasts: toasts,
        });
        return report;
      }

      loaded.lastSavedAt = now;
      set({ ...loaded });
      return null;
    } catch {
      return null;
    }
  },

  saveNow: () => {
    const now = Date.now();
    const state = extractGameState(get());
    state.lastSavedAt = now;
    const serialized = serializeState(state);
    storageAdapter.saveSync(SAVE_STORAGE_KEY, JSON.stringify(serialized));
    set({ lastSavedAt: now });
  },

  applyOffline: (awaySec) => {
    if (awaySec < 15) return null;
    const current = extractGameState(get());
    const { nextState, report } = simulateOfflineProgress(current, awaySec);
    nextState.lastSavedAt = Date.now();
    const toasts = evaluateAchievements(nextState, get().achievementToasts);
    appendLogInPlace(
      nextState,
      `[RECONNECT] Away ${Math.floor(report.awaySec)}s: +${formatBytes(report.bytesGained)}.`,
      'cyan',
    );
    set({
      ...nextState,
      reconnectReport: report,
      achievementToasts: toasts,
    });
    return report;
  },

  tick: (dtSecRaw) => {
    const dtReal = Math.min(Math.max(0, dtSecRaw), 10);
    if (dtReal <= 0) return;

    const current = get();
    const prevAct = current.unlockedAct;
    const prevResearch = current.researchUnlocked;
    const prevAchToasts = current.achievementToasts;

    const s = extractGameState(current);
    // Only clone stats upfront (totalPlaySec always updates);
    // generators, targets, cronTimers, achievements, and logs are cloned lazily on mutation.
    s.stats = { ...s.stats };

    // Overclock Flux consumption (2× simulation speed)
    let simDt = dtReal;
    if (s.fluxActive) {
      if (s.fluxSeconds > 0) {
        const consumed = Math.min(s.fluxSeconds, dtReal);
        s.fluxSeconds = Math.max(0, s.fluxSeconds - consumed);
        simDt = dtReal + consumed; // up to 2×
        if (s.fluxSeconds <= 0) {
          s.fluxActive = false;
          appendLogInPlace(s, '[FLUX] Overclock Flux bank depleted.', 'sys');
        }
      } else {
        s.fluxActive = false;
      }
    }

    s.stats.totalPlaySec += dtReal;

    // Keystroke combo window decay
    if (s.comboTimerSec > 0) {
      s.comboTimerSec = Math.max(0, s.comboTimerSec - dtReal);
      if (s.comboTimerSec <= 0) {
        s.comboCount = 0;
      }
    }

    // Cooldowns & buffs
    if (s.breachCooldownSec > 0) {
      s.breachCooldownSec = Math.max(0, s.breachCooldownSec - simDt);
    }
    if (s.breachSurgeSec > 0) {
      s.breachSurgeSec = Math.max(0, s.breachSurgeSec - simDt);
    }
    if (s.signalOverclockSec > 0) {
      s.signalOverclockSec = Math.max(0, s.signalOverclockSec - simDt);
    }

    // Heat cooling & throttle/scrubber
    let stateMutatedAfterProd = false;
    const heatParams = getHeatParams(s);
    if (s.heat > 0) {
      s.heat = Math.max(0, s.heat - heatParams.heatCoolPerSec * simDt);
    }

    if (s.isThrottled) {
      s.throttleRemainingSec = Math.max(0, s.throttleRemainingSec - simDt);
      if (s.shardItems.scrubber) {
        s.scrubberProgressSec += simDt;
        if (s.scrubberProgressSec >= SCRUBBER_DURATION_SEC) {
          const evProd = computeProduction(s);
          const bonus = evProd.baseBps.mul(15);
          s.bytes = s.bytes.add(bonus);
          s.runBytes = s.runBytes.add(bonus);
          s.lifetimeBytes = s.lifetimeBytes.add(bonus);
          s.heat = 0;
          s.isThrottled = false;
          s.throttleRemainingSec = 0;
          s.scrubberProgressSec = 0;
          s.stats.ghostEvasions += 1;
          appendLogInPlace(
            s,
            `[GHOST EVASION] Auto-Log Scrubber purged alarm (+${formatBytes(bonus)}).`,
            'ok',
          );
          synth.playFlush(true);
          hapticsAdapter.success();
        }
      }
      if (s.isThrottled && s.throttleRemainingSec <= 0) {
        s.isThrottled = false;
        s.scrubberProgressSec = 0;
        appendLogInPlace(s, '[TRACE] Firewall throttle lifted. Nominal ops.', 'sys');
      }
    }

    // Passive production
    const prod = computeProduction(s);
    s.stats.maxBps = Decimal.max(s.stats.maxBps, prod.totalBps);
    const earned = prod.totalBps.mul(simDt);
    let tickBreachedCount = 0;
    if (earned.gt(0)) {
      s.bytes = s.bytes.add(earned);
      s.runBytes = s.runBytes.add(earned);
      s.lifetimeBytes = s.lifetimeBytes.add(earned);

      const hitDamage = computeTargetDamageForHit(
        s.activeTargetId,
        earned,
        false,
        heatParams.isInRedline,
        s.equippedHardware,
      );
      const dmgRes = applyTargetDamage(s, hitDamage);
      tickBreachedCount = dmgRes.breachedCount;
      for (const id of dmgRes.breachedIds) {
        const def = TARGET_MAP[id];
        appendLogInPlace(
          s,
          `[BREACH OK] ${def.host} penetrated (Lv.${s.targets[id].breachCount}).`,
          'cyan',
        );
      }
      if (dmgRes.shardsGained > 0) {
        appendLogInPlace(
          s,
          `[EXFIL] +${dmgRes.shardsGained} 0x Shards extracted.`,
          'ok',
        );
        synth.playBreachSuccess();
        hapticsAdapter.success();
      }
    }

    // Self-Replicating Botnet (T4 spawns free T1 every 10s)
    if (s.kernelNodes.k_swarm) {
      const botnetCount = s.generators.botnet.boughtCount + s.generators.botnet.freeCount;
      if (botnetCount > 0) {
        s.botnetTimer += simDt;
        if (s.botnetTimer >= BOTNET_INTERVAL_SEC) {
          const cycles = Math.floor(s.botnetTimer / BOTNET_INTERVAL_SEC);
          s.botnetTimer -= cycles * BOTNET_INTERVAL_SEC;
          s.generators = {
            ...s.generators,
            macro: {
              ...s.generators.macro,
              freeCount: s.generators.macro.freeCount + botnetCount * cycles,
            },
          };
          stateMutatedAfterProd = true;
        }
      }
    }

    // Cron Auto-Buyers
    const cronPurchases = runCronAutoBuyers(s, simDt);
    if (cronPurchases > 0) {
      stateMutatedAfterProd = true;
    }

    // Tactical Contracts progress & cooldown decay (lazy)
    const tickContractEvents: ContractProgressEvent[] = [];
    if (earned.gt(0)) {
      tickContractEvents.push({ kind: 'earn_bytes', bytes: earned });
    }
    if (tickBreachedCount > 0) {
      tickContractEvents.push({ kind: 'breach_targets', amount: tickBreachedCount });
    }
    if (heatParams.isInRedline) {
      tickContractEvents.push({ kind: 'hold_redline', amount: simDt });
    }
    if (cronPurchases > 0) {
      tickContractEvents.push({ kind: 'buy_nodes', amount: cronPurchases });
    }
    applyContractsWithLogs(s, tickContractEvents);

    const cdRes = tickContractCooldowns(s.contracts, dtReal);
    if (cdRes.changed) {
      s.contracts = cdRes.contracts;
    }

    // Random Zero-Day Signals (Act III+)
    if (s.unlockedAct >= 3) {
      if (s.activeSignal) {
        const rem = s.activeSignal.remainingSec - dtReal;
        if (rem <= 0) {
          s.activeSignal = null;
          s.nextSignalSec = nextRandomSignalDelay();
        } else {
          s.activeSignal = { ...s.activeSignal, remainingSec: rem };
        }
      } else {
        s.nextSignalSec -= dtReal;
        if (s.nextSignalSec <= 0) {
          const roll = Math.random();
          const rewardKind: SignalRewardKind =
            roll < 0.34 ? 'bytes' : roll < 0.67 ? 'shards' : 'overclock';
          s.activeSignal = {
            id: Date.now(),
            remainingSec: SIGNAL_DURATION_SEC,
            totalSec: SIGNAL_DURATION_SEC,
            rewardKind,
          };
          appendLogInPlace(s, '[SIGNAL DETECTED] Encrypted Zero-Day drop incoming!', 'cyan');
        }
      }
    }

    // Unfolding progression
    updateProgressionUnlocks(s);
    handleUnlockAnnouncements(s, prevAct, prevResearch);

    // Achievements
    const nextToasts = evaluateAchievements(s, prevAchToasts);
    if (nextToasts.length > prevAchToasts.length) {
      synth.playPrestige();
      stateMutatedAfterProd = true;
    }

    if (stateMutatedAfterProd) {
      const postProd = computeProduction(s);
      s.stats.maxBps = Decimal.max(s.stats.maxBps, postProd.totalBps);
    }

    set({
      ...s,
      achievementToasts: nextToasts,
    });
  },

  injectPayload: (critRoll) => {
    const current = get();
    const s = extractGameState(current);
    s.stats = { ...s.stats };

    s.comboCount = Math.min(COMBO_MAX, s.comboCount + 1);
    s.comboTimerSec = COMBO_DURATION_SEC;

    const prod = computeProduction(s);
    const isCrit = (critRoll ?? Math.random()) < getCritChance(s);
    const comboMult = getComboMultiplier(s.comboCount, s.upgrades);
    const critMult = isCrit
      ? getCritMultiplier(s.activeTargetId, s.equippedHardware)
      : 1;
    const gained = prod.clickPower.mul(comboMult).mul(critMult);

    s.bytes = s.bytes.add(gained);
    s.runBytes = s.runBytes.add(gained);
    s.lifetimeBytes = s.lifetimeBytes.add(gained);
    s.stats.totalClicks += 1;
    if (isCrit) {
      s.stats.totalCrits += 1;
    }

    // Damage active target in Act II+
    let breachedCount = 0;
    if (s.unlockedAct >= 2) {
      const hitDamage = computeTargetDamageForHit(
        s.activeTargetId,
        gained,
        true,
        isRedlineActive(s),
        s.equippedHardware,
      );
      const dmgRes = applyTargetDamage(s, hitDamage);
      breachedCount = dmgRes.breachedCount;
      for (const id of dmgRes.breachedIds) {
        const def = TARGET_MAP[id];
        appendLogInPlace(
          s,
          `[BREACH OK] ${def.host} penetrated (Lv.${s.targets[id].breachCount}).`,
          'cyan',
        );
      }
      if (dmgRes.shardsGained > 0) {
        appendLogInPlace(s, `[EXFIL] +${dmgRes.shardsGained} 0x Shards extracted.`, 'ok');
        synth.playBreachSuccess();
        hapticsAdapter.success();
      }
    }

    // Heat accrual (active from Act II onward; Critical Exploits generate +0% Heat)
    let triggeredRedline = false;
    let triggeredAlert = false;
    if (isCrit) {
      appendLogInPlace(
        s,
        `[CRIT EXPLOIT] ${critMult.toFixed(1)}× hit (+${formatBytes(gained)}, +0% Heat).`,
        'warn',
      );
      synth.playBreachSuccess();
      hapticsAdapter.success();
    } else if (s.unlockedAct >= 2 && !s.isThrottled) {
      const heatParams = getHeatParams(s);
      const wasInRedline = heatParams.isInRedline;
      s.heat = Math.min(100, s.heat + heatParams.heatGainPerClick);
      const afterParams = getHeatParams(s);

      if (!wasInRedline && afterParams.isInRedline) {
        triggeredRedline = true;
        s.stats.redlineReached = true;
        appendLogInPlace(
          s,
          `[REDLINE] Overclock active (+${Math.round(afterParams.redlineBonus * 100)}% BPS & dmg).`,
          'warn',
        );
        synth.playRedline();
        hapticsAdapter.warning();
      }

      if (s.heat >= 100) {
        triggeredAlert = true;
        s.isThrottled = true;
        s.throttleRemainingSec = THROTTLE_DURATION_SEC;
        s.scrubberProgressSec = 0;
        appendLogInPlace(
          s,
          '[ALERT] Firewall throttle engaged (-50% BPS). Hit FLUSH LOGS!',
          'alert',
        );
        synth.playAlert();
        hapticsAdapter.heavy();
      } else {
        synth.playClick(s.heat);
        hapticsAdapter.tap();
      }
    } else {
      synth.playClick(0);
      hapticsAdapter.tap();
    }

    const contractEvents: ContractProgressEvent[] = [
      { kind: 'inject_clicks', amount: 1 },
      { kind: 'earn_bytes', bytes: gained },
    ];
    if (isCrit) {
      contractEvents.push({ kind: 'crit_hits', amount: 1 });
    }
    if (breachedCount > 0) {
      contractEvents.push({ kind: 'breach_targets', amount: breachedCount });
    }
    applyContractsWithLogs(s, contractEvents);

    const prevAct = current.unlockedAct;
    const prevResearch = current.researchUnlocked;
    updateProgressionUnlocks(s);
    handleUnlockAnnouncements(s, prevAct, prevResearch);

    const nextToasts = evaluateAchievements(s, current.achievementToasts);
    if (nextToasts.length > current.achievementToasts.length) {
      synth.playPrestige();
    }

    const postProd = computeProduction(s);
    s.stats.maxBps = Decimal.max(s.stats.maxBps, postProd.totalBps);

    set({
      ...s,
      achievementToasts: nextToasts,
    });

    return {
      gained: formatBytes(gained),
      triggeredRedline,
      triggeredAlert,
      isCrit,
      comboCount: s.comboCount,
    };
  },

  flushLogs: () => {
    const current = get();
    const s = extractGameState(current);
    s.stats = { ...s.stats };

    const wasThrottled = s.isThrottled;
    s.heat = Math.max(0, s.heat - FLUSH_HEAT_DROP);

    let ghostEvasion = false;
    let bonusBytes = '0 B';

    if (wasThrottled && s.heat <= 0) {
      ghostEvasion = true;
      s.isThrottled = false;
      s.throttleRemainingSec = 0;
      s.scrubberProgressSec = 0;
      s.stats.ghostEvasions += 1;

      const prod = computeProduction(s);
      const bonus = prod.baseBps.mul(15);
      s.bytes = s.bytes.add(bonus);
      s.runBytes = s.runBytes.add(bonus);
      s.lifetimeBytes = s.lifetimeBytes.add(bonus);
      bonusBytes = formatBytes(bonus);
      appendLogInPlace(
        s,
        `[GHOST EVASION] Trace purged to 0%! Bonus +${bonusBytes} (15s BPS).`,
        'ok',
      );
      synth.playFlush(true);
      hapticsAdapter.success();
    } else {
      appendLogInPlace(s, `[FLUSH] Purged logs. Trace now ${Math.round(s.heat)}%.`, 'cyan');
      synth.playFlush(false);
      hapticsAdapter.tap();
    }

    const nextToasts = evaluateAchievements(s, current.achievementToasts);
    const postProd = computeProduction(s);
    s.stats.maxBps = Decimal.max(s.stats.maxBps, postProd.totalBps);

    set({
      ...s,
      achievementToasts: nextToasts,
    });

    return { ghostEvasion, bonusBytes };
  },

  buyGenerator: (id) => {
    const current = get();
    const { count, cost, affordable } = computeBuyQuantity(current, id, current.buyMode);
    if (!affordable || count <= 0) return false;

    const s = extractGameState(current);
    s.generators = {
      ...s.generators,
      [id]: {
        ...s.generators[id],
        boughtCount: s.generators[id].boughtCount + count,
      },
    };
    s.bytes = s.bytes.sub(cost);

    const def = GENERATOR_MAP[id];
    appendLogInPlace(
      s,
      `[DEPLOY] +${count} ${def.label} (${formatBytes(cost)}).`,
      'ok',
    );
    applyContractsWithLogs(s, [{ kind: 'buy_nodes', amount: count }]);
    synth.playBuy();
    hapticsAdapter.tap();

    const nextToasts = evaluateAchievements(s, current.achievementToasts);
    if (nextToasts.length > current.achievementToasts.length) synth.playPrestige();

    const postProd = computeProduction(s);
    s.stats = { ...s.stats, maxBps: Decimal.max(s.stats.maxBps, postProd.totalBps) };

    set({ ...s, achievementToasts: nextToasts });
    return true;
  },

  buyUpgrade: (id) => {
    const current = get();
    if (current.upgrades[id]) return false;
    const def = UPGRADE_MAP[id];
    const cost = D(def.cost);
    if (current.bytes.lt(cost)) return false;

    const s = extractGameState(current);
    s.bytes = s.bytes.sub(cost);
    s.upgrades = { ...s.upgrades, [id]: true };

    appendLogInPlace(s, `[RESEARCH] Compiled ${def.label} (${def.effectLabel}).`, 'ok');
    synth.playBuy();
    hapticsAdapter.tap();

    const nextToasts = evaluateAchievements(s, current.achievementToasts);
    if (nextToasts.length > current.achievementToasts.length) synth.playPrestige();

    const postProd = computeProduction(s);
    s.stats = { ...s.stats, maxBps: Decimal.max(s.stats.maxBps, postProd.totalBps) };

    set({ ...s, achievementToasts: nextToasts });
    return true;
  },

  buyAllAffordableUpgrades: () => {
    const current = get();
    const sorted = [...UPGRADES].sort((a, b) => a.cost - b.cost);
    let remainingBytes = current.bytes;
    let spent = D(0);
    let count = 0;
    let lastSingle: (typeof UPGRADES)[number] | null = null;
    const nextUpgrades = { ...current.upgrades };

    for (const u of sorted) {
      if (nextUpgrades[u.id]) continue;
      const cost = D(u.cost);
      if (remainingBytes.gte(cost)) {
        remainingBytes = remainingBytes.sub(cost);
        spent = spent.add(cost);
        nextUpgrades[u.id] = true;
        count += 1;
        lastSingle = u;
      }
    }

    if (count === 0) return 0;

    const s = extractGameState(current);
    s.bytes = remainingBytes;
    s.upgrades = nextUpgrades;

    if (count === 1 && lastSingle) {
      appendLogInPlace(
        s,
        `[RESEARCH] Compiled ${lastSingle.label} (${lastSingle.effectLabel}).`,
        'ok',
      );
    } else {
      appendLogInPlace(
        s,
        `[RESEARCH] Batch compiled ${count} exploits (${formatBytes(spent)}).`,
        'ok',
      );
    }
    synth.playBuy();
    hapticsAdapter.tap();

    const nextToasts = evaluateAchievements(s, current.achievementToasts);
    if (nextToasts.length > current.achievementToasts.length) synth.playPrestige();

    const postProd = computeProduction(s);
    s.stats = { ...s.stats, maxBps: Decimal.max(s.stats.maxBps, postProd.totalBps) };

    set({ ...s, achievementToasts: nextToasts });
    return count;
  },

  selectTarget: (id) => {
    const current = get();
    const idx = TARGETS.findIndex((t) => t.id === id);
    if (idx < 0 || !isTargetUnlocked(current, idx)) return false;

    const s = extractGameState(current);
    s.activeTargetId = id;
    appendLogInPlace(s, `[TARGET] Switched attack vector to ${TARGET_MAP[id].host}.`, 'cyan');
    synth.playClick(20);
    hapticsAdapter.tap();
    set({ activeTargetId: s.activeTargetId, logs: s.logs, nextLogId: s.nextLogId });
    return true;
  },

  buyShardItem: (id) => {
    const current = get();
    if (current.shardItems[id]) return false;
    const def = SHARD_ITEM_MAP[id];
    if (current.shards < def.cost) return false;

    const s = extractGameState(current);
    s.shards -= def.cost;
    s.shardItems = { ...s.shardItems, [id]: true };
    s.permanentCrons = { ...s.permanentCrons };
    s.cronEnabled = { ...s.cronEnabled };

    if (CRON_TIERS.includes(id as CronTier)) {
      const tier = id as CronTier;
      s.cronEnabled[tier] = true;
      if (s.kernelNodes.k_persist) {
        s.permanentCrons[tier] = true;
      }
    }

    appendLogInPlace(s, `[DARKNET] Acquired ${def.label} (-${def.cost} 0x).`, 'cyan');
    synth.playBuy();
    hapticsAdapter.success();

    const nextToasts = evaluateAchievements(s, current.achievementToasts);
    if (nextToasts.length > current.achievementToasts.length) synth.playPrestige();

    const postProd = computeProduction(s);
    s.stats = { ...s.stats, maxBps: Decimal.max(s.stats.maxBps, postProd.totalBps) };

    set({ ...s, achievementToasts: nextToasts });
    return true;
  },

  toggleCron: (tier) => {
    const current = get();
    if (!current.shardItems[tier] && !current.permanentCrons[tier]) return;
    const nextEnabled = !current.cronEnabled[tier];
    set({
      cronEnabled: {
        ...current.cronEnabled,
        [tier]: nextEnabled,
      },
    });
    synth.playClick(10);
  },

  selectFaction: (id) => {
    const current = get();
    const maxFactions = current.kernelNodes.k_dual ? 2 : 1;
    if (current.factions.includes(id)) return false;
    if (current.factions.length >= maxFactions) return false;

    const s = extractGameState(current);
    s.factions = [...s.factions, id];

    const def = FACTION_MAP[id];
    appendLogInPlace(s, `[FACTION] Aligned with ${def.label} (${def.tagline}).`, 'cyan');
    synth.playBreachSuccess();
    hapticsAdapter.success();

    const nextToasts = evaluateAchievements(s, current.achievementToasts);
    if (nextToasts.length > current.achievementToasts.length) synth.playPrestige();

    const postProd = computeProduction(s);
    s.stats = { ...s.stats, maxBps: Decimal.max(s.stats.maxBps, postProd.totalBps) };

    set({ ...s, achievementToasts: nextToasts });
    return true;
  },

  buyKernelNode: (id) => {
    const current = get();
    if (current.kernelNodes[id]) return false;
    if (!isKernelNodeUnlocked(current.kernelNodes, id)) return false;
    const def = KERNEL_NODE_MAP[id];
    if (current.rootTokens < def.cost) return false;

    const s = extractGameState(current);
    s.rootTokens -= def.cost;
    s.kernelNodes = { ...s.kernelNodes, [id]: true };
    s.permanentCrons = { ...s.permanentCrons };

    // If Immutable Cron is purchased now, immediately persist any already-owned crons
    if (id === 'k_persist') {
      for (const tier of CRON_TIERS) {
        if (s.shardItems[tier]) {
          s.permanentCrons[tier] = true;
        }
      }
    }

    if (id === 'k_singul') {
      s.singularityCompleted = true;
      s.singularityModalShown = true;
    }

    appendLogInPlace(s, `[#ROOT] Installed ${def.label} (-${def.cost} #ROOT).`, 'root');
    synth.playPrestige();
    hapticsAdapter.heavy();

    const nextToasts = evaluateAchievements(s, current.achievementToasts);
    const postProd = computeProduction(s);
    s.stats = { ...s.stats, maxBps: Decimal.max(s.stats.maxBps, postProd.totalBps) };

    set({ ...s, achievementToasts: nextToasts });
    return true;
  },

  wipeAndReboot: () => {
    const current = get();
    const claimable = computeClaimableRoot(current.lifetimeBytes, current.totalEarnedRoot);
    if (claimable < 1) return false;

    const hasPersist = current.kernelNodes.k_persist;
    const nextPermanentCrons: Record<CronTier, boolean> = createEmptyCronRecord(false);
    const nextShardItems = createEmptyShardItems();
    const nextCronEnabled = { ...current.cronEnabled };

    for (const tier of CRON_TIERS) {
      if (hasPersist && (current.permanentCrons[tier] || current.shardItems[tier])) {
        nextPermanentCrons[tier] = true;
        nextShardItems[tier] = true;
      } else {
        nextCronEnabled[tier] = true;
      }
    }

    const startingBytes = current.kernelNodes.k_boot ? D(250) : D(0);

    const s: GameState = {
      ...extractGameState(current),
      bytes: startingBytes,
      runBytes: D(0),
      shards: 0,
      rootTokens: current.rootTokens + claimable,
      totalEarnedRoot: current.totalEarnedRoot + claimable,
      prestigeCount: current.prestigeCount + 1,
      generators: createEmptyGenerators(),
      upgrades: createEmptyUpgrades(),
      targets: createEmptyTargets(),
      activeTargetId: 'home_router',
      shardItems: nextShardItems,
      permanentCrons: nextPermanentCrons,
      cronEnabled: nextCronEnabled,
      cronTimers: createEmptyCronRecord(0),
      botnetTimer: 0,
      factions: [],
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
      unlockedAct: 4, // All 4 acts stay unlocked after first prestige
      researchUnlocked: true,
      activeSignal: null,
      nextSignalSec: nextRandomSignalDelay(),
      achievements: { ...current.achievements },
      logs: [...current.logs],
      lastSavedAt: Date.now(),
    };

    const freshContracts = generateInitialContracts(s, current.nextContractId);
    s.contracts = freshContracts.contracts;
    s.nextContractId = freshContracts.nextContractId;

    appendLogInPlace(
      s,
      `[WIPE & REBOOT] System wiped. +${claimable} #ROOT secured!${hasPersist ? ' Immutable Crons preserved.' : ''}`,
      'root',
    );
    synth.playPrestige();
    hapticsAdapter.heavy();

    const nextToasts = evaluateAchievements(s, current.achievementToasts);
    set({
      ...s,
      achievementToasts: nextToasts,
      activeTab: 'kernel',
    });
    get().saveNow();
    return true;
  },

  toggleFlux: () => {
    const current = get();
    if (!current.fluxActive && current.fluxSeconds <= 0) return;
    const next = !current.fluxActive;
    set({ fluxActive: next });
    synth.playClick(next ? 80 : 10);
    hapticsAdapter.tap();
  },

  claimSignal: () => {
    const current = get();
    const signal = current.activeSignal;
    if (!signal) return null;

    const s = extractGameState(current);
    s.activeSignal = null;
    s.nextSignalSec = nextRandomSignalDelay();
    s.stats = { ...s.stats, signalsClaimed: s.stats.signalsClaimed + 1 };
    s.logs = [...s.logs];

    let message = '';
    if (signal.rewardKind === 'bytes') {
      const prod = computeProduction(s);
      const reward = prod.totalBps.mul(25).add(prod.clickPower.mul(5));
      s.bytes = s.bytes.add(reward);
      s.runBytes = s.runBytes.add(reward);
      s.lifetimeBytes = s.lifetimeBytes.add(reward);
      message = `+${formatBytes(reward)}`;
      appendLogInPlace(s, `[ZERO-DAY DROP] Decrypted cache: ${message}!`, 'ok');
    } else if (signal.rewardKind === 'shards') {
      const tier = getUnlockedTargetTier(s);
      const reward = Math.max(4, tier * 3) * getShardMultiplier(s);
      s.shards += reward;
      s.totalEarnedShards += reward;
      message = `+${reward} 0x Shards`;
      appendLogInPlace(s, `[ZERO-DAY DROP] Recovered ${message}!`, 'cyan');
    } else {
      const ocDur =
        20 * getOverclockDurationIceMultiplier(s.activeTargetId, s.equippedHardware);
      s.signalOverclockSec = Math.max(s.signalOverclockSec, ocDur);
      const durLabel = Number.isInteger(ocDur) ? `${ocDur}s` : `${ocDur.toFixed(1)}s`;
      message = `${durLabel} ×2.5 Overclock`;
      appendLogInPlace(s, `[ZERO-DAY DROP] Injected ${message}!`, 'warn');
    }

    applyContractsWithLogs(s, [{ kind: 'claim_signals', amount: 1 }]);
    synth.playBreachSuccess();
    hapticsAdapter.success();

    const nextToasts = evaluateAchievements(s, current.achievementToasts);
    const postProd = computeProduction(s);
    s.stats.maxBps = Decimal.max(s.stats.maxBps, postProd.totalBps);

    set({ ...s, achievementToasts: nextToasts });
    return message;
  },

  buyHardware: (id) => {
    const current = get();
    if (current.unlockedHardware[id]) return false;
    const def = HARDWARE_MAP[id];
    if (!def || current.shards < def.cost) return false;

    const s = extractGameState(current);
    s.shards -= def.cost;
    s.unlockedHardware = { ...s.unlockedHardware, [id]: true };
    s.equippedHardware = { ...s.equippedHardware };

    const currentEquippedId = s.equippedHardware[def.slot];
    const currentEquippedDef = currentEquippedId ? HARDWARE_MAP[currentEquippedId] : undefined;
    const autoEquipped =
      currentEquippedId === null || !currentEquippedDef || def.cost > currentEquippedDef.cost;
    if (autoEquipped) {
      s.equippedHardware[def.slot] = id;
    }

    appendLogInPlace(
      s,
      `[HARDWARE] Unlocked ${def.label} (-${def.cost} 0x)${autoEquipped ? ' & equipped' : ''}.`,
      'cyan',
    );
    synth.playBuy();
    hapticsAdapter.success();

    const nextToasts = evaluateAchievements(s, current.achievementToasts);
    if (nextToasts.length > current.achievementToasts.length) synth.playPrestige();

    const postProd = computeProduction(s);
    s.stats = { ...s.stats, maxBps: Decimal.max(s.stats.maxBps, postProd.totalBps) };

    set({ ...s, achievementToasts: nextToasts });
    return true;
  },

  equipHardware: (id) => {
    const current = get();
    const def = HARDWARE_MAP[id];
    if (!def || !current.unlockedHardware[id]) return false;
    if (current.equippedHardware[def.slot] === id) return false;

    const s = extractGameState(current);
    s.equippedHardware = { ...s.equippedHardware, [def.slot]: id };
    appendLogInPlace(
      s,
      `[HARDWARE] Equipped ${def.label} in ${def.slot.toUpperCase()} slot.`,
      'cyan',
    );
    synth.playClick(30);
    hapticsAdapter.tap();

    const nextToasts = evaluateAchievements(s, current.achievementToasts);
    if (nextToasts.length > current.achievementToasts.length) synth.playPrestige();

    const postProd = computeProduction(s);
    s.stats = { ...s.stats, maxBps: Decimal.max(s.stats.maxBps, postProd.totalBps) };

    set({ ...s, achievementToasts: nextToasts });
    return true;
  },

  claimContract: (id) => {
    const current = get();
    const slotIndex = current.contracts.findIndex((c) => c.id === id);
    if (slotIndex < 0) return false;
    const slot = current.contracts[slotIndex];
    if (!slot.completed) return false;

    const s = extractGameState(current);
    s.stats = { ...s.stats, contractsCompleted: s.stats.contractsCompleted + 1 };

    if (slot.rewardBytes.gt(0)) {
      s.bytes = s.bytes.add(slot.rewardBytes);
      s.runBytes = s.runBytes.add(slot.rewardBytes);
      s.lifetimeBytes = s.lifetimeBytes.add(slot.rewardBytes);
    }
    if (slot.rewardShards > 0) {
      s.shards += slot.rewardShards;
      s.totalEarnedShards += slot.rewardShards;
    }
    if (slot.rewardFluxSec > 0) {
      const { maxBankSec } = getFluxParams(s);
      s.fluxSeconds = Math.min(maxBankSec, s.fluxSeconds + slot.rewardFluxSec);
    }

    const prevAct = current.unlockedAct;
    const prevResearch = current.researchUnlocked;
    updateProgressionUnlocks(s);
    handleUnlockAnnouncements(s, prevAct, prevResearch);

    const otherKinds = s.contracts.filter((c) => c.id !== id).map((c) => c.kind);
    const replacement = generateContractSlot(s.nextContractId, s, otherKinds);
    s.contracts = s.contracts.map((c, idx) => (idx === slotIndex ? replacement : c));
    s.nextContractId += 1;

    appendLogInPlace(
      s,
      `[CONTRACT] Claimed "${slot.title}" (+${formatBytes(slot.rewardBytes)}${slot.rewardShards > 0 ? `, +${slot.rewardShards} 0x` : ''}${slot.rewardFluxSec > 0 ? `, +${slot.rewardFluxSec}s Flux` : ''}).`,
      'ok',
    );
    synth.playBreachSuccess();
    hapticsAdapter.success();

    const nextToasts = evaluateAchievements(s, current.achievementToasts);
    if (nextToasts.length > current.achievementToasts.length) synth.playPrestige();

    const postProd = computeProduction(s);
    s.stats.maxBps = Decimal.max(s.stats.maxBps, postProd.totalBps);

    set({ ...s, achievementToasts: nextToasts });
    return true;
  },

  rerollContract: (id) => {
    const current = get();
    const slotIndex = current.contracts.findIndex((c) => c.id === id);
    if (slotIndex < 0) return false;
    const slot = current.contracts[slotIndex];
    if (slot.completed || slot.rerollCooldownSec > 0) return false;

    const unlockedKinds = getUnlockedContractKinds(current.unlockedAct);
    const allCurrentKinds = current.contracts.map((c) => c.kind);
    const hasUnusedKind = unlockedKinds.some((k) => !allCurrentKinds.includes(k));
    const avoidKinds = hasUnusedKind ? allCurrentKinds : [slot.kind];

    const s = extractGameState(current);
    const fresh = generateContractSlot(s.nextContractId, s, avoidKinds);
    fresh.rerollCooldownSec = CONTRACT_REROLL_COOLDOWN_SEC;
    s.contracts = s.contracts.map((c, idx) => (idx === slotIndex ? fresh : c));
    s.nextContractId += 1;

    appendLogInPlace(s, `[OPS] Rerolled contract slot -> "${fresh.title}".`, 'sys');
    synth.playClick(30);
    hapticsAdapter.tap();

    set({
      contracts: s.contracts,
      nextContractId: s.nextContractId,
      logs: s.logs,
      nextLogId: s.nextLogId,
    });
    return true;
  },

  completeBreach: (solvedDaemons, failed) => {
    const current = get();
    const s = extractGameState(current);
    s.stats = { ...s.stats };

    const solvedCount = solvedDaemons.length;
    let totalShards = 0;
    let bytesGained = D(0);
    let surgeTriggered = false;

    const hasD1 = solvedDaemons.some((d) => d.rewardKind === 'shards');
    const hasD2 = solvedDaemons.some((d) => d.rewardKind === 'surge');
    const hasD3 = solvedDaemons.some((d) => d.rewardKind === 'master');

    if (hasD1) {
      const d1 = solvedDaemons.find((d) => d.rewardKind === 'shards')!;
      totalShards += d1.shardReward;
    }

    if (hasD2) {
      const surgeDur =
        30 * getOverclockDurationIceMultiplier(s.activeTargetId, s.equippedHardware);
      s.breachSurgeSec = Math.max(s.breachSurgeSec, surgeDur);
      surgeTriggered = true;
    }

    if (hasD3) {
      const d3 = solvedDaemons.find((d) => d.rewardKind === 'master')!;
      // +100% additional 0x Shards (doubles D1 if solved, otherwise grants base shard reward)
      totalShards += totalShards > 0 ? totalShards : d3.shardReward;
      const prod = computeProduction(s);
      bytesGained = prod.totalBps.mul(20);
      s.bytes = s.bytes.add(bytesGained);
      s.runBytes = s.runBytes.add(bytesGained);
      s.lifetimeBytes = s.lifetimeBytes.add(bytesGained);
    }

    const streakMult = 1 + current.breachStreak * 0.1;
    const breachIceMult = getBreachShardIceMultiplier(s.activeTargetId);
    const decMatrixMult = s.equippedHardware.decryptor === 'dec_matrix' ? 1.2 : 1;
    if (totalShards > 0) {
      totalShards = Math.round(totalShards * streakMult * breachIceMult * decMatrixMult);
      s.shards += totalShards;
      s.totalEarnedShards += totalShards;
    }

    if (solvedCount === 3) {
      s.stats.perfectBreaches += 1;
    }

    if (failed || solvedCount === 0) {
      s.breachStreak = 0;
      s.breachCooldownSec = 30;
      appendLogInPlace(s, '[BREACH] Matrix aborted. Streak reset; cooldown 30s.', 'warn');
      synth.playAlert();
      hapticsAdapter.warning();
    } else {
      if (solvedCount >= 2) {
        s.breachStreak = Math.min(5, current.breachStreak + 1);
      } else {
        s.breachStreak = current.breachStreak;
      }
      s.breachCooldownSec = getBreachCooldownDuration(s);
      const surgeSecLabel =
        Math.round(
          30 * getOverclockDurationIceMultiplier(s.activeTargetId, s.equippedHardware) * 10,
        ) / 10;
      appendLogInPlace(
        s,
        `[BREACH OK] ${solvedCount}/3 daemons uploaded (+${totalShards} 0x${bytesGained.gt(0) ? `, +${formatBytes(bytesGained)}` : ''}${surgeTriggered ? `, ${surgeSecLabel}s ×2 BPS` : ''}${s.breachStreak > 0 ? `, Streak ${s.breachStreak}/5` : ''}).`,
        'ok',
      );
      applyContractsWithLogs(s, [{ kind: 'breach_matrix', amount: 1 }]);
      synth.playBreachSuccess();
      hapticsAdapter.success();
    }

    const prevAct = current.unlockedAct;
    const prevResearch = current.researchUnlocked;
    updateProgressionUnlocks(s);
    handleUnlockAnnouncements(s, prevAct, prevResearch);
    const nextToasts = evaluateAchievements(s, current.achievementToasts);
    if (nextToasts.length > current.achievementToasts.length) synth.playPrestige();

    const postProd = computeProduction(s);
    s.stats.maxBps = Decimal.max(s.stats.maxBps, postProd.totalBps);

    set({ ...s, achievementToasts: nextToasts });
    return {
      solvedDaemons,
      failed: failed || solvedCount === 0,
      bytesGained: formatBytes(bytesGained),
      shardsGained: totalShards,
      surgeTriggered,
      streakAfter: s.breachStreak,
      streakMult,
    };
  },

  setBuyMode: (buyMode) => set({ buyMode }),
  setActiveTab: (activeTab) => set({ activeTab }),
  setBreachOpen: (breachOpen) => set({ breachOpen }),
  setAchievementsOpen: (achievementsOpen) => set({ achievementsOpen }),
  setSettingsOpen: (settingsOpen) => set({ settingsOpen }),
  setTelemetryOpen: (telemetryOpen) => set({ telemetryOpen }),
  setManualOpen: (manualOpen) => set({ manualOpen }),
  dismissReconnectReport: () => set({ reconnectReport: null }),
  dismissAchievementToast: (id) =>
    set((s) => ({
      achievementToasts: s.achievementToasts.filter((t) => t.id !== id),
    })),
  dismissSingularityModal: () => set({ singularityModalShown: false }),

  updateSettings: (partial) => {
    const next = { ...get().settings, ...partial };
    synth.setEnabled(next.soundEnabled);
    hapticsAdapter.setEnabled(next.hapticsEnabled);
    set({ settings: next });
    get().saveNow();
  },

  exportSave: () => {
    const state = extractGameState(get());
    state.lastSavedAt = Date.now();
    return exportSaveBase64(state);
  },

  importSave: (encoded) => {
    const res = importSaveBase64(encoded);
    if (!res.ok) {
      return { ok: false, message: res.error };
    }
    const loaded = res.state;
    loaded.lastSavedAt = Date.now();
    synth.setEnabled(loaded.settings.soundEnabled);
    hapticsAdapter.setEnabled(loaded.settings.hapticsEnabled);
    appendLogInPlace(loaded, '[SYSTEM] Save imported successfully.', 'ok');
    set({
      ...loaded,
      reconnectReport: null,
      achievementToasts: [],
    });
    get().saveNow();
    return { ok: true, message: 'Save imported and verified.' };
  },

  hardReset: () => {
    const fresh = createInitialState(Date.now());
    fresh.generators = createEmptyGenerators();
    fresh.upgrades = createEmptyUpgrades();
    fresh.targets = createEmptyTargets();
    fresh.shardItems = createEmptyShardItems();
    fresh.permanentCrons = createEmptyCronRecord(false);
    fresh.cronEnabled = createEmptyCronRecord(true);
    fresh.cronTimers = createEmptyCronRecord(0);
    fresh.kernelNodes = createEmptyKernelNodes();
    fresh.achievements = createEmptyAchievements();
    void storageAdapter.remove(SAVE_STORAGE_KEY);
    synth.setEnabled(fresh.settings.soundEnabled);
    hapticsAdapter.setEnabled(fresh.settings.hapticsEnabled);
    set({
      ...fresh,
      buyMode: '1',
      activeTab: 'nodes',
      breachOpen: false,
      achievementsOpen: false,
      settingsOpen: false,
      telemetryOpen: false,
      manualOpen: false,
      reconnectReport: null,
      achievementToasts: [],
    });
    get().saveNow();
  },
}));
