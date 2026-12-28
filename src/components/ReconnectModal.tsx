import { Wifi, Zap } from 'lucide-react';
import { useGameStore } from '../store/gameStore';
import { formatBytes, formatDuration } from '../engine/decimal';
import { ModalDialog } from './ModalDialog';

export function ReconnectModal() {
  const report = useGameStore((s) => s.reconnectReport);
  const dismiss = useGameStore((s) => s.dismissReconnectReport);

  return (
    <ModalDialog
      open={report !== null}
      onClose={dismiss}
      title="RECONNECT REPORT"
      subtitle={report ? `Away for ${formatDuration(report.awaySec)}` : undefined}
      accentClass="text-accent-cyan"
    >
      {report && (
        <div className="flex flex-col gap-3 text-xs">
          <div className="flex items-center gap-2 text-text-muted">
            <Wifi className="w-4 h-4 text-accent-emerald shrink-0" />
            <span>
              Nodes operated autonomously while disconnected ({report.stepsExecuted} simulation steps).
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2 font-mono tabular-nums">
            <div className="rounded-sm bg-bg-root border border-border-hairline p-2.5">
              <div className="text-[10px] text-text-muted uppercase">Bytes Harvested</div>
              <div className="text-sm font-bold text-accent-emerald mt-0.5">
                +{formatBytes(report.bytesGained)}
              </div>
            </div>

            <div className="rounded-sm bg-bg-root border border-border-hairline p-2.5">
              <div className="text-[10px] text-text-muted uppercase">0x Shards</div>
              <div className="text-sm font-bold text-accent-cyan mt-0.5">
                +{report.shardsGained} 0x
              </div>
            </div>

            <div className="rounded-sm bg-bg-root border border-border-hairline p-2.5">
              <div className="text-[10px] text-text-muted uppercase">Servers Breached</div>
              <div className="text-sm font-bold text-text-primary mt-0.5">
                {report.targetsBreached}
              </div>
            </div>

            <div className="rounded-sm bg-bg-root border border-border-hairline p-2.5">
              <div className="text-[10px] text-text-muted uppercase">Cron Purchases</div>
              <div className="text-sm font-bold text-text-primary mt-0.5">
                {report.cronPurchases}
              </div>
            </div>
          </div>

          {report.fluxGainedSec > 0 && (
            <div className="rounded-sm border border-accent-amber/50 bg-accent-amber/15 p-2.5 flex items-center justify-between font-mono">
              <span className="flex items-center gap-1.5 text-accent-amber font-bold">
                <Zap className="w-4 h-4" />
                OVERCLOCK FLUX BANKED
              </span>
              <span className="tabular-nums font-bold text-amber-200">
                +{formatDuration(report.fluxGainedSec)}
              </span>
            </div>
          )}

          <button
            type="button"
            onClick={dismiss}
            autoFocus
            className="min-h-[48px] w-full rounded-sm border border-accent-emerald bg-accent-emerald/20 hover:bg-accent-emerald/30 font-mono text-xs font-bold text-emerald-100 tracking-wider cursor-pointer"
          >
            RESUME SESSION
          </button>
        </div>
      )}
    </ModalDialog>
  );
}
