import { D, Decimal, bulkCost, maxBuy, singleCost, softcap } from './decimal';
import { GENERATORS, GENERATOR_MAP, MILESTONES } from './data/generators';
import { UPGRADES } from './data/upgrades';
import {
  MASTERY_THRESHOLDS,
  TARGETS,
  TARGET_HP_GROWTH,
  TARGET_MAP,
  TARGET_REWARD_GROWTH,
  getTargetMasteryRank,
  getTotalMasteryStars,
} from './data/targets';
import { CRON_PAIRS, CRON_TIERS } from './data/shardShop';
import { ACHIEVEMENTS } from './data/achievements';
import {
  type ContractProgressEvent,
  advanceContractProgress,
  tickContractCooldowns,
} from './data/contracts';
import type {
  AchievementId,
  BuyMode,
  CronTier,
  FactionId,
  GameState,
  GeneratorId,
  GeneratorState,
  HardwareModuleId,
  HardwareSlot,
  HeatParams,
  HeatStateSlice,
  KernelNodeId,
  OfflineReport,
  ProductionBreakdown,
  ProductionBreakdownInput,
  ProductionInput,
  ProductionSnapshot,
  RedlineBonusSlice,
  ShardItemId,
  TargetId,
  TargetState,
  UpgradeId,
} from './types';

export { MASTERY_THRESHOLDS, getTargetMasteryRank, getTotalMasteryStars };

export function getMasteryBpsMultiplier(totalStars: number): number {
  return 1 + Math.max(0, totalStars) * 0.05;
}

export const ROOT_THRESHOLD = 2.5e7;
export const ROOT_BASE_FACTOR = 5;
export const ROOT_EXPONENT = 0.4;
export const ROOT_SOFTCAP_START = 2000;
export const ROOT_SOFTCAP_POWER = 0.7;
export const MAX_OFFLINE_SEC = 7 * 86400;
export const MAX_OFFLINE_STEPS = 1000;
export const CRON_INTERVAL_SEC = 2;
export const BOTNET_INTERVAL_SEC = 10;
export const THROTTLE_DURATION_SEC = 20;
export const SCRUBBER_DURATION_SEC = 5;
export const HEAT_CLICK_BASE = 3.5;
export const HEAT_COOL_BASE = 5.0;
export const FLUSH_HEAT_DROP = 35;
export const COMBO_MAX = 10;
export const COMBO_DURATION_SEC = 2.2;
export const COMBO_STEP_BONUS = 0.1;
export const BASE_CRIT_CHANCE = 0.08;
export const REDLINE_FACTION_CRIT_BONUS = 0.07;
export const BASE_CRIT_MULT = 3.0;

export function getComboStepBonus(upgrades?: Record<UpgradeId, boolean>): number {
  return COMBO_STEP_BONUS + (upgrades?.u_combo_pipe ? 0.03 : 0);
}

export function getComboMultiplier(
  comboCount: number,
  upgrades?: Record<UpgradeId, boolean>,
): number {
  return 1 + Math.min(COMBO_MAX, Math.max(0, comboCount)) * getComboStepBonus(upgrades);
}

export function getCritChance(state: {
  factions: readonly FactionId[];
  upgrades?: Record<UpgradeId, boolean>;
  equippedHardware?: Record<HardwareSlot, HardwareModuleId | null>;
}): number {
  return (
    BASE_CRIT_CHANCE +
    (hasFaction(state, 'red_line') ? REDLINE_FACTION_CRIT_BONUS : 0) +
    (state.upgrades?.u_keylog ? 0.03 : 0) +
    (state.equippedHardware?.cpu === 'cpu_overclock' ? 0.05 : 0)
  );
}

export function getCritMultiplier(
  activeTargetId: TargetId,
  equippedHardware?: Record<HardwareSlot, HardwareModuleId | null>,
): number {
  const mod = TARGET_MAP[activeTargetId].iceMod;
  return (
    BASE_CRIT_MULT +
    (mod.kind === 'crit_mult' ? mod.bonus : 0) +
    (equippedHardware?.cpu === 'cpu_neural' ? 0.5 : 0)
  );
}

export function getBreachShardIceMultiplier(activeTargetId: TargetId): number {
  const mod = TARGET_MAP[activeTargetId].iceMod;
  return mod.kind === 'breach_shards' ? mod.mult : 1;
}

export function getOverclockDurationIceMultiplier(
  activeTargetId: TargetId,
  equippedHardware?: Record<HardwareSlot, HardwareModuleId | null>,
): number {
  const mod = TARGET_MAP[activeTargetId].iceMod;
  const iceMult = mod.kind === 'overclock_dur' ? mod.mult : 1;
  const hwMult = equippedHardware?.nic === 'nic_harvester' ? 1.35 : 1;
  return iceMult * hwMult;
}

export function computeTargetDamageForHit(
  activeTargetId: TargetId,
  rawDamage: Decimal,
  isClick: boolean,
  isInRedline: boolean,
  equippedHardware?: Record<HardwareSlot, HardwareModuleId | null>,
): Decimal {
  const mod = TARGET_MAP[activeTargetId].iceMod;
  let mult = 1;
  if (isClick && mod.kind === 'click_dmg') {
    mult *= mod.mult;
  }
  if (isInRedline && mod.kind === 'redline_dmg') {
    mult *= mod.mult;
  }
  if (equippedHardware?.nic === 'nic_dual') {
    mult *= 1.25;
  }
  return mult === 1 ? rawDamage : rawDamage.mul(mult);
}

export function hasFaction(
  state: { factions: readonly FactionId[] },
  factionId: FactionId,
): boolean {
  return state.factions.includes(factionId);
}

export function isCronUnlocked(state: GameState, tier: CronTier): boolean {
  return state.shardItems[tier] || state.permanentCrons[tier];
}

