import { useState } from 'react';
import { Copy, Download, RotateCcw, Upload, Volume2, VolumeX, Smartphone, Sparkles } from 'lucide-react';
import { useGameStore } from '../store/gameStore';
import { ModalDialog } from './ModalDialog';

export function SettingsModal() {
  const open = useGameStore((s) => s.settingsOpen);
  const setOpen = useGameStore((s) => s.setSettingsOpen);
  const settings = useGameStore((s) => s.settings);
  const updateSettings = useGameStore((s) => s.updateSettings);
  const exportSave = useGameStore((s) => s.exportSave);
  const importSave = useGameStore((s) => s.importSave);
  const hardReset = useGameStore((s) => s.hardReset);

  const [exportText, setExportText] = useState('');
  const [importText, setImportText] = useState('');
  const [statusMsg, setStatusMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [resetStep, setResetStep] = useState<0 | 1>(0);

  const handleExport = async () => {
    const encoded = exportSave();
    setExportText(encoded);
    try {
      await navigator.clipboard.writeText(encoded);
      setStatusMsg({ ok: true, text: 'Base64 save copied to clipboard.' });
    } catch {
      setStatusMsg({ ok: true, text: 'Save generated below — copy manually.' });
    }
  };

  const handleImport = () => {
    const res = importSave(importText);
    setStatusMsg({ ok: res.ok, text: res.message });
    if (res.ok) {
      setImportText('');
    }
  };

  const handleHardReset = () => {
    if (resetStep === 0) {
      setResetStep(1);
      return;
    }
    setResetStep(0);
    setOpen(false);
    hardReset();
  };

  const handleClose = () => {
    setResetStep(0);
    setStatusMsg(null);
    setOpen(false);
  };

  return (
    <ModalDialog
      open={open}
      onClose={handleClose}
      title="SETTINGS // SYSTEM CONFIG"
      subtitle="Audio, haptics, accessibility & save management"
      accentClass="text-text-primary"
    >
      <div className="flex flex-col gap-4 text-xs">
        {/* Toggles */}
        <div className="flex flex-col gap-2">
          <button
            type="button"
            onClick={() => updateSettings({ soundEnabled: !settings.soundEnabled })}
            aria-pressed={settings.soundEnabled}
            className="min-h-[46px] px-3 rounded-md border border-border-hairline bg-bg-root flex items-center justify-between cursor-pointer hover:border-slate-500 transition-colors"
          >
            <span className="flex items-center gap-2 font-mono font-bold">
              {settings.soundEnabled ? (
                <Volume2 className="w-4 h-4 text-accent-emerald" />
              ) : (
                <VolumeX className="w-4 h-4 text-text-muted" />
              )}
              PROCEDURAL AUDIO
            </span>
            <span
              className={`font-mono text-[11px] font-bold px-2 py-0.5 rounded ${
                settings.soundEnabled
                  ? 'bg-accent-emerald/20 text-accent-emerald'
                  : 'bg-bg-elevated text-text-muted'
              }`}
            >
              {settings.soundEnabled ? 'ON' : 'OFF'}
            </span>
          </button>

          <p className="text-[10px] text-text-muted px-1">
            Note: On iOS devices, the physical ring/silent switch mutes Web Audio output.
          </p>

          <button
            type="button"
            onClick={() => updateSettings({ hapticsEnabled: !settings.hapticsEnabled })}
            aria-pressed={settings.hapticsEnabled}
            className="min-h-[46px] px-3 rounded-md border border-border-hairline bg-bg-root flex items-center justify-between cursor-pointer hover:border-slate-500 transition-colors"
          >
            <span className="flex items-center gap-2 font-mono font-bold">
              <Smartphone
                className={`w-4 h-4 ${settings.hapticsEnabled ? 'text-accent-cyan' : 'text-text-muted'}`}
              />
              HAPTIC FEEDBACK
            </span>
            <span
              className={`font-mono text-[11px] font-bold px-2 py-0.5 rounded ${
                settings.hapticsEnabled
                  ? 'bg-accent-cyan/20 text-accent-cyan'
                  : 'bg-bg-elevated text-text-muted'
              }`}
            >
              {settings.hapticsEnabled ? 'ON' : 'OFF'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => updateSettings({ reducedMotion: !settings.reducedMotion })}
            aria-pressed={settings.reducedMotion}
            className="min-h-[46px] px-3 rounded-md border border-border-hairline bg-bg-root flex items-center justify-between cursor-pointer hover:border-slate-500 transition-colors"
          >
            <span className="flex items-center gap-2 font-mono font-bold">
              <Sparkles
                className={`w-4 h-4 ${settings.reducedMotion ? 'text-accent-amber' : 'text-text-muted'}`}
              />
              REDUCED MOTION
            </span>
            <span
              className={`font-mono text-[11px] font-bold px-2 py-0.5 rounded ${
                settings.reducedMotion
                  ? 'bg-accent-amber/20 text-accent-amber'
                  : 'bg-bg-elevated text-text-muted'
              }`}
            >
              {settings.reducedMotion ? 'ON' : 'OFF'}
            </span>
          </button>
        </div>

        {/* Export / Import */}
        <div className="border-t border-border-hairline pt-3 flex flex-col gap-2">
          <div className="font-mono text-[11px] font-bold text-text-muted uppercase">
            Save Backup (Base64)
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={handleExport}
              className="flex-1 min-h-[44px] rounded-md border border-accent-cyan/60 bg-accent-cyan/15 hover:bg-accent-cyan/25 font-mono text-[11px] font-bold text-accent-cyan flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              EXPORT & COPY
            </button>
            {exportText && (
              <button
                type="button"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(exportText);
                    setStatusMsg({ ok: true, text: 'Copied again.' });
                  } catch {
                    setStatusMsg({ ok: true, text: 'Select text manually.' });
                  }
                }}
                className="min-h-[44px] px-3 rounded-md border border-border-hairline bg-bg-elevated font-mono text-[11px] text-text-primary flex items-center gap-1 cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" />
                COPY
              </button>
            )}
          </div>

          {exportText && (
            <textarea
              readOnly
              value={exportText}
              rows={3}
              aria-label="Exported Base64 save string"
              className="w-full rounded-md border border-border-hairline bg-bg-root p-2 font-mono text-[10px] text-text-muted break-all"
            />
          )}

          <textarea
            value={importText}
            onChange={(e) => setImportText(e.target.value)}
            placeholder="Paste Base64 save string here to import..."
            rows={2}
            aria-label="Import Base64 save string"
            className="w-full rounded-md border border-border-hairline bg-bg-root p-2 font-mono text-[10px] text-text-primary placeholder:text-slate-600"
          />

          <button
            type="button"
            onClick={handleImport}
            disabled={!importText.trim()}
            className="min-h-[44px] rounded-md border border-accent-emerald/60 bg-accent-emerald/15 hover:bg-accent-emerald/25 font-mono text-[11px] font-bold text-accent-emerald flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <Upload className="w-3.5 h-3.5" />
            IMPORT SAVE
          </button>

          {statusMsg && (
            <p
              className={`font-mono text-[11px] ${
                statusMsg.ok ? 'text-accent-emerald' : 'text-accent-red'
              }`}
            >
              {statusMsg.text}
            </p>
          )}
        </div>

        {/* Hard Reset (Double Confirmation) */}
        <div className="border-t border-border-hairline pt-3 flex flex-col gap-2">
          <div className="font-mono text-[11px] font-bold text-accent-red uppercase">
            Danger Zone
          </div>
          <div className="flex items-center gap-2">
            {resetStep === 1 && (
              <button
                type="button"
                onClick={() => setResetStep(0)}
                className="flex-1 min-h-[44px] rounded-md border border-border-hairline bg-bg-elevated font-mono text-[11px] font-bold text-text-primary cursor-pointer"
              >
                CANCEL
              </button>
            )}
            <button
              type="button"
              onClick={handleHardReset}
              className={`flex-1 min-h-[44px] rounded-md border font-mono text-[11px] font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                resetStep === 1
                  ? 'border-accent-red bg-accent-red/30 text-red-100'
                  : 'border-accent-red/60 bg-accent-red/10 hover:bg-accent-red/20 text-accent-red'
              }`}
            >
              <RotateCcw className="w-3.5 h-3.5" />
              {resetStep === 1 ? 'CONFIRM FULL WIPE (IRREVERSIBLE)' : 'HARD RESET SAVE'}
            </button>
          </div>
        </div>
      </div>
    </ModalDialog>
  );
}
