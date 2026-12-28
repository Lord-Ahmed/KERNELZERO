import { describe, expect, it } from 'vitest';
import { D } from '../decimal';
import { createInitialState } from '../defaults';
import { exportSaveBase64, importSaveBase64 } from '../save';
import { useGameStore } from '../../store/gameStore';

describe('engine/save & Immutable Cron persistence', () => {
  it('roundtrips huge Decimal values (> 1e350) through Base64 cleanly', () => {
    const state = createInitialState(1700000000000);
    state.bytes = D('1.23456789e420');
    state.runBytes = D('9.87e380');
    state.lifetimeBytes = D('5.55e500');
    state.targets.home_router.currentDamage = D('4.2e360');
    state.shards = 420;
    state.totalEarnedRoot = 123;
    state.rootTokens = 45;
    state.generators.macro.boughtCount = 33;
    state.generators.macro.freeCount = 17;
    state.kernelNodes.k_persist = true;
    state.permanentCrons.cron_1 = true;

    const encoded = exportSaveBase64(state);
    const result = importSaveBase64(encoded);

    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.state.bytes.eq(D('1.23456789e420'))).toBe(true);
    expect(result.state.runBytes.eq(D('9.87e380'))).toBe(true);
    expect(result.state.lifetimeBytes.eq(D('5.55e500'))).toBe(true);
    expect(result.state.targets.home_router.currentDamage.eq(D('4.2e360'))).toBe(true);
    expect(result.state.shards).toBe(420);
    expect(result.state.totalEarnedRoot).toBe(123);
    expect(result.state.generators.macro.boughtCount).toBe(33);
    expect(result.state.generators.macro.freeCount).toBe(17);
    expect(result.state.kernelNodes.k_persist).toBe(true);
    expect(result.state.permanentCrons.cron_1).toBe(true);
  });

  it('handles corrupted Base64 and tampered payloads safely without throwing', () => {
    expect(importSaveBase64('').ok).toBe(false);
    expect(importSaveBase64('!!!not-valid-base64!!!').ok).toBe(false);
    expect(importSaveBase64(btoa('{"broken": true}')).ok).toBe(false);

    // Tamper with checksum
    const valid = exportSaveBase64(createInitialState());
    const decoded = JSON.parse(atob(valid)) as { v: number; d: Record<string, unknown>; c: string };
    decoded.d.shards = 999999;
    const tampered = btoa(JSON.stringify(decoded));
    const res = importSaveBase64(tampered);
    expect(res.ok).toBe(false);
  });

  it('preserves unlocked Cron Auto-Buyers on WIPE & REBOOT when Immutable Cron (k_persist) is owned', () => {
    useGameStore.getState().hardReset();

    useGameStore.setState({
      lifetimeBytes: D(5e8),
      totalEarnedRoot: 0,
      rootTokens: 5,
      shards: 100,
      kernelNodes: {
        ...useGameStore.getState().kernelNodes,
        k_persist: true,
      },
      shardItems: {
        ...useGameStore.getState().shardItems,
        cron_1: true,
        cron_2: true,
        proxy_1: true,
      },
    });

    const wiped = useGameStore.getState().wipeAndReboot();
    expect(wiped).toBe(true);

    const after = useGameStore.getState();
    expect(after.shardItems.cron_1).toBe(true);
    expect(after.shardItems.cron_2).toBe(true);
    expect(after.permanentCrons.cron_1).toBe(true);
    expect(after.permanentCrons.cron_2).toBe(true);
    // Non-cron shard item resets
    expect(after.shardItems.proxy_1).toBe(false);
    // All 4 acts remain open after first prestige
    expect(after.unlockedAct).toBe(4);
  });

  it('resets Cron Auto-Buyers on WIPE & REBOOT when Immutable Cron is NOT owned', () => {
    useGameStore.getState().hardReset();

    useGameStore.setState({
      lifetimeBytes: D(5e8),
      totalEarnedRoot: 0,
      rootTokens: 0,
      shardItems: {
        ...useGameStore.getState().shardItems,
        cron_1: true,
      },
    });

    const wiped = useGameStore.getState().wipeAndReboot();
    expect(wiped).toBe(true);

    const after = useGameStore.getState();
    expect(after.shardItems.cron_1).toBe(false);
    expect(after.permanentCrons.cron_1).toBe(false);
  });
});