export function getMilestoneMultiplier(totalCount: number): number {
  let mult = 1;
  for (const m of MILESTONES) {
    if (totalCount >= m.count) {
      mult *= m.mult;
    }
  }
  return mult;
}

export function getNextMilestone(totalCount: number): {
  next: number | null;
  prev: number;
  delta: number;
  progressPct: number;
} {
  let prev = 0;
  for (const m of MILESTONES) {
    if (totalCount < m.count) {
      const span = m.count - prev;
      const done = Math.max(0, totalCount - prev);
      return {
        next: m.count,
        prev,
        delta: m.count - totalCount,
        progressPct: Math.min(100, (done / span) * 100),
      };
    }
    prev = m.count;
  }
  return {
    next: null,
    prev: 200,
    delta: 1,
    progressPct: 100,
  };
}

export function getGeneratorCostDiscount(
  state: {
    kernelNodes: Pick<Record<KernelNodeId, boolean>, 'k_discount'>;
    factions: readonly FactionId[];
  },
  genIndex: number,
): number {
  let mult = 1;
  if (state.kernelNodes.k_discount) {
    mult *= 0.88;
  }
  // T4–T8 are indices 3..7
  if (genIndex >= 3 && hasFaction(state, 'swarm_ai')) {
    mult *= 0.9;
  }
  return mult;
}

export function getDerivativeSynergyMultiplier(
  state: {
    generators: Record<GeneratorId, GeneratorState>;
    shardItems: Pick<Record<ShardItemId, boolean>, 'deriv_link'>;
    factions: readonly FactionId[];
  },
  genIndex: number,
): number {
  // Each T4–T8 unit boosts the tier directly below it (T(n-1)), i.e. genIndex 2..6 reads upperIndex 3..7
  if (genIndex < 2 || genIndex > 6) return 1;
  const upperDef = GENERATORS[genIndex + 1];
  const upperState = state.generators[upperDef.id];
  const upperTotal = upperState.boughtCount + upperState.freeCount;
  if (upperTotal <= 0) return 1;

  let perUnit = 0;
  if (state.shardItems.deriv_link) perUnit += 0.01;
  if (hasFaction(state, 'swarm_ai')) perUnit += 0.005;
  if (perUnit <= 0) return 1;

  return 1 + upperTotal * perUnit;
}

export function getRedlineBonus(state: RedlineBonusSlice): number {
  let redlineBonus = 0.5;
  if (state.shardItems.proxy_2) redlineBonus += 0.15;
  if (state.kernelNodes.k_overclk) redlineBonus += 0.35;
  if (hasFaction(state, 'red_line')) redlineBonus += 0.25;
  const hasCoolRedline = state.equippedHardware?.cooling === 'cool_redline';
  if (hasCoolRedline) redlineBonus += 0.2;
  return Math.min(hasCoolRedline ? 1.45 : 1.25, redlineBonus);
}

export function getHeatParams(state: HeatStateSlice): HeatParams {
  const redlineMin = hasFaction(state, 'red_line') ? 60 : 70;
  const hasCoolRedline = state.equippedHardware?.cooling === 'cool_redline';
  const redlineMax = (hasFaction(state, 'red_line') ? 96 : 95) + (hasCoolRedline ? 2 : 0);

  let gainMult = 1;
  if (state.shardItems.proxy_1) gainMult *= 0.85;
  if (state.shardItems.proxy_2) gainMult *= 0.8;
  if (hasFaction(state, 'ghost_net')) gainMult *= 0.6;
  if (state.kernelNodes.k_stealth) gainMult *= 0.7;
  if (state.equippedHardware?.nic === 'nic_ghost') gainMult *= 0.75;

  let coolPerSec = HEAT_COOL_BASE;
  if (state.shardItems.proxy_1) coolPerSec += 2.0;
  if (state.equippedHardware?.cooling === 'cool_vapor') coolPerSec += 4.0;
  if (state.kernelNodes.k_stealth) coolPerSec *= 1.5;

  const redlineBonus = getRedlineBonus(state);

  const isInRedline =
    !state.isThrottled && state.heat >= redlineMin && state.heat < redlineMax;

  return {
    heatGainPerClick: HEAT_CLICK_BASE * gainMult,
    heatCoolPerSec: coolPerSec,
    redlineMin,
    redlineMax,
    redlineBonus,
    redlineMult: isInRedline ? 1 + redlineBonus : 1,
    isInRedline,
  };
}

export function isRedlineActive(state: HeatStateSlice): boolean {
  return getHeatParams(state).isInRedline;
}

export function getPrestigePassiveMultiplier(totalEarnedRoot: number): Decimal {
  return D(1 + Math.max(0, totalEarnedRoot) * 0.08);
}

export function countUnlockedAchievementsMap(
  achievements: Record<AchievementId, boolean>,
): number {
  let count = 0;
  for (const a of ACHIEVEMENTS) {
    if (achievements[a.id]) count += 1;
  }
  return count;
}

export function countUnlockedAchievements(state: GameState): number {
  return countUnlockedAchievementsMap(state.achievements);
}

export function getAchievementMultiplierByCount(
  count: number,
  hasQuantum: boolean,
): Decimal {
  const base = hasQuantum ? 1.08 : 1.04;
  return D(base).pow(count);
}

export function getAchievementMultiplier(state: GameState): Decimal {
  const count = countUnlockedAchievementsMap(state.achievements);
  return getAchievementMultiplierByCount(count, state.kernelNodes.k_quantum);
}

export function getShardMultiplier(state: GameState): number {
  return state.kernelNodes.k_exploit ? 2 : 1;
}

export function getBreachCooldownDuration(state: GameState): number {
  return hasFaction(state, 'red_line') ? 63 : 90;
}

