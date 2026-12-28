import { ClipboardCheck, FlaskConical, Globe, Server, Shield, Skull } from 'lucide-react';
import { useShallow } from 'zustand/react/shallow';
import { useGameStore } from '../store/gameStore';
import type { TabId } from '../engine/types';
import { computeClaimableRoot } from '../engine/math';

interface NavItem {
  id: TabId;
  label: string;
  icon: typeof Server;
  accent: string;
}

export function BottomNav() {
  const {
    activeTab,
    setActiveTab,
    unlockedAct,
    researchUnlocked,
    claimableRoot,
    claimableContractsCount,
  } = useGameStore(
    useShallow((s) => ({
      activeTab: s.activeTab,
      setActiveTab: s.setActiveTab,
      unlockedAct: s.unlockedAct,
      researchUnlocked: s.researchUnlocked,
      claimableRoot: computeClaimableRoot(s.lifetimeBytes, s.totalEarnedRoot),
      claimableContractsCount: s.contracts.filter((c) => c.completed).length,
    })),
  );

  const items: NavItem[] = [
    { id: 'nodes', label: 'NODES', icon: Server, accent: 'text-accent-emerald' },
  ];
  if (researchUnlocked) {
    items.push({ id: 'research', label: 'RSRCH', icon: FlaskConical, accent: 'text-accent-emerald' });
  }
  items.push({ id: 'ops', label: 'OPS', icon: ClipboardCheck, accent: 'text-accent-cyan' });
  if (unlockedAct >= 2) {
    items.push({ id: 'network', label: 'NET', icon: Globe, accent: 'text-accent-cyan' });
  }
  if (unlockedAct >= 3) {
    items.push({ id: 'darknet', label: 'DARK', icon: Skull, accent: 'text-accent-cyan' });
  }
  if (unlockedAct >= 4) {
    items.push({ id: 'kernel', label: 'KERN', icon: Shield, accent: 'text-accent-violet' });
  }

  return (
    <nav
      aria-label="Primary navigation"
      className="lg:hidden w-full shrink-0 border-t border-border-hairline bg-bg-root flex items-stretch overflow-hidden"
    >
      {items.map((item) => {
        const Icon = item.icon;
        const active = activeTab === item.id;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => setActiveTab(item.id)}
            aria-current={active ? 'page' : undefined}
            className={`relative flex-1 min-h-[52px] min-w-[44px] px-0.5 flex flex-col items-center justify-center gap-0.5 font-mono text-[9px] sm:text-[10px] font-bold tracking-wider transition-colors cursor-pointer ${
              active ? `${item.accent} bg-bg-elevated/90` : 'text-text-muted hover:text-text-primary'
            }`}
          >
            {active && (
              <span
                className="absolute top-0 inset-x-1.5 h-0.5 bg-current"
                aria-hidden="true"
              />
            )}
            <Icon className="w-4 h-4 shrink-0" />
            <span className="truncate max-w-full">{item.label}</span>
            {item.id === 'ops' && claimableContractsCount > 0 && (
              <span
                className="absolute top-1 right-1.5 min-w-[14px] h-[14px] px-0.5 rounded-xs bg-accent-emerald text-bg-root font-mono tabular-nums text-[9px] font-bold flex items-center justify-center leading-none"
                aria-label={`${claimableContractsCount} claimable contracts`}
              >
                {claimableContractsCount}
              </span>
            )}
            {item.id === 'kernel' && claimableRoot >= 1 && (
              <span
                className="animate-pulse-dot absolute top-1.5 right-2 w-2 h-2 rounded-full bg-accent-violet"
                aria-hidden="true"
              />
            )}
          </button>
        );
      })}
    </nav>
  );
}
