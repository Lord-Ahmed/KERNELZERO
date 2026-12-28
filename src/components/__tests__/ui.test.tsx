import { Profiler } from 'react';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { D } from '../../engine/decimal';
import { UPGRADES } from '../../engine/data/upgrades';
import { useGameStore } from '../../store/gameStore';
import { TopHud } from '../TopHud';
import { ActionDock } from '../ActionDock';
import { AchievementsModal } from '../AchievementsModal';
import { TelemetryModal } from '../TelemetryModal';
import { ManualModal } from '../ManualModal';
import { UpgradesTab } from '../UpgradesTab';
import { OpsTab } from '../OpsTab';
import { NetworkTab } from '../NetworkTab';

import topHudSource from '../TopHud.tsx?raw';
import actionDockSource from '../ActionDock.tsx?raw';
import generatorsTabSource from '../GeneratorsTab.tsx?raw';
import networkTabSource from '../NetworkTab.tsx?raw';
import achievementsModalSource from '../AchievementsModal.tsx?raw';
import opsTabSource from '../OpsTab.tsx?raw';
import appShellSource from '../AppShell.tsx?raw';

describe('UI components & Zustand selector hygiene', () => {
  beforeEach(() => {
    useGameStore.getState().hardReset();
  });

  afterEach(() => {
    cleanup();
  });

  describe('Selector hygiene', () => {
    it.each([
      ['TopHud', topHudSource],
      ['ActionDock', actionDockSource],
      ['GeneratorsTab', generatorsTabSource],
      ['NetworkTab', networkTabSource],
      ['AchievementsModal', achievementsModalSource],
      ['OpsTab', opsTabSource],
      ['AppShell', appShellSource],
    ])(
      '%s does not subscribe to the full store via (s) => s or state: s',
      (_name, source) => {
        expect(source).not.toMatch(/useGameStore\s*\(\s*\(?[a-zA-Z_$][\w$]*\)?\s*=>\s*[a-zA-Z_$][\w$]*\s*\)/);
        expect(source).not.toMatch(/\bstate\s*:\s*s\b/);
      },
    );

    it('AchievementsModal does not re-render on unrelated 10 Hz tick() updates when closed', () => {
      const onRender = vi.fn();

      render(
        <Profiler id="achievements-modal" onRender={onRender}>
          <AchievementsModal />
        </Profiler>,
      );

      expect(onRender).toHaveBeenCalledTimes(1);
      expect(useGameStore.getState().achievementsOpen).toBe(false);

      // Simulate 10 Hz game ticks with active generators and bytes changing
      act(() => {
        useGameStore.setState((prev) => ({
          generators: {
            ...prev.generators,
            macro: { ...prev.generators.macro, boughtCount: 5 },
          },
          bytes: D(100),
          heat: 42,
        }));
      });

      act(() => {
        for (let i = 0; i < 10; i += 1) {
          useGameStore.getState().tick(0.1);
        }
      });

      // Closed modal subscribes only to achievementsOpen & setAchievementsOpen — 0 re-renders on ticks
      expect(onRender).toHaveBeenCalledTimes(1);
      expect(screen.queryByText(/Badge Matrix Progress/i)).not.toBeInTheDocument();

      // Opening the modal mounts AchievementsContent
      act(() => {
        useGameStore.getState().setAchievementsOpen(true);
      });
      expect(onRender.mock.calls.length).toBeGreaterThanOrEqual(2);
      expect(screen.getByText(/Badge Matrix Progress/i)).toBeInTheDocument();
    });
  });

  describe('TelemetryModal', () => {
    it('opens via TopHud Rate button or setTelemetryOpen(true) and renders multiplicative breakdown and lifetime/run stats', () => {
      act(() => {
        useGameStore.setState((prev) => ({
          bytes: D(5000),
          runBytes: D(12345),
          lifetimeBytes: D(987654),
          unlockedAct: 3,
          totalEarnedRoot: 10,
          prestigeCount: 2,
          heat: 80,
          breachSurgeSec: 15,
          signalOverclockSec: 12,
          generators: {
            ...prev.generators,
            macro: { boughtCount: 10, freeCount: 0 },
          },
          upgrades: {
            ...prev.upgrades,
            u_bash: true,
            u_async: true,
          },
          achievements: {
            ...prev.achievements,
            first_click: true,
          },
          stats: {
            ...prev.stats,
            totalClicks: 42,
            totalBreaches: 5,
            perfectBreaches: 2,
            ghostEvasions: 1,
            signalsClaimed: 3,
            totalPlaySec: 125,
            maxBps: D(999),
          },
        }));
      });

      render(
        <>
          <TopHud />
          <TelemetryModal />
        </>,
      );

      expect(screen.queryByText('Effective Total BPS')).not.toBeInTheDocument();

      // Open via clicking the Rate button in TopHud
      fireEvent.click(screen.getByRole('button', { name: /Open System Telemetry/i }));
      expect(useGameStore.getState().telemetryOpen).toBe(true);

      // Verify summary tiles & multiplicative breakdown rows
      const expectedRows = [
        'Base Node Output',
        'Generator Milestones',
        'Derivative Synergy',
        'Node Research Upgrades',
        'Global Research Upgrades',
        'Achievements Bonus',
        'Active Factions',
        '#ROOT Passive Bonus',
        'Kernel Nodes (Boot / Singularity)',
        'Redline Overclock',
        'Breach Surge',
        'Zero-Day Signal',
        'Firewall Throttle',
        'Effective Total BPS',
        'Click Power',
      ];
      for (const label of expectedRows) {
        expect(screen.getByText(label)).toBeInTheDocument();
      }

      // Verify active buff statuses and run/lifetime stats including maxBps
      expect(screen.getByText('Peak BPS')).toBeInTheDocument();
      expect(screen.getByText('999 B/s')).toBeInTheDocument();
      expect(screen.getByText('Run Bytes')).toBeInTheDocument();
      expect(screen.getByText('Lifetime Bytes')).toBeInTheDocument();
      expect(screen.getByText('Total Injects')).toBeInTheDocument();
      expect(screen.getByText('42')).toBeInTheDocument();
      expect(screen.getByText('Total Breaches')).toBeInTheDocument();
      expect(screen.getByText('Perfect Breaches')).toBeInTheDocument();
      expect(screen.getByText('Ghost Evasions')).toBeInTheDocument();
      expect(screen.getByText('Signals Claimed')).toBeInTheDocument();
      expect(screen.getByText('Kernel Wipes')).toBeInTheDocument();

      // Close and reopen via store action setTelemetryOpen(true)
      act(() => {
        useGameStore.getState().setTelemetryOpen(false);
      });
      expect(screen.queryByText('Effective Total BPS')).not.toBeInTheDocument();

      act(() => {
        useGameStore.getState().setTelemetryOpen(true);
      });
      expect(screen.getByText('Effective Total BPS')).toBeInTheDocument();
    });
  });

  describe('ManualModal', () => {
    it('opens via ? button or setManualOpen(true) and switches across all 5 tactical manual tabs', () => {
      render(
        <>
          <TopHud />
          <ManualModal />
        </>,
      );

      expect(screen.queryByRole('tablist', { name: /Tactical manual sections/i })).not.toBeInTheDocument();

      // Open via ? button in TopHud
      const helpButtons = screen.getAllByRole('button', { name: /Open Tactical Manual/i });
      fireEvent.click(helpButtons[0]);
      expect(useGameStore.getState().manualOpen).toBe(true);

      const tabs = screen.getAllByRole('tab');
      expect(tabs).toHaveLength(5);

      // 1. ACTS tab (default)
      expect(screen.getByText('Acts & Progression Unlocks')).toBeInTheDocument();
      expect(screen.getByText(/Act I — Nodes & Research/i)).toBeInTheDocument();
      expect(screen.getByText(/Act IV — Kernel Tree & #ROOT/i)).toBeInTheDocument();

      // 2. REDLINE tab
      fireEvent.click(screen.getByRole('tab', { name: /REDLINE/i }));
      expect(screen.getByText(/Heat, Redline \(70–95%\) & Ghost Evasion/i)).toBeInTheDocument();
      expect(screen.getByText(/Redline Sweet-Spot \(70%–95%\)/i)).toBeInTheDocument();

      // 3. BREACH tab
      fireEvent.click(screen.getByRole('tab', { name: /BREACH/i }));
      expect(screen.getByText(/Breach Matrix Protocol \(ROW → COL\)/i)).toBeInTheDocument();
      expect(screen.getByText(/Alternating ROW → COL Crosshairs/i)).toBeInTheDocument();

      // 4. 0x / CRONS tab
      fireEvent.click(screen.getByRole('tab', { name: /0x \/ CRONS/i }));
      expect(screen.getByText(/0x Shards, Factions & Cron Auto-Buyers/i)).toBeInTheDocument();
      expect(screen.getByText(/2s Cron Auto-Buyers/i)).toBeInTheDocument();

      // 5. #ROOT tab
      fireEvent.click(screen.getByRole('tab', { name: /#ROOT/i }));
      expect(screen.getByText(/#ROOT Kernel Wipe & Overclock Flux/i)).toBeInTheDocument();
      expect(screen.getByText(/Immutable Cron Persistence/i)).toBeInTheDocument();
      expect(screen.getByText(/preserves all unlocked Cron Auto-Buyers permanently/i)).toBeInTheDocument();

      // Verify setManualOpen(false) / setManualOpen(true)
      act(() => {
        useGameStore.getState().setManualOpen(false);
      });
      expect(screen.queryByRole('tablist', { name: /Tactical manual sections/i })).not.toBeInTheDocument();

      act(() => {
        useGameStore.getState().setManualOpen(true);
      });
      expect(screen.getByRole('tablist', { name: /Tactical manual sections/i })).toBeInTheDocument();
    });
  });

  describe('UpgradesTab', () => {
    it('renders Hide Compiled & Compile All, buys all affordable upgrades in ascending cost order, and filters compiled upgrades', () => {
      // Costs: u_bash = 60, u_keys = 350, u_syn = 1100 (sum = 1510), next u_async = 6500
      act(() => {
        useGameStore.setState({ bytes: D(1610) });
      });

      render(<UpgradesTab />);

      const hideBtn = screen.getByRole('button', { name: /HIDE COMPILED/i });
      const compileAllBtn = screen.getByRole('button', { name: /COMPILE ALL/i });

      expect(hideBtn).toHaveAttribute('aria-pressed', 'false');
      expect(compileAllBtn).toBeEnabled();
      expect(compileAllBtn.textContent).toMatch(/COMPILE ALL \(3/);

      // Click Compile All -> buys 3 cheapest upgrades in one action, leaves 100 B
      fireEvent.click(compileAllBtn);

      const afterBuy = useGameStore.getState();
      expect(afterBuy.upgrades.u_bash).toBe(true);
      expect(afterBuy.upgrades.u_keys).toBe(true);
      expect(afterBuy.upgrades.u_syn).toBe(true);
      expect(afterBuy.upgrades.u_async).toBe(false);
      expect(afterBuy.bytes.eq(D(100))).toBe(true);

      // Compile All should now be disabled with count 0
      expect(screen.getByRole('button', { name: /COMPILE ALL \(0\)/i })).toBeDisabled();

      // Compiled upgrades still visible when Hide Compiled is off
      expect(screen.getByText('Bash Alias Loop')).toBeInTheDocument();
      expect(screen.getByText('Mechanical Keycaps')).toBeInTheDocument();
      expect(screen.getByText('SYN Stealth Scan')).toBeInTheDocument();
      expect(screen.getByText('Async Socket Pipeline')).toBeInTheDocument();

      // Toggle Hide Compiled ON -> compiled upgrades filtered out, uncompiled remain
      fireEvent.click(hideBtn);
      expect(hideBtn).toHaveAttribute('aria-pressed', 'true');
      expect(screen.queryByText('Bash Alias Loop')).not.toBeInTheDocument();
      expect(screen.queryByText('Mechanical Keycaps')).not.toBeInTheDocument();
      expect(screen.queryByText('SYN Stealth Scan')).not.toBeInTheDocument();
      expect(screen.getByText('Async Socket Pipeline')).toBeInTheDocument();

      // Compile all remaining upgrades -> shows empty-state card
      act(() => {
        const allOwned = Object.fromEntries(UPGRADES.map((u) => [u.id, true]));
        useGameStore.setState((prev) => ({
          upgrades: { ...prev.upgrades, ...allOwned },
        }));
      });

      expect(screen.getByText('ALL EXPLOITS COMPILED')).toBeInTheDocument();
      expect(screen.queryByText('Async Socket Pipeline')).not.toBeInTheDocument();
    });
  });

  describe('OpsTab', () => {
    it('renders 3 active contracts + COMPLETED count, advances progress on gameplay, claims completed contract, and enforces 45s reroll cooldown', () => {
      act(() => {
        useGameStore.setState({
          unlockedAct: 2,
          bytes: D(100),
          shards: 5,
          fluxSeconds: 0,
          nextContractId: 20,
          contracts: [
            {
              id: 10,
              kind: 'inject_clicks',
              category: 'RECON',
              title: 'Keystroke Flood',
              description: 'Execute 2 manual INJECT PAYLOAD hits.',
              targetValue: 2,
              progress: 0,
              rewardBytes: D(500),
              rewardShards: 4,
              rewardFluxSec: 90,
              rerollCooldownSec: 0,
              completed: false,
            },
            {
              id: 11,
              kind: 'buy_nodes',
              category: 'INTRUSION',
              title: 'Botnet Expansion',
              description: 'Deploy 6 hardware or daemon nodes.',
              targetValue: 6,
              progress: 1,
              rewardBytes: D(800),
              rewardShards: 3,
              rewardFluxSec: 120,
              rerollCooldownSec: 0,
              completed: false,
            },
            {
              id: 12,
              kind: 'crit_hits',
              category: 'OVERCLOCK',
              title: 'Zero-Day Precision',
              description: 'Land 3 Critical Exploits (+0% Heat).',
              targetValue: 3,
              progress: 0,
              rewardBytes: D(900),
              rewardShards: 5,
              rewardFluxSec: 150,
              rerollCooldownSec: 0,
              completed: false,
            },
          ],
        });
      });

      render(<OpsTab />);

      // Renders 3 active contracts + COMPLETED count
      expect(screen.getByText(/OPS \/\/ TACTICAL CONTRACTS/i)).toBeInTheDocument();
      expect(screen.getByText('Keystroke Flood')).toBeInTheDocument();
      expect(screen.getByText('Botnet Expansion')).toBeInTheDocument();
      expect(screen.getByText('Zero-Day Precision')).toBeInTheDocument();
      expect(screen.getByText('READY: 0/3')).toBeInTheDocument();
      expect(screen.getByText(/COMPLETED:/i).textContent).toMatch(/0/);

      // All 3 CLAIM REWARD buttons start disabled
      const claimButtonsInitial = screen.getAllByRole('button', { name: /CLAIM REWARD/i });
      expect(claimButtonsInitial).toHaveLength(3);
      for (const btn of claimButtonsInitial) {
        expect(btn).toBeDisabled();
      }

      // Advance contract progress via gameplay (injectPayload non-crit)
      act(() => {
        useGameStore.getState().injectPayload(0.99);
        useGameStore.getState().injectPayload(0.99);
      });

      expect(screen.getByText('2 / 2')).toBeInTheDocument();
      expect(screen.getByText('READY TO CLAIM')).toBeInTheDocument();
      expect(screen.getByText('READY: 1/3')).toBeInTheDocument();

      // Claim completed contract -> credits reward, increments stats.contractsCompleted, replaces slot
      const bytesBeforeClaim = useGameStore.getState().bytes;
      const shardsBeforeClaim = useGameStore.getState().shards;
      const fluxBeforeClaim = useGameStore.getState().fluxSeconds;

      const claimButtonsAfter = screen.getAllByRole('button', { name: /CLAIM REWARD/i });
      expect(claimButtonsAfter[0]).toBeEnabled();
      fireEvent.click(claimButtonsAfter[0]);

      const afterClaim = useGameStore.getState();
      expect(afterClaim.bytes.eq(bytesBeforeClaim.add(500))).toBe(true);
      expect(afterClaim.shards).toBe(shardsBeforeClaim + 4);
      expect(afterClaim.fluxSeconds).toBe(fluxBeforeClaim + 90);
      expect(afterClaim.stats.contractsCompleted).toBe(1);
      expect(afterClaim.contracts).toHaveLength(3);
      expect(afterClaim.contracts.some((c) => c.id === 10)).toBe(false);
      expect(screen.getByText(/COMPLETED:/i).textContent).toMatch(/1/);

      // Reroll an uncompleted contract (slot index 1 -> id 11) -> replaces slot & disables REROLL during 45s cooldown
      const rerollButtonsBefore = screen.getAllByRole('button', { name: /REROLL/i });
      expect(rerollButtonsBefore[1]).toBeEnabled();
      fireEvent.click(rerollButtonsBefore[1]);

      const afterReroll = useGameStore.getState();
      expect(afterReroll.contracts.some((c) => c.id === 11)).toBe(false);
      expect(afterReroll.contracts[1].rerollCooldownSec).toBe(45);

      const rerollButtonsAfter = screen.getAllByRole('button', { name: /REROLL/i });
      expect(rerollButtonsAfter[1]).toBeDisabled();
      expect(rerollButtonsAfter[1].textContent).toMatch(/REROLL \(45s\)/);
    });
  });

  describe('NetworkTab', () => {
    it('renders ICE modifier tags and descriptions on unlocked targets only', () => {
      act(() => {
        useGameStore.setState((prev) => ({
          unlockedAct: 2,
          targets: {
            ...prev.targets,
            home_router: { breachCount: 1, currentDamage: D(0) },
          },
        }));
      });

      render(<NetworkTab />);

      // Unlocked targets: home_router (WEAK_AUTH) and cafe_pos (OPEN_PORT)
      expect(screen.getByText('ICE: WEAK_AUTH')).toBeInTheDocument();
      expect(screen.getByText('+10% Crit Multiplier (3.3×)')).toBeInTheDocument();
      expect(screen.getByText('ICE: OPEN_PORT')).toBeInTheDocument();
      expect(screen.getByText('+15% Click Damage to Target')).toBeInTheDocument();

      // Locked target (indie_saas) should NOT display its ICE modifier yet
      expect(screen.queryByText('ICE: CACHE_LEAK')).not.toBeInTheDocument();
    });
  });

  describe('ActionDock', () => {
    it('renders COMBO multiplier badge when comboCount > 0 and STREAK badge on BREACH in Act II+ when breachStreak > 0', () => {
      act(() => {
        useGameStore.setState({
          unlockedAct: 2,
          comboCount: 0,
          comboTimerSec: 0,
          breachStreak: 0,
        });
      });

      render(<ActionDock />);

      expect(screen.queryByText(/COMBO ×/i)).not.toBeInTheDocument();
      expect(screen.queryByText(/STREAK \d+\/5/i)).not.toBeInTheDocument();

      act(() => {
        useGameStore.setState({
          comboCount: 4,
          comboTimerSec: 1.8,
          breachStreak: 3,
        });
      });

      expect(screen.getByText(/COMBO ×4 · 1\.4×/i)).toBeInTheDocument();
      expect(screen.getByText('STREAK 3/5')).toBeInTheDocument();
    });
  });
});
