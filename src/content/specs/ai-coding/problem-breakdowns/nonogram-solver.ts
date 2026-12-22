import type { CodingSpec } from '@/content/specs/types';
import type { AlgoTrace, Frame, Tone } from '@/visuals/algo/types';

interface Input {
  rows: number[][];
  cols: number[][];
}

/** Every full line that matches the clue and the known cells, reduced to what they agree on. */
function deduce(line: string, clue: number[]): string | null {
  const blocks = clue.filter((n) => n > 0);
  const found: string[] = [];
  const place = (prefix: string, j: number) => {
    if (j === blocks.length) {
      const full = prefix + '.'.repeat(line.length - prefix.length);
      if ([...full].every((ch, i) => line[i] === '?' || line[i] === ch)) found.push(full);
      return;
    }
    for (let at = prefix.length; at + blocks[j] <= line.length; at++) {
      const next = prefix + '.'.repeat(at - prefix.length) + '#'.repeat(blocks[j]);
      place(j < blocks.length - 1 ? next + '.' : next, j + 1);
    }
  };
  place('', 0);
  if (!found.length) return null;
  return [...line].map((_, i) => (found.every((f) => f[i] === found[0][i]) ? found[0][i] : '?')).join('');
}

const trace: AlgoTrace<Input> = {
  presets: [
    { label: 'Arrow, no guessing', input: { rows: [[1], [3], [5], [1], [1]], cols: [[1], [2], [5], [2], [1]] } },
    { label: 'Needs a guess', input: { rows: [[1], [1]], cols: [[1], [1]] } },
    { label: 'Impossible clues', input: { rows: [[2], [0]], cols: [[2], [0]] } },
  ],
  validate: ({ rows, cols }) => {
    const bad = (clues: number[][]) => !Array.isArray(clues) || clues.length < 1 || clues.length > 6 || clues.some((c) => !Array.isArray(c) || c.length > 3 || c.some((n) => !Number.isInteger(n) || n < 0 || n > 6));
    return bad(rows) || bad(cols) ? 'Use 1 to 6 rows and columns, each clue a short list of small whole numbers.' : null;
  },
  frames: ({ rows, cols }) => {
    const frames: Frame[] = [];
    const rowLabels = rows.map((c) => c.join(' '));
    const colLabels = cols.map((c) => c.join(' '));
    const show = (board: string[], title: string, note: string, code: Frame['code'], changed: string[] = [], lineCells: string[] = [], extra: Partial<Frame> = {}) => {
      if (frames.length >= 80 && !('result' in extra)) return;
      const tones: Record<string, Tone> = {};
      board.forEach((row, r) => [...row].forEach((ch, c) => (tones[`${r},${c}`] = ch === '#' ? 'done' : ch === '.' ? 'mute' : 'idle')));
      for (const k of lineCells) if (tones[k] === 'idle') tones[k] = 'compare';
      for (const k of changed) tones[k] = 'active';
      frames.push({
        title,
        note,
        code,
        panels: [{ kind: 'grid', label: 'Board (# filled, . empty)', cells: board.map((row) => [...row].map((ch) => (ch === '?' ? '' : ch))), tones, rowLabels, colLabels }],
        vars: { unknown: board.join('').split('?').length - 1 },
        ...extra,
      });
    };

    const propagate = (input: string[]): string[] | null => {
      const board = [...input];
      let changed = true;
      while (changed) {
        changed = false;
        for (let k = 0; k < rows.length + cols.length; k++) {
          const isRow = k < rows.length;
          const i = isRow ? k : k - rows.length;
          const name = `${isRow ? 'Row' : 'Column'} ${i}`;
          const cells = Array.from({ length: isRow ? cols.length : rows.length }, (_, j) => (isRow ? `${i},${j}` : `${j},${i}`));
          const line = isRow ? board[i] : board.map((row) => row[i]).join('');
          const clue = isRow ? rows[i] : cols[i];
          const next = deduce(line, clue);
          if (next === null) {
            show(board, `${name} can no longer fit ${clue.join(' ')}`, 'No placement agrees with the known cells, so this branch is dead.', { ts: 'if (next === null) return null;', py: 'if new is None:' }, [], cells);
            return null;
          }
          if (next === line) continue;
          const touched = cells.filter((_, j) => next[j] !== line[j]);
          cells.forEach((cell, j) => {
            const [r, c] = cell.split(',').map(Number);
            board[r] = board[r].slice(0, c) + next[j] + board[r].slice(c + 1);
          });
          changed = true;
          show(board, `${name}, clue ${clue.join(' ') || '0'}: ${touched.length} cell${touched.length > 1 ? 's' : ''} forced`, 'Every placement of this clue that fits the board agrees on the highlighted cells, so they are certain.', { ts: 'board = write(board, k, next);', py: 'write(board, k, new)' }, touched, cells);
        }
      }
      return board;
    };

    const search = (board: string[]): string[] | null => {
      const solved = propagate(board);
      if (!solved) return null;
      const at = solved.join('').indexOf('?');
      if (at < 0) return solved;
      const r = Math.floor(at / cols.length);
      const c = at % cols.length;
      for (const guess of ['#', '.']) {
        const trial = [...solved];
        trial[r] = trial[r].slice(0, c) + guess + trial[r].slice(c + 1);
        show(trial, `Stuck: guess ${guess === '#' ? 'filled' : 'empty'} at ${r},${c}`, 'No single line can decide anything more. Guess on a copy of the board, then propagate again.', { ts: 'trial[r] = trial[r].slice(0, c) + guess + trial[r].slice(c + 1);', py: 'trial[r][c] = guess' }, [`${r},${c}`]);
        const found = search(trial);
        if (found) return found;
      }
      return null;
    };

    const blank = rows.map(() => '?'.repeat(cols.length));
    show(blank, 'Every cell starts unknown', 'Three states per cell: unknown, filled, empty. Lines will take turns ruling things out.', { ts: "const blank = rows.map(() => '?'.repeat(cols.length));", py: 'blank = [["?"] * len(cols) for _ in rows]' });
    const result = search(blank);
    show(result ?? blank, result ? 'Solved' : 'No filling exists', result ? 'No unknown cells remain and every line still fits its clue.' : 'Every branch ended in a contradiction.', { ts: 'return search(blank);', py: 'return search(blank)' }, [], [], { result });
    return frames;
  },
};

