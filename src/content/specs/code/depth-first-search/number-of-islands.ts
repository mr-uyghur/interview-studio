import type { CodingSpec } from '@/content/specs/types';
import { toneMap } from '@/visuals/algo/build';
import type { AlgoTrace, Frame } from '@/visuals/algo/types';

interface Input {
  grid: number[][];
}

const trace: AlgoTrace<Input> = {
  presets: [
    { label: 'Three islands', input: { grid: [[1, 1, 0, 0, 0], [1, 0, 0, 1, 0], [0, 0, 1, 1, 0], [1, 0, 0, 0, 0]] } },
    { label: 'A diagonal chain', input: { grid: [[1, 0, 0], [0, 1, 0], [0, 0, 1]] } },
    { label: 'All sea', input: { grid: [[0, 0, 0], [0, 0, 0]] } },
  ],
  validate: ({ grid }) =>
    !Array.isArray(grid) || grid.length < 1 || grid.length > 5 || !Array.isArray(grid[0]) || grid[0].length < 1 || grid[0].length > 6
      ? 'Use a map of up to 5 rows and 6 columns.'
      : grid.some((row) => !Array.isArray(row) || row.length !== grid[0].length || row.some((v) => v !== 0 && v !== 1))
        ? 'Every row needs the same length, filled with 0 and 1.'
        : null,
  frames: ({ grid: input }) => {
    const frames: Frame[] = [];
    const grid = input.map((row) => [...row]);
    const rows = grid.length;
    const cols = grid[0].length;
    const sunk = new Set<string>();
    let count = 0;

    const show = (title: string, note: string, code: Frame['code'], here: string | null, extra: Partial<Frame> = {}) => {
      frames.push({
        title,
        note,
        code,
        panels: [{ kind: 'grid', label: 'Map (1 = land, 0 = water or already counted)', cells: grid.map((row) => [...row]), tones: toneMap(sunk, 'done', here ? [here] : [], 'active') }],
        vars: { islands: count },
        ...extra,
      });
    };

    const sink = (r: number, c: number) => {
      if (r < 0 || r >= rows || c < 0 || c >= cols || grid[r][c] !== 1) return;
      grid[r][c] = 0;
      sunk.add(`${r},${c}`);
      show(`Sink (${r},${c})`, 'Overwrite it with 0. It belongs to the island just counted, so it must not start another one.', { ts: 'grid[r][c] = 0;', py: 'grid[r][c] = 0' }, `${r},${c}`);
      sink(r - 1, c);
      sink(r + 1, c);
      sink(r, c - 1);
      sink(r, c + 1);
    };

    show('Read the map row by row', 'Each time the scan lands on a 1, that is land no earlier island reached.', { ts: 'let count = 0;', py: 'count = 0' }, null);
    for (let r = 0; r < rows; r++) {
      show(`Scan row ${r}`, grid[r].includes(1) ? 'There is still a 1 in this row.' : 'No 1 is left in this row, so nothing new starts here.', { ts: 'for (let c = 0; c < cols; c++) {', py: 'for c in range(cols):' }, null);
      for (let c = 0; c < cols; c++) {
        if (grid[r][c] !== 1) continue;
        count++;
        show(`Land at (${r},${c}): island ${count}`, 'Count it now, then erase the whole island so none of its other cells gets counted.', { ts: 'count++;', py: 'count += 1' }, `${r},${c}`);
        sink(r, c);
      }
    }
    show(`${count} island${count === 1 ? '' : 's'}`, 'Every land cell was sunk by exactly one search, and each search was counted once.', { ts: 'return count;', py: 'return count' }, null, { result: count });
    return frames;
  },
};

const spec: CodingSpec = {
  id: 'code/depth-first-search/number-of-islands',
  title: 'Number of Islands',
  entryFnName: 'numIslands',
  defaultLang: 'python',
  starterFiles: {
    python: [
      {
        path: 'solution.py',
        content: `def num_islands(grid: list[list[int]]) -> int:
    """Count side-connected groups of 1s. Erases the grid as it goes."""
    rows, cols = len(grid), len(grid[0])

    def sink(r: int, c: int) -> None:
        if not (0 <= r < rows and 0 <= c < cols) or grid[r][c] != 1:
            return
        grid[r][c] = 0
        sink(r - 1, c)
        sink(r + 1, c)
        sink(r, c - 1)
        sink(r, c + 1)

    count = 0
    for r in range(rows):
        for c in range(cols):
            if grid[r][c] == 1:
                count += 1
                sink(r, c)

    return count
`,
      },
    ],
    typescript: [
      {
        path: 'solution.ts',
        content: `export function numIslands(grid: number[][]): number {
  const rows = grid.length;
  const cols = grid[0].length;

  function sink(r: number, c: number): void {
    if (r < 0 || r >= rows || c < 0 || c >= cols || grid[r][c] !== 1) return;
    grid[r][c] = 0;
    sink(r - 1, c);
    sink(r + 1, c);
    sink(r, c - 1);
    sink(r, c + 1);
  }

  let count = 0;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (grid[r][c] === 1) {
        count++;
        sink(r, c);
      }
    }
  }

  return count;
}
`,
      },
    ],
  },
  testCases: [
    { id: 'three', name: 'Three islands', inputDisplay: '4×5', args: [[[1, 1, 0, 0, 0], [1, 0, 0, 1, 0], [0, 0, 1, 1, 0], [1, 0, 0, 0, 0]]], expected: 3 },
    { id: 'sea', name: 'All sea', inputDisplay: '[[0,0,0],[0,0,0]]', args: [[[0, 0, 0], [0, 0, 0]]], expected: 0 },
    { id: 'one', name: 'One cell of land', inputDisplay: '[[1]]', args: [[[1]]], expected: 1 },
    { id: 'diag', name: 'Diagonal chain', inputDisplay: '[[1,0,0],[0,1,0],[0,0,1]]', args: [[[1, 0, 0], [0, 1, 0], [0, 0, 1]]], expected: 3 },
    { id: 'u', name: 'Arms joined at the bottom', inputDisplay: '3×3 U', args: [[[1, 0, 1], [1, 0, 1], [1, 1, 1]]], expected: 1 },
    { id: 'ring', name: 'Ring with a lake and an islet', inputDisplay: '5×5', args: [[[1, 1, 1, 1, 1], [1, 0, 0, 0, 1], [1, 0, 1, 0, 1], [1, 0, 0, 0, 1], [1, 1, 1, 1, 1]]], expected: 2 },
  ],
  complexity: { bruteForce: 'O((rows × cols)²) time, flooding again from every land cell', optimal: 'O(rows × cols) time and space' },
  trace,
};

export default spec;
