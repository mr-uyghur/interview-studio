import type { CodingSpec } from '@/content/specs/types';
import { toneMap } from '@/visuals/algo/build';
import type { AlgoTrace, Frame } from '@/visuals/algo/types';

interface Input {
  moves: number[];
}

const ROWS = 6;
const COLS = 7;
const DIRECTIONS: [number, number, string][] = [
  [0, 1, 'along the row'],
  [1, 0, 'up the column'],
  [1, 1, 'on the rising diagonal'],
  [1, -1, 'on the falling diagonal'],
];

/** Red moves first and the players alternate. */
const calls = (moves: number[]): [string[], unknown[][]] => [
  ['Game', ...moves.map(() => 'play')],
  [[], ...moves.map((col, i) => [i % 2 === 0 ? 'R' : 'Y', col])],
];

const trace: AlgoTrace<Input> = {
  presets: [
    { label: 'Diagonal win', input: { moves: [0, 1, 1, 2, 3, 2, 2, 3, 4, 3, 3] } },
    { label: 'Gap filled in the middle', input: { moves: [1, 1, 2, 2, 4, 4, 3] } },
    { label: 'Full column', input: { moves: [3, 3, 3, 3, 3, 3, 3] } },
  ],
  validate: ({ moves }) =>
    !Array.isArray(moves) || moves.length < 1 || moves.length > 20 || moves.some((c) => !Number.isInteger(c) || c < 0 || c >= COLS)
      ? 'Use 1 to 20 columns, each from 0 to 6. Red goes first.'
      : null,
  args: ({ moves }) => calls(moves),
  frames: ({ moves }) => {
    const frames: Frame[] = [];
    const grid: (string | null)[][] = Array.from({ length: ROWS }, () => Array(COLS).fill(null));
    const results: unknown[] = [null];
    let turn = 'R';
    let over = false;

    // The model keeps row 0 at the bottom; the screen draws it last.
    const key = (r: number, c: number) => `${ROWS - 1 - r},${c}`;
    const show = (title: string, note: string, code: Frame['code'], current: string[] = [], line: string[] = [], tone: 'compare' | 'done' | 'bad' = 'compare') => {
      frames.push({
        title,
        note,
        code,
        panels: [
          {
            kind: 'grid',
            label: 'Board (R red, Y yellow)',
            cells: [...grid].reverse().map((row) => row.map((v) => v ?? '·')),
            tones: toneMap(line, tone, current, tone === 'done' ? 'done' : tone === 'bad' ? 'bad' : 'active'),
            colLabels: ['0', '1', '2', '3', '4', '5', '6'],
          },
        ],
        vars: { turn },
      });
    };

    for (const col of moves) {
      const player = turn === 'R' ? 'Red' : 'Yellow';
      const mover = results.length % 2 === 1 ? 'R' : 'Y';
      const row = grid.findIndex((r) => r[col] === null);
      if (over || mover !== turn || row < 0) {
        results.push('rejected');
        show(`Rejected: column ${col}`, over ? 'The game is over.' : mover !== turn ? 'It is not that player\'s turn.' : 'The column is full. The board and the turn stay as they were.', { ts: "if (row === null) return 'rejected';", py: 'return "rejected"@@2' }, [], grid.map((_, r) => key(r, col)), 'bad');
        continue;
      }
      grid[row][col] = turn;
      const disc = turn;
      let longest = 1;
      let winning: string[] | null = null;
      const seen: { name: string; cells: string[] }[] = [];
      for (const [dr, dc, name] of DIRECTIONS) {
        const cells = [key(row, col)];
        for (const s of [1, -1]) {
          let r = row + dr * s;
          let c = col + dc * s;
          while (r >= 0 && r < ROWS && c >= 0 && c < COLS && grid[r][c] === disc) {
            cells.push(key(r, c));
            r += dr * s;
            c += dc * s;
          }
        }
        seen.push({ name, cells });
        longest = Math.max(longest, cells.length);
        if (cells.length >= 4) {
          winning = cells;
          break;
        }
      }
      if (winning) {
        over = true;
        results.push('win');
        show(`${player} drops into column ${col}`, 'Only lines through this new disc can have changed, so check just those four.', { ts: 'const row = this.board.drop(col, player);', py: 'row = self.board.drop(col, player)' }, [key(row, col)]);
        for (const s of seen) {
          const hit = s.cells.length >= 4;
          show(`${s.cells.length} ${s.name}${hit ? ': that wins' : ''}`, hit ? 'Four or more in one direction ends the game.' : 'Count one way, then the other, and add the new disc. Not enough yet.', { ts: 'const run = 1 + this.board.count(row, col, dr, dc) + this.board.count(row, col, -dr, -dc);', py: 'run = 1 + self.board.count(row, col, dr, dc) + self.board.count(row, col, -dr, -dc)' }, [key(row, col)], s.cells, hit ? 'done' : 'compare');
        }
      } else {
        results.push('ok');
        turn = turn === 'R' ? 'Y' : 'R';
        const best = seen.reduce((a, b) => (b.cells.length > a.cells.length ? b : a));
        show(`${player} in column ${col}: longest line is ${longest}`, `The disc lands on the lowest empty row. ${longest > 1 ? `Best is ${longest} ${best.name}.` : 'It touches none of its own.'} The turn passes.`, { ts: "this.turn = player === 'R' ? 'Y' : 'R';", py: 'self.turn = "Y" if player == "R" else "R"' }, [key(row, col)], longest > 1 ? best.cells : []);
      }
    }
    frames[frames.length - 1].result = results;
    return frames;
  },
};

