import { describe, expect, it } from 'vitest';
import { D, bulkCost, maxBuy, singleCost } from '../decimal';
import { GENERATORS } from '../data/generators';
import { createInitialState } from '../defaults';
import {
  MAX_OFFLINE_SEC,
  MAX_OFFLINE_STEPS,
  computeGeneratorCost,
  computeTotalRoot,
  computeTotalRootRaw,
  getMilestoneMultiplier,
  simulateOfflineProgress,
} from '../math';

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
  });
});
