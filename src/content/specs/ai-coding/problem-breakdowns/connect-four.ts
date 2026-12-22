import type { CodingSpec } from '@/content/specs/types';
import type { AlgoTrace, Frame, Tone } from '@/visuals/algo/types';

interface Input {
  board: string[];
  player: string;
  depth: number;
}

const ORDER = [3, 2, 4, 1, 5, 0, 6];
const EMPTY = '.......';

const trace: AlgoTrace<Input> = {
  presets: [
    { label: 'Build a double threat', input: { board: [EMPTY, EMPTY, EMPTY, EMPTY, '..YY...', '..RR...'], player: 'R', depth: 3 } },
    { label: 'Must block', input: { board: [EMPTY, EMPTY, EMPTY, EMPTY, 'RR.....', 'YYY....'], player: 'R', depth: 2 } },
    { label: 'Win now', input: { board: [EMPTY, EMPTY, EMPTY, EMPTY, 'YYY....', 'RRR....'], player: 'R', depth: 1 } },
  ],
  validate: ({ board, player, depth }) => {
    if (!Array.isArray(board) || board.length !== 6 || board.some((row) => !/^[RY.]{7}$/.test(row))) return 'The board is 6 strings of 7 characters: R, Y or a dot.';
    if (board.some((row, r) => [...row].some((ch, c) => ch !== '.' && r < 5 && board[r + 1][c] === '.'))) return 'A disc cannot float above an empty cell.';
    if (board[0] !== EMPTY && [...board[0]].every((ch) => ch !== '.')) return 'At least one column must be open.';
    if (player !== 'R' && player !== 'Y') return 'The player is R or Y.';
    return Number.isInteger(depth) && depth >= 1 && depth <= 5 ? null : 'Use a depth from 1 to 5.';
  },
  frames: ({ board, player, depth }) => {
    const frames: Frame[] = [];
    const grid = board.map((row) => [...row]);
    const scores: (number | string)[] = new Array(7).fill('?');
    let visited = 0;
    let bestCol = -1;
    let bestScore = -1000;

    const drop = (col: number, p: string): number => {
      for (let r = 5; r >= 0; r--)
        if (grid[r][col] === '.') {
          grid[r][col] = p;
          return r;
        }
      return -1;
    };
    const wins = (row: number, col: number): boolean => {
      const p = grid[row][col];
      return [[0, 1], [1, 0], [1, 1], [1, -1]].some(([dr, dc]) => {
        let n = 1;
        for (const s of [1, -1]) {
          let r = row + dr * s;
          let c = col + dc * s;
          while (grid[r]?.[c] === p) {
            n++;
            r += dr * s;
            c += dc * s;
          }
        }
        return n >= 4;
      });
    };

    const show = (title: string, note: string, code: Frame['code'], marks: [number, number, Tone][] = [], done = false) => {
      const tones: Record<string, Tone> = {};
      for (const [r, c, tone] of marks) tones[`${r},${c}`] = tone;
      frames.push({
        title,
        note,
        code,
        panels: [
          { kind: 'grid', label: `${player} to move`, cells: grid.map((row) => row.map((ch) => (ch === '.' ? '' : ch))), tones, colLabels: ['0', '1', '2', '3', '4', '5', '6'] },
          {
            kind: 'array',
            label: 'Score of each column (+ win, 0 unknown, − loss)',
            values: [...scores],
            tones: bestCol >= 0 ? { [bestCol]: 'done' } : {},
          },
        ],
        vars: { depth, positions: visited },
        ...(done ? { result: bestCol } : {}),
      });
    };

    // Same search as the solution; `refute` remembers the reply that caused the last cut.
    let refute: [number, number] | null = null;
    const search = (me: string, you: string, d: number, alpha: number, beta: number, level: number): number => {
      visited++;
      if (d === 0 || ORDER.every((c) => grid[0][c] !== '.')) return 0;
      for (const col of ORDER) {
        const row = drop(col, me);
        if (row < 0) continue;
        const score = wins(row, col) ? d : -search(you, me, d - 1, -beta, -alpha, level + 1);
        grid[row][col] = '.';
        alpha = Math.max(alpha, score);
        if (alpha >= beta) {
          if (level === 1) refute = [row, col];
          break;
        }
      }
      return alpha;
    };

    const other = player === 'R' ? 'Y' : 'R';
    show('Try the centre first', `Columns are tried in the order ${ORDER.join(', ')}. Strong moves found early make later cuts happen sooner.`, { ts: 'let bestScore = -1000;', py: 'best_col, best_score = -1, -1000' });
    for (const col of ORDER) {
      const row = drop(col, player);
      if (row < 0) continue;
      refute = null;
      const won = wins(row, col);
      const before = bestScore;
      const score = won ? depth : -search(other, player, depth - 1, -1000, -before, 1);
      const cut = refute as [number, number] | null;
      if (score > bestScore) {
        bestScore = score;
        bestCol = col;
        scores[col] = score;
        show(
          won ? `Column ${col} wins at once` : `Column ${col} scores ${score}: new best`,
          won ? 'Four in a row. Nothing can beat a win this soon.' : score > 0 ? 'Every reply was searched and the win still arrives.' : score === 0 ? 'No forced result within this depth.' : 'A losing move, but the only one seen so far.',
          { ts: 'if (score > bestScore) [bestCol, bestScore] = [col, score];', py: 'best_col, best_score = col, score' },
          [[row, col, 'active']]
        );
      } else {
        scores[col] = `≤${score}`;
        const marks: [number, number, Tone][] = [[row, col, 'active']];
        if (cut) {
          grid[cut[0]][cut[1]] = other;
          marks.push([cut[0], cut[1], 'bad']);
        }
        show(
          cut ? `Column ${col}: reply ${cut[1]} refutes it` : `Column ${col} is no better`,
          cut ? `This one reply proves the move cannot beat ${before}, so the other replies are skipped.` : `It cannot beat ${before}, and ties keep the earlier column.`,
          { ts: 'if (alpha >= beta) break;', py: 'if alpha >= beta:' },
          marks
        );
        if (cut) grid[cut[0]][cut[1]] = '.';
      }
      grid[row][col] = '.';
    }
    show(`Play column ${bestCol}`, `Best score ${bestScore} after ${visited} positions below the root.`, { ts: 'return bestCol;', py: 'return best_col' }, [], true);
    return frames;
  },
};

