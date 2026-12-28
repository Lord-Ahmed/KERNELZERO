import { useState } from 'react';
import { BookOpen, Cpu, Flame, Layers, Shield, Skull } from 'lucide-react';
import { useGameStore } from '../store/gameStore';
import { ModalDialog } from './ModalDialog';

type ManualTopicId = 'acts' | 'heat' | 'breach' | 'darknet' | 'kernel';

interface ManualTopic {
  id: ManualTopicId;
  shortLabel: string;
  title: string;
  accentText: string;
  accentBorder: string;
  icon: typeof Layers;
  summary: string;
  bullets: { label: string; detail: string }[];
}

const MANUAL_TOPICS: readonly ManualTopic[] = [
  {
    id: 'acts',
    shortLabel: 'ACTS',
    title: 'Acts & Progression Unlocks',
    accentText: 'text-accent-emerald',
    accentBorder: 'border-accent-emerald/50',
    icon: Layers,
    summary:
      'KERNEL//ZERO unfolds across four intrusion stages as your lifetime exfiltration scales. Follow the terminal Goal Gradient bar to reach the next module.',
    bullets: [
      {
        label: 'Act I — Nodes & Research',
        detail:
          'Deploy T1–T8 generator nodes and compile 28 per-run exploits in RESEARCH (unlocks at 35 B lifetime, including Crit Chance & Combo Pipeline upgrades). Hit node milestone thresholds (10, 25, 50, 100, 150, 200) and unlock 32 Achievements for compounding multipliers.',
      },
      {
        label: 'Tactical Contracts (OPS)',
        detail:
          'Complete 3 live Tactical Contracts in the OPS tab for scaled Bytes, 0x Shards, and Overclock Flux rewards. Uncompleted contracts can be rerolled (45s cooldown per slot).',
      },
      {
        label: 'Act II — Network, Trace & Breach',
        detail:
          'Unlocks at 500 B lifetime. Activates the Heat/Redline thermal gauge, Network target firewalls, 0x Shard extraction, and the Breach Matrix hex minigame.',
      },
      {
        label: 'Act III — Darknet, Factions & Signals',
        detail:
          'Unlocks at 5 0x Shards or 15 KB lifetime. Opens the 0x Shard Shop, Hacker Faction alignment, Cron Auto-Buyers, and random Zero-Day Signal drops in tty0.',
      },
      {
        label: 'Act IV — Kernel Tree & #ROOT',
        detail:
          'Unlocks at 10 MB lifetime or 5 claimable #ROOT. Unlocks WIPE & REBOOT prestige cycles and permanent Kernel Tree architecture upgrades.',
      },
    ],
  },
  {
    id: 'heat',
    shortLabel: 'REDLINE',
    title: 'Heat, Redline (70–95%) & Ghost Evasion',
    accentText: 'text-accent-amber',
    accentBorder: 'border-accent-amber/50',
    icon: Flame,
    summary:
      'Manual INJECT PAYLOAD clicks generate Heat. Riding the thermal edge maximizes passive BPS and firewall damage without tripping the alarm.',
    bullets: [
      {
        label: 'Redline Sweet-Spot (70%–95%)',
        detail:
          'Keep Heat inside the amber 70–95% zone (60–96% with RED_LINE faction) to activate REDLINE OVERCLOCK: +50% base BPS & damage, scalable up to +125% via Proxy upgrades, Kernel Overclock, and RED_LINE.',
      },
      {
        label: '100% Alert & Firewall Throttle',
        detail:
          'Pushing Heat to 100% triggers a 20s Firewall Throttle (-50% BPS) and disables Redline bonuses until cleared or expired.',
      },
      {
        label: 'FLUSH LOGS (-35% Heat)',
        detail:
          'Purges 35% Heat immediately. Available once Heat reaches 20%, or as your primary emergency action during an active throttle.',
      },
      {
        label: 'Keystroke Combo (1.0×–2.0×) & Critical Exploits',
        detail:
          'Rapidly tapping INJECT PAYLOAD within the 2.2s decay window builds up to 10 Combo stacks (+10% click power each, up to 2.0×). Every click also rolls a Critical Exploit (8% base, 15% with RED_LINE) for 3.0× damage (3.3× on Suburban Wi-Fi Router) and +0% Heat.',
      },
      {
        label: 'Ghost Evasion Bonus (+15s Base BPS)',
        detail:
          'If you are Throttled and purge Heat all the way down to 0% (via FLUSH LOGS or the Auto-Log Scrubber), you trigger GHOST EVASION: instantly clears the throttle and awards +15s of base BPS.',
      },
    ],
  },
  {
    id: 'breach',
    shortLabel: 'BREACH',
    title: 'Breach Matrix Protocol (ROW → COL)',
    accentText: 'text-accent-cyan',
    accentBorder: 'border-accent-cyan/50',
    icon: Cpu,
    summary:
      'Every Breach Matrix generates a 4×4 hex grid with at least one guaranteed solvable path. Upload Daemon sequences before the timer expires.',
    bullets: [
      {
        label: 'Alternating ROW → COL Crosshairs',
        detail:
          'Your first selection must be from Row 1. Each pick alternates axis at that cell: Row → Column → Row → Column. Cells cannot be reused.',
      },
      {
        label: 'Timer Starts on First Click',
        detail:
          'Take time to plan your full path before clicking your first hex code — the countdown timer only starts after your initial cell selection.',
      },
      {
        label: 'Daemon Sequences & Rewards',
        detail:
          'Upload up to 3 Daemons in one Buffer (4 slots base, 5 with Buffer Overflow): D1 grants 0x Shards, D2 triggers 30s ×2.0 Breach Surge BPS, and D3 Master Rootkit doubles Shards + awards 20s BPS.',
      },
      {
        label: 'Breach Matrix Streak (0–5 Stacks, +10% 0x Each)',
        detail:
          'Uploading 2–3 Daemons increments your Breach Streak (+10% Breach Matrix 0x Shards per stack, up to +50% at Streak 5). Uploading 1 Daemon holds your streak; failing or aborting resets it to 0. Completing a breach starts a 90s cooldown (63s with RED_LINE; 30s on early abort).',
      },
    ],
  },
  {
    id: 'darknet',
    shortLabel: '0x / CRONS',
    title: '0x Shards, Factions & Cron Auto-Buyers',
    accentText: 'text-accent-cyan',
    accentBorder: 'border-accent-cyan/50',
    icon: Skull,
    summary:
      'Network targets convert raw byte throughput and click damage into 0x Shards, funding automation and faction perks in Darknet.',
    bullets: [
      {
        label: 'Target Firewall Scaling & ICE Modifiers',
        detail:
          'Each target carries a unique ICE Modifier (e.g. WEAK_AUTH +10% Crit Mult, OPEN_PORT +15% Click Dmg, THERMAL_TAP +25% Redline Dmg, KEY_ESCROW +15% Breach Matrix 0x Shards, SIGNAL_RELAY +25% Overclock Duration, or +20%–35% Target 0x Shards). Breaching a tier once unlocks the next host.',
      },
      {
        label: 'Target Mastery Stars (5 / 15 / 30 Breaches)',
        detail:
          'Breaching each host 5, 15, and 30 times awards 1★, 2★, and 3★ Mastery (up to 24★ total across 8 targets). Every Mastery Star grants +5% permanent Global BPS, and each target rank adds +10% 0x Shards from that host.',
      },
      {
        label: 'Cyberdeck Hardware Rig (4 Permanent Slots)',
        detail:
          'Spend 0x Shards in Darknet to permanently unlock 12 Cyberdeck modules across CPU, NIC, COOLING, and DECRYPTOR slots. Hot-swap equipped modules anytime; unlocked hardware persists across WIPE & REBOOT.',
      },
      {
        label: '2s Cron Auto-Buyers',
        detail:
          'Each Cron tier (T1–T2, T3–T4, T5–T6, T7–T8) runs every 2 seconds and automatically buys 1 unit of the cheaper affordable node in its pair. Toggle any Cron ON/OFF in NODES.',
      },
      {
        label: 'Hacker Factions (1 per Cycle)',
        detail:
          'Align with GHOST_NET (Stealth/Idle +40% BPS), RED_LINE (Active/Click +100% click & 60–96% Redline), or SWARM_AI (Botnet -10% T4–T8 cost & synergy). Dual Boot allows 2 factions.',
      },
      {
        label: 'Zero-Day Signals',
        detail:
          'Periodic encrypted drops appear in tty0 during Act III+. Tap within 18s to claim a 25s BPS cache, 0x Shards, or 20s ×2.5 Overclock.',
      },
    ],
  },
  {
    id: 'kernel',
    shortLabel: '#ROOT',
    title: '#ROOT Kernel Wipe & Overclock Flux',
    accentText: 'text-accent-violet',
    accentBorder: 'border-accent-violet/50',
    icon: Shield,
    summary:
      'Executing WIPE & REBOOT resets your run-scoped Bytes, Nodes, Research, Shards, and Factions in exchange for permanent #ROOT authority.',
    bullets: [
      {
        label: '25 MB Threshold & Passive Scaling',
        detail:
          'Reaching 25 MB lifetime bytes unlocks your first #ROOT prestige tokens. Every total #ROOT earned permanently grants +8% compounding passive BPS across all future runs.',
      },
      {
        label: 'Immutable Cron Persistence',
        detail:
          'Purchasing the Immutable Cron node in the Kernel Tree preserves all unlocked Cron Auto-Buyers permanently across every WIPE & REBOOT.',
      },
      {
        label: 'Kernel Tree & Singularity',
        detail:
          'Spend #ROOT tokens down the 4-row Kernel architecture to unlock Cold Boot, Auto-Target Hopper, Quantum Achievements (+8% per badge), and the Project Singularity capstone.',
      },
      {
        label: 'Overclock Flux (2× Speed Bank)',
        detail:
          'Time spent offline (>2 min) banks Overclock Flux in the top HUD (up to 4h base, 8h with Kernel Offline Cache). Toggle 2× FLUX anytime to run simulation ticks at double speed.',
      },
    ],
  },
];

