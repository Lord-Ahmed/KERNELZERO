import { describe, expect, it } from 'vitest';
import {
  BREACH_GRID_SIZE,
  evaluateBreachBuffer,
  generateBreachPuzzle,
  isValidNextCell,
  type BreachCell,
} from '../breach';

describe('engine/breach', () => {
  it('generates solvable 4×4 boards with valid alternating paths in 50 random runs', () => {
    for (let run = 0; run < 50; run += 1) {
      const bufferSize: 4 | 5 = run % 2 === 0 ? 4 : 5;
      const puzzle = generateBreachPuzzle(bufferSize, 1 + (run % 8), 1);

      // Dimensions check
      expect(puzzle.grid).toHaveLength(BREACH_GRID_SIZE);
      for (const row of puzzle.grid) {
        expect(row).toHaveLength(BREACH_GRID_SIZE);
      }

      // Solution path legality: start row 0, alternate row/col, no repeats
      expect(puzzle.solutionPath).toHaveLength(bufferSize);
      const traversed: BreachCell[] = [];
      for (let i = 0; i < puzzle.solutionPath.length; i += 1) {
        const cell = puzzle.solutionPath[i];
        expect(isValidNextCell(traversed, cell.row, cell.col)).toBe(true);
        traversed.push(cell);
      }

      // Check daemon solvability along the generated solutionPath
      const buffer = traversed.map((c) => puzzle.grid[c.row][c.col]);
      const solved = evaluateBreachBuffer(buffer, puzzle.daemons);
      const solvedCount = solved.filter(Boolean).length;

      expect(solvedCount).toBeGreaterThanOrEqual(2);
      expect(solvedCount).toBe(3);

      // For 4-slot buffer ensure Daemons 2 & 3 are distinct sequences
      if (bufferSize === 4) {
        expect(puzzle.daemons[1].sequence.join('-')).not.toBe(
          puzzle.daemons[2].sequence.join('-'),
        );
      }
    }
  });

  it('rejects duplicate cells and non-alternating moves', () => {
    expect(isValidNextCell([], 1, 0)).toBe(false); // must start in row 0
    expect(isValidNextCell([], 0, 2)).toBe(true);
    expect(isValidNextCell([{ row: 0, col: 2 }], 0, 3)).toBe(false); // 2nd move must be col 2
    expect(isValidNextCell([{ row: 0, col: 2 }], 0, 2)).toBe(false); // no repeat
    expect(isValidNextCell([{ row: 0, col: 2 }], 3, 2)).toBe(true);
    expect(
      isValidNextCell(
        [
          { row: 0, col: 2 },
          { row: 3, col: 2 },
        ],
        2,
        2,
      ),
    ).toBe(false); // 3rd move must be row 3
    expect(
      isValidNextCell(
        [
          { row: 0, col: 2 },
          { row: 3, col: 2 },
        ],
        3,
        1,
      ),
    ).toBe(true);
  });

  it('applies optional bonusTimerSec (clamped >= 0) for Matrix Solver FPGA', () => {
    const p4Default = generateBreachPuzzle(4, 1, 1);
    const p5Default = generateBreachPuzzle(5, 1, 1);
    expect(p4Default.timerSec).toBe(20);
    expect(p5Default.timerSec).toBe(25);

    const p4Bonus = generateBreachPuzzle(4, 1, 1, Math.random, 3);
    const p5Bonus = generateBreachPuzzle(5, 1, 1, Math.random, 3);
    expect(p4Bonus.timerSec).toBe(23);
    expect(p5Bonus.timerSec).toBe(28);

    const p4Neg = generateBreachPuzzle(4, 1, 1, Math.random, -5);
    expect(p4Neg.timerSec).toBe(20);
  });
});