const boardPy = `ROWS, COLS = 6, 7
ORDER = [3, 2, 4, 1, 5, 0, 6]  # centre first

def drop(grid: list, col: int, player: str) -> int:
    """Put a disc in the column. Returns its row, or -1 if the column is full."""
    for row in range(ROWS - 1, -1, -1):
        if grid[row][col] == ".":
            grid[row][col] = player
            return row
    return -1

def is_win(grid: list, row: int, col: int) -> bool:
    """Does the disc at (row, col) complete a line of four?"""
    player = grid[row][col]
    for dr, dc in ((0, 1), (1, 0), (1, 1), (1, -1)):
        run = 1
        for sign in (1, -1):
            r, c = row + dr * sign, col + dc * sign
            while 0 <= r < ROWS and 0 <= c < COLS and grid[r][c] == player:
                run += 1
                r, c = r + dr * sign, c + dc * sign
        if run >= 4:
            return True
    return False
`;

const boardTs = `export const ROWS = 6;
export const COLS = 7;
export const ORDER = [3, 2, 4, 1, 5, 0, 6]; // centre first

/** Put a disc in the column. Returns its row, or -1 if the column is full. */
export function drop(grid: string[][], col: number, player: string): number {
  for (let row = ROWS - 1; row >= 0; row--) {
    if (grid[row][col] === '.') {
      grid[row][col] = player;
      return row;
    }
  }
  return -1;
}

/** Does the disc at (row, col) complete a line of four? */
export function isWin(grid: string[][], row: number, col: number): boolean {
  const player = grid[row][col];
  for (const [dr, dc] of [[0, 1], [1, 0], [1, 1], [1, -1]]) {
    let run = 1;
    for (const sign of [1, -1]) {
      let r = row + dr * sign;
      let c = col + dc * sign;
      while (r >= 0 && r < ROWS && c >= 0 && c < COLS && grid[r][c] === player) {
        run++;
        r += dr * sign;
        c += dc * sign;
      }
    }
    if (run >= 4) return true;
  }
  return false;
}
`;

