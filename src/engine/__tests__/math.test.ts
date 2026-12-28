import { describe, expect, it, vi } from 'vitest';
import { D, bulkCost, maxBuy, singleCost } from '../decimal';
import { GENERATORS } from '../data/generators';
import { UPGRADES } from '../data/upgrades';
import { ACHIEVEMENT_MAP } from '../data/achievements';
import { advanceContractProgress, generateContractSlot } from '../data/contracts';
import { createInitialState } from '../defaults';
import {
  COMBO_DURATION_SEC,
  MAX_OFFLINE_SEC,
  MAX_OFFLINE_STEPS,
  computeBuyQuantity,
  computeBuyQuantityForGen,
  computeGeneratorCost,
  computeProduction,
  computeProductionBreakdown,
  computeTargetDamageForHit,
  computeTotalRoot,
  computeTotalRootRaw,
  getBreachShardIceMultiplier,
  getComboMultiplier,
  getComboStepBonus,
  getCritChance,
  getCritMultiplier,
  getFluxParams,
  getHeatParams,
  getMasteryBpsMultiplier,
  getMilestoneMultiplier,
  getOverclockDurationIceMultiplier,
  getRedlineBonus,
  getTargetMasteryRank,
  getTargetReward,
  getTargetRewardForCount,
  getTotalMasteryStars,
  isRedlineActive,
  isTargetBreachUnlocked,
  isTargetUnlocked,
  simulateOfflineProgress,
} from '../math';
import { useGameStore } from '../../store/gameStore';

