import { Check, Shield, Skull } from 'lucide-react';
import { useGameStore } from '../store/gameStore';
import { CRON_TIERS, SHARD_SHOP_ITEMS } from '../engine/data/shardShop';
import { FACTIONS } from '../engine/data/factions';
import { isCronUnlocked } from '../engine/math';
import type { CronTier } from '../engine/types';

export function DarknetTab() {
  const shards = useGameStore((s) => s.shards);
  const shardItems = useGameStore((s) => s.shardItems);
  const permanentCrons = useGameStore((s) => s.permanentCrons);
  const cronEnabled = useGameStore((s) => s.cronEnabled);
  const factions = useGameStore((s) => s.factions);
  const hasDual = useGameStore((s) => s.kernelNodes.k_dual);
  const hasPersist = useGameStore((s) => s.kernelNodes.k_persist);
  const buyShardItem = useGameStore((s) => s.buyShardItem);
  const toggleCron = useGameStore((s) => s.toggleCron);
  const selectFaction = useGameStore((s) => s.selectFaction);

  const maxFactions = hasDual ? 2 : 1;

  return (
    <div className="flex flex-col gap-5">
      {/* Factions */}
      <section className="flex flex-col gap-2.5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="font-mono text-xs font-bold tracking-widest uppercase text-accent-cyan flex items-center gap-1.5">
              <Shield className="w-3.5 h-3.5" />
              FACTIONS ({factions.length}/{maxFactions})
            </h2>
            <p className="text-[11px] text-text-muted mt-0.5">
              Choose {maxFactions === 2 ? 'up to 2 factions' : '1 faction'} per cycle. Resets on WIPE & REBOOT.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          {FACTIONS.map((fac) => {
            const active = factions.includes(fac.id);
            const canJoin = !active && factions.length < maxFactions;
            return (
              <div
                key={fac.id}
                className="rounded-lg border p-3 flex flex-col justify-between gap-2 bg-bg-card"
                style={{
                  borderColor: active ? fac.accentHex : 'var(--color-border-hairline)',
                  backgroundColor: active ? `${fac.accentHex}14` : undefined,
                }}
              >
                <div>
                  <div className="flex items-center justify-between gap-1">
                    <span
                      className="font-mono text-xs font-bold tracking-wider"
                      style={{ color: fac.accentHex }}
                    >
                      {fac.label}
                    </span>
                    {active && (
                      <span
                        className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded"
                        style={{
                          color: fac.accentHex,
                          backgroundColor: `${fac.accentHex}22`,
                        }}
                      >
                        ACTIVE
                      </span>
                    )}
                  </div>
                  <div className="text-[10px] font-mono text-text-muted uppercase mt-0.5">
                    {fac.tagline}
                  </div>
                  <ul className="mt-2 space-y-1 text-[11px] text-text-primary/90">
                    {fac.perks.map((perk) => (
                      <li key={perk} className="flex items-start gap-1.5">
                        <span style={{ color: fac.accentHex }}>›</span>
                        <span>{perk}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={() => selectFaction(fac.id)}
                  disabled={!canJoin}
                  className="min-h-[44px] w-full rounded-md border font-mono text-[11px] font-bold tracking-wider transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                  style={{
                    borderColor: active || canJoin ? fac.accentHex : 'var(--color-border-hairline)',
                    color: active ? fac.accentHex : canJoin ? '#E2E8F0' : '#94A3B8',
                    backgroundColor: active ? `${fac.accentHex}20` : 'var(--color-bg-elevated)',
                  }}
                >
                  {active ? 'ALIGNED' : canJoin ? 'JOIN FACTION' : 'SLOT LOCKED'}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Black-Market 0x Shard Shop */}
      <section className="flex flex-col gap-2.5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="font-mono text-xs font-bold tracking-widest uppercase text-accent-cyan flex items-center gap-1.5">
              <Skull className="w-3.5 h-3.5" />
              0x SHARD BLACK MARKET
            </h2>
            <p className="text-[11px] text-text-muted mt-0.5">
              {hasPersist
                ? 'Immutable Cron active: Cron Auto-Buyers persist through wipes.'
                : 'Upgrades reset on wipe unless Immutable Cron (#ROOT) is installed.'}
            </p>
          </div>
          <span className="font-mono tabular-nums text-xs font-bold text-accent-cyan shrink-0">
            {shards} 0x
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {SHARD_SHOP_ITEMS.map((item) => {
            const isCron = CRON_TIERS.includes(item.id as CronTier);
            const cronTier = isCron ? (item.id as CronTier) : null;
            const owned = cronTier
              ? isCronUnlocked(
                  { shardItems, permanentCrons } as Parameters<typeof isCronUnlocked>[0],
                  cronTier,
                )
              : shardItems[item.id];
            const isPerm = cronTier ? permanentCrons[cronTier] : false;
            const affordable = !owned && shards >= item.cost;

            return (
              <div
                key={item.id}
                className={`rounded-lg border p-3 flex flex-col justify-between gap-2 ${
                  owned
                    ? 'border-accent-cyan/40 bg-accent-cyan/10'
                    : affordable
                      ? 'border-accent-cyan/70 bg-bg-card'
                      : 'border-border-hairline bg-bg-card opacity-65'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-bold text-text-primary truncate">
                      {item.label}
                    </span>
                    <span className="font-mono text-[9px] font-bold px-1.5 py-0.5 rounded bg-bg-elevated text-text-muted border border-border-hairline shrink-0">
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
                      className={`min-h-[44px] flex-1 rounded-md border font-mono text-[11px] font-bold cursor-pointer transition-colors ${
                        cronEnabled[cronTier]
                          ? 'border-accent-cyan bg-accent-cyan/20 text-accent-cyan'
                          : 'border-border-hairline bg-bg-elevated text-text-muted'
                      }`}
                    >
                      CRON: {cronEnabled[cronTier] ? 'ACTIVE (ON)' : 'PAUSED (OFF)'}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => buyShardItem(item.id)}
                      disabled={owned || !affordable}
                      className={`min-h-[44px] flex-1 rounded-md border font-mono tabular-nums text-[11px] font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer disabled:cursor-not-allowed ${
                        owned
                          ? 'border-accent-cyan/40 bg-accent-cyan/10 text-accent-cyan'
                          : affordable
                            ? 'border-accent-cyan bg-accent-cyan/20 hover:bg-accent-cyan/30 text-cyan-100'
                            : 'border-border-hairline bg-bg-elevated text-text-muted'
                      }`}
                    >
                      {owned ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          OWNED
                        </>
                      ) : (
                        `${item.cost} 0x SHARDS`
                      )}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
