import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Clock, Cpu, X } from 'lucide-react';
import { useGameStore, type BreachOutcome } from '../store/gameStore';
import {
  evaluateBreachBuffer,
  generateBreachPuzzle,
  getDaemonMatchProgress,
  isValidNextCell,
  type BreachCell,
  type BreachPuzzle,
  type HexCode,
} from '../engine/breach';
import { getShardMultiplier, getUnlockedTargetTier } from '../engine/math';
import { synth } from '../audio/synth';
import { ModalDialog } from './ModalDialog';

export function BreachModal() {
  const breachOpen = useGameStore((s) => s.breachOpen);
  const setBreachOpen = useGameStore((s) => s.setBreachOpen);
  const hasBufferUpgrade = useGameStore((s) => s.shardItems.breach_1);
  const completeBreach = useGameStore((s) => s.completeBreach);

  const [puzzle, setPuzzle] = useState<BreachPuzzle | null>(null);
  const [selectedPath, setSelectedPath] = useState<BreachCell[]>([]);
  const [timeLeft, setTimeLeft] = useState<number>(20);
  const [started, setStarted] = useState(false);
  const [outcome, setOutcome] = useState<BreachOutcome | null>(null);
  const finalizedRef = useRef(false);

  // Initialize fresh puzzle when opened
  useEffect(() => {
    if (!breachOpen) {
      setPuzzle(null);
      setSelectedPath([]);
      setStarted(false);
      setOutcome(null);
      finalizedRef.current = false;
      return;
    }

    const s = useGameStore.getState();
    const tier = getUnlockedTargetTier(s);
    const shardMult = getShardMultiplier(s);
    const bufSize: 4 | 5 = hasBufferUpgrade ? 5 : 4;
    const generated = generateBreachPuzzle(bufSize, tier, shardMult);
    setPuzzle(generated);
    setSelectedPath([]);
    setTimeLeft(generated.timerSec);
    setStarted(false);
    setOutcome(null);
    finalizedRef.current = false;
  }, [breachOpen, hasBufferUpgrade]);

  const bufferCodes: HexCode[] = useMemo(() => {
    if (!puzzle) return [];
    return selectedPath.map((c) => puzzle.grid[c.row][c.col]);
  }, [puzzle, selectedPath]);

  const daemonStatus = useMemo(() => {
    if (!puzzle) return [];
    return evaluateBreachBuffer(bufferCodes, puzzle.daemons);
  }, [puzzle, bufferCodes]);

  // Countdown timer starts ONLY after the first cell click
  useEffect(() => {
    if (!breachOpen || !started || outcome || !puzzle) return;

    const timer = window.setInterval(() => {
      setTimeLeft((prev) => {
        const next = Math.max(0, prev - 0.1);
        if (next <= 0 && !finalizedRef.current) {
          finalizedRef.current = true;
          const solved = puzzle.daemons.filter((_, idx) => daemonStatus[idx]);
          const result = completeBreach(solved, solved.length === 0);
          setOutcome(result);
        }
        return next;
      });
    }, 100);

    return () => window.clearInterval(timer);
  }, [breachOpen, started, outcome, puzzle, daemonStatus, completeBreach]);

  const handleCellClick = (row: number, col: number) => {
    if (!puzzle || outcome || finalizedRef.current) return;
    if (!isValidNextCell(selectedPath, row, col)) return;

    if (!started) setStarted(true);
    synth.playClick(selectedPath.length * 18);

    const nextPath = [...selectedPath, { row, col }];
    const nextBuffer = nextPath.map((c) => puzzle.grid[c.row][c.col]);
    const nextEval = evaluateBreachBuffer(nextBuffer, puzzle.daemons);
    setSelectedPath(nextPath);

    // Finalize immediately if buffer full or all 3 daemons already solved
    if (nextPath.length >= puzzle.bufferSize || nextEval.every(Boolean)) {
      finalizedRef.current = true;
      const solved = puzzle.daemons.filter((_, idx) => nextEval[idx]);
      const result = completeBreach(solved, solved.length === 0);
      setOutcome(result);
    }
  };

  const handleClose = () => {
    // Closing early before completion triggers abort with reduced 30s cooldown
    if (puzzle && !outcome && !finalizedRef.current && started) {
      finalizedRef.current = true;
      const solved = puzzle.daemons.filter((_, idx) => daemonStatus[idx]);
      completeBreach(solved, solved.length === 0);
    }
    setBreachOpen(false);
  };

  const selectingColumn = selectedPath.length % 2 === 1;
  const activeAxisIdx =
    selectedPath.length === 0
      ? 0
      : selectingColumn
        ? selectedPath[selectedPath.length - 1].col
        : selectedPath[selectedPath.length - 1].row;

  return (
    <ModalDialog
      open={breachOpen}
      onClose={handleClose}
      title="BREACH MATRIX // HEX PROTOCOL"
      subtitle={
        puzzle
          ? `Alternate ROW → COL · Buffer ${puzzle.bufferSize} slots · Timer starts on 1st click`
          : 'Loading matrix...'
      }
      accentClass="text-accent-cyan"
      wide
    >
      {puzzle && (
        <div className="flex flex-col gap-3">
          {/* Status bar: Timer + Buffer */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border-hairline bg-bg-root p-2.5">
            <div className="flex items-center gap-1.5 font-mono tabular-nums text-xs font-bold">
              <Clock
                className={`w-4 h-4 ${
                  !started
                    ? 'text-text-muted'
                    : timeLeft < 5
                      ? 'text-accent-red'
                      : 'text-accent-cyan'
                }`}
              />
              <span
                className={
                  !started
                    ? 'text-text-muted'
                    : timeLeft < 5
                      ? 'text-accent-red'
                      : 'text-text-primary'
                }
              >
                {started ? `${timeLeft.toFixed(1)}s` : `${puzzle.timerSec.toFixed(1)}s (READY)`}
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              <span className="font-mono text-[10px] text-text-muted uppercase mr-1">
                Buffer:
              </span>
              {Array.from({ length: puzzle.bufferSize }).map((_, idx) => {
                const code = bufferCodes[idx];
                return (
                  <div
                    key={idx}
                    className={`w-9 h-8 rounded border font-mono text-xs font-bold flex items-center justify-center ${
                      code
                        ? 'border-accent-cyan bg-accent-cyan/20 text-accent-cyan'
                        : 'border-border-hairline bg-bg-card text-text-muted'
                    }`}
                  >
                    {code ?? '--'}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-[auto_1fr] gap-3 items-start">
            {/* 4×4 Hex Matrix */}
            <div className="flex flex-col items-center gap-1.5">
              <div className="font-mono text-[10px] uppercase tracking-wider text-accent-cyan">
                {outcome
                  ? 'SEQUENCE COMPLETE'
                  : selectingColumn
                    ? `SELECT FROM COLUMN ${activeAxisIdx + 1}`
                    : `SELECT FROM ROW ${activeAxisIdx + 1}`}
              </div>
              <div
                className="grid grid-cols-4 gap-1.5 p-2 rounded-lg border border-border-hairline bg-bg-root"
                role="grid"
                aria-label="Breach Matrix 4 by 4 grid"
              >
                {puzzle.grid.map((row, r) =>
                  row.map((code, c) => {
                    const isUsed = selectedPath.some((p) => p.row === r && p.col === c);
                    const isValid = !outcome && isValidNextCell(selectedPath, r, c);
                    const inActiveAxis =
                      !outcome && (selectingColumn ? c === activeAxisIdx : r === activeAxisIdx);

                    return (
                      <button
                        key={`${r}-${c}`}
                        type="button"
                        onClick={() => handleCellClick(r, c)}
                        disabled={!isValid}
                        aria-label={`Row ${r + 1} Column ${c + 1} code ${code}`}
                        className={`w-14 h-12 sm:w-16 sm:h-13 rounded-md border font-mono text-sm font-bold transition-all cursor-pointer disabled:cursor-not-allowed ${
                          isUsed
                            ? 'border-border-hairline bg-slate-900 text-slate-600 line-through'
                            : isValid
                              ? 'border-accent-cyan bg-accent-cyan/15 hover:bg-accent-cyan/30 text-text-primary active:scale-95'
                              : inActiveAxis
                                ? 'border-border-hairline bg-bg-elevated text-text-muted'
                                : 'border-border-hairline/50 bg-bg-card/50 text-text-muted/60'
                        }`}
                      >
                        {code}
                      </button>
                    );
                  }),
                )}
              </div>
            </div>

            {/* Daemons list */}
            <div className="flex flex-col gap-2">
              <div className="font-mono text-[10px] uppercase tracking-wider text-text-muted flex items-center gap-1.5">
                <Cpu className="w-3.5 h-3.5" />
                <span>DAEMON SEQUENCES TO UPLOAD</span>
              </div>
              {puzzle.daemons.map((d, idx) => {
                const solved = daemonStatus[idx];
                const matchLen = solved ? d.sequence.length : getDaemonMatchProgress(bufferCodes, d.sequence);
                return (
                  <div
                    key={d.id}
                    className={`rounded-md border p-2.5 flex flex-col gap-1.5 ${
                      solved
                        ? 'border-accent-emerald/60 bg-accent-emerald/15'
                        : 'border-border-hairline bg-bg-root'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[11px] font-bold text-text-primary flex items-center gap-1.5">
                        {solved && <Check className="w-3.5 h-3.5 text-accent-emerald" />}
                        {d.label}
                      </span>
                      <span className="font-mono text-[10px] text-accent-cyan">
                        {d.rewardText}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      {d.sequence.map((hex, sIdx) => {
                        const hit = sIdx < matchLen;
                        return (
                          <span
                            key={sIdx}
                            className={`px-2 py-0.5 rounded font-mono text-xs font-bold border ${
                              solved
                                ? 'border-accent-emerald/60 bg-accent-emerald/20 text-accent-emerald'
                                : hit
                                  ? 'border-accent-amber bg-accent-amber/20 text-accent-amber'
                                  : 'border-border-hairline bg-bg-card text-text-primary'
                            }`}
                          >
                            {hex}
                          </span>
                        );
                      })}
                    </div>
                  </div>
                );
              })}

              {/* Outcome Summary */}
              {outcome && (
                <div
                  className={`rounded-md border p-3 mt-1 flex flex-col gap-2 ${
                    outcome.failed
                      ? 'border-accent-amber/50 bg-accent-amber/10'
                      : 'border-accent-emerald/60 bg-accent-emerald/15'
                  }`}
                >
                  <div className="font-mono text-xs font-bold flex items-center gap-1.5">
                    {outcome.failed ? (
                      <>
                        <X className="w-4 h-4 text-accent-amber" />
                        <span className="text-accent-amber">
                          NO DAEMONS UPLOADED (30s cooldown)
                        </span>
                      </>
                    ) : (
                      <>
                        <Check className="w-4 h-4 text-accent-emerald" />
                        <span className="text-accent-emerald">
                          BREACH COMPLETE ({outcome.solvedDaemons.length}/3 DAEMONS)
                        </span>
                      </>
                    )}
                  </div>
                  {!outcome.failed && (
                    <div className="font-mono tabular-nums text-[11px] text-text-primary">
                      {outcome.shardsGained > 0 && `+${outcome.shardsGained} 0x Shards  `}
                      {outcome.surgeTriggered && '· 30s ×2.0 BPS  '}
                      {outcome.bytesGained !== '0 B' && `· +${outcome.bytesGained}`}
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => setBreachOpen(false)}
                    className="min-h-[44px] w-full rounded-md border border-accent-cyan bg-accent-cyan/20 hover:bg-accent-cyan/30 font-mono text-xs font-bold text-text-primary cursor-pointer"
                  >
                    CLOSE MATRIX
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </ModalDialog>
  );
}