export function getFluxParams(state: GameState): {
  ratePerHourSec: number;
  maxBankSec: number;
} {
  let ratePerHourSec = 1200; // 20 min per hour offline
  if (hasFaction(state, 'ghost_net')) ratePerHourSec *= 1.3;
  if (state.kernelNodes.k_offline) ratePerHourSec *= 1.5;
  if (state.equippedHardware?.decryptor === 'dec_chronos') ratePerHourSec *= 1.3;

  const maxBankSec =
    (state.kernelNodes.k_offline ? 8 * 3600 : 4 * 3600) +
    (state.equippedHardware?.decryptor === 'dec_chronos' ? 2 * 3600 : 0);
  return { ratePerHourSec, maxBankSec };
}

export function isTargetBreachUnlocked(
  targets: Record<TargetId, TargetState>,
  targetIndex: number,
): boolean {
  if (targetIndex <= 0) return true;
  if (targetIndex >= TARGETS.length) return false;
  return targets[TARGETS[targetIndex - 1].id].breachCount >= 1;
}

export function isTargetUnlocked(state: GameState, targetIndex: number): boolean {
  return isTargetBreachUnlocked(state.targets, targetIndex);
}

export function getUnlockedTargetTier(state: GameState): number {
  let tier = 1;
  for (let i = 1; i < TARGETS.length; i += 1) {
    if (isTargetUnlocked(state, i)) {
      tier = i + 1;
    } else {
      break;
    }
  }
  return tier;
}

export function getTargetMaxHp(targetId: TargetId, breachCount: number): Decimal {
  const def = TARGET_MAP[targetId];
  return D(def.baseHp).mul(D(TARGET_HP_GROWTH).pow(Math.max(0, breachCount)));
}

export function getTargetRewardForCount(
  targetId: TargetId,
  breachCount: number,
  hasExploit: boolean,
  hasDecRootkit = false,
): number {
  const def = TARGET_MAP[targetId];
  const iceShardMult = def.iceMod.kind === 'target_shards' ? def.iceMod.mult : 1;
  const masteryShardMult = 1 + getTargetMasteryRank(breachCount) * 0.1;
  const decRootkitMult = hasDecRootkit ? 1.25 : 1;
  const raw = Math.round(
    def.baseReward *
      Math.pow(TARGET_REWARD_GROWTH, Math.max(0, breachCount)) *
      iceShardMult *
      masteryShardMult *
      decRootkitMult,
  );
  return raw * (hasExploit ? 2 : 1);
}

export function getTargetReward(
  state: GameState,
  targetId: TargetId,
  breachCount: number,
): number {
  return getTargetRewardForCount(
    targetId,
    breachCount,
    state.kernelNodes.k_exploit,
    state.equippedHardware.decryptor === 'dec_rootkit',
  );
}

export function computeProductionFromInput(input: ProductionInput): ProductionSnapshot {
  let allBpsUpgrades = D(1);
  let clickUpgrades = D(1);
  const genUpgradeMults: Partial<Record<GeneratorId, Decimal>> = {};

  for (const u of UPGRADES) {
    if (!input.upgrades[u.id]) continue;
    if (u.effect.kind === 'all_bps') {
      allBpsUpgrades = allBpsUpgrades.mul(u.effect.mult);
    } else if (u.effect.kind === 'click') {
      clickUpgrades = clickUpgrades.mul(u.effect.mult);
    } else if (u.effect.kind === 'generator') {
      const prev = genUpgradeMults[u.effect.target] ?? D(1);
      genUpgradeMults[u.effect.target] = prev.mul(u.effect.mult);
    }
  }

  const prestigeMult = getPrestigePassiveMultiplier(input.totalEarnedRoot);
  const achCount = countUnlockedAchievementsMap(input.achievements);
  const achMult = getAchievementMultiplierByCount(achCount, input.kernelNodes.k_quantum);
  const bootMult = input.kernelNodes.k_boot ? 1.5 : 1;
  const singulMult = input.kernelNodes.k_singul ? 5 : 1;
  const breachSurgeMult = input.breachSurgeActive ? 2 : 1;
  const signalMult = input.signalOverclockActive ? 2.5 : 1;

  // Shared global multiplier (applies to BPS and click)
  const sharedGlobalMult = prestigeMult
    .mul(achMult)
    .mul(bootMult)
    .mul(singulMult)
    .mul(breachSurgeMult)
    .mul(signalMult);

  const redlineActive = input.redlineActive && !input.isThrottled;
  const redlineMult = redlineActive ? 1 + getRedlineBonus(input) : 1;
  const factionPassiveMult = hasFaction(input, 'ghost_net') ? 1.4 : 1;
  const factionClickMult = hasFaction(input, 'red_line') ? 2 : 1;
  const throttleMult = input.isThrottled ? 0.5 : 1;
  const hardwareBpsMult = input.equippedHardware?.cpu === 'cpu_threadripper' ? 1.45 : 1;
  const hardwareClickMult = input.equippedHardware?.cpu === 'cpu_overclock' ? 1.35 : 1;
  const thermalSiphonMult =
    input.equippedHardware?.cooling === 'cool_siphon'
      ? 1 + Math.min(100, Math.max(0, input.siphonHeat ?? 0)) * 0.004
      : 1;
  const masteryStars = Math.max(0, input.masteryStars ?? 0);
  const masteryBpsMult = getMasteryBpsMultiplier(masteryStars);

  const baseGlobalBpsMult = allBpsUpgrades
    .mul(sharedGlobalMult)
    .mul(factionPassiveMult)
    .mul(hardwareBpsMult)
    .mul(masteryBpsMult);

  const effectiveGlobalBpsMult = baseGlobalBpsMult
    .mul(redlineMult)
    .mul(throttleMult)
    .mul(thermalSiphonMult);

  const perGenerator = {} as Record<GeneratorId, Decimal>;
  const unitBps = {} as Record<GeneratorId, Decimal>;
  const shares = {} as Record<GeneratorId, number>;
  let baseBps = Decimal.dZero;
  let totalBps = Decimal.dZero;

  for (let i = 0; i < GENERATORS.length; i += 1) {
    const def = GENERATORS[i];
    const gState = input.generators[def.id];
    const totalCount = gState.boughtCount + gState.freeCount;
    const derivMult = getDerivativeSynergyMultiplier(input, i);
    const upgMult = genUpgradeMults[def.id] ?? Decimal.dOne;

    if (totalCount <= 0) {
      perGenerator[def.id] = Decimal.dZero;
      unitBps[def.id] = D(def.baseProd)
        .mul(derivMult)
        .mul(upgMult)
        .mul(effectiveGlobalBpsMult);
      shares[def.id] = 0;
      continue;
    }

    const milestoneMult = getMilestoneMultiplier(totalCount);

    const unitBase = D(def.baseProd)
      .mul(totalCount)
      .mul(milestoneMult)
      .mul(derivMult)
      .mul(upgMult);

    const genBase = unitBase.mul(baseGlobalBpsMult);
    const genEffective = unitBase.mul(effectiveGlobalBpsMult);

    perGenerator[def.id] = genEffective;
    unitBps[def.id] = genEffective.div(totalCount);
    baseBps = baseBps.add(genBase);
    totalBps = totalBps.add(genEffective);
  }

  for (const def of GENERATORS) {
    if (totalBps.lte(0)) {
      shares[def.id] = 0;
    } else {
      shares[def.id] = perGenerator[def.id].div(totalBps).toNumber() * 100;
    }
  }

  // clickPower = ((1 * clickUpgradesMult * factionClickMult * globalMult) + (0.025 * currentPassiveBps)) * hardwareClickMult
  const flatClick = clickUpgrades
    .mul(factionClickMult)
    .mul(sharedGlobalMult)
    .mul(hardwareClickMult);
  const clickPower = flatClick.add(totalBps.mul(0.025).mul(hardwareClickMult));

  return {
    totalBps,
    baseBps,
    perGenerator,
    unitBps,
    shares,
    clickPower,
    redlineActive,
    redlineMult,
  };
}