describe('engine/decimal & math', () => {
  it('bulkCost matches iterative manual sum for n = 1, 10, 25', () => {
    const gen = GENERATORS[0]; // macro: baseCost 15, growth 1.13
    for (const startBought of [0, 5, 27]) {
      for (const n of [1, 10, 25]) {
        const closedForm = bulkCost(gen.baseCost, gen.growth, startBought, n, 1);
        let manual = D(0);
        for (let i = 0; i < n; i += 1) {
          manual = manual.add(singleCost(gen.baseCost, gen.growth, startBought + i, 1));
        }
        const relError = closedForm.sub(manual).abs().div(manual).toNumber();
        expect(relError).toBeLessThan(1e-12);
      }
    }
  });

  it('maxBuy satisfies bulkCost(k, maxBuy) <= currency < bulkCost(k, maxBuy + 1)', () => {
    const gen = GENERATORS[2]; // sniffer: 2500, growth 1.15
    const testCases = [
      { bought: 0, currency: D(0) },
      { bought: 0, currency: D(2499.99) },
      { bought: 0, currency: D(2500) },
      { bought: 0, currency: D(1e6) },
      { bought: 12, currency: D(5e8) },
      { bought: 50, currency: D('1e25') },
      { bought: 100, currency: D('1e60') },
    ];

    for (const { bought, currency } of testCases) {
      const n = maxBuy(gen.baseCost, gen.growth, bought, currency, 1);
      const costN = bulkCost(gen.baseCost, gen.growth, bought, n, 1);
      const costNext = bulkCost(gen.baseCost, gen.growth, bought, n + 1, 1);

      expect(costN.lte(currency)).toBe(true);
      expect(costNext.gt(currency)).toBe(true);
    }
  });

  it('computes exact compounding milestone multipliers', () => {
    expect(getMilestoneMultiplier(0)).toBe(1);
    expect(getMilestoneMultiplier(9)).toBe(1);
    expect(getMilestoneMultiplier(10)).toBe(1.5);
    expect(getMilestoneMultiplier(24)).toBe(1.5);
    expect(getMilestoneMultiplier(25)).toBe(3.0);
    expect(getMilestoneMultiplier(50)).toBe(6.0);
    expect(getMilestoneMultiplier(100)).toBe(18.0);
    expect(getMilestoneMultiplier(150)).toBe(54.0);
    expect(getMilestoneMultiplier(200)).toBe(216.0);
  });

  it('keeps generator purchase cost independent from freeCount (Self-Replicating Botnet)', () => {
    const s1 = createInitialState();
    s1.generators.macro.boughtCount = 12;
    s1.generators.macro.freeCount = 0;

    const s2 = createInitialState();
    s2.generators.macro.boughtCount = 12;
    s2.generators.macro.freeCount = 500;

    const c1 = computeGeneratorCost(s1, 'macro', 1);
    const c2 = computeGeneratorCost(s2, 'macro', 1);
    const b1 = computeGeneratorCost(s1, 'macro', 10);
    const b2 = computeGeneratorCost(s2, 'macro', 10);

    expect(c1.eq(c2)).toBe(true);
    expect(b1.eq(b2)).toBe(true);
  });

  it('matches exact #ROOT formula checkpoints including softcap', () => {
    expect(computeTotalRoot(D(2.499e7))).toBe(0);
    expect(computeTotalRoot(D(2.5e7))).toBe(5);
    expect(computeTotalRoot(D(6.74e8))).toBe(18);
    expect(computeTotalRoot(D(1.0e13))).toBe(870);
    expect(computeTotalRoot(D(8.0e13))).toBe(2000);

    const rawAbove = computeTotalRootRaw(D(1.0e15));
    const cappedAbove = computeTotalRoot(D(1.0e15));
    expect(Math.floor(rawAbove.toNumber() + 1e-9)).toBe(5492);
    expect(cappedAbove).toBe(4056);
    expect(cappedAbove).toBeLessThan(rawAbove.toNumber());
  });

  it('clamps negative offline time to 0 and simulates 7 days within <= 1000 steps', () => {
    const s = createInitialState();
    s.generators.macro.boughtCount = 10;
    s.generators.scanner.boughtCount = 5;
    s.unlockedAct = 2;

    const neg = simulateOfflineProgress(s, -5000);
    expect(neg.report.awaySec).toBe(0);
    expect(neg.report.stepsExecuted).toBe(0);
    expect(neg.report.bytesGained.eq(0)).toBe(true);

    const week = simulateOfflineProgress(s, MAX_OFFLINE_SEC + 86400);
    expect(week.report.awaySec).toBe(MAX_OFFLINE_SEC);
    expect(week.report.stepsExecuted).toBeLessThanOrEqual(MAX_OFFLINE_STEPS);
    expect(week.report.stepsExecuted).toBeGreaterThan(0);
    expect(week.report.bytesGained.gt(0)).toBe(true);
    expect(week.report.fluxGainedSec).toBeGreaterThan(0);
    expect(week.nextState.stats.maxBps.gt(0)).toBe(true);
  });

  it('computeProductionBreakdown matches computeProduction across empty, mid-game, redline, throttled, surge, signal, and faction states', () => {
    // 1. Empty initial state
    const empty = createInitialState();
    const emptySnap = computeProduction(empty);
    const emptyBrk = computeProductionBreakdown(empty);
    expect(emptyBrk.totalBps.eq(emptySnap.totalBps)).toBe(true);
    expect(emptyBrk.baseBps.eq(emptySnap.baseBps)).toBe(true);
    expect(emptyBrk.clickPower.eq(emptySnap.clickPower)).toBe(true);
    expect(emptyBrk.milestoneEffectiveMult).toBe(1);
    expect(emptyBrk.synergyEffectiveMult).toBe(1);
    expect(emptyBrk.genUpgradeEffectiveMult.eq(1)).toBe(true);

    // 2. Mid-game + upgrades + achievements + #ROOT + kernel
    const mid = createInitialState();
    mid.generators.macro.boughtCount = 25;
    mid.generators.macro.freeCount = 10;
    mid.generators.scanner.boughtCount = 15;
    mid.generators.sniffer.boughtCount = 12;
    mid.generators.botnet.boughtCount = 6;
    mid.upgrades.u_bash = true;
    mid.upgrades.u_keys = true;
    mid.upgrades.u_async = true;
    mid.upgrades.u_bof = true;
    mid.achievements.first_click = true;
    mid.achievements.first_macro = true;
    mid.achievements.gen_10 = true;
    mid.totalEarnedRoot = 40;
    mid.shardItems.deriv_link = true;
    mid.kernelNodes.k_boot = true;
    mid.kernelNodes.k_quantum = true;

    const midSnap = computeProduction(mid);
    const midBrk = computeProductionBreakdown(mid);
    expect(midBrk.totalBps.eq(midSnap.totalBps)).toBe(true);
    expect(midBrk.baseBps.eq(midSnap.baseBps)).toBe(true);
    expect(midBrk.clickPower.eq(midSnap.clickPower)).toBe(true);
    expect(midBrk.milestoneEffectiveMult).toBeGreaterThan(1);
    expect(midBrk.synergyEffectiveMult).toBeGreaterThan(1);
    expect(midBrk.genUpgradeEffectiveMult.gt(1)).toBe(true);

    // 3. Redline + Surge + Signal + Ghost Net faction
    const redlineState = createInitialState();
    redlineState.generators = { ...mid.generators };
    redlineState.upgrades = { ...mid.upgrades };
    redlineState.achievements = { ...mid.achievements };
    redlineState.shardItems = { ...mid.shardItems, proxy_2: true };
    redlineState.kernelNodes = { ...mid.kernelNodes, k_overclk: true, k_singul: true };
    redlineState.factions = ['ghost_net', 'red_line'];
    redlineState.heat = 80;
    redlineState.breachSurgeSec = 20;
    redlineState.signalOverclockSec = 15;

    const redSnap = computeProduction(redlineState);
    const redBrk = computeProductionBreakdown(redlineState);
    expect(isRedlineActive(redlineState)).toBe(true);
    expect(getRedlineBonus(redlineState)).toBe(1.25);
    expect(redBrk.redlineActive).toBe(true);
    expect(redBrk.redlineMult).toBe(2.25);
    expect(redBrk.breachSurgeActive).toBe(true);
    expect(redBrk.breachSurgeMult).toBe(2);
    expect(redBrk.signalOverclockActive).toBe(true);
    expect(redBrk.signalOverclockMult).toBe(2.5);
    expect(redBrk.factionPassiveMult).toBe(1.4);
    expect(redBrk.factionClickMult).toBe(2);
    expect(redBrk.totalBps.eq(redSnap.totalBps)).toBe(true);
    expect(redBrk.baseBps.eq(redSnap.baseBps)).toBe(true);
    expect(redBrk.clickPower.eq(redSnap.clickPower)).toBe(true);
    expect(redBrk.flatClickPower.add(redBrk.bpsClickSynergy).eq(redBrk.clickPower)).toBe(true);

    // 4. Throttled state disables redline and halves BPS
    const throttled = createInitialState();
    throttled.generators = { ...redlineState.generators };
    throttled.upgrades = { ...redlineState.upgrades };
    throttled.factions = ['red_line'];
    throttled.heat = 80;
    throttled.isThrottled = true;

    const thrSnap = computeProduction(throttled);
    const thrBrk = computeProductionBreakdown(throttled);
    expect(isRedlineActive(throttled)).toBe(false);
    expect(thrBrk.redlineActive).toBe(false);
    expect(thrBrk.redlineMult).toBe(1);
    expect(thrBrk.throttleActive).toBe(true);
    expect(thrBrk.throttleMult).toBe(0.5);
    expect(thrBrk.totalBps.eq(thrSnap.totalBps)).toBe(true);
    expect(thrBrk.baseBps.eq(thrSnap.baseBps)).toBe(true);
    expect(thrBrk.clickPower.eq(thrSnap.clickPower)).toBe(true);
  });

  it('computes unitBps accurately for owned and unowned generators', () => {
    const state = createInitialState();
    state.generators.macro.boughtCount = 12;
    state.generators.macro.freeCount = 3; // total = 15
    state.generators.scanner.boughtCount = 0;
    state.generators.scanner.freeCount = 0; // total = 0
    state.upgrades.u_syn = true; // Scanner ×2
    state.upgrades.u_async = true; // All BPS ×1.35

    const snap = computeProduction(state);
    // Owned generator: unitBps === perGenerator / totalCount
    expect(snap.unitBps.macro.eq(snap.perGenerator.macro.div(15))).toBe(true);

    // Unowned generator: unitBps equals projected 1-unit BPS
    const projectedState = createInitialState();
    projectedState.generators.scanner.boughtCount = 1;
    projectedState.upgrades.u_syn = true;
    projectedState.upgrades.u_async = true;
    const projectedSnap = computeProduction(projectedState);
    expect(snap.unitBps.scanner.eq(projectedSnap.perGenerator.scanner)).toBe(true);
    expect(snap.perGenerator.scanner.eq(0)).toBe(true);
  });

  it('narrow slice helpers match full-state helpers', () => {
    const state = createInitialState();
    state.bytes = D(5000);
    state.generators.macro.boughtCount = 4;
    state.kernelNodes.k_discount = true;
    state.kernelNodes.k_exploit = true;
    state.factions = ['swarm_ai'];
    state.targets.home_router.breachCount = 1;

    expect(
      computeBuyQuantityForGen(
        state.bytes,
        state.generators,
        state.kernelNodes,
        state.factions,
        'macro',
        'MAX',
      ),
    ).toEqual(computeBuyQuantity(state, 'macro', 'MAX'));

    expect(isTargetBreachUnlocked(state.targets, 1)).toBe(isTargetUnlocked(state, 1));
    expect(isTargetBreachUnlocked(state.targets, 2)).toBe(isTargetUnlocked(state, 2));
    expect(getTargetRewardForCount('home_router', 1, true)).toBe(
      getTargetReward(state, 'home_router', 1),
    );
  });

  it('computes Keystroke Combo multipliers and Crit chance/multiplier accurately', () => {
    expect(getComboMultiplier(-3)).toBe(1.0);
    expect(getComboMultiplier(0)).toBe(1.0);
    expect(getComboMultiplier(5)).toBeCloseTo(1.5, 9);
    expect(getComboMultiplier(10)).toBeCloseTo(2.0, 9);
    expect(getComboMultiplier(99)).toBeCloseTo(2.0, 9);

    expect(getCritChance({ factions: [] })).toBeCloseTo(0.08, 9);
    expect(getCritChance({ factions: ['ghost_net'] })).toBeCloseTo(0.08, 9);
    expect(getCritChance({ factions: ['red_line'] })).toBeCloseTo(0.15, 9);

    expect(getCritMultiplier('home_router')).toBeCloseTo(3.3, 9);
    expect(getCritMultiplier('cafe_pos')).toBeCloseTo(3.0, 9);
    expect(getCritMultiplier('global_spine')).toBeCloseTo(3.0, 9);
  });

  it('applies Target ICE security modifiers across click, redline, shards, breach, and overclock', () => {
    // cafe_pos: +15% click dmg only
    expect(computeTargetDamageForHit('cafe_pos', D(100), true, false).toNumber()).toBeCloseTo(115, 9);
    expect(computeTargetDamageForHit('cafe_pos', D(100), false, false).eq(D(100))).toBe(true);

    // reg_bank: +25% redline dmg (both click and passive when in Redline)
    expect(computeTargetDamageForHit('reg_bank', D(100), false, true).eq(D(125))).toBe(true);
    expect(computeTargetDamageForHit('reg_bank', D(100), true, true).eq(D(125))).toBe(true);
    expect(computeTargetDamageForHit('reg_bank', D(100), true, false).eq(D(100))).toBe(true);

    // Target 0x Shard ICE bonuses: indie_saas (+20%), megacorp (+25%), global_spine (+35%)
    expect(getTargetRewardForCount('indie_saas', 0, false)).toBe(Math.round(12 * 1.2));
    expect(getTargetRewardForCount('megacorp', 0, false)).toBe(Math.round(150 * 1.25));
    expect(getTargetRewardForCount('global_spine', 0, false)).toBe(Math.round(900 * 1.35));
    expect(getTargetRewardForCount('global_spine', 0, true)).toBe(Math.round(900 * 1.35) * 2);

    // gov_db (+15% breach shards) & orbital_sat (+25% overclock duration)
    expect(getBreachShardIceMultiplier('gov_db')).toBeCloseTo(1.15, 9);
    expect(getBreachShardIceMultiplier('home_router')).toBe(1);
    expect(getOverclockDurationIceMultiplier('orbital_sat')).toBeCloseTo(1.25, 9);
    expect(getOverclockDurationIceMultiplier('home_router')).toBe(1);
  });

  it('injectPayload(0) triggers deterministic Crit (+0% Heat, totalCrits, combo) while injectPayload(0.99) accrues Heat', () => {
    useGameStore.getState().hardReset();
    useGameStore.setState({ unlockedAct: 2, heat: 10, activeTargetId: 'home_router' });

    const critRes = useGameStore.getState().injectPayload(0);
    expect(critRes.isCrit).toBe(true);
    expect(critRes.comboCount).toBe(1);
    const afterCrit = useGameStore.getState();
    expect(afterCrit.heat).toBe(10); // +0% Heat on crit
    expect(afterCrit.stats.totalCrits).toBe(1);
    expect(afterCrit.comboCount).toBe(1);
    expect(afterCrit.comboTimerSec).toBeCloseTo(COMBO_DURATION_SEC, 6);

    const normalRes = useGameStore.getState().injectPayload(0.99);
    expect(normalRes.isCrit).toBe(false);
    expect(normalRes.comboCount).toBe(2);
    const afterNormal = useGameStore.getState();
    expect(afterNormal.heat).toBeGreaterThan(10);
    expect(afterNormal.stats.totalCrits).toBe(1);
  });

  it('completeBreach updates Breach Streak (>=2 increment, 1 hold, 0/abort reset, cap 5) and applies +10%/stack + gov_db/orbital_sat ICE', () => {
    useGameStore.getState().hardReset();
    useGameStore.setState({ unlockedAct: 2, activeTargetId: 'home_router', breachStreak: 0 });

    const d1 = {
      id: 1,
      label: 'D1_EXFIL',
      sequence: ['1C'] as ('1C')[],
      rewardKind: 'shards' as const,
      rewardText: '+10 0x',
      shardReward: 10,
    };
    const d2 = {
      id: 2,
      label: 'D2_SURGE',
      sequence: ['55'] as ('55')[],
      rewardKind: 'surge' as const,
      rewardText: '30s ×2 BPS',
      shardReward: 0,
    };

    // 1 daemon solved -> hold streak at 0
    const r1 = useGameStore.getState().completeBreach([d1], false);
    expect(r1.streakAfter).toBe(0);
    expect(r1.shardsGained).toBe(10);

    // Solve >=2 daemons repeatedly up to cap 5
    for (let i = 1; i <= 6; i += 1) {
      const res = useGameStore.getState().completeBreach([d1, d2], false);
      expect(res.streakAfter).toBe(Math.min(5, i));
    }
    expect(useGameStore.getState().breachStreak).toBe(5);

    // At streak 5 (1.5×) on gov_db (1.15×): Math.round(10 * 1.5 * 1.15) = 17
    useGameStore.setState({ activeTargetId: 'gov_db' });
    const govRes = useGameStore.getState().completeBreach([d1], false);
    expect(govRes.streakAfter).toBe(5);
    expect(govRes.streakMult).toBeCloseTo(1.5, 9);
    expect(govRes.shardsGained).toBe(Math.round(10 * 1.5 * 1.15));

    // On orbital_sat: Surge duration scales by 1.25× (37.5s)
    useGameStore.setState({ activeTargetId: 'orbital_sat', breachSurgeSec: 0 });
    useGameStore.getState().completeBreach([d2], false);
    expect(useGameStore.getState().breachSurgeSec).toBeCloseTo(37.5, 6);

    // Abort resets streak to 0
    const abortRes = useGameStore.getState().completeBreach([], true);
    expect(abortRes.failed).toBe(true);
    expect(abortRes.streakAfter).toBe(0);
    expect(useGameStore.getState().breachStreak).toBe(0);
  });

  it('handles Tactical Contracts generation, huge Decimal earn_bytes progress, claimContract, and rerollContract 45s cooldown', () => {
    useGameStore.getState().hardReset();

    // Test huge Decimal (> 1e100) earn_bytes progress without JS number overflow
    const bigState = createInitialState();
    bigState.generators.aicore.boughtCount = 400;
    bigState.bytes = D('1e120');
    const earnSlot = {
      ...generateContractSlot(10, bigState),
      kind: 'earn_bytes' as const,
      targetValue: 100,
      progress: 0,
      targetBytes: D('1e150'),
      progressBytes: D(0),
      completed: false,
    };
    const halfProg = advanceContractProgress([earnSlot], [
      { kind: 'earn_bytes', bytes: D('5e149') },
    ]);
    expect(halfProg.changed).toBe(true);
    expect(halfProg.contracts[0].progress).toBeCloseTo(50, 3);
    expect(halfProg.contracts[0].completed).toBe(false);

    const overProg = advanceContractProgress(halfProg.contracts, [
      { kind: 'earn_bytes', bytes: D('1e320') },
    ]);
    expect(overProg.contracts[0].progress).toBe(100);
    expect(overProg.contracts[0].completed).toBe(true);

    // Store claimContract & rerollContract
    const initial = useGameStore.getState();
    expect(initial.contracts).toHaveLength(3);
    const firstSlot = initial.contracts[0];
    const secondSlot = initial.contracts[1];

    // Complete firstSlot manually and claim it
    const completedFirst = {
      ...firstSlot,
      progress: firstSlot.targetValue,
      ...(firstSlot.targetBytes ? { progressBytes: firstSlot.targetBytes } : {}),
      completed: true,
      rewardBytes: D(500),
      rewardShards: 12,
      rewardFluxSec: 120,
    };
    useGameStore.setState({
      unlockedAct: 2,
      contracts: [completedFirst, secondSlot, initial.contracts[2]],
      bytes: D(100),
      shards: 5,
      fluxSeconds: 0,
    });
    expect(useGameStore.getState().claimContract(completedFirst.id)).toBe(true);
    const afterClaim = useGameStore.getState();
    expect(afterClaim.bytes.eq(D(600))).toBe(true);
    expect(afterClaim.shards).toBe(17);
    expect(afterClaim.fluxSeconds).toBe(120);
    expect(afterClaim.stats.contractsCompleted).toBe(1);
    expect(afterClaim.contracts[0].id).not.toBe(completedFirst.id);

    // Reroll secondSlot -> sets 45s cooldown, avoids replaced kind, blocks repeat reroll until cooled down
    const oldKind = secondSlot.kind;
    expect(useGameStore.getState().rerollContract(secondSlot.id)).toBe(true);
    const afterReroll = useGameStore.getState();
    const rerolledSlot = afterReroll.contracts[1];
    expect(rerolledSlot.id).not.toBe(secondSlot.id);
    expect(rerolledSlot.kind).not.toBe(oldKind);
    expect(rerolledSlot.rerollCooldownSec).toBe(45);
    expect(useGameStore.getState().rerollContract(rerolledSlot.id)).toBe(false);

    // Cooling down via tick allows rerolling again
    useGameStore.getState().tick(10);
    expect(useGameStore.getState().contracts[1].rerollCooldownSec).toBeCloseTo(35, 5);
    for (let i = 0; i < 4; i += 1) {
      useGameStore.getState().tick(10);
    }
    expect(useGameStore.getState().contracts[1].rerollCooldownSec).toBe(0);
    expect(useGameStore.getState().rerollContract(rerolledSlot.id)).toBe(true);
  });

  it('verifies all 12 Cyberdeck Hardware modules mechanical effects', () => {
    // 1. cpu_overclock (+35% Click Power, +5% Crit Chance)
    const baseState = createInitialState();
    baseState.generators.macro.boughtCount = 10;
    const baseProd = computeProduction(baseState);
    expect(getCritChance(baseState)).toBeCloseTo(0.08, 9);

    const ocState = createInitialState();
    ocState.generators.macro.boughtCount = 10;
    ocState.equippedHardware.cpu = 'cpu_overclock';
    const ocProd = computeProduction(ocState);
    expect(ocProd.clickPower.div(baseProd.clickPower).toNumber()).toBeCloseTo(1.35, 6);
    expect(getCritChance(ocState)).toBeCloseTo(0.13, 9);

    // 2. cpu_threadripper (+45% Global BPS)
    const trState = createInitialState();
    trState.generators.macro.boughtCount = 10;
    trState.equippedHardware.cpu = 'cpu_threadripper';
    const trProd = computeProduction(trState);
    expect(trProd.totalBps.div(baseProd.totalBps).toNumber()).toBeCloseTo(1.45, 6);

    // 3. cpu_neural (+25% Contract Rewards & +0.5× Crit Multiplier)
    expect(getCritMultiplier('home_router', ocState.equippedHardware)).toBeCloseTo(3.3, 9);
    const neuralState = createInitialState();
    neuralState.unlockedAct = 2;
    neuralState.equippedHardware.cpu = 'cpu_neural';
    expect(getCritMultiplier('home_router', neuralState.equippedHardware)).toBeCloseTo(3.8, 9);
    const randSpy = vi.spyOn(Math, 'random').mockReturnValue(0.05); // deterministic inject_clicks
    const baseContractState = createInitialState();
    baseContractState.unlockedAct = 2;
    const baseContract = generateContractSlot(1, baseContractState);
    const neuralContract = generateContractSlot(2, neuralState);
    randSpy.mockRestore();
    expect(neuralContract.rewardBytes.div(baseContract.rewardBytes).toNumber()).toBeCloseTo(1.25, 6);
    expect(neuralContract.rewardShards).toBe(Math.round(baseContract.rewardShards * 1.25));
    expect(neuralContract.rewardFluxSec).toBe(Math.round(baseContract.rewardFluxSec * 1.25));

    // 4. nic_dual (+25% Firewall Damage to Targets)
    const nicDualEquip = { ...baseState.equippedHardware, nic: 'nic_dual' as const };
    expect(
      computeTargetDamageForHit('home_router', D(100), false, false, nicDualEquip).toNumber(),
    ).toBeCloseTo(125, 9);

    // 5. nic_ghost (-25% Heat gain per click)
    const baseHp = getHeatParams(baseState);
    const ghostState = createInitialState();
    ghostState.equippedHardware.nic = 'nic_ghost';
    const ghostHp = getHeatParams(ghostState);
    expect(ghostHp.heatGainPerClick).toBeCloseTo(baseHp.heatGainPerClick * 0.75, 9);

    // 6. nic_harvester (+35% Signal & Breach Surge duration)
    const harvEquip = { ...baseState.equippedHardware, nic: 'nic_harvester' as const };
    expect(getOverclockDurationIceMultiplier('home_router', harvEquip)).toBeCloseTo(1.35, 9);
    expect(getOverclockDurationIceMultiplier('orbital_sat', harvEquip)).toBeCloseTo(1.25 * 1.35, 9);

    // 7. cool_vapor (+4.0%/s passive Heat cooling)
    const vaporState = createInitialState();
    vaporState.equippedHardware.cooling = 'cool_vapor';
    expect(getHeatParams(vaporState).heatCoolPerSec).toBeCloseTo(baseHp.heatCoolPerSec + 4.0, 9);

    // 8. cool_redline (+20pp Redline bonus & Redline max +2%, cap 1.45)
    const redHwState = createInitialState();
    redHwState.equippedHardware.cooling = 'cool_redline';
    const redHwHp = getHeatParams(redHwState);
    expect(redHwHp.redlineBonus).toBeCloseTo(0.7, 9);
    expect(redHwHp.redlineMax).toBe(97);

    // Max cap with cool_redline: 0.5 + 0.15 + 0.35 + 0.25 + 0.20 = 1.45
    redHwState.shardItems.proxy_2 = true;
    redHwState.kernelNodes.k_overclk = true;
    redHwState.factions = ['red_line'];
    const cappedHwHp = getHeatParams(redHwState);
    expect(cappedHwHp.redlineBonus).toBeCloseTo(1.45, 9);
    expect(cappedHwHp.redlineMax).toBe(98);

    // 9. cool_siphon (+0.4% BPS per 1% current Heat even outside Redline)
    const siphonState = createInitialState();
    siphonState.generators.macro.boughtCount = 10;
    siphonState.equippedHardware.cooling = 'cool_siphon';
    siphonState.heat = 50; // outside Redline (70-95)
    const siphonProd = computeProduction(siphonState);
    expect(siphonProd.redlineActive).toBe(false);
    expect(siphonProd.totalBps.div(baseProd.totalBps).toNumber()).toBeCloseTo(1.2, 6);

    // 10. dec_matrix (+20% Breach Matrix 0x Shards)
    useGameStore.getState().hardReset();
    useGameStore.setState({
      unlockedAct: 2,
      activeTargetId: 'home_router',
      breachStreak: 0,
      unlockedHardware: { ...useGameStore.getState().unlockedHardware, dec_matrix: true },
      equippedHardware: { ...useGameStore.getState().equippedHardware, decryptor: 'dec_matrix' },
    });
    const d1 = {
      id: 1,
      label: 'DATAMINE_V1',
      sequence: ['1C'] as ('1C')[],
      rewardKind: 'shards' as const,
      rewardText: '+10 0x',
      shardReward: 10,
    };
    const decRes = useGameStore.getState().completeBreach([d1], false);
    expect(decRes.shardsGained).toBe(12); // Math.round(10 * 1.0 * 1.0 * 1.2)

    // 11. dec_rootkit (+25% Target 0x Shard yield)
    expect(getTargetRewardForCount('home_router', 0, false, false)).toBe(2);
    expect(getTargetRewardForCount('home_router', 0, false, true)).toBe(Math.round(2 * 1.25));
    expect(getTargetRewardForCount('indie_saas', 0, false, true)).toBe(Math.round(12 * 1.2 * 1.25));

    // 12. dec_chronos (+30% Offline Overclock Flux rate & +2h Flux bank cap)
    const baseFlux = getFluxParams(baseState);
    const chronosState = createInitialState();
    chronosState.equippedHardware.decryptor = 'dec_chronos';
    const chronosFlux = getFluxParams(chronosState);
    expect(chronosFlux.ratePerHourSec).toBeCloseTo(baseFlux.ratePerHourSec * 1.3, 6);
    expect(chronosFlux.maxBankSec).toBe(baseFlux.maxBankSec + 2 * 3600);
  });

  it('computes Target Mastery ranks, stars, +5%/star global BPS, and +10%/rank target shards', () => {
    expect(getTargetMasteryRank(0)).toBe(0);
    expect(getTargetMasteryRank(4)).toBe(0);
    expect(getTargetMasteryRank(5)).toBe(1);
    expect(getTargetMasteryRank(14)).toBe(1);
    expect(getTargetMasteryRank(15)).toBe(2);
    expect(getTargetMasteryRank(29)).toBe(2);
    expect(getTargetMasteryRank(30)).toBe(3);

    expect(getMasteryBpsMultiplier(0)).toBe(1);
    expect(getMasteryBpsMultiplier(6)).toBeCloseTo(1.3, 9);
    expect(getMasteryBpsMultiplier(24)).toBeCloseTo(2.2, 9);

    const state = createInitialState();
    state.generators.macro.boughtCount = 10;
    const baseProd = computeProduction(state);

    state.targets.home_router.breachCount = 5; // +1 star
    state.targets.cafe_pos.breachCount = 15; // +2 stars
    state.targets.indie_saas.breachCount = 30; // +3 stars => 6 stars total (+30% BPS)
    expect(getTotalMasteryStars(state.targets)).toBe(6);

    const masteredProd = computeProduction(state);
    expect(masteredProd.totalBps.div(baseProd.totalBps).toNumber()).toBeCloseTo(1.3, 6);

    // +10%/rank target shard bonus (rank 3 -> 1.3×)
    const noRankReward = getTargetRewardForCount('home_router', 0, false, false);
    const rank3Reward = getTargetRewardForCount('home_router', 30, false, false);
    expect(noRankReward).toBe(2);
    expect(rank3Reward).toBe(Math.round(2 * Math.pow(1.5, 30) * 1.3));
  });

  it('verifies u_keylog, u_combo_pipe, and computeProductionBreakdown parity with hardware & mastery', () => {
    expect(UPGRADES).toHaveLength(28);

    const state = createInitialState();
    state.generators.macro.boughtCount = 25;
    state.generators.scanner.boughtCount = 10;
    state.targets.home_router.breachCount = 15; // 2 stars
    state.upgrades.u_keylog = true;
    state.upgrades.u_combo_pipe = true;
    state.upgrades.u_hyperbus = true;
    state.equippedHardware.cpu = 'cpu_threadripper';
    state.equippedHardware.cooling = 'cool_siphon';
    state.heat = 40;
    state.comboCount = 10;

    expect(getCritChance(state)).toBeCloseTo(0.11, 9);
    expect(getComboStepBonus(state.upgrades)).toBeCloseTo(0.13, 9);
    expect(getComboMultiplier(10, state.upgrades)).toBeCloseTo(2.3, 9);

    const snap = computeProduction(state);
    const brk = computeProductionBreakdown(state);
    expect(brk.totalBps.eq(snap.totalBps)).toBe(true);
    expect(brk.baseBps.eq(snap.baseBps)).toBe(true);
    expect(brk.clickPower.eq(snap.clickPower)).toBe(true);
    expect(brk.hardwareBpsMult).toBe(1.45);
    expect(brk.hardwareClickMult).toBe(1);
    expect(brk.thermalSiphonMult).toBeCloseTo(1.16, 9);
    expect(brk.masteryStars).toBe(2);
    expect(brk.masteryBpsMult).toBeCloseTo(1.1, 9);
    expect(brk.comboStepBonus).toBeCloseTo(0.13, 9);
    expect(brk.comboMult).toBeCloseTo(2.3, 9);
    expect(brk.critChance).toBeCloseTo(0.11, 9);
  });

  it('buyHardware & equipHardware manage 0x deduction, auto-equip upgrade rule, and wipe persistence', () => {
    useGameStore.getState().hardReset();
    useGameStore.setState({ shards: 50, unlockedAct: 3 });

    // Buy cpu_overclock (10 0x) -> auto-equips into empty cpu slot
    expect(useGameStore.getState().buyHardware('cpu_overclock')).toBe(true);
    expect(useGameStore.getState().shards).toBe(40);
    expect(useGameStore.getState().unlockedHardware.cpu_overclock).toBe(true);
    expect(useGameStore.getState().equippedHardware.cpu).toBe('cpu_overclock');

    // Buy higher-cost cpu_threadripper (30 0x) -> auto-equips over cpu_overclock
    expect(useGameStore.getState().buyHardware('cpu_threadripper')).toBe(true);
    expect(useGameStore.getState().shards).toBe(10);
    expect(useGameStore.getState().equippedHardware.cpu).toBe('cpu_threadripper');

    // Swap back to cpu_overclock via equipHardware
    expect(useGameStore.getState().equipHardware('cpu_overclock')).toBe(true);
    expect(useGameStore.getState().equippedHardware.cpu).toBe('cpu_overclock');
    // Re-equipping same module returns false
    expect(useGameStore.getState().equipHardware('cpu_overclock')).toBe(false);
    // Equipping unowned module returns false
    expect(useGameStore.getState().equipHardware('cpu_neural')).toBe(false);

    // Buying cheaper module when higher-cost is equipped does NOT overwrite equipped
    useGameStore.setState({ shards: 100 });
    expect(useGameStore.getState().equipHardware('cpu_threadripper')).toBe(true);
    useGameStore.setState({
      unlockedHardware: { ...useGameStore.getState().unlockedHardware, cpu_overclock: false },
    });
    expect(useGameStore.getState().buyHardware('cpu_overclock')).toBe(true);
    expect(useGameStore.getState().equippedHardware.cpu).toBe('cpu_threadripper');

    // Preserved across wipeAndReboot, reset on hardReset
    useGameStore.setState({ lifetimeBytes: D(5e8), totalEarnedRoot: 0 });
    expect(useGameStore.getState().wipeAndReboot()).toBe(true);
    expect(useGameStore.getState().unlockedHardware.cpu_threadripper).toBe(true);
    expect(useGameStore.getState().equippedHardware.cpu).toBe('cpu_threadripper');

    useGameStore.getState().hardReset();
    expect(useGameStore.getState().unlockedHardware.cpu_threadripper).toBe(false);
    expect(useGameStore.getState().equippedHardware.cpu).toBeNull();
  });

  it('evaluates new Iteration 3 achievement predicates cleanly', () => {
    const s = createInitialState();
    s.stats.totalCrits = 100;
    s.stats.contractsCompleted = 25;
    s.breachStreak = 5;
    s.targets.home_router.breachCount = 30;
    s.targets.cafe_pos.breachCount = 30;
    s.targets.indie_saas.breachCount = 30;
    s.targets.reg_bank.breachCount = 30; // 12 stars
    s.unlockedHardware.cpu_overclock = true;
    s.equippedHardware = {
      cpu: 'cpu_overclock',
      nic: 'nic_dual',
      cooling: 'cool_vapor',
      decryptor: 'dec_matrix',
    };
    for (const u of UPGRADES) {
      s.upgrades[u.id] = true;
    }
    s.lifetimeBytes = D(1e15);
    s.totalEarnedRoot = 100;

    expect(ACHIEVEMENT_MAP.crit_10.check(s)).toBe(true);
    expect(ACHIEVEMENT_MAP.crit_100.check(s)).toBe(true);
    expect(ACHIEVEMENT_MAP.contracts_5.check(s)).toBe(true);
    expect(ACHIEVEMENT_MAP.contracts_25.check(s)).toBe(true);
    expect(ACHIEVEMENT_MAP.streak_5.check(s)).toBe(true);
    expect(ACHIEVEMENT_MAP.mastery_3.check(s)).toBe(true);
    expect(ACHIEVEMENT_MAP.mastery_12.check(s)).toBe(true);
    expect(ACHIEVEMENT_MAP.hardware_1.check(s)).toBe(true);
    expect(ACHIEVEMENT_MAP.hardware_4.check(s)).toBe(true);
    expect(ACHIEVEMENT_MAP.research_all.check(s)).toBe(true);
    expect(ACHIEVEMENT_MAP.bytes_1pb.check(s)).toBe(true);
    expect(ACHIEVEMENT_MAP.root_100.check(s)).toBe(true);
  });
});
