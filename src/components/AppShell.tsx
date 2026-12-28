import { ClipboardCheck, FlaskConical, Globe, Server, Shield, Skull } from 'lucide-react';
import { useShallow } from 'zustand/react/shallow';
import { useGameStore } from '../store/gameStore';
import { FACTION_MAP } from '../engine/data/factions';
import { computeClaimableRoot } from '../engine/math';
import { TopHud } from './TopHud';
import { PacketCanvas } from './PacketCanvas';
import { TerminalPane } from './TerminalPane';
import { ActionDock } from './ActionDock';
import { BottomNav } from './BottomNav';
import { GeneratorsTab } from './GeneratorsTab';
import { UpgradesTab } from './UpgradesTab';
import { OpsTab } from './OpsTab';
import { NetworkTab } from './NetworkTab';
import { DarknetTab } from './DarknetTab';
import { KernelTab } from './KernelTab';
import { BreachModal } from './BreachModal';
import { AchievementsModal, AchievementToastStack } from './AchievementsModal';
import { SettingsModal } from './SettingsModal';
import { ReconnectModal } from './ReconnectModal';
import { TelemetryModal } from './TelemetryModal';
import { ManualModal } from './ManualModal';
import type { TabId } from '../engine/types';

function renderTabContent(tab: TabId) {
  switch (tab) {
    case 'nodes':
      return <GeneratorsTab />;
    case 'research':
      return <UpgradesTab />;
    case 'ops':
      return <OpsTab />;
    case 'network':
      return <NetworkTab />;
    case 'darknet':
      return <DarknetTab />;
    case 'kernel':
      return <KernelTab />;
  }
}

