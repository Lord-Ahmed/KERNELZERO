import { D, Decimal, bulkCost, maxBuy, singleCost, softcap } from './decimal';
import { GENERATORS, GENERATOR_MAP, MILESTONES } from './data/generators';
import { UPGRADES } from './data/upgrades';
import {
  TARGETS,
  TARGET_HP_GROWTH,
  TARGET_MAP,
  TARGET_REWARD_GROWTH,
} from './data/targets';
import { CRON_PAIRS, CRON_TIERS } from './data/shardShop';
import { ACHIEVEMENTS } from './data/achievements';
import type {
  BuyMode,
  CronTier,
  GameState,
  GeneratorId,
  HeatParams,
  OfflineReport,
  ProductionSnapshot,
  TargetId,
} from './types';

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

export function hasFaction(state: GameState, factionId: GameState['factions'][number]): boolean {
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

export function getGeneratorCostDiscount(state: GameState, genIndex: number): number {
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

export function getDerivativeSynergyMultiplier(state: GameState, genIndex: number): number {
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

export function getHeatParams(state: GameState): HeatParams {
  const redlineMin = hasFaction(state, 'red_line') ? 60 : 70;
  const redlineMax = hasFaction(state, 'red_line') ? 96 : 95;

  let gainMult = 1;
  if (state.shardItems.proxy_1) gainMult *= 0.85;
  if (state.shardItems.proxy_2) gainMult *= 0.8;
  if (hasFaction(state, 'ghost_net')) gainMult *= 0.6;
  if (state.kernelNodes.k_stealth) gainMult *= 0.7;

  let coolPerSec = HEAT_COOL_BASE;
  if (state.shardItems.proxy_1) coolPerSec += 2.0;
  if (state.kernelNodes.k_stealth) coolPerSec *= 1.5;

  let redlineBonus = 0.5;
  if (state.shardItems.proxy_2) redlineBonus += 0.15;
  if (state.kernelNodes.k_overclk) redlineBonus += 0.35;
  if (hasFaction(state, 'red_line')) redlineBonus += 0.25;
  redlineBonus = Math.min(1.25, redlineBonus);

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

export function getPrestigePassiveMultiplier(totalEarnedRoot: number): Decimal {
  return D(1 + Math.max(0, totalEarnedRoot) * 0.08);
}

export function countUnlockedAchievements(state: GameState): number {
  let count = 0;
  for (const a of ACHIEVEMENTS) {
    if (state.achievements[a.id]) count += 1;
  }
  return count;
}

export function getAchievementMultiplier(state: GameState): Decimal {
  const count = countUnlockedAchievements(state);
  const base = state.kernelNodes.k_quantum ? 1.08 : 1.04;
  return D(base).pow(count);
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

  const maxBankSec = state.kernelNodes.k_offline ? 8 * 3600 : 4 * 3600;
  return { ratePerHourSec, maxBankSec };
}

export function isTargetUnlocked(state: GameState, targetIndex: number): boolean {
  if (targetIndex <= 0) return true;
  if (targetIndex >= TARGETS.length) return false;
  return state.targets[TARGETS[targetIndex - 1].id].breachCount >= 1;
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

export function getTargetReward(
  state: GameState,
  targetId: TargetId,
  breachCount: number,
): number {
  const def = TARGET_MAP[targetId];
  const raw = Math.round(def.baseReward * Math.pow(TARGET_REWARD_GROWTH, Math.max(0, breachCount)));
  return raw * getShardMultiplier(state);
}

export function computeProduction(state: GameState): ProductionSnapshot {
  let allBpsUpgrades = D(1);
  let clickUpgrades = D(1);
  const genUpgradeMults: Partial<Record<GeneratorId, Decimal>> = {};

  for (const u of UPGRADES) {
    if (!state.upgrades[u.id]) continue;
    if (u.effect.kind === 'all_bps') {
      allBpsUpgrades = allBpsUpgrades.mul(u.effect.mult);
    } else if (u.effect.kind === 'click') {
      clickUpgrades = clickUpgrades.mul(u.effect.mult);
    } else if (u.effect.kind === 'generator') {
      const prev = genUpgradeMults[u.effect.target] ?? D(1);
      genUpgradeMults[u.effect.target] = prev.mul(u.effect.mult);
    }
  }

  const prestigeMult = getPrestigePassiveMultiplier(state.totalEarnedRoot);
  const achMult = getAchievementMultiplier(state);
  const bootMult = state.kernelNodes.k_boot ? 1.5 : 1;
  const singulMult = state.kernelNodes.k_singul ? 5 : 1;
  const breachSurgeMult = state.breachSurgeSec > 0 ? 2 : 1;
  const signalMult = state.signalOverclockSec > 0 ? 2.5 : 1;

  // Shared global multiplier (applies to BPS and click)
  const sharedGlobalMult = prestigeMult
    .mul(achMult)
    .mul(bootMult)
    .mul(singulMult)
    .mul(breachSurgeMult)
    .mul(signalMult);

  const heatParams = getHeatParams(state);
  const redlineMult = heatParams.redlineMult;
  const factionPassiveMult = hasFaction(state, 'ghost_net') ? 1.4 : 1;
  const factionClickMult = hasFaction(state, 'red_line') ? 2 : 1;
  const throttleMult = state.isThrottled ? 0.5 : 1;

  const baseGlobalBpsMult = allBpsUpgrades
    .mul(sharedGlobalMult)
    .mul(factionPassiveMult);

  const effectiveGlobalBpsMult = baseGlobalBpsMult
    .mul(redlineMult)
    .mul(throttleMult);

  const perGenerator = {} as Record<GeneratorId, Decimal>;
  const shares = {} as Record<GeneratorId, number>;
  let baseBps = Decimal.dZero;
  let totalBps = Decimal.dZero;

  for (let i = 0; i < GENERATORS.length; i += 1) {
    const def = GENERATORS[i];
    const gState = state.generators[def.id];
    const totalCount = gState.boughtCount + gState.freeCount;
    if (totalCount <= 0) {
      perGenerator[def.id] = Decimal.dZero;
      shares[def.id] = 0;
      continue;
    }

    const milestoneMult = getMilestoneMultiplier(totalCount);
    const derivMult = getDerivativeSynergyMultiplier(state, i);
    const upgMult = genUpgradeMults[def.id] ?? Decimal.dOne;

    const unitBase = D(def.baseProd)
      .mul(totalCount)
      .mul(milestoneMult)
      .mul(derivMult)
      .mul(upgMult);

    const genBase = unitBase.mul(baseGlobalBpsMult);
    const genEffective = unitBase.mul(effectiveGlobalBpsMult);

    perGenerator[def.id] = genEffective;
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

  // clickPower = (1 * clickUpgradesMult * factionClickMult * globalMult) + (0.025 * currentPassiveBps)
  const flatClick = clickUpgrades.mul(factionClickMult).mul(sharedGlobalMult);
  const clickPower = flatClick.add(totalBps.mul(0.025));

  return {
    totalBps,
    baseBps,
    perGenerator,
    shares,
    clickPower,
    redlineActive: heatParams.isInRedline,
    redlineMult,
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

export function computeBuyQuantity(
  state: GameState,
  genId: GeneratorId,
  buyMode: BuyMode,
): { count: number; cost: Decimal; affordable: boolean } {
  const def = GENERATOR_MAP[genId];
  const index = def.tier - 1;
  const gState = state.generators[genId];
  const discount = getGeneratorCostDiscount(state, index);

  if (buyMode === 'MAX') {
    const affordableCount = maxBuy(
      def.baseCost,
      def.growth,
      gState.boughtCount,
      state.bytes,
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
  return { count, cost, affordable: state.bytes.gte(cost) };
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

  while (remaining.gt(0) && safety < 50) {
    safety += 1;
    const tId = state.activeTargetId;
    const tIndex = TARGETS.findIndex((t) => t.id === tId);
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
  for (const tier of CRON_TIERS) {
    if (!isCronUnlocked(state, tier) || !state.cronEnabled[tier]) continue;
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
    activeSignal: state.activeSignal ? { ...state.activeSignal } : null,
    stats: { ...state.stats },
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
    const earned = prod.totalBps.mul(dt);
    if (earned.gt(0)) {
      nextState.bytes = nextState.bytes.add(earned);
      nextState.runBytes = nextState.runBytes.add(earned);
      nextState.lifetimeBytes = nextState.lifetimeBytes.add(earned);
      bytesGained = bytesGained.add(earned);

      const dmgRes = applyTargetDamage(nextState, earned);
      shardsGained += dmgRes.shardsGained;
      targetsBreached += dmgRes.breachedCount;
    }

    // Self-replicating botnet (T4 spawns free T1 every 10s)
    if (nextState.kernelNodes.k_swarm) {
      const botnetCount =
        nextState.generators.botnet.boughtCount + nextState.generators.botnet.freeCount;
      if (botnetCount > 0) {
        nextState.botnetTimer += dt;
        if (nextState.botnetTimer >= BOTNET_INTERVAL_SEC) {
          const cycles = Math.floor(nextState.botnetTimer / BOTNET_INTERVAL_SEC);
          nextState.botnetTimer -= cycles * BOTNET_INTERVAL_SEC;
          nextState.generators.macro.freeCount += botnetCount * cycles;
        }
      }
    }

    // Cron auto-buyers
    cronPurchases += runCronAutoBuyers(nextState, dt);

    // Act/research unlocks
    updateProgressionUnlocks(nextState);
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