function ManualContent() {
  const [activeId, setActiveId] = useState<ManualTopicId>('acts');
  const topic = MANUAL_TOPICS.find((t) => t.id === activeId) ?? MANUAL_TOPICS[0];
  const TopicIcon = topic.icon;

  return (
    <div className="flex flex-col gap-3 text-xs">
      {/* Topic Switcher (>= 44px touch targets) */}
      <div
        role="tablist"
        aria-label="Tactical manual sections"
        className="grid grid-cols-2 sm:grid-cols-5 gap-1.5"
      >
        {MANUAL_TOPICS.map((item) => {
          const Icon = item.icon;
          const selected = item.id === activeId;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => setActiveId(item.id)}
              className={`min-h-[44px] px-2.5 rounded-sm border font-mono text-[11px] font-bold tracking-wider flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                selected
                  ? `${item.accentBorder} bg-bg-elevated ${item.accentText}`
                  : 'border-border-hairline bg-bg-root text-text-muted hover:text-text-primary hover:border-slate-600'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span>{item.shortLabel}</span>
            </button>
          );
        })}
      </div>

      {/* Topic Body */}
      <article
        role="tabpanel"
        aria-label={topic.title}
        className={`bracket-panel rounded-sm border ${topic.accentBorder} bg-bg-root p-3.5 flex flex-col gap-3`}
      >
        <header className="flex items-start gap-2.5 border-b border-border-hairline pb-2.5">
          <TopicIcon className={`w-4 h-4 mt-0.5 shrink-0 ${topic.accentText}`} />
          <div className="min-w-0">
            <h3 className={`font-mono text-xs font-bold uppercase tracking-wider ${topic.accentText}`}>
              {topic.title}
            </h3>
            <p className="text-[11px] text-text-muted mt-1 leading-relaxed">
              {topic.summary}
            </p>
          </div>
        </header>

        <ul className="flex flex-col gap-2">
          {topic.bullets.map((b) => (
            <li
              key={b.label}
              className="rounded-sm border border-border-hairline bg-bg-card/80 p-2.5 flex flex-col gap-1"
            >
              <span className={`font-mono text-[11px] font-bold ${topic.accentText}`}>
                {b.label}
              </span>
              <p className="text-[11px] text-text-primary/90 leading-relaxed">
                {b.detail}
              </p>
            </li>
          ))}
        </ul>
      </article>

      <div className="flex items-center justify-between px-1 font-mono text-[10px] text-text-muted">
        <span className="flex items-center gap-1.5">
          <BookOpen className="w-3.5 h-3.5 text-accent-cyan" />
          FIELD GUIDE // DOC_v2.4
        </span>
        <span>TIP: TAP RATE PILL FOR LIVE BPS TELEMETRY</span>
      </div>
    </div>
  );
}

export function ManualModal() {
  const open = useGameStore((s) => s.manualOpen);
  const setOpen = useGameStore((s) => s.setManualOpen);

  return (
    <ModalDialog
      open={open}
      onClose={() => setOpen(false)}
      title="TACTICAL MANUAL // FIELD GUIDE"
      subtitle="Core intrusion protocols, formulas & survival mechanics"
      accentClass="text-accent-cyan"
      wide
    >
      {open && <ManualContent />}
    </ModalDialog>
  );
}