export function AppShell() {
  const {
    activeTab,
    setActiveTab,
    unlockedAct,
    researchUnlocked,
    factions,
    reducedMotion,
    claimableRoot,
    claimableContractsCount,
  } = useGameStore(
    useShallow((s) => ({
      activeTab: s.activeTab,
      setActiveTab: s.setActiveTab,
      unlockedAct: s.unlockedAct,
      researchUnlocked: s.researchUnlocked,
      factions: s.factions,
      reducedMotion: s.settings.reducedMotion,
      claimableRoot: computeClaimableRoot(s.lifetimeBytes, s.totalEarnedRoot),
      claimableContractsCount: s.contracts.filter((c) => c.completed).length,
    })),
  );

  // Desktop center column tabs (NETWORK sits in right rail on desktop >= 1024px)
  const desktopTabs: { id: TabId; label: string; icon: typeof Server; accent: string }[] = [
    { id: 'nodes', label: 'NODES', icon: Server, accent: 'border-accent-emerald text-accent-emerald' },
  ];
  if (researchUnlocked) {
    desktopTabs.push({
      id: 'research',
      label: 'RESEARCH',
      icon: FlaskConical,
      accent: 'border-accent-emerald text-accent-emerald',
    });
  }
  desktopTabs.push({
    id: 'ops',
    label: 'OPS',
    icon: ClipboardCheck,
    accent: 'border-accent-cyan text-accent-cyan',
  });
  if (unlockedAct >= 3) {
    desktopTabs.push({
      id: 'darknet',
      label: 'DARKNET',
      icon: Skull,
      accent: 'border-accent-cyan text-accent-cyan',
    });
  }
  if (unlockedAct >= 4) {
    desktopTabs.push({
      id: 'kernel',
      label: 'KERNEL',
      icon: Shield,
      accent: 'border-accent-violet text-accent-violet',
    });
  }

  // Fallback if desktop tab is currently 'network'
  const desktopActiveTab: TabId =
    activeTab === 'network' ? 'nodes' : activeTab;

  return (
    <div
      className="app-shell terminal-grid-bg overflow-x-hidden"
      data-reduced-motion={reducedMotion ? 'true' : undefined}
    >
      <TopHud />
      <PacketCanvas />

      {/* Main Content Area — fits inside 100dvh with no double scroll */}
      <main className="flex-1 min-h-0 min-w-0 w-full flex flex-col lg:grid lg:grid-cols-[minmax(300px,360px)_1fr_minmax(250px,310px)] lg:gap-3 lg:p-3 overflow-hidden">
        {/* Desktop LEFT COLUMN: Terminal + ActionDock */}
        <aside className="hidden lg:flex flex-col min-h-0 min-w-0 overflow-hidden">
          <TerminalPane />
          <ActionDock />
        </aside>

        {/* CENTER COLUMN (Desktop Tabs / Mobile Single Scrollable Area) */}
        <section className="flex-1 min-h-0 min-w-0 flex flex-col overflow-hidden lg:rounded-sm lg:border lg:border-border-hairline lg:bg-bg-card/65">
          {/* Desktop tab bar */}
          <div
            className="hidden lg:flex items-center gap-1 px-2 pt-2 border-b border-border-hairline bg-bg-card shrink-0"
            role="tablist"
            aria-label="Workspace modules"
          >
            {desktopTabs.map((t) => {
              const Icon = t.icon;
              const isSelected = desktopActiveTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setActiveTab(t.id)}
                  className={`relative min-h-[44px] px-3.5 rounded-t-xs border-b-2 font-mono text-[11px] font-bold tracking-wider flex items-center gap-1.5 transition-colors cursor-pointer ${
                    isSelected
                      ? `${t.accent} bg-bg-elevated/90`
                      : 'border-transparent text-text-muted hover:text-text-primary'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{t.label}</span>
                  {t.id === 'ops' && claimableContractsCount > 0 && (
                    <span
                      className="px-1.5 py-0.2 rounded-xs bg-accent-emerald text-bg-root font-mono tabular-nums text-[10px] font-bold leading-tight"
                      aria-label={`${claimableContractsCount} claimable contracts`}
                    >
                      {claimableContractsCount}
                    </span>
                  )}
                  {t.id === 'kernel' && claimableRoot >= 1 && (
                    <span
                      className="animate-pulse-dot w-2 h-2 rounded-full bg-accent-violet"
                      aria-hidden="true"
                    />
                  )}
                </button>
              );
            })}
          </div>

          {/* Mobile compact terminal strip above active tab */}
          <div className="lg:hidden px-2.5 pt-2 shrink-0 flex flex-col max-h-[164px] min-h-[116px] min-w-0">
            <TerminalPane />
          </div>

          {/* Only scrollable region in mobile; center scroll region in desktop */}
          <div className="scroller flex-1 min-h-0 min-w-0 overflow-y-auto overflow-x-hidden p-2.5 lg:p-3">
            <div className="lg:hidden">{renderTabContent(activeTab)}</div>
            <div className="hidden lg:block">{renderTabContent(desktopActiveTab)}</div>
          </div>
        </section>

        {/* Desktop RIGHT COLUMN: Active Network Targets & Faction Status */}
        <aside className="hidden lg:flex flex-col min-h-0 min-w-0 gap-3 overflow-hidden">
          {unlockedAct >= 2 ? (
            <div className="bracket-panel scroller flex-1 min-h-0 overflow-y-auto rounded-sm border border-border-hairline bg-bg-card/75 p-3">
              <NetworkTab />
            </div>
          ) : (
            <div className="bracket-panel rounded-sm border border-border-hairline bg-bg-card/75 p-4 flex flex-col gap-2">
              <div className="flex items-center gap-2 font-mono text-xs font-bold text-text-muted">
                <Globe className="w-4 h-4" />
                <span>NETWORK OFFLINE</span>
              </div>
              <p className="text-[11px] text-text-muted leading-relaxed">
                Harvest 500 B lifetime bytes to unlock Act II: Heat/Redline tracing,
                Network Targets, 0x Shards, and Breach Matrix.
              </p>
            </div>
          )}

          {/* Active Factions card */}
          {factions.length > 0 && (
            <div className="bracket-panel shrink-0 rounded-sm border border-border-hairline bg-bg-card p-3 flex flex-col gap-2">
              <div className="font-mono text-[10px] font-bold tracking-widest text-text-muted uppercase">
                ACTIVE FACTION{factions.length > 1 ? 'S' : ''}
              </div>
              <div className="flex flex-col gap-1.5">
                {factions.map((fid) => {
                  const fac = FACTION_MAP[fid];
                  return (
                    <div
                      key={fid}
                      className="rounded-xs border px-2.5 py-1.5 flex items-center justify-between"
                      style={{
                        borderColor: `${fac.accentHex}66`,
                        backgroundColor: `${fac.accentHex}14`,
                      }}
                    >
                      <span
                        className="font-mono text-xs font-bold"
                        style={{ color: fac.accentHex }}
                      >
                        {fac.label}
                      </span>
                      <span className="font-mono text-[10px] text-text-muted">
                        {fac.tagline}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </aside>
      </main>

      {/* Mobile Pinned Thumb-Zone ActionDock + BottomNav */}
      <div className="lg:hidden w-full shrink-0">
        <ActionDock />
        <BottomNav />
      </div>

      {/* Native <dialog> Modals */}
      <BreachModal />
      <AchievementsModal />
      <SettingsModal />
      <TelemetryModal />
      <ManualModal />
      <ReconnectModal />
      <AchievementToastStack />
    </div>
  );
}
