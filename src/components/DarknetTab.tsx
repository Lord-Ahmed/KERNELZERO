import { Check, Shield, Skull } from 'lucide-react';
import { useGameStore } from '../store/gameStore';
import { CRON_TIERS, SHARD_SHOP_ITEMS } from '../engine/data/shardShop';
import { FACTIONS } from '../engine/data/factions';
import { formatNumber } from '../engine/decimal';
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
                className="rounded-lg border p-3 flex flex-col justify-between gap-3 bg-bg-card transition-colors"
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
                        className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded border"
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
                  className="min-h-[44px] w-full rounded-md border font-mono text-[11px] font-bold tracking-wider uppercase transition-colors cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed"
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
          <span className="font-mono tabular-nums text-xs font-bold px-2 py-1 rounded bg-bg-root border border-accent-cyan/40 text-accent-cyan shrink-0">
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
                className={`rounded-lg border p-3 flex flex-col justify-between gap-2.5 transition-colors ${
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
                      className={`font-mono text-[9px] font-bold px-1.5 py-0.5 rounded border shrink-0 ${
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
                      className={`min-h-[44px] flex-1 rounded-md border font-mono text-[11px] font-bold cursor-pointer transition-colors ${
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
                      className={`min-h-[44px] flex-1 rounded-md border font-mono tabular-nums text-[11px] font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer disabled:cursor-not-allowed ${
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