const t = (id: string, name: string, bottom: string[], depth: number, expected: number, player = 'R') => {
  const board = [...new Array(6 - bottom.length).fill(EMPTY), ...bottom];
  return { id, name, inputDisplay: `rows ${JSON.stringify(bottom)} (bottom last), ${player}, depth ${depth}`, args: [board, player, depth], expected };
};

const spec: CodingSpec = {
  id: 'ai-coding/problem-breakdowns/connect-four',
  title: 'Best column in four in a row',
  entryFnName: 'bestMove',
  defaultLang: 'python',
  starterFiles: {
    python: [
      { path: 'board.py', content: boardPy },
      {
        path: 'solution.py',
        content: `from board import ORDER, drop, is_win

def best_move(board: list[str], player: str, depth: int) -> int:
    """Best column for player, looking depth discs ahead. Ties go to the centre."""
    grid = [list(row) for row in board]
    other = "Y" if player == "R" else "R"

    def search(me: str, you: str, d: int, alpha: int, beta: int) -> int:
        if d == 0 or all(grid[0][c] != "." for c in ORDER):
            return 0
        for c in ORDER:
            r = drop(grid, c, me)
            if r < 0:
                continue
            value = d if is_win(grid, r, c) else -search(you, me, d - 1, -beta, -alpha)
            grid[r][c] = "."
            alpha = max(alpha, value)
            if alpha >= beta:
                break
        return alpha

    best_col, best_score = -1, -1000
    for col in ORDER:
        row = drop(grid, col, player)
        if row < 0:
            continue
        if is_win(grid, row, col):
            score = depth
        else:
            score = -search(other, player, depth - 1, -1000, -best_score)
        grid[row][col] = "."
        if score > best_score:
            best_col, best_score = col, score
    return best_col
`,
      },
    ],
    typescript: [
      { path: 'board.ts', content: boardTs },
      {
        path: 'solution.ts',
        content: `import { ORDER, drop, isWin } from './board';

export function bestMove(board: string[], player: string, depth: number): number {
  const grid = board.map((row) => row.split(''));
  const other = player === 'R' ? 'Y' : 'R';

  const search = (me: string, you: string, d: number, alpha: number, beta: number): number => {
    if (d === 0 || ORDER.every((c) => grid[0][c] !== '.')) return 0;
    for (const c of ORDER) {
      const r = drop(grid, c, me);
      if (r < 0) continue;
      const value = isWin(grid, r, c) ? d : -search(you, me, d - 1, -beta, -alpha);
      grid[r][c] = '.';
      alpha = Math.max(alpha, value);
      if (alpha >= beta) break;
    }
    return alpha;
  };

  let bestCol = -1;
  let bestScore = -1000;
  for (const col of ORDER) {
    const row = drop(grid, col, player);
    if (row < 0) continue;
    const score = isWin(grid, row, col) ? depth : -search(other, player, depth - 1, -1000, -bestScore);
    grid[row][col] = '.';
    if (score > bestScore) [bestCol, bestScore] = [col, score];
  }
  return bestCol;
}
`,
      },
    ],
  },
  testCases: [
    t('win', 'Win in one', ['YYY....', 'RRR....'], 1, 3),
    t('block', 'Block the threat', ['RR.....', 'YYY....'], 2, 3),
    t('both', 'Winning beats blocking', ['YYY....', 'RRR....'], 4, 3),
    t('fork', 'Two threats at once', ['..YY...', '..RR...'], 3, 4),
    t('vertical', 'Vertical win', ['Y.....R', 'Y.....R', 'Y.....R'], 2, 6),
    t('diagonal', 'Diagonal win', ['..RY...', '.RYR...', 'RYYR..Y'], 1, 3),
    t('full', 'Centre column is full', ['...Y...', '...R...', '...Y...', '...R...', '...Y...', '...R...'], 1, 2),
    t('empty', 'Empty board', [], 4, 3),
  ],
  complexity: { bruteForce: 'O(7^d) time, O(d) stack', optimal: 'About O(7^(d/2)) at best with alpha-beta, O(d) stack' },
  trace,
};

export default spec;