export function computeProduction(state: GameState): ProductionSnapshot {
  return computeProductionFromInput({
    generators: state.generators,
    upgrades: state.upgrades,
    totalEarnedRoot: state.totalEarnedRoot,
    achievements: state.achievements,
    kernelNodes: state.kernelNodes,
    factions: state.factions,
    shardItems: state.shardItems,
    isThrottled: state.isThrottled,
    breachSurgeActive: state.breachSurgeSec > 0,
    signalOverclockActive: state.signalOverclockSec > 0,
    redlineActive: getHeatParams(state).isInRedline,
    equippedHardware: state.equippedHardware,
    siphonHeat: state.heat,
    masteryStars: getTotalMasteryStars(state.targets),
  });
}

export function computeProductionBreakdown(state: ProductionBreakdownInput): ProductionBreakdown {
  let allBpsResearchMult = D(1);
  let clickResearchMult = D(1);
  const genUpgradeMults: Partial<Record<GeneratorId, Decimal>> = {};

  for (const u of UPGRADES) {
    if (!state.upgrades[u.id]) continue;
    if (u.effect.kind === 'all_bps') {
      allBpsResearchMult = allBpsResearchMult.mul(u.effect.mult);
    } else if (u.effect.kind === 'click') {
      clickResearchMult = clickResearchMult.mul(u.effect.mult);
    } else if (u.effect.kind === 'generator') {
      const prev = genUpgradeMults[u.effect.target] ?? D(1);
      genUpgradeMults[u.effect.target] = prev.mul(u.effect.mult);
    }
  }

  const prestigeRootMult = getPrestigePassiveMultiplier(state.totalEarnedRoot);
  const achievementCount = countUnlockedAchievementsMap(state.achievements);
  const achievementMult = getAchievementMultiplierByCount(
    achievementCount,
    state.kernelNodes.k_quantum,
  );
  const kernelBootMult = state.kernelNodes.k_boot ? 1.5 : 1;
  const kernelSingularityMult = state.kernelNodes.k_singul ? 5 : 1;
  const breachSurgeActive = state.breachSurgeSec > 0;
  const breachSurgeMult = breachSurgeActive ? 2 : 1;
  const signalOverclockActive = state.signalOverclockSec > 0;
  const signalOverclockMult = signalOverclockActive ? 2.5 : 1;

  const sharedGlobalMult = prestigeRootMult
    .mul(achievementMult)
    .mul(kernelBootMult)
    .mul(kernelSingularityMult)
    .mul(breachSurgeMult)
    .mul(signalOverclockMult);

  const heatParams = getHeatParams(state);
  const redlineActive = heatParams.isInRedline;
  const redlineMult = heatParams.redlineMult;
  const factionPassiveMult = hasFaction(state, 'ghost_net') ? 1.4 : 1;
  const factionClickMult = hasFaction(state, 'red_line') ? 2 : 1;
  const throttleActive = state.isThrottled;
  const throttleMult = throttleActive ? 0.5 : 1;
  const hardwareBpsMult = state.equippedHardware?.cpu === 'cpu_threadripper' ? 1.45 : 1;
  const hardwareClickMult = state.equippedHardware?.cpu === 'cpu_overclock' ? 1.35 : 1;
  const thermalSiphonMult =
    state.equippedHardware?.cooling === 'cool_siphon'
      ? 1 + Math.min(100, Math.max(0, state.heat)) * 0.004
      : 1;
  const masteryStars = Math.max(
    0,
    state.masteryStars ?? (state.targets ? getTotalMasteryStars(state.targets) : 0),
  );
  const masteryBpsMult = getMasteryBpsMultiplier(masteryStars);

  const baseGlobalBpsMult = allBpsResearchMult
    .mul(sharedGlobalMult)
    .mul(factionPassiveMult)
    .mul(hardwareBpsMult)
    .mul(masteryBpsMult);

  const effectiveGlobalBpsMult = baseGlobalBpsMult
    .mul(redlineMult)
    .mul(throttleMult)
    .mul(thermalSiphonMult);

  let rawBaseBps = Decimal.dZero;
  let afterMilestoneBps = Decimal.dZero;
  let afterSynergyBps = Decimal.dZero;
  let afterGenUpgradeBps = Decimal.dZero;
  let baseBps = Decimal.dZero;
  let totalBps = Decimal.dZero;

  for (let i = 0; i < GENERATORS.length; i += 1) {
    const def = GENERATORS[i];
    const gState = state.generators[def.id];
    const totalCount = gState.boughtCount + gState.freeCount;
    if (totalCount <= 0) continue;

    const milestoneMult = getMilestoneMultiplier(totalCount);
    const derivMult = getDerivativeSynergyMultiplier(state, i);
    const upgMult = genUpgradeMults[def.id] ?? Decimal.dOne;

    const raw = D(def.baseProd).mul(totalCount);
    const withMs = raw.mul(milestoneMult);
    const withSyn = withMs.mul(derivMult);
    const withUpg = withSyn.mul(upgMult);

    rawBaseBps = rawBaseBps.add(raw);
    afterMilestoneBps = afterMilestoneBps.add(withMs);
    afterSynergyBps = afterSynergyBps.add(withSyn);
    afterGenUpgradeBps = afterGenUpgradeBps.add(withUpg);

    baseBps = baseBps.add(withUpg.mul(baseGlobalBpsMult));
    totalBps = totalBps.add(withUpg.mul(effectiveGlobalBpsMult));
  }

  const milestoneEffectiveMult = rawBaseBps.gt(0)
    ? afterMilestoneBps.div(rawBaseBps).toNumber()
    : 1;
  const synergyEffectiveMult = afterMilestoneBps.gt(0)
    ? afterSynergyBps.div(afterMilestoneBps).toNumber()
    : 1;
  const genUpgradeEffectiveMult = afterSynergyBps.gt(0)
    ? afterGenUpgradeBps.div(afterSynergyBps)
    : Decimal.dOne;

  const flatClickPower = clickResearchMult
    .mul(factionClickMult)
    .mul(sharedGlobalMult)
    .mul(hardwareClickMult);
  const bpsClickSynergy = totalBps.mul(0.025).mul(hardwareClickMult);
  const clickPower = flatClickPower.add(bpsClickSynergy);
  const comboCount = Math.min(COMBO_MAX, Math.max(0, state.comboCount ?? 0));
  const activeTargetId = state.activeTargetId ?? 'home_router';
  const comboStepBonus = getComboStepBonus(state.upgrades);

  return {
    rawBaseBps,
    afterMilestoneBps,
    milestoneEffectiveMult,
    afterSynergyBps,
    synergyEffectiveMult,
    afterGenUpgradeBps,
    genUpgradeEffectiveMult,
    allBpsResearchMult,
    clickResearchMult,
    prestigeRootMult,
    achievementMult,
    achievementCount,
    kernelBootMult,
    kernelSingularityMult,
    factionPassiveMult,
    factionClickMult,
    redlineActive,
    redlineMult,
    breachSurgeActive,
    breachSurgeMult,
    signalOverclockActive,
    signalOverclockMult,
    throttleActive,
    throttleMult,
    baseBps,
    totalBps,
    flatClickPower,
    bpsClickSynergy,
    clickPower,
    comboCount,
    comboMult: getComboMultiplier(comboCount, state.upgrades),
    critChance: getCritChance(state),
    critMult: getCritMultiplier(activeTargetId, state.equippedHardware),
    hardwareBpsMult,
    hardwareClickMult,
    thermalSiphonMult,
    masteryStars,
    masteryBpsMult,
    comboStepBonus,
  };
}

