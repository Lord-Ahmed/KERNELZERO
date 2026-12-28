import type Decimal from 'break_eternity.js';

export type GeneratorId =
  | 'macro'
  | 'scanner'
  | 'sniffer'
  | 'botnet'
  | 'fuzzer'
  | 'proxy'
  | 'quantum'
  | 'aicore';

export type UpgradeId =
  | 'u_bash'
  | 'u_keys'
  | 'u_syn'
  | 'u_keylog'
  | 'u_async'
  | 'u_dpi'
  | 'u_combo_pipe'
  | 'u_bof'
  | 'u_macro_2'
  | 'u_mirai'
  | 'u_scanner_2'
  | 'u_poly'
  | 'u_sym'
  | 'u_sniffer_2'
  | 'u_ring0'
  | 'u_botnet_2'
  | 'u_onion'
  | 'u_chain'
  | 'u_fuzzer_2'
  | 'u_shor'
  | 'u_proxy_2'
  | 'u_bgp'
  | 'u_weights'
  | 'u_hyperbus'
  | 'u_quantum_2'
  | 'u_exascale'
  | 'u_aicore_2'
  | 'u_rootzero';

export type TargetId =
  | 'home_router'
  | 'cafe_pos'
  | 'indie_saas'
  | 'reg_bank'
  | 'gov_db'
  | 'megacorp'
  | 'orbital_sat'
  | 'global_spine';

export type ShardItemId =
  | 'proxy_1'
  | 'cron_1'
  | 'breach_1'
  | 'proxy_2'
  | 'cron_2'
  | 'scrubber'
  | 'cron_3'
  | 'deriv_link'
  | 'cron_4';

export type HardwareSlot = 'cpu' | 'nic' | 'cooling' | 'decryptor';

export type HardwareModuleId =
  | 'cpu_overclock'
  | 'cpu_threadripper'
  | 'cpu_neural'
  | 'nic_dual'
  | 'nic_ghost'
  | 'nic_harvester'
  | 'cool_vapor'
  | 'cool_redline'
  | 'cool_siphon'
  | 'dec_matrix'
  | 'dec_rootkit'
  | 'dec_chronos';

export type MasteryRank = 0 | 1 | 2 | 3;

export type CronTier = 'cron_1' | 'cron_2' | 'cron_3' | 'cron_4';

export type KernelNodeId =
  | 'k_boot'
  | 'k_persist'
  | 'k_overclk'
  | 'k_offline'
  | 'k_swarm'
  | 'k_exploit'
  | 'k_stealth'
  | 'k_discount'
  | 'k_auto_t'
  | 'k_dual'
  | 'k_quantum'
  | 'k_singul';

export type FactionId = 'ghost_net' | 'red_line' | 'swarm_ai';

export type AchievementId =
  | 'first_click'
  | 'first_macro'
  | 'gen_10'
  | 'gen_50'
  | 'gen_100'
  | 'all_gens'
  | 'redline_first'
  | 'ghost_evasion'
  | 'target_1'
  | 'target_5'
  | 'target_8'
  | 'breach_perfect'
  | 'bytes_1mb'
  | 'bytes_1gb'
  | 'bytes_1tb'
  | 'shards_500'
  | 'faction_join'
  | 'cron_auto'
  | 'first_wipe'
  | 'singularity'
  | 'crit_10'
  | 'crit_100'
  | 'contracts_5'
  | 'contracts_25'
  | 'streak_5'
  | 'mastery_3'
  | 'mastery_12'
  | 'hardware_1'
  | 'hardware_4'
  | 'research_all'
  | 'bytes_1pb'
  | 'root_100';

export type BuyMode = '1' | '10' | '25' | 'NEXT' | 'MAX';
export type TabId = 'nodes' | 'research' | 'ops' | 'network' | 'darknet' | 'kernel';
export type ActLevel = 1 | 2 | 3 | 4;

export type TargetIceModifier =
  | { kind: 'crit_mult'; bonus: number }
  | { kind: 'click_dmg'; mult: number }
  | { kind: 'target_shards'; mult: number }
  | { kind: 'redline_dmg'; mult: number }
  | { kind: 'breach_shards'; mult: number }
  | { kind: 'overclock_dur'; mult: number };

