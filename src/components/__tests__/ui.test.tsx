import { Profiler } from 'react';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { D } from '../../engine/decimal';
import { UPGRADES } from '../../engine/data/upgrades';
import { useGameStore } from '../../store/gameStore';
import { TopHud } from '../TopHud';
import { AchievementsModal } from '../AchievementsModal';
import { TelemetryModal } from '../TelemetryModal';
import { ManualModal } from '../ManualModal';
import { UpgradesTab } from '../UpgradesTab';

import topHudSource from '../TopHud.tsx?raw';
import actionDockSource from '../ActionDock.tsx?raw';
import generatorsTabSource from '../GeneratorsTab.tsx?raw';
import networkTabSource from '../NetworkTab.tsx?raw';
import achievementsModalSource from '../AchievementsModal.tsx?raw';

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
});