export function computeGeneratorCost(
  state: GameState,
  genId: GeneratorId,
  count: number,
): Decimal {
  const def = GENERATOR_MAP[genId];
  const index = def.tier - 1;
  const discount = getGeneratorCostDiscount(state, index);
  return bulkCost(
    def.baseCost,
    def.growth,
    state.generators[genId].boughtCount,
    count,
    discount,
  );
}

export function computeBuyQuantityForGen(
  bytes: Decimal,
  generators: Record<GeneratorId, GeneratorState>,
  kernelNodes: Pick<Record<KernelNodeId, boolean>, 'k_discount'>,
  factions: readonly FactionId[],
  genId: GeneratorId,
  buyMode: BuyMode,
): { count: number; cost: Decimal; affordable: boolean } {
  const def = GENERATOR_MAP[genId];
  const index = def.tier - 1;
  const gState = generators[genId];
  const discount = getGeneratorCostDiscount({ kernelNodes, factions }, index);

  if (buyMode === 'MAX') {
    const affordableCount = maxBuy(
      def.baseCost,
      def.growth,
      gState.boughtCount,
      bytes,
      discount,
    );
    if (affordableCount <= 0) {
      const oneCost = singleCost(def.baseCost, def.growth, gState.boughtCount, discount);
      return { count: 1, cost: oneCost, affordable: false };
    }
    const cost = bulkCost(def.baseCost, def.growth, gState.boughtCount, affordableCount, discount);
    return { count: affordableCount, cost, affordable: true };
  }

  let count = 1;
  if (buyMode === '10') count = 10;
  else if (buyMode === '25') count = 25;
  else if (buyMode === 'NEXT') {
    const nextMs = getNextMilestone(gState.boughtCount + gState.freeCount);
    count = nextMs.delta;
  }

  const cost = bulkCost(def.baseCost, def.growth, gState.boughtCount, count, discount);
  return { count, cost, affordable: bytes.gte(cost) };
}