export type ContractKind =
  | 'inject_clicks'
  | 'earn_bytes'
  | 'buy_nodes'
  | 'crit_hits'
  | 'hold_redline'
  | 'breach_targets'
  | 'breach_matrix'
  | 'claim_signals';

export type ContractCategory = 'RECON' | 'INTRUSION' | 'OVERCLOCK';

export interface ContractSlot {
  id: number;
  kind: ContractKind;
  category: ContractCategory;
  title: string;
  description: string;
  targetValue: number;
  progress: number;
  targetBytes?: Decimal;
  progressBytes?: Decimal;
  rewardBytes: Decimal;
  rewardShards: number;
  rewardFluxSec: number;
  rerollCooldownSec: number;
  completed: boolean;
}

export interface GeneratorState {
  boughtCount: number;
  freeCount: number;
}

export interface TargetState {
  breachCount: number;
  currentDamage: Decimal;
}

export type LogLevel = 'sys' | 'ok' | 'warn' | 'alert' | 'root' | 'cyan';

export interface TerminalLogEntry {
  id: number;
  ts: string;
  text: string;
  level: LogLevel;
}

export type SignalRewardKind = 'bytes' | 'shards' | 'overclock';

export interface ZeroDaySignal {
  id: number;
  remainingSec: number;
  totalSec: number;
  rewardKind: SignalRewardKind;
}

export interface UserSettings {
  soundEnabled: boolean;
  hapticsEnabled: boolean;
  reducedMotion: boolean;
}

export interface GameStats {
  totalClicks: number;
  totalCrits: number;
  totalBreaches: number;
  perfectBreaches: number;
  ghostEvasions: number;
  redlineReached: boolean;
  signalsClaimed: number;
  contractsCompleted: number;
  startedAt: number;
  totalPlaySec: number;
  maxBps: Decimal;
}

export interface OfflineReport {
  awaySec: number;
  bytesGained: Decimal;
  shardsGained: number;
  targetsBreached: number;
  cronPurchases: number;
  fluxGainedSec: number;
  stepsExecuted: number;
}

export interface AchievementToast {
  id: AchievementId;
  title: string;
  description: string;
}

export interface GameState {
  bytes: Decimal;
  runBytes: Decimal;
  lifetimeBytes: Decimal;

  shards: number;
  totalEarnedShards: number;

  rootTokens: number;
  totalEarnedRoot: number;
  prestigeCount: number;

  generators: Record<GeneratorId, GeneratorState>;
  upgrades: Record<UpgradeId, boolean>;
  targets: Record<TargetId, TargetState>;
  activeTargetId: TargetId;

  shardItems: Record<ShardItemId, boolean>;
  permanentCrons: Record<CronTier, boolean>;
  cronEnabled: Record<CronTier, boolean>;
  cronTimers: Record<CronTier, number>;
  botnetTimer: number;

  factions: FactionId[];
  kernelNodes: Record<KernelNodeId, boolean>;
  achievements: Record<AchievementId, boolean>;

  unlockedHardware: Record<HardwareModuleId, boolean>;
  equippedHardware: Record<HardwareSlot, HardwareModuleId | null>;

  heat: number;
  isThrottled: boolean;
  throttleRemainingSec: number;
  scrubberProgressSec: number;

  breachCooldownSec: number;
  breachSurgeSec: number;
  signalOverclockSec: number;

  comboCount: number;
  comboTimerSec: number;
  breachStreak: number;

  contracts: ContractSlot[];
  nextContractId: number;

  fluxSeconds: number;
  fluxActive: boolean;

  unlockedAct: ActLevel;
  researchUnlocked: boolean;

  activeSignal: ZeroDaySignal | null;
  nextSignalSec: number;

  singularityCompleted: boolean;
  singularityModalShown: boolean;

  stats: GameStats;
  logs: TerminalLogEntry[];
  nextLogId: number;
  lastSavedAt: number;

  settings: UserSettings;
}

