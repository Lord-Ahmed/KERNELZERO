import { describe, expect, it } from 'vitest';
import { D } from '../decimal';
import { createInitialState } from '../defaults';
import { UPGRADES } from '../data/upgrades';
import { ACHIEVEMENTS } from '../data/achievements';
import { computeProduction, simulateOfflineProgress } from '../math';
import { SAVE_VERSION, deserializeState, exportSaveBase64, importSaveBase64, migrateSave, serializeState } from '../save';
import { useGameStore } from '../../store/gameStore';

function fnv1aChecksum(payload: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < payload.length; i += 1) {
    hash ^= payload.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

function encodeUtf8Base64(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

describe('engine/save & Immutable Cron persistence', () => {
  it('roundtrips huge Decimal values (> 1e350) including stats.maxBps through Base64 cleanly', () => {
    const state = createInitialState(1700000000000);
    state.bytes = D('1.23456789e420');
    state.runBytes = D('9.87e380');
    state.lifetimeBytes = D('5.55e500');
    state.stats.maxBps = D('7.77e395');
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
    expect(result.state.stats.maxBps.eq(D('7.77e395'))).toBe(true);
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

  it('imports a real v1 Base64 payload cleanly, defaults maxBps to 0, and never mutates migrateSave input', () => {
    const baseState = createInitialState(1700000000000);
    baseState.bytes = D(12345);
    baseState.shards = 42;
    baseState.stats.totalClicks = 77;
    const v2Serialized = serializeState(baseState);

    // Construct an authentic v1 payload without stats.maxBps
    const v1Stats: Record<string, unknown> = {
      totalClicks: v2Serialized.stats.totalClicks,
      totalBreaches: v2Serialized.stats.totalBreaches,
      perfectBreaches: v2Serialized.stats.perfectBreaches,
      ghostEvasions: v2Serialized.stats.ghostEvasions,
      redlineReached: v2Serialized.stats.redlineReached,
      signalsClaimed: v2Serialized.stats.signalsClaimed,
      startedAt: v2Serialized.stats.startedAt,
      totalPlaySec: v2Serialized.stats.totalPlaySec,
    };
    const v1Data: Record<string, unknown> = {
      ...v2Serialized,
      version: 1,
      stats: v1Stats,
    };

    const envelope = {
      v: 1,
      d: v1Data,
      c: fnv1aChecksum(JSON.stringify(v1Data)),
    };
    const v1Base64 = encodeUtf8Base64(JSON.stringify(envelope));

    const imported = importSaveBase64(v1Base64);
    expect(imported.ok).toBe(true);
    if (!imported.ok) return;

    expect(imported.state.bytes.eq(D(12345))).toBe(true);
    expect(imported.state.shards).toBe(42);
    expect(imported.state.stats.totalClicks).toBe(77);
    expect(imported.state.stats.maxBps.eq(D(0))).toBe(true);

    // Verify migrateSave does not mutate input or input.stats
    const rawCopy = JSON.parse(JSON.stringify(v1Data)) as {
      version: number;
      stats: Record<string, unknown>;
    };
    const migrated = migrateSave(rawCopy);
    expect(migrated).not.toBeNull();
    expect(migrated?.version).toBe(4);
    expect((migrated?.stats as Record<string, unknown>).maxBps).toBe('0');
    expect((migrated?.stats as Record<string, unknown>).totalCrits).toBe(0);
    expect((migrated?.stats as Record<string, unknown>).contractsCompleted).toBe(0);
    expect(rawCopy.version).toBe(1);
    expect('maxBps' in rawCopy.stats).toBe(false);
    expect('totalCrits' in rawCopy.stats).toBe(false);
    expect(imported.state.contracts).toHaveLength(3);
  });

  it('roundtrips SAVE_VERSION = 3 combo, streak, crit stats, and huge Decimal contracts (> 1e350)', () => {
    const state = createInitialState(1700000000000);
    state.comboCount = 7;
    state.comboTimerSec = 1.6;
    state.breachStreak = 4;
    state.stats.totalCrits = 33;
    state.stats.contractsCompleted = 19;
    state.contracts = [
      {
        id: 11,
        kind: 'earn_bytes',
        category: 'RECON',
        title: 'Bandwidth Exfiltration',
        description: 'Huge target',
        targetValue: 100,
        progress: 50,
        targetBytes: D('2.0e420'),
        progressBytes: D('1.0e420'),
        rewardBytes: D('9.5e380'),
        rewardShards: 24,
        rewardFluxSec: 180,
        rerollCooldownSec: 12.5,
        completed: false,
      },
      {
        id: 12,
        kind: 'crit_hits',
        category: 'OVERCLOCK',
        title: 'Zero-Day Precision',
        description: 'Crit hits',
        targetValue: 5,
        progress: 5,
        rewardBytes: D('5.0e390'),
        rewardShards: 14,
        rewardFluxSec: 150,
        rerollCooldownSec: 0,
        completed: true,
      },
    ];
    state.nextContractId = 13;

    const encoded = exportSaveBase64(state);
    const res = importSaveBase64(encoded);
    expect(res.ok).toBe(true);
    if (!res.ok) return;

    expect(res.state.comboCount).toBe(7);
    expect(res.state.comboTimerSec).toBeCloseTo(1.6, 6);
    expect(res.state.breachStreak).toBe(4);
    expect(res.state.stats.totalCrits).toBe(33);
    expect(res.state.stats.contractsCompleted).toBe(19);
    expect(res.state.nextContractId).toBe(13);
    expect(res.state.contracts).toHaveLength(2);
    expect(res.state.contracts[0].targetBytes?.eq(D('2.0e420'))).toBe(true);
    expect(res.state.contracts[0].progressBytes?.eq(D('1.0e420'))).toBe(true);
    expect(res.state.contracts[0].rewardBytes.eq(D('9.5e380'))).toBe(true);
    expect(res.state.contracts[0].progress).toBeCloseTo(50, 3);
    expect(res.state.contracts[0].completed).toBe(false);
    expect(res.state.contracts[0].rerollCooldownSec).toBeCloseTo(12.5, 6);
    expect(res.state.contracts[1].completed).toBe(true);
  });

  it('imports a real v2 Base64 payload cleanly into v3 with 3 generated contracts without mutating input', () => {
    const baseState = createInitialState(1700000000000);
    baseState.bytes = D('1.5e20');
    baseState.unlockedAct = 3;
    baseState.stats.maxBps = D('2.5e12');
    const v3Serialized = serializeState(baseState);

    const v2Stats: Record<string, unknown> = {
      totalClicks: v3Serialized.stats.totalClicks,
      totalBreaches: v3Serialized.stats.totalBreaches,
      perfectBreaches: v3Serialized.stats.perfectBreaches,
      ghostEvasions: v3Serialized.stats.ghostEvasions,
      redlineReached: v3Serialized.stats.redlineReached,
      signalsClaimed: v3Serialized.stats.signalsClaimed,
      startedAt: v3Serialized.stats.startedAt,
      totalPlaySec: v3Serialized.stats.totalPlaySec,
      maxBps: v3Serialized.stats.maxBps,
    };
    const v2Data: Record<string, unknown> = {
      ...v3Serialized,
      version: 2,
      stats: v2Stats,
    };
    delete v2Data.comboCount;
    delete v2Data.comboTimerSec;
    delete v2Data.breachStreak;
    delete v2Data.contracts;
    delete v2Data.nextContractId;

    const envelope = {
      v: 2,
      d: v2Data,
      c: fnv1aChecksum(JSON.stringify(v2Data)),
    };
    const v2Base64 = encodeUtf8Base64(JSON.stringify(envelope));
    const imported = importSaveBase64(v2Base64);
    expect(imported.ok).toBe(true);
    if (!imported.ok) return;

    expect(imported.state.unlockedAct).toBe(3);
    expect(imported.state.stats.maxBps.eq(D('2.5e12'))).toBe(true);
    expect(imported.state.comboCount).toBe(0);
    expect(imported.state.breachStreak).toBe(0);
    expect(imported.state.stats.totalCrits).toBe(0);
    expect(imported.state.stats.contractsCompleted).toBe(0);
    expect(imported.state.contracts).toHaveLength(3);
    expect(imported.state.nextContractId).toBeGreaterThanOrEqual(4);

    // Non-mutating migrateSave check on v2 input
    const rawV2Copy = JSON.parse(JSON.stringify(v2Data)) as {
      version: number;
      stats: Record<string, unknown>;
    };
    const migrated = migrateSave(rawV2Copy);
    expect(migrated?.version).toBe(4);
    expect(rawV2Copy.version).toBe(2);
    expect('totalCrits' in rawV2Copy.stats).toBe(false);
  });

  it('roundtrips SAVE_VERSION = 4 hardware rig, 36000s fluxSeconds, 28 upgrades, and 32 achievements cleanly', () => {
    expect(SAVE_VERSION).toBe(4);
    const state = createInitialState(1700000000000);
    state.unlockedHardware.cpu_threadripper = true;
    state.unlockedHardware.nic_dual = true;
    state.unlockedHardware.cool_siphon = true;
    state.unlockedHardware.dec_chronos = true;
    state.equippedHardware = {
      cpu: 'cpu_threadripper',
      nic: 'nic_dual',
      cooling: 'cool_siphon',
      decryptor: 'dec_chronos',
    };
    state.fluxSeconds = 10 * 3600; // 36000s
    for (const u of UPGRADES) {
      state.upgrades[u.id] = true;
    }
    for (const a of ACHIEVEMENTS) {
      state.achievements[a.id] = true;
    }

    const encoded = exportSaveBase64(state);
    const res = importSaveBase64(encoded);
    expect(res.ok).toBe(true);
    if (!res.ok) return;

    expect(res.state.unlockedHardware.cpu_threadripper).toBe(true);
    expect(res.state.unlockedHardware.dec_chronos).toBe(true);
    expect(res.state.equippedHardware).toEqual(state.equippedHardware);
    expect(res.state.fluxSeconds).toBe(36000);
    expect(UPGRADES.every((u) => res.state.upgrades[u.id])).toBe(true);
    expect(ACHIEVEMENTS.every((a) => res.state.achievements[a.id])).toBe(true);
  });

  it('migrates real v3 Base64 payload to v4 without mutating input and sanitizes invalid/unowned equippedHardware', () => {
    const baseState = createInitialState(1700000000000);
    baseState.bytes = D(99999);
    const v4Serialized = serializeState(baseState);
    const v3Data: Record<string, unknown> = {
      ...v4Serialized,
      version: 3,
    };
    delete v3Data.unlockedHardware;
    delete v3Data.equippedHardware;

    const envelope = {
      v: 3,
      d: v3Data,
      c: fnv1aChecksum(JSON.stringify(v3Data)),
    };
    const v3Base64 = encodeUtf8Base64(JSON.stringify(envelope));
    const imported = importSaveBase64(v3Base64);
    expect(imported.ok).toBe(true);
    if (!imported.ok) return;

    expect(imported.state.bytes.eq(D(99999))).toBe(true);
    expect(imported.state.unlockedHardware.cpu_overclock).toBe(false);
    expect(imported.state.equippedHardware).toEqual({
      cpu: null,
      nic: null,
      cooling: null,
      decryptor: null,
    });

    const rawV3Copy = JSON.parse(JSON.stringify(v3Data)) as Record<string, unknown>;
    const migrated = migrateSave(rawV3Copy);
    expect(migrated?.version).toBe(4);
    expect(rawV3Copy.version).toBe(3);

    // Sanitize unowned / wrong-slot / unknown equippedHardware entries
    const tamperedRaw = {
      ...v4Serialized,
      version: 4,
      unlockedHardware: {
        ...v4Serialized.unlockedHardware,
        cpu_overclock: true,
        nic_dual: false,
      },
      equippedHardware: {
        cpu: 'nic_dual', // wrong slot
        nic: 'nic_dual', // unowned
        cooling: 'non_existent_mod', // invalid ID
        decryptor: 'cpu_overclock', // wrong slot
      },
    };
    const sanitized = deserializeState(tamperedRaw);
    expect(sanitized).not.toBeNull();
    expect(sanitized?.equippedHardware).toEqual({
      cpu: null,
      nic: null,
      cooling: null,
      decryptor: null,
    });
  });

  it('buyAllAffordableUpgrades buys cheapest-first, skips unaffordable, deducts exact cost, and is no-op when 0 affordable', () => {
    useGameStore.getState().hardReset();

    // 0 affordable -> returns 0 and makes no state/log changes
    const beforeLogsLen = useGameStore.getState().logs.length;
    const zeroBought = useGameStore.getState().buyAllAffordableUpgrades();
    expect(zeroBought).toBe(0);
    expect(useGameStore.getState().logs.length).toBe(beforeLogsLen);

    // Budget: 60 (u_bash) + 350 (u_keys) + 1100 (u_syn) = 1510, plus 100 leftover = 1610 (< 2500 u_keylog)
    useGameStore.setState({ bytes: D(1610) });
    const boughtCount = useGameStore.getState().buyAllAffordableUpgrades();
    expect(boughtCount).toBe(3);

    const after = useGameStore.getState();
    expect(after.upgrades.u_bash).toBe(true);
    expect(after.upgrades.u_keys).toBe(true);
    expect(after.upgrades.u_syn).toBe(true);
    expect(after.upgrades.u_keylog).toBe(false);
    expect(after.bytes.eq(D(100))).toBe(true);
    expect(after.logs[after.logs.length - 1].text).toContain('Batch compiled 3 exploits');

    // Buying 1 upgrade (u_keylog at 2500) logs single compile and deducts exact cost
    useGameStore.setState({ bytes: D(2500) });
    const singleBought = useGameStore.getState().buyAllAffordableUpgrades();
    expect(singleBought).toBe(1);
    const afterSingle = useGameStore.getState();
    expect(afterSingle.upgrades.u_keylog).toBe(true);
    expect(afterSingle.bytes.eq(D(0))).toBe(true);
  });

  it('tracks lifetime peak stats.maxBps across tick, injectPayload, flushLogs, purchases, offline sim, and wipeAndReboot', () => {
    useGameStore.getState().hardReset();

    // 1. Purchase generator updates maxBps
    useGameStore.setState({ bytes: D(1e6), unlockedAct: 2 });
    expect(useGameStore.getState().buyGenerator('macro')).toBe(true);
    const afterGenMax = useGameStore.getState().stats.maxBps;
    expect(afterGenMax.gt(0)).toBe(true);

    // 2. Purchase upgrade & batch upgrade update maxBps
    expect(useGameStore.getState().buyUpgrade('u_bash')).toBe(true);
    const afterUpgMax = useGameStore.getState().stats.maxBps;
    expect(afterUpgMax.gt(afterGenMax)).toBe(true);

    expect(useGameStore.getState().buyAllAffordableUpgrades()).toBeGreaterThan(0);
    const afterBatchMax = useGameStore.getState().stats.maxBps;
    expect(afterBatchMax.gt(afterUpgMax)).toBe(true);

    // 3. injectPayload entering Redline boosts BPS -> raises maxBps
    useGameStore.setState({ heat: 69, unlockedAct: 2 });
    const res = useGameStore.getState().injectPayload(0.99);
    expect(res.triggeredRedline).toBe(true);
    const afterRedlineMax = useGameStore.getState().stats.maxBps;
    expect(afterRedlineMax.gt(afterBatchMax)).toBe(true);

    // 4. Throttle drops current BPS, flushLogs clearing throttle restores BPS; maxBps keeps peak
    useGameStore.setState({ heat: 10, isThrottled: true, throttleRemainingSec: 15 });
    const flushRes = useGameStore.getState().flushLogs();
    expect(flushRes.ghostEvasion).toBe(true);
    expect(useGameStore.getState().stats.maxBps.gte(afterRedlineMax)).toBe(true);

    // 5. tick() with Breach Surge active raises maxBps
    useGameStore.setState({ breachSurgeSec: 30, heat: 80, isThrottled: false });
    useGameStore.getState().tick(0.1);
    const afterTickMax = useGameStore.getState().stats.maxBps;
    expect(afterTickMax.gt(afterRedlineMax)).toBe(true);

    // 6. selectFaction / buyShardItem / buyKernelNode / claimSignal / completeBreach
    useGameStore.setState({
      shards: 1000,
      rootTokens: 50,
      breachSurgeSec: 0,
      signalOverclockSec: 0,
      heat: 0,
      activeSignal: { id: 1, remainingSec: 10, totalSec: 18, rewardKind: 'overclock' },
    });
    expect(useGameStore.getState().selectFaction('ghost_net')).toBe(true);
    expect(useGameStore.getState().buyShardItem('proxy_2')).toBe(true);
    expect(useGameStore.getState().buyKernelNode('k_boot')).toBe(true);
    expect(useGameStore.getState().claimSignal()).not.toBeNull();
    useGameStore.getState().completeBreach(
      [
        {
          id: 2,
          label: 'D2_SURGE',
          sequence: ['1C', '55'],
          rewardKind: 'surge',
          rewardText: '30s ×2 BPS',
          shardReward: 0,
        },
      ],
      false,
    );
    const peakBeforeWipe = useGameStore.getState().stats.maxBps;
    expect(
      peakBeforeWipe.gte(computeProduction(useGameStore.getState()).totalBps),
    ).toBe(true);

    // 7. simulateOfflineProgress tracks higher maxBps when stronger state is simulated
    const offlineInput = createInitialState();
    offlineInput.generators.botnet.boughtCount = 20;
    const sim = simulateOfflineProgress(offlineInput, 60);
    expect(sim.nextState.stats.maxBps.gt(0)).toBe(true);

    // 8. wipeAndReboot preserves lifetime stats.maxBps and resets combo/streak + regenerates 3 post-wipe contracts
    useGameStore.setState({
      lifetimeBytes: D(5e8),
      totalEarnedRoot: 0,
      comboCount: 6,
      comboTimerSec: 1.5,
      breachStreak: 4,
    });
    const oldFirstId = useGameStore.getState().contracts[0]?.id;
    expect(useGameStore.getState().wipeAndReboot()).toBe(true);
    const afterWipe = useGameStore.getState();
    expect(afterWipe.stats.maxBps.eq(peakBeforeWipe)).toBe(true);
    expect(afterWipe.comboCount).toBe(0);
    expect(afterWipe.comboTimerSec).toBe(0);
    expect(afterWipe.breachStreak).toBe(0);
    expect(afterWipe.contracts).toHaveLength(3);
    expect(afterWipe.contracts[0].id).not.toBe(oldFirstId);
  });

  it('tick() uses lazy cloning and keeps unchanged generators/targets/achievements/logs/contracts references stable', () => {
    useGameStore.getState().hardReset();
    const before = useGameStore.getState();

    useGameStore.getState().tick(0.1);
    const after = useGameStore.getState();

    expect(after.stats.totalPlaySec).toBeCloseTo(before.stats.totalPlaySec + 0.1, 6);
    expect(after.generators).toBe(before.generators);
    expect(after.targets).toBe(before.targets);
    expect(after.achievements).toBe(before.achievements);
    expect(after.logs).toBe(before.logs);
    expect(after.cronTimers).toBe(before.cronTimers);
    expect(after.achievementToasts).toBe(before.achievementToasts);
    expect(after.contracts).toBe(before.contracts);
    expect(after.unlockedHardware).toBe(before.unlockedHardware);
    expect(after.equippedHardware).toBe(before.equippedHardware);
  });
});