export function computeBuyQuantity(
  state: GameState,
  genId: GeneratorId,
  buyMode: BuyMode,
): { count: number; cost: Decimal; affordable: boolean } {
  return computeBuyQuantityForGen(
    state.bytes,
    state.generators,
    state.kernelNodes,
    state.factions,
    genId,
    buyMode,
  );
}

export function computeTotalRootRaw(lifetimeBytes: Decimal): Decimal {
  if (lifetimeBytes.lt(ROOT_THRESHOLD)) return Decimal.dZero;
  return D(ROOT_BASE_FACTOR).mul(
    lifetimeBytes.div(ROOT_THRESHOLD).pow(ROOT_EXPONENT),
  );
}

export function computeTotalRoot(lifetimeBytes: Decimal): number {
  const raw = computeTotalRootRaw(lifetimeBytes);
  if (raw.lte(0)) return 0;
  const capped = softcap(raw, ROOT_SOFTCAP_START, ROOT_SOFTCAP_POWER);
  const val = capped.toNumber();
  if (!Number.isFinite(val)) return Number.MAX_SAFE_INTEGER;
  return Math.floor(val + 1e-9);
}

export function computeClaimableRoot(
  lifetimeBytes: Decimal,
  totalEarnedRoot: number,
): number {
  return Math.max(0, computeTotalRoot(lifetimeBytes) - totalEarnedRoot);
}

export function computeBytesForTotalRoot(targetTotalRoot: number): Decimal {
  if (targetTotalRoot <= 0) return Decimal.dZero;
  const cappedTarget = D(targetTotalRoot);
  let rawTarget = cappedTarget;
  if (cappedTarget.gt(ROOT_SOFTCAP_START)) {
    // Inverse of: start * (raw / start)^power = target
    rawTarget = D(ROOT_SOFTCAP_START).mul(
      cappedTarget.div(ROOT_SOFTCAP_START).pow(1 / ROOT_SOFTCAP_POWER),
    );
  }
  // Inverse of: 5 * (bytes / 2.5e7)^0.4 = raw
  return D(ROOT_THRESHOLD).mul(
    rawTarget.div(ROOT_BASE_FACTOR).pow(1 / ROOT_EXPONENT),
  );
}

export function computeNextRootBytes(
  lifetimeBytes: Decimal,
  totalEarnedRoot: number,
): { nextTotalRoot: number; targetLifetimeBytes: Decimal; remainingBytes: Decimal } {
  const currentTotal = Math.max(computeTotalRoot(lifetimeBytes), totalEarnedRoot);
  const nextTotalRoot = currentTotal + 1;
  const targetLifetimeBytes = computeBytesForTotalRoot(nextTotalRoot);
  const remainingBytes = Decimal.max(0, targetLifetimeBytes.sub(lifetimeBytes));
  return { nextTotalRoot, targetLifetimeBytes, remainingBytes };
}

export function applyTargetDamage(
  state: GameState,
  damage: Decimal,
): { shardsGained: number; breachedCount: number; breachedIds: TargetId[] } {
  if (damage.lte(0) || state.unlockedAct < 2) {
    return { shardsGained: 0, breachedCount: 0, breachedIds: [] };
  }

  let remaining = damage;
  let shardsGained = 0;
  let breachedCount = 0;
  const breachedIds: TargetId[] = [];
  let safety = 0;
  let targetsCloned = false;
  const clonedTargetIds = new Set<TargetId>();

  while (remaining.gt(0) && safety < 50) {
    safety += 1;
    const tId = state.activeTargetId;
    const tIndex = TARGETS.findIndex((t) => t.id === tId);
    if (!targetsCloned) {
      state.targets = { ...state.targets };
      targetsCloned = true;
    }
    if (!clonedTargetIds.has(tId)) {
      state.targets[tId] = {
        breachCount: state.targets[tId].breachCount,
        currentDamage: D(state.targets[tId].currentDamage),
      };
      clonedTargetIds.add(tId);
    }
    const tState = state.targets[tId];
    const maxHp = getTargetMaxHp(tId, tState.breachCount);
    const needed = maxHp.sub(tState.currentDamage);

    if (remaining.lt(needed)) {
      tState.currentDamage = tState.currentDamage.add(remaining);
      remaining = Decimal.dZero;
    } else {
      remaining = remaining.sub(Decimal.max(0, needed));
      const wasFirstBreach = tState.breachCount === 0;
      const reward = getTargetReward(state, tId, tState.breachCount);
      tState.breachCount += 1;
      tState.currentDamage = Decimal.dZero;
      state.shards += reward;
      state.totalEarnedShards += reward;
      state.stats.totalBreaches += 1;
      shardsGained += reward;
      breachedCount += 1;
      breachedIds.push(tId);

      // Autonomous Target Hopper: after first breach, advance to next unlocked target
      if (wasFirstBreach && state.kernelNodes.k_auto_t && tIndex >= 0 && tIndex + 1 < TARGETS.length) {
        const nextId = TARGETS[tIndex + 1].id;
        state.activeTargetId = nextId;
      }
    }
  }

  return { shardsGained, breachedCount, breachedIds };
}