export interface ProductionSnapshot {
  totalBps: Decimal;
  baseBps: Decimal;
  perGenerator: Record<GeneratorId, Decimal>;
  unitBps: Record<GeneratorId, Decimal>;
  shares: Record<GeneratorId, number>;
  clickPower: Decimal;
  redlineActive: boolean;
  redlineMult: number;
}

export interface ProductionBreakdown {
  rawBaseBps: Decimal;
  afterMilestoneBps: Decimal;
  milestoneEffectiveMult: number;
  afterSynergyBps: Decimal;
  synergyEffectiveMult: number;
  afterGenUpgradeBps: Decimal;
  genUpgradeEffectiveMult: Decimal;
  allBpsResearchMult: Decimal;
  clickResearchMult: Decimal;
  prestigeRootMult: Decimal;
  achievementMult: Decimal;
  achievementCount: number;
  kernelBootMult: number;
  kernelSingularityMult: number;
  factionPassiveMult: number;
  factionClickMult: number;
  redlineActive: boolean;
  redlineMult: number;
  breachSurgeActive: boolean;
  breachSurgeMult: number;
  signalOverclockActive: boolean;
  signalOverclockMult: number;
  throttleActive: boolean;
  throttleMult: number;
  baseBps: Decimal;
  totalBps: Decimal;
  flatClickPower: Decimal;
  bpsClickSynergy: Decimal;
  clickPower: Decimal;
  comboCount: number;
  comboMult: number;
  critChance: number;
  critMult: number;
  hardwareBpsMult: number;
  hardwareClickMult: number;
  thermalSiphonMult: number;
  masteryStars: number;
  masteryBpsMult: number;
  comboStepBonus: number;
}

export interface RedlineBonusSlice {
  factions: readonly FactionId[];
  shardItems: Pick<Record<ShardItemId, boolean>, 'proxy_2'>;
  kernelNodes: Pick<Record<KernelNodeId, boolean>, 'k_overclk'>;
  equippedHardware?: Record<HardwareSlot, HardwareModuleId | null>;
}

export interface HeatStateSlice extends RedlineBonusSlice {
  heat: number;
  isThrottled: boolean;
  shardItems: Pick<Record<ShardItemId, boolean>, 'proxy_1' | 'proxy_2'>;
  kernelNodes: Pick<Record<KernelNodeId, boolean>, 'k_stealth' | 'k_overclk'>;
  equippedHardware?: Record<HardwareSlot, HardwareModuleId | null>;
}

export interface ProductionInput {
  generators: Record<GeneratorId, GeneratorState>;
  upgrades: Record<UpgradeId, boolean>;
  totalEarnedRoot: number;
  achievements: Record<AchievementId, boolean>;
  kernelNodes: Record<KernelNodeId, boolean>;
  factions: readonly FactionId[];
  shardItems: Record<ShardItemId, boolean>;
  isThrottled: boolean;
  breachSurgeActive: boolean;
  signalOverclockActive: boolean;
  redlineActive: boolean;
  equippedHardware?: Record<HardwareSlot, HardwareModuleId | null>;
  siphonHeat?: number;
  masteryStars?: number;
}

export interface ProductionBreakdownInput {
  generators: Record<GeneratorId, GeneratorState>;
  upgrades: Record<UpgradeId, boolean>;
  totalEarnedRoot: number;
  achievements: Record<AchievementId, boolean>;
  kernelNodes: Record<KernelNodeId, boolean>;
  factions: readonly FactionId[];
  shardItems: Record<ShardItemId, boolean>;
  isThrottled: boolean;
  breachSurgeSec: number;
  signalOverclockSec: number;
  heat: number;
  comboCount?: number;
  activeTargetId?: TargetId;
  equippedHardware?: Record<HardwareSlot, HardwareModuleId | null>;
  masteryStars?: number;
  targets?: Record<TargetId, TargetState>;
}

export interface HeatParams {
  heatGainPerClick: number;
  heatCoolPerSec: number;
  redlineMin: number;
  redlineMax: number;
  redlineBonus: number;
  redlineMult: number;
  isInRedline: boolean;
}
