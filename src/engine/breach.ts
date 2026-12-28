export const HEX_POOL = ['1C', '55', 'BD', 'E9', '7A', 'FF'] as const;
export type HexCode = (typeof HEX_POOL)[number];

export const BREACH_GRID_SIZE = 4;

export interface BreachCell {
  row: number;
  col: number;
}

export type BreachRewardKind = 'shards' | 'surge' | 'master';

export interface BreachDaemon {
  id: number;
  label: string;
  sequence: HexCode[];
  rewardKind: BreachRewardKind;
  rewardText: string;
  shardReward: number;
}

export interface BreachPuzzle {
  grid: HexCode[][];
  bufferSize: 4 | 5;
  timerSec: number;
  daemons: BreachDaemon[];
  solutionPath: BreachCell[];
}

function randomInt(max: number, rng: () => number): number {
  return Math.floor(rng() * max);
}

function pickRandomCode(rng: () => number, exclude?: HexCode): HexCode {
  if (!exclude) {
    return HEX_POOL[randomInt(HEX_POOL.length, rng)];
  }
  const filtered = HEX_POOL.filter((c) => c !== exclude);
  return filtered[randomInt(filtered.length, rng)];
}

/**
 * Generates a 4×4 hex matrix with a guaranteed alternating row->col->row->col
 * non-repeating path solving all 3 daemons via backward path construction.
 */
export function generateBreachPuzzle(
  bufferSize: 4 | 5,
  unlockedTargetTier: number,
  shardMult = 1,
  rng: () => number = Math.random,
  bonusTimerSec = 0,
): BreachPuzzle {
  const path: BreachCell[] = [];
  const used = new Set<string>();

  const startCol = randomInt(BREACH_GRID_SIZE, rng);
  path.push({ row: 0, col: startCol });
  used.add(`0,${startCol}`);

  for (let step = 1; step < bufferSize; step += 1) {
    const prev = path[step - 1];
    const selectingColumn = step % 2 === 1;
    const candidates: BreachCell[] = [];

    for (let i = 0; i < BREACH_GRID_SIZE; i += 1) {
      const cell: BreachCell = selectingColumn
        ? { row: i, col: prev.col }
        : { row: prev.row, col: i };
      const key = `${cell.row},${cell.col}`;
      if (!used.has(key)) {
        candidates.push(cell);
      }
    }

    const chosen = candidates[randomInt(candidates.length, rng)];
    path.push(chosen);
    used.add(`${chosen.row},${chosen.col}`);
  }

  // Generate hex codes along the guaranteed path
  const pathCodes: HexCode[] = path.map(() => pickRandomCode(rng));
  // Ensure Daemon 2 & Daemon 3 are distinct sequences when buffer is 4 slots
  if (bufferSize === 4 && pathCodes[0] === pathCodes[3]) {
    pathCodes[3] = pickRandomCode(rng, pathCodes[0]);
  }

  const grid: HexCode[][] = Array.from({ length: BREACH_GRID_SIZE }, () =>
    Array.from({ length: BREACH_GRID_SIZE }, () => pickRandomCode(rng)),
  );

  for (let i = 0; i < path.length; i += 1) {
    grid[path[i].row][path[i].col] = pathCodes[i];
  }

  const baseShardReward = Math.max(3, 2 + unlockedTargetTier * 2) * shardMult;

  const d1Seq: HexCode[] = [pathCodes[0], pathCodes[1]];
  const d2Seq: HexCode[] = [pathCodes[1], pathCodes[2], pathCodes[3]];
  const d3Seq: HexCode[] =
    bufferSize === 5
      ? [pathCodes[2], pathCodes[3], pathCodes[4]]
      : [pathCodes[0], pathCodes[1], pathCodes[2]];

  const daemons: BreachDaemon[] = [
    {
      id: 1,
      label: 'DATAMINE_V1',
      sequence: d1Seq,
      rewardKind: 'shards',
      rewardText: `+${baseShardReward} 0x Shards`,
      shardReward: baseShardReward,
    },
    {
      id: 2,
      label: 'BREACH_SURGE',
      sequence: d2Seq,
      rewardKind: 'surge',
      rewardText: '30s ×2.0 BPS Surge',
      shardReward: 0,
    },
    {
      id: 3,
      label: 'ROOTKIT_MASTER',
      sequence: d3Seq,
      rewardKind: 'master',
      rewardText: '+100% 0x Shards & +20s BPS',
      shardReward: baseShardReward,
    },
  ];

  return {
    grid,
    bufferSize,
    timerSec: (bufferSize === 5 ? 25 : 20) + Math.max(0, bonusTimerSec),
    daemons,
    solutionPath: path,
  };
}

export function isValidNextCell(
  selectedPath: readonly BreachCell[],
  row: number,
  col: number,
): boolean {
  if (row < 0 || row >= BREACH_GRID_SIZE || col < 0 || col >= BREACH_GRID_SIZE) {
    return false;
  }
  if (selectedPath.some((c) => c.row === row && c.col === col)) {
    return false;
  }
  if (selectedPath.length === 0) {
    return row === 0;
  }
  const prev = selectedPath[selectedPath.length - 1];
  const selectingColumn = selectedPath.length % 2 === 1;
  return selectingColumn ? col === prev.col : row === prev.row;
}

export function containsSubsequence(
  buffer: readonly HexCode[],
  sequence: readonly HexCode[],
): boolean {
  if (sequence.length === 0) return true;
  if (buffer.length < sequence.length) return false;
  for (let i = 0; i <= buffer.length - sequence.length; i += 1) {
    let matched = true;
    for (let j = 0; j < sequence.length; j += 1) {
      if (buffer[i + j] !== sequence[j]) {
        matched = false;
        break;
      }
    }
    if (matched) return true;
  }
  return false;
}

export function evaluateBreachBuffer(
  buffer: readonly HexCode[],
  daemons: readonly BreachDaemon[],
): boolean[] {
  return daemons.map((d) => containsSubsequence(buffer, d.sequence));
}

export function getDaemonMatchProgress(
  buffer: readonly HexCode[],
  sequence: readonly HexCode[],
): number {
  if (containsSubsequence(buffer, sequence)) return sequence.length;
  // Longest suffix of buffer matching a prefix of sequence
  const maxLen = Math.min(buffer.length, sequence.length - 1);
  for (let len = maxLen; len > 0; len -= 1) {
    let ok = true;
    for (let i = 0; i < len; i += 1) {
      if (buffer[buffer.length - len + i] !== sequence[i]) {
        ok = false;
        break;
      }
    }
    if (ok) return len;
  }
  return 0;
}