export function runCronAutoBuyers(state: GameState, dtSec: number): number {
  let purchases = 0;
  let timersCloned = false;
  let gensCloned = false;
  const clonedGenIds = new Set<GeneratorId>();

  for (const tier of CRON_TIERS) {
    if (!isCronUnlocked(state, tier) || !state.cronEnabled[tier]) continue;
    if (!timersCloned) {
      state.cronTimers = { ...state.cronTimers };
      timersCloned = true;
    }
    state.cronTimers[tier] += dtSec;
    if (state.cronTimers[tier] < CRON_INTERVAL_SEC) continue;

    // Reset timer with modulo so huge steps stay bounded
    state.cronTimers[tier] = state.cronTimers[tier] % CRON_INTERVAL_SEC;

    const pair = CRON_PAIRS[tier];
    const costs = pair.map((genId) => ({
      genId,
      cost: computeGeneratorCost(state, genId, 1),
    }));
    costs.sort((a, b) => a.cost.cmp(b.cost));

    for (const candidate of costs) {
      if (state.bytes.gte(candidate.cost)) {
        state.bytes = state.bytes.sub(candidate.cost);
        if (!gensCloned) {
          state.generators = { ...state.generators };
          gensCloned = true;
        }
        if (!clonedGenIds.has(candidate.genId)) {
          state.generators[candidate.genId] = { ...state.generators[candidate.genId] };
          clonedGenIds.add(candidate.genId);
        }
        state.generators[candidate.genId].boughtCount += 1;
        purchases += 1;
        break;
      }
    }
  }
  return purchases;
}

export function updateProgressionUnlocks(state: GameState): {
  newlyUnlockedResearch: boolean;
  newlyUnlockedAct: number | null;
} {
  let newlyUnlockedResearch = false;
  let newlyUnlockedAct: number | null = null;

  const isPostPrestige = state.prestigeCount >= 1;
  if (isPostPrestige) {
    if (!state.researchUnlocked) {
      state.researchUnlocked = true;
      newlyUnlockedResearch = true;
    }
    if (state.unlockedAct < 4) {
      state.unlockedAct = 4;
      newlyUnlockedAct = 4;
    }
    return { newlyUnlockedResearch, newlyUnlockedAct };
  }

  if (!state.researchUnlocked && state.lifetimeBytes.gte(35)) {
    state.researchUnlocked = true;
    newlyUnlockedResearch = true;
  }

  const claimable = computeClaimableRoot(state.lifetimeBytes, state.totalEarnedRoot);
  if (state.unlockedAct < 2 && state.lifetimeBytes.gte(500)) {
    state.unlockedAct = 2;
    newlyUnlockedAct = 2;
  }
  if (state.unlockedAct < 3 && (state.shards >= 5 || state.totalEarnedShards >= 5 || state.lifetimeBytes.gte(15000))) {
    state.unlockedAct = 3;
    newlyUnlockedAct = 3;
  }
  if (state.unlockedAct < 4 && (state.lifetimeBytes.gte(1e7) || claimable >= 5)) {
    state.unlockedAct = 4;
    newlyUnlockedAct = 4;
  }

  return { newlyUnlockedResearch, newlyUnlockedAct };
}

export function cloneGameState(state: GameState): GameState {
  return {
    ...state,
    bytes: D(state.bytes),
    runBytes: D(state.runBytes),
    lifetimeBytes: D(state.lifetimeBytes),
    generators: Object.fromEntries(
      GENERATORS.map((g) => [g.id, { ...state.generators[g.id] }]),
    ) as GameState['generators'],
    upgrades: { ...state.upgrades },
    targets: Object.fromEntries(
      TARGETS.map((t) => [
        t.id,
        {
          breachCount: state.targets[t.id].breachCount,
          currentDamage: D(state.targets[t.id].currentDamage),
        },
      ]),
    ) as GameState['targets'],
    shardItems: { ...state.shardItems },
    permanentCrons: { ...state.permanentCrons },
    cronEnabled: { ...state.cronEnabled },
    cronTimers: { ...state.cronTimers },
    factions: [...state.factions],
    kernelNodes: { ...state.kernelNodes },
    achievements: { ...state.achievements },
    unlockedHardware: { ...state.unlockedHardware },
    equippedHardware: { ...state.equippedHardware },
    activeSignal: state.activeSignal ? { ...state.activeSignal } : null,
    contracts: state.contracts.map((c) => ({
      ...c,
      targetBytes: c.targetBytes !== undefined ? D(c.targetBytes) : undefined,
      progressBytes: c.progressBytes !== undefined ? D(c.progressBytes) : undefined,
      rewardBytes: D(c.rewardBytes),
    })),
    stats: {
      ...state.stats,
      maxBps: D(state.stats.maxBps),
    },
    logs: state.logs.map((l) => ({ ...l })),
    settings: { ...state.settings },
  };
}

