import { Check, Cpu, Shield, Skull } from 'lucide-react';
import { useShallow } from 'zustand/react/shallow';
import { useGameStore } from '../store/gameStore';
import { CRON_TIERS, SHARD_SHOP_ITEMS } from '../engine/data/shardShop';
import { FACTIONS } from '../engine/data/factions';
import { HARDWARE_MAP, HARDWARE_MODULES, HARDWARE_SLOTS } from '../engine/data/hardware';
import { formatNumber } from '../engine/decimal';
import type { CronTier, HardwareSlot } from '../engine/types';

const SLOT_LABELS: Record<HardwareSlot, string> = {
  cpu: 'CPU',
  nic: 'NIC',
  cooling: 'COOLING',
  decryptor: 'DECRYPTOR',
};

export function DarknetTab() {
  const {
    shards,
    shardItems,
    permanentCrons,
    cronEnabled,
    factions,
    hasDual,
    hasPersist,
    unlockedHardware,
    equippedHardware,
    buyShardItem,
    buyHardware,
    equipHardware,
    toggleCron,
    selectFaction,
  } = useGameStore(
    useShallow((s) => ({
      shards: s.shards,
      shardItems: s.shardItems,
      permanentCrons: s.permanentCrons,
      cronEnabled: s.cronEnabled,
      factions: s.factions,
      hasDual: s.kernelNodes.k_dual,
      hasPersist: s.kernelNodes.k_persist,
      unlockedHardware: s.unlockedHardware,
      equippedHardware: s.equippedHardware,
      buyShardItem: s.buyShardItem,
      buyHardware: s.buyHardware,
      equipHardware: s.equipHardware,
      toggleCron: s.toggleCron,
      selectFaction: s.selectFaction,
    })),
  );

  const maxFactions = hasDual ? 2 : 1;
  const equippedCount = HARDWARE_SLOTS.filter((slot) => equippedHardware[slot] !== null).length;

  return (
    <div className="flex flex-col gap-5">
      {/* Cyberdeck Hardware Rig (4 Permanent Slots, 12 Modules) */}
      <section className="flex flex-col gap-2.5">
        <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-border-hairline">
          <div>
            <h2 className="font-mono text-xs font-bold tracking-widest uppercase text-accent-cyan flex items-center gap-1.5">
              <Cpu className="w-3.5 h-3.5" />
              <span>HARDWARE // CYBERDECK RIG</span>
              <span className="font-mono tabular-nums text-[10px] px-1.5 py-0.5 rounded-xs bg-bg-root border border-border-hairline text-text-muted">
                {equippedCount}/4 SLOTS
              </span>
            </h2>
            <p className="text-[11px] text-text-muted mt-0.5">
              Hot-swap 12 permanent 0x modules across 4 rig slots. Persists through WIPE &amp; REBOOT.
            </p>
          </div>
          <span className="font-mono tabular-nums text-xs font-bold px-2 py-1 rounded-xs bg-bg-root border border-accent-cyan/40 text-accent-cyan shrink-0">
            0x {formatNumber(shards)}
          </span>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-2 gap-3">
          {HARDWARE_SLOTS.map((slot) => {
            const equippedId = equippedHardware[slot];
            const equippedDef = equippedId ? HARDWARE_MAP[equippedId] : null;
            const slotModules = HARDWARE_MODULES.filter((m) => m.slot === slot);

            return (
              <div
                key={slot}
                className="bracket-panel rounded-sm border border-border-hairline bg-bg-card p-3 flex flex-col gap-2.5"
              >
                <div className="flex items-center justify-between gap-2 border-b border-border-hairline pb-2">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded-xs border border-accent-cyan/50 bg-accent-cyan/15 text-accent-cyan shrink-0">
                      {SLOT_LABELS[slot]}
                    </span>
                    <span className="font-mono text-xs font-bold text-text-primary truncate">
                      {equippedDef ? equippedDef.label : 'EMPTY'}
                    </span>
                  </div>
                  <span
                    className={`font-mono text-[9px] font-bold px-1.5 py-0.5 rounded-xs border shrink-0 ${
                      equippedDef
                        ? 'border-accent-violet/50 bg-accent-violet/15 text-accent-violet'
                        : 'border-border-hairline bg-bg-root text-text-muted'
                    }`}
                  >
                    {equippedDef ? `PERM · ${equippedDef.tag}` : 'EMPTY'}
                  </span>
                </div>

                <div className="flex flex-col gap-2">
                  {slotModules.map((mod) => {
                    const isUnlocked = unlockedHardware[mod.id];
                    const isEquipped = equippedId === mod.id;
                    const affordable = !isUnlocked && shards >= mod.cost;

                    return (
                      <article
                        key={mod.id}
                        className={`rounded-xs border p-2.5 flex items-center justify-between gap-2.5 transition-colors ${
                          isEquipped
                            ? 'border-accent-cyan bg-accent-cyan/15'
                            : isUnlocked
                              ? 'border-border-active bg-bg-root'
                              : affordable
                                ? 'border-accent-cyan/60 bg-bg-root'
                                : 'border-border-hairline bg-bg-root opacity-70'
                        }`}
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <h3 className="font-mono text-[11px] font-bold text-text-primary truncate">
                              {mod.label}
                            </h3>
                            <span className="font-mono text-[9px] font-bold px-1 py-0.5 rounded-xs border border-accent-violet/40 bg-accent-violet/10 text-accent-violet">
                              PERM
                            </span>
                            <span className="font-mono text-[9px] font-bold px-1 py-0.5 rounded-xs border border-border-hairline bg-bg-elevated text-text-muted">
                              {mod.tag}
                            </span>
                          </div>
                          <p className="text-[11px] text-text-muted mt-0.5 leading-snug">
                            {mod.description}
                          </p>
                        </div>

                        {isEquipped ? (
                          <button
                            type="button"
                            disabled
                            aria-pressed="true"
                            className="min-h-[44px] min-w-[96px] px-2.5 rounded-xs border border-accent-cyan bg-accent-cyan/20 font-mono text-[10px] font-bold text-accent-cyan flex items-center justify-center gap-1 shrink-0 cursor-default"
                          >
                            <Check className="w-3.5 h-3.5 shrink-0" />
                            <span>EQUIPPED</span>
                          </button>
                        ) : isUnlocked ? (
                          <button
                            type="button"
                            onClick={() => equipHardware(mod.id)}
                            className="min-h-[44px] min-w-[96px] px-2.5 rounded-xs border border-accent-emerald/70 bg-accent-emerald/15 hover:bg-accent-emerald/25 font-mono text-[10px] font-bold text-emerald-100 cursor-pointer shrink-0 transition-colors"
                          >
                            EQUIP
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => buyHardware(mod.id)}
                            disabled={!affordable}
                            className={`min-h-[44px] min-w-[96px] px-2.5 rounded-xs border font-mono tabular-nums text-[10px] font-bold shrink-0 transition-colors cursor-pointer disabled:cursor-not-allowed ${
                              affordable
                                ? 'border-accent-cyan bg-accent-cyan/20 hover:bg-accent-cyan/30 text-cyan-100'
                                : 'border-border-hairline bg-bg-elevated text-text-muted opacity-65'
                            }`}
                          >
                            UNLOCK ({formatNumber(mod.cost)} 0x)
                          </button>
                        )}
                      </article>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Factions */}
      <section className="flex flex-col gap-2.5">
        <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-border-hairline">
          <div>
            <h2 className="font-mono text-xs font-bold tracking-widest uppercase text-accent-cyan flex items-center gap-1.5">
              <Shield className="w-3.5 h-3.5" />
              <span>DARKNET // FACTIONS</span>
              <span className="font-mono tabular-nums text-[10px] px-1.5 py-0.5 rounded bg-bg-root border border-border-hairline text-text-muted">
                {factions.length}/{maxFactions}
              </span>
            </h2>
            <p className="text-[11px] text-text-muted mt-0.5">
              Align with {maxFactions === 2 ? 'up to 2 syndicates' : '1 syndicate'} per cycle. Resets on WIPE &amp; REBOOT.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {FACTIONS.map((fac) => {
            const active = factions.includes(fac.id);
            const canJoin = !active && factions.length < maxFactions;
            return (
              <article
                key={fac.id}
                className="rounded-sm border p-3 flex flex-col justify-between gap-3 bg-bg-card transition-colors"
                style={{
                  borderColor: active ? fac.accentHex : 'var(--color-border-hairline)',
                  backgroundColor: active ? `${fac.accentHex}14` : undefined,
                }}
              >
                <div>
                  <div className="flex items-center justify-between gap-1.5">
                    <h3
                      className="font-mono text-xs font-bold tracking-wider"
                      style={{ color: fac.accentHex }}
                    >
                      {fac.label}
                    </h3>
                    {active && (
                      <span
                        className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded-xs border"
                        style={{
                          color: fac.accentHex,
                          borderColor: `${fac.accentHex}66`,
                          backgroundColor: `${fac.accentHex}22`,
                        }}
                      >
                        ACTIVE
                      </span>
                    )}
                  </div>
                  <div className="text-[10px] font-mono text-text-muted uppercase tracking-wider mt-0.5">
                    {fac.tagline}
                  </div>
                  <ul className="mt-2.5 space-y-1.5 text-[11px] text-text-primary/90">
                    {fac.perks.map((perk) => (
                      <li key={perk} className="flex items-start gap-1.5 leading-snug">
                        <span style={{ color: fac.accentHex }} aria-hidden="true">
                          ›
                        </span>
                        <span>{perk}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={() => selectFaction(fac.id)}
                  disabled={!canJoin}
                  className="min-h-[44px] w-full rounded-sm border font-mono text-[11px] font-bold tracking-wider uppercase transition-colors cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed"
                  style={{
                    borderColor: active || canJoin ? fac.accentHex : 'var(--color-border-hairline)',
                    color: active ? fac.accentHex : canJoin ? '#E2E8F0' : '#94A3B8',
                    backgroundColor: active ? `${fac.accentHex}20` : 'var(--color-bg-elevated)',
                  }}
                >
                  {active ? 'ALIGNED' : canJoin ? 'JOIN FACTION' : 'SLOT LOCKED'}
                </button>
              </article>
            );
          })}
        </div>
      </section>

      {/* Black-Market 0x Shard Shop */}
      <section className="flex flex-col gap-2.5">
        <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-border-hairline">
          <div>
            <h2 className="font-mono text-xs font-bold tracking-widest uppercase text-accent-cyan flex items-center gap-1.5">
              <Skull className="w-3.5 h-3.5" />
              <span>0x SHARD BLACK MARKET</span>
            </h2>
            <p className="text-[11px] text-text-muted mt-0.5">
              {hasPersist
                ? 'Immutable Cron active: Cron Auto-Buyers persist through wipes.'
                : 'Items reset on wipe unless Immutable Cron (#ROOT) is installed.'}
            </p>
          </div>
          <span className="font-mono tabular-nums text-xs font-bold px-2 py-1 rounded-xs bg-bg-root border border-accent-cyan/40 text-accent-cyan shrink-0">
            0x {formatNumber(shards)}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {SHARD_SHOP_ITEMS.map((item) => {
            const isCron = CRON_TIERS.includes(item.id as CronTier);
            const cronTier = isCron ? (item.id as CronTier) : null;
            const owned = cronTier
              ? Boolean(shardItems[cronTier] || permanentCrons[cronTier])
              : shardItems[item.id];
            const isPerm = cronTier ? permanentCrons[cronTier] : false;
            const affordable = !owned && shards >= item.cost;

            return (
              <article
                key={item.id}
                className={`rounded-sm border p-3 flex flex-col justify-between gap-2.5 transition-colors ${
                  owned
                    ? 'border-accent-cyan/45 bg-accent-cyan/10'
                    : affordable
                      ? 'border-accent-cyan/75 bg-bg-card hover:border-accent-cyan'
                      : 'border-border-hairline bg-bg-card opacity-65'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-mono text-xs font-bold text-text-primary truncate">
                      {item.label}
                    </h3>
                    <span
                      className={`font-mono text-[9px] font-bold px-1.5 py-0.5 rounded-xs border shrink-0 ${
                        isPerm
                          ? 'border-accent-violet/50 bg-accent-violet/15 text-accent-violet'
                          : 'border-border-hairline bg-bg-elevated text-text-muted'
                      }`}
                    >
                      {isPerm ? 'PERM' : item.tag}
                    </span>
                  </div>
                  <p className="text-[11px] text-text-muted mt-1 leading-snug">
                    {item.description}
                  </p>
                </div>

                <div className="flex items-center justify-between gap-2">
                  {owned && cronTier ? (
                    <button
                      type="button"
                      onClick={() => toggleCron(cronTier)}
                      aria-pressed={cronEnabled[cronTier]}
                      className={`min-h-[44px] flex-1 rounded-sm border font-mono text-[11px] font-bold cursor-pointer transition-colors ${
                        cronEnabled[cronTier]
                          ? 'border-accent-cyan bg-accent-cyan/20 text-accent-cyan'
                          : 'border-border-hairline bg-bg-elevated text-text-muted hover:text-text-primary'
                      }`}
                    >
                      CRON: {cronEnabled[cronTier] ? 'ACTIVE (ON)' : 'PAUSED (OFF)'}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => buyShardItem(item.id)}
                      disabled={owned || !affordable}
                      className={`min-h-[44px] flex-1 rounded-sm border font-mono tabular-nums text-[11px] font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer disabled:cursor-not-allowed ${
                        owned
                          ? 'border-accent-cyan/45 bg-accent-cyan/15 text-accent-cyan'
                          : affordable
                            ? 'border-accent-cyan bg-accent-cyan/20 hover:bg-accent-cyan/30 text-cyan-100 active:scale-[0.98]'
                            : 'border-border-hairline bg-bg-elevated text-text-muted'
                      }`}
                    >
                      {owned ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          <span>OWNED</span>
                        </>
                      ) : (
                        <span>0x {formatNumber(item.cost)} SHARDS</span>
                      )}
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