const spec: CodingSpec = {
  id: 'ai-coding/problem-breakdowns/nonogram-solver',
  title: 'Nonogram Solver',
  entryFnName: 'solveNonogram',
  defaultLang: 'python',
  starterFiles: {
    python: [
      {
        path: 'line.py',
        content: `def solve_line(line, clue):
    """line is a list of "#", "." or "?". Returns it with forced cells filled in,
    or None when the clue cannot fit."""
    blocks = [b for b in clue if b > 0]
    n, k = len(line), len(blocks)
    memo = {}

    def moves(i, j):
        """Legal ways to continue: (cells written from i, next block index)."""
        if line[i] != "#":
            yield ".", j
        if j < k:
            end = i + blocks[j]
            if end <= n and "." not in line[i:end]:
                if end == n:
                    yield "#" * blocks[j], j + 1
                elif line[end] != "#":
                    yield "#" * blocks[j] + ".", j + 1

    def fits(i, j):
        if i == n:
            return j == k
        if (i, j) not in memo:
            memo[i, j] = any(fits(i + len(s), nj) for s, nj in moves(i, j))
        return memo[i, j]

    if not fits(0, 0):
        return None
    seen = [set() for _ in range(n)]
    states = [set() for _ in range(n + 1)]
    states[0].add(0)
    for i in range(n):
        for j in states[i]:
            for cells, nj in moves(i, j):
                if fits(i + len(cells), nj):
                    for offset, ch in enumerate(cells):
                        seen[i + offset].add(ch)
                    states[i + len(cells)].add(nj)
    return [s.pop() if len(s) == 1 else "?" for s in seen]
`,
      },
      {
        path: 'solution.py',
        content: `from line import solve_line


def solve_nonogram(rows: list[list[int]], cols: list[list[int]]) -> list[str] | None:
    """Filled cells as "#", empty as ".", one string per row. None if impossible."""
    clues = rows + cols

    def read(board, k):
        if k < len(rows):
            return board[k]
        return [row[k - len(rows)] for row in board]

    def write(board, k, line):
        for j, ch in enumerate(line):
            if k < len(rows):
                board[k][j] = ch
            else:
                board[j][k - len(rows)] = ch

    def propagate(board):
        changed = True
        while changed:
            changed = False
            for k, clue in enumerate(clues):
                old = read(board, k)
                new = solve_line(old, clue)
                if new is None:
                    return False
                if new != old:
                    write(board, k, new)
                    changed = True
        return True

    def search(board):
        if not propagate(board):
            return None
        for r, row in enumerate(board):
            if "?" in row:
                c = row.index("?")
                for guess in "#.":
                    trial = [list(line) for line in board]
                    trial[r][c] = guess
                    found = search(trial)
                    if found:
                        return found
                return None
        return ["".join(row) for row in board]

    blank = [["?"] * len(cols) for _ in rows]
    return search(blank)
`,
      },
    ],
    typescript: [
      {
        path: 'line.ts',
        content: `/** line holds '#', '.' or '?'. Returns it with forced cells filled in, or null if the clue cannot fit. */
export function solveLine(line: string, clue: number[]): string | null {
  const blocks = clue.filter((b) => b > 0);
  const n = line.length;
  const memo = new Map<string, boolean>();

  /** Legal ways to continue from cell i with block j: [cells written, next block]. */
  function moves(i: number, j: number): [string, number][] {
    const out: [string, number][] = [];
    if (line[i] !== '#') out.push(['.', j]);
    const end = i + blocks[j];
    if (j < blocks.length && end <= n && !line.slice(i, end).includes('.')) {
      if (end === n) out.push(['#'.repeat(blocks[j]), j + 1]);
      else if (line[end] !== '#') out.push(['#'.repeat(blocks[j]) + '.', j + 1]);
    }
    return out;
  }

  function fits(i: number, j: number): boolean {
    if (i === n) return j === blocks.length;
    const key = i + ',' + j;
    if (!memo.has(key)) memo.set(key, moves(i, j).some(([s, nj]) => fits(i + s.length, nj)));
    return memo.get(key)!;
  }

  if (!fits(0, 0)) return null;
  const seen = Array.from({ length: n }, () => new Set<string>());
  const states = Array.from({ length: n + 1 }, () => new Set<number>());
  states[0].add(0);
  for (let i = 0; i < n; i++) {
    for (const j of states[i]) {
      for (const [cells, nj] of moves(i, j)) {
        if (!fits(i + cells.length, nj)) continue;
        [...cells].forEach((ch, offset) => seen[i + offset].add(ch));
        states[i + cells.length].add(nj);
      }
    }
  }
  return seen.map((s) => (s.size === 1 ? [...s][0] : '?')).join('');
}
`,
      },
      {
        path: 'solution.ts',
        content: `import { solveLine } from './line';

export function solveNonogram(rows: number[][], cols: number[][]): string[] | null {
  const clues = [...rows, ...cols];
  const read = (board: string[], k: number) =>
    k < rows.length ? board[k] : board.map((row) => row[k - rows.length]).join('');

  function write(board: string[], k: number, line: string): string[] {
    const c = k - rows.length;
    if (c < 0) return board.map((row, r) => (r === k ? line : row));
    return board.map((row, r) => row.slice(0, c) + line[r] + row.slice(c + 1));
  }

  function propagate(board: string[]): string[] | null {
    let changed = true;
    while (changed) {
      changed = false;
      for (let k = 0; k < clues.length; k++) {
        const old = read(board, k);
        const next = solveLine(old, clues[k]);
        if (next === null) return null;
        if (next !== old) {
          board = write(board, k, next);
          changed = true;
        }
      }
    }
    return board;
  }

  function search(board: string[]): string[] | null {
    const solved = propagate(board);
    if (!solved) return null;
    const r = solved.findIndex((row) => row.includes('?'));
    if (r < 0) return solved;
    const c = solved[r].indexOf('?');
    for (const guess of '#.') {
      const trial = [...solved];
      trial[r] = trial[r].slice(0, c) + guess + trial[r].slice(c + 1);
      const found = search(trial);
      if (found) return found;
    }
    return null;
  }

  const blank = rows.map(() => '?'.repeat(cols.length));
  return search(blank);
}
`,
      },
    ],
  },
  testCases: [
    { id: 'arrow', name: 'Arrow 5×5', inputDisplay: 'rows [[1],[3],[5],[1],[1]], cols [[1],[2],[5],[2],[1]]', args: [[[1], [3], [5], [1], [1]], [[1], [2], [5], [2], [1]]], expected: ['..#..', '.###.', '#####', '..#..', '..#..'] },
    { id: 'one', name: 'One empty cell', inputDisplay: 'rows [[0]], cols [[0]]', args: [[[0]], [[0]]], expected: ['.'] },
    { id: 'guess', name: 'Two answers: filled first', inputDisplay: 'rows [[1],[1]], cols [[1],[1]]', args: [[[1], [1]], [[1], [1]]], expected: ['#.', '.#'] },
    { id: 'impossible', name: 'Clues disagree', inputDisplay: 'rows [[2],[0]], cols [[0],[0]]', args: [[[2], [0]], [[0], [0]]], expected: null },
    { id: 'gaps', name: 'Two blocks per line', inputDisplay: 'rows [[1,1],[3]], cols [[2],[1],[2]]', args: [[[1, 1], [3]], [[2], [1], [2]]], expected: ['#.#', '###'] },
    { id: 'wide', name: 'Not square', inputDisplay: 'rows [[4]], cols [[1],[1],[1],[1],[0]]', args: [[[4]], [[1], [1], [1], [1], [0]]], expected: ['####.'] },
  ],
  complexity: { bruteForce: 'O(2^(r·c)) boards to check', optimal: 'Exponential worst case; each line pass is polynomial' },
  trace,
};

export default spec;