export function simulateOfflineProgress(
  inputState: GameState,
  awaySecRaw: number,
): { nextState: GameState; report: OfflineReport } {
  const awaySec = Math.min(Math.max(0, Number.isFinite(awaySecRaw) ? awaySecRaw : 0), MAX_OFFLINE_SEC);
  const nextState = cloneGameState(inputState);

  if (awaySec <= 0) {
    return {
      nextState,
      report: {
        awaySec: 0,
        bytesGained: Decimal.dZero,
        shardsGained: 0,
        targetsBreached: 0,
        cronPurchases: 0,
        fluxGainedSec: 0,
        stepsExecuted: 0,
      },
    };
  }

  const steps = Math.min(MAX_OFFLINE_STEPS, Math.max(1, Math.ceil(awaySec / 0.1)));
  const dt = awaySec / steps;

  let bytesGained = Decimal.dZero;
  let shardsGained = 0;
  let targetsBreached = 0;
  let cronPurchases = 0;

  for (let i = 0; i < steps; i += 1) {
    // Combo decay
    if (nextState.comboTimerSec > 0) {
      nextState.comboTimerSec = Math.max(0, nextState.comboTimerSec - dt);
      if (nextState.comboTimerSec <= 0) {
        nextState.comboCount = 0;
      }
    }

    // Cooldowns & buffs
    if (nextState.breachCooldownSec > 0) {
      nextState.breachCooldownSec = Math.max(0, nextState.breachCooldownSec - dt);
    }
    if (nextState.breachSurgeSec > 0) {
      nextState.breachSurgeSec = Math.max(0, nextState.breachSurgeSec - dt);
    }
    if (nextState.signalOverclockSec > 0) {
      nextState.signalOverclockSec = Math.max(0, nextState.signalOverclockSec - dt);
    }

    // Heat cooling & throttle/scrubber
    const heatParams = getHeatParams(nextState);
    if (nextState.heat > 0) {
      nextState.heat = Math.max(0, nextState.heat - heatParams.heatCoolPerSec * dt);
    }
    if (nextState.isThrottled) {
      nextState.throttleRemainingSec = Math.max(0, nextState.throttleRemainingSec - dt);
      if (nextState.shardItems.scrubber) {
        nextState.scrubberProgressSec += dt;
        if (nextState.scrubberProgressSec >= SCRUBBER_DURATION_SEC) {
          const evProd = computeProduction(nextState);
          const bonus = evProd.baseBps.mul(15);
          nextState.bytes = nextState.bytes.add(bonus);
          nextState.runBytes = nextState.runBytes.add(bonus);
          nextState.lifetimeBytes = nextState.lifetimeBytes.add(bonus);
          bytesGained = bytesGained.add(bonus);
          nextState.heat = 0;
          nextState.isThrottled = false;
          nextState.throttleRemainingSec = 0;
          nextState.scrubberProgressSec = 0;
          nextState.stats.ghostEvasions += 1;
        }
      }
      if (nextState.isThrottled && nextState.throttleRemainingSec <= 0) {
        nextState.isThrottled = false;
        nextState.scrubberProgressSec = 0;
      }
    }

    // Passive production
    const prod = computeProduction(nextState);
    nextState.stats.maxBps = Decimal.max(nextState.stats.maxBps, prod.totalBps);
    const earned = prod.totalBps.mul(dt);
    let stepBreachedCount = 0;
    if (earned.gt(0)) {
      nextState.bytes = nextState.bytes.add(earned);
      nextState.runBytes = nextState.runBytes.add(earned);
      nextState.lifetimeBytes = nextState.lifetimeBytes.add(earned);
      bytesGained = bytesGained.add(earned);

      const hitDmg = computeTargetDamageForHit(
        nextState.activeTargetId,
        earned,
        false,
        heatParams.isInRedline,
        nextState.equippedHardware,
      );
      const dmgRes = applyTargetDamage(nextState, hitDmg);
      shardsGained += dmgRes.shardsGained;
      targetsBreached += dmgRes.breachedCount;
      stepBreachedCount = dmgRes.breachedCount;
    }

    // Self-replicating botnet (T4 spawns free T1 every 10s)
    let genMutated = false;
    if (nextState.kernelNodes.k_swarm) {
      const botnetCount =
        nextState.generators.botnet.boughtCount + nextState.generators.botnet.freeCount;
      if (botnetCount > 0) {
        nextState.botnetTimer += dt;
        if (nextState.botnetTimer >= BOTNET_INTERVAL_SEC) {
          const cycles = Math.floor(nextState.botnetTimer / BOTNET_INTERVAL_SEC);
          nextState.botnetTimer -= cycles * BOTNET_INTERVAL_SEC;
          nextState.generators.macro.freeCount += botnetCount * cycles;
          genMutated = true;
        }
      }
    }

    // Cron auto-buyers
    const stepPurchases = runCronAutoBuyers(nextState, dt);
    cronPurchases += stepPurchases;
    if (stepPurchases > 0) {
      genMutated = true;
    }

    // Contracts progress & cooldown decay
    const contractEvents: ContractProgressEvent[] = [];
    if (earned.gt(0)) {
      contractEvents.push({ kind: 'earn_bytes', bytes: earned });
    }
    if (stepBreachedCount > 0) {
      contractEvents.push({ kind: 'breach_targets', amount: stepBreachedCount });
    }
    if (heatParams.isInRedline) {
      contractEvents.push({ kind: 'hold_redline', amount: dt });
    }
    if (stepPurchases > 0) {
      contractEvents.push({ kind: 'buy_nodes', amount: stepPurchases });
    }
    if (contractEvents.length > 0) {
      const adv = advanceContractProgress(nextState.contracts, contractEvents);
      if (adv.changed) {
        nextState.contracts = adv.contracts;
      }
    }
    const cdRes = tickContractCooldowns(nextState.contracts, dt);
    if (cdRes.changed) {
      nextState.contracts = cdRes.contracts;
    }

    // Act/research unlocks
    updateProgressionUnlocks(nextState);

    if (genMutated) {
      const postProd = computeProduction(nextState);
      nextState.stats.maxBps = Decimal.max(nextState.stats.maxBps, postProd.totalBps);
    }
  }

  // Overclock Flux banking (only when away > 2 minutes)
  let fluxGainedSec = 0;
  if (awaySec > 120) {
    const fluxParams = getFluxParams(nextState);
    const rawGain = (awaySec / 3600) * fluxParams.ratePerHourSec;
    const prevFlux = nextState.fluxSeconds;
    nextState.fluxSeconds = Math.min(fluxParams.maxBankSec, prevFlux + rawGain);
    fluxGainedSec = Math.max(0, nextState.fluxSeconds - prevFlux);
  }

  nextState.stats.totalPlaySec += awaySec;

  return {
    nextState,
    report: {
      awaySec,
      bytesGained,
      shardsGained,
      targetsBreached,
      cronPurchases,
      fluxGainedSec,
      stepsExecuted: steps,
    },
  };
}