const game = (moves: [string, number, string][], ctor: number[] = []) => ({
  args: [['Game', ...moves.map(() => 'play')], [ctor, ...moves.map((m) => [m[0], m[1]])]],
  expected: [null, ...moves.map((m) => m[2])],
});

/** Alternating moves from column numbers, all 'ok' except the listed results. */
const alt = (cols: number[], last: string) =>
  cols.map((c, i): [string, number, string] => [i % 2 === 0 ? 'R' : 'Y', c, i === cols.length - 1 ? last : 'ok']);

const spec: CodingSpec = {
  id: 'low-level-design/problem-breakdowns/connect-four',
  title: 'Connect Four',
  entryFnName: 'Game',
  defaultLang: 'python',
  io: { className: 'Game' },
  starterFiles: {
    python: [
      {
        path: 'board.py',
        content: `DIRECTIONS = [(0, 1), (1, 0), (1, 1), (1, -1)]


class Board:
    """Cells and gravity. Knows nothing about turns. Row 0 is the bottom."""

    def __init__(self, rows: int, cols: int):
        self.rows = rows
        self.cols = cols
        self.grid = [[None] * cols for _ in range(rows)]

    def drop(self, col: int, disc: str):
        """Returns the row the disc landed in, or None if it cannot go there."""
        if not 0 <= col < self.cols:
            return None
        for row in range(self.rows):
            if self.grid[row][col] is None:
                self.grid[row][col] = disc
                return row
        return None

    def count(self, row: int, col: int, dr: int, dc: int) -> int:
        """Matching discs from (row, col) going one way, not counting itself."""
        disc = self.grid[row][col]
        n = 0
        r, c = row + dr, col + dc
        while 0 <= r < self.rows and 0 <= c < self.cols and self.grid[r][c] == disc:
            n += 1
            r, c = r + dr, c + dc
        return n
`,
      },
      {
        path: 'solution.py',
        content: `from board import DIRECTIONS, Board


class Game:
    """Turn order and the end of the game. Players are "R" and "Y"."""

    def __init__(self, rows: int = 6, cols: int = 7, need: int = 4):
        self.board = Board(rows, cols)
        self.need = need
        self.turn = "R"
        self.empty = rows * cols
        self.over = False

    def play(self, player: str, col: int) -> str:
        """Returns "ok", "win", "draw" or "rejected"."""
        if self.over or player != self.turn:
            return "rejected"
        row = self.board.drop(col, player)
        if row is None:
            return "rejected"
        self.empty -= 1
        if self._wins(row, col):
            self.over = True
            return "win"
        if self.empty == 0:
            self.over = True
            return "draw"
        self.turn = "Y" if player == "R" else "R"
        return "ok"

    def _wins(self, row: int, col: int) -> bool:
        for dr, dc in DIRECTIONS:
            run = 1 + self.board.count(row, col, dr, dc) + self.board.count(row, col, -dr, -dc)
            if run >= self.need:
                return True
        return False
`,
      },
    ],
    typescript: [
      {
        path: 'board.ts',
        content: `export type Disc = 'R' | 'Y';
export const DIRECTIONS = [[0, 1], [1, 0], [1, 1], [1, -1]];

/** Cells and gravity. Knows nothing about turns. Row 0 is the bottom. */
export class Board {
  private grid: (Disc | null)[][];

  constructor(readonly rows: number, readonly cols: number) {
    this.grid = Array.from({ length: rows }, () => Array(cols).fill(null));
  }

  /** Returns the row the disc landed in, or null if it cannot go there. */
  drop(col: number, disc: Disc): number | null {
    if (col < 0 || col >= this.cols) return null;
    for (let row = 0; row < this.rows; row++) {
      if (this.grid[row][col] === null) {
        this.grid[row][col] = disc;
        return row;
      }
    }
    return null;
  }

  /** Matching discs from (row, col) going one way, not counting itself. */
  count(row: number, col: number, dr: number, dc: number): number {
    const disc = this.grid[row][col];
    let n = 0;
    let r = row + dr;
    let c = col + dc;
    while (r >= 0 && r < this.rows && c >= 0 && c < this.cols && this.grid[r][c] === disc) {
      n++;
      r += dr;
      c += dc;
    }
    return n;
  }
}
`,
      },
      {
        path: 'solution.ts',
        content: `import { Board, DIRECTIONS, Disc } from './board';

/** Turn order and the end of the game. */
export class Game {
  private board: Board;
  private turn: Disc = 'R';
  private empty: number;
  private over = false;

  constructor(rows = 6, cols = 7, private need = 4) {
    this.board = new Board(rows, cols);
    this.empty = rows * cols;
  }

  play(player: Disc, col: number): string {
    if (this.over || player !== this.turn) return 'rejected';
    const row = this.board.drop(col, player);
    if (row === null) return 'rejected';
    this.empty--;
    if (this.wins(row, col)) {
      this.over = true;
      return 'win';
    }
    if (this.empty === 0) {
      this.over = true;
      return 'draw';
    }
    this.turn = player === 'R' ? 'Y' : 'R';
    return 'ok';
  }

  private wins(row: number, col: number): boolean {
    for (const [dr, dc] of DIRECTIONS) {
      const run = 1 + this.board.count(row, col, dr, dc) + this.board.count(row, col, -dr, -dc);
      if (run >= this.need) return true;
    }
    return false;
  }
}
`,
      },
    ],
  },
  testCases: [
    { id: 'row', name: 'Gap filled mid-row', inputDisplay: '1,1,2,2,4,4,3', ...game(alt([1, 1, 2, 2, 4, 4, 3], 'win')) },
    { id: 'col', name: 'Four in a column', inputDisplay: '0,1,0,1,0,1,0', ...game(alt([0, 1, 0, 1, 0, 1, 0], 'win')) },
    { id: 'diag', name: 'Diagonal', inputDisplay: '11 moves', ...game(alt([0, 1, 1, 2, 3, 2, 2, 3, 4, 3, 3], 'win')) },
    { id: 'turn', name: 'Out of turn', inputDisplay: 'Y first', ...game([['Y', 0, 'rejected'], ['R', 0, 'ok'], ['R', 1, 'rejected'], ['Y', 7, 'rejected'], ['Y', -1, 'rejected'], ['Y', 1, 'ok']]) },
    { id: 'full', name: 'Full column', inputDisplay: 'column 3 x7', ...game([...alt([3, 3, 3, 3, 3, 3], 'ok'), ['R', 3, 'rejected'], ['R', 2, 'ok']]) },
    { id: 'draw', name: 'Draw and after', inputDisplay: '1 x 2 board', ...game([['R', 0, 'ok'], ['Y', 1, 'draw'], ['R', 0, 'rejected']], [1, 2]) },
    { id: 'last', name: 'Win on the last cell', inputDisplay: '1 row, need 2', ...game([['R', 0, 'ok'], ['Y', 2, 'ok'], ['R', 1, 'win']], [1, 3, 2]) },
  ],
  complexity: { bruteForce: 'O(rows × cols) per move to rescan the board', optimal: 'O(k) per move to check lines through the new disc' },
  trace,
};

export default spec;
