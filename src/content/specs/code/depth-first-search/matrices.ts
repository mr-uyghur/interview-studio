import type { CodingSpec } from '@/content/specs/types';
import { toneMap } from '@/visuals/algo/build';
import type { AlgoTrace, Frame } from '@/visuals/algo/types';

interface Input {
  grid: number[][];
}

const trace: AlgoTrace<Input> = {
  presets: [
    { label: 'Two beds', input: { grid: [[1, 1, 0, 0], [0, 1, 0, 1], [0, 0, 0, 1], [1, 0, 1, 1]] } },
    { label: 'Only corners touch', input: { grid: [[1, 0, 1], [0, 1, 0], [1, 0, 1]] } },
    { label: 'Nothing planted', input: { grid: [[0, 0], [0, 0]] } },
  ],
  validate: ({ grid }) =>
    !Array.isArray(grid) || grid.length < 1 || grid.length > 5 || !Array.isArray(grid[0]) || grid[0].length < 1 || grid[0].length > 6
      ? 'Use a grid of up to 5 rows and 6 columns.'
      : grid.some((row) => !Array.isArray(row) || row.length !== grid[0].length || row.some((v) => v !== 0 && v !== 1))
        ? 'Every row needs the same length, filled with 0 and 1.'
        : null,
  frames: ({ grid }) => {
    const frames: Frame[] = [];
    const rows = grid.length;
    const cols = grid[0].length;
    const seen = new Set<string>();
    const path: string[] = [];
    let finished = new Set<string>();
    let best = 0;

    const show = (title: string, note: string, code: Frame['code'], extra: Partial<Frame> = {}) => {
      const top = path[path.length - 1];
      frames.push({
        title,
        note,
        code,
        panels: [
          {
            kind: 'grid',
            label: 'Garden (1 = planted)',
            cells: grid,
            tones: toneMap(seen, 'compare', finished, 'done', top ? [top] : [], 'active'),
          },
          { kind: 'stack', label: 'Call stack (row,col)', items: path.map((k) => ({ id: k, value: k })) },
        ],
        vars: { counted: seen.size - finished.size, best },
        ...extra,
      });
    };

    const size = (r: number, c: number): number => {
      const key = `${r},${c}`;
      if (r < 0 || r >= rows || c < 0 || c >= cols || grid[r][c] === 0 || seen.has(key)) return 0;
      seen.add(key);
      path.push(key);
      show(`Count cell (${r},${c})`, 'Planted and new. Mark it, count 1, then ask the cells above, below, left and right.', { ts: 'seen.add(key);', py: 'seen.add((r, c))' });
      const total = 1 + size(r - 1, c) + size(r + 1, c) + size(r, c - 1) + size(r, c + 1);
      path.pop();
      return total;
    };

    show('A grid is already a graph', 'Each planted cell is a node. Its neighbours share a side with it, never just a corner.', { ts: 'let best = 0;', py: 'return max(size(r, c) for r in range(rows) for c in range(cols))' });
    show('Ask every cell in turn', `There are ${rows * cols} cells. Unplanted and already counted cells answer 0.`, { ts: 'best = Math.max(best, size(r, c));', py: 'return max(size(r, c) for r in range(rows) for c in range(cols))' });
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const found = size(r, c);
        if (found === 0) continue;
        const bigger = found > best;
        best = Math.max(best, found);
        finished = new Set(seen);
        show(
          `That bed has ${found} cell${found > 1 ? 's' : ''}${bigger ? ': the largest so far' : ''}`,
          'The counts from every branch have been added up. The scan moves on and skips all of these cells.',
          { ts: 'best = Math.max(best, size(r, c));', py: 'return max(size(r, c) for r in range(rows) for c in range(cols))' }
        );
      }
    }
    show(best ? `Largest bed: ${best}` : 'No planted cell', best ? 'Every cell has been asked, so no bed was missed.' : 'Every call returned 0.', { ts: 'return best;', py: 'return max(size(r, c) for r in range(rows) for c in range(cols))' }, { result: best });
    return frames;
  },
};

const spec: CodingSpec = {
  id: 'code/depth-first-search/matrices',
  title: 'Largest Garden Bed',
  entryFnName: 'largestBed',
  defaultLang: 'python',
  starterFiles: {
    python: [
      {
        path: 'solution.py',
        content: `def largest_bed(grid: list[list[int]]) -> int:
    """Cells in the biggest side-connected group of 1s."""
    rows, cols = len(grid), len(grid[0])
    seen = set()

    def size(r: int, c: int) -> int:
        if not (0 <= r < rows and 0 <= c < cols):
            return 0
        if grid[r][c] == 0 or (r, c) in seen:
            return 0
        seen.add((r, c))
        return 1 + size(r - 1, c) + size(r + 1, c) + size(r, c - 1) + size(r, c + 1)

    return max(size(r, c) for r in range(rows) for c in range(cols))
`,
      },
    ],
    typescript: [
      {
        path: 'solution.ts',
        content: `export function largestBed(grid: number[][]): number {
  const rows = grid.length;
  const cols = grid[0].length;
  const seen = new Set<string>();

  function size(r: number, c: number): number {
    if (r < 0 || r >= rows || c < 0 || c >= cols) return 0;
    const key = r + ',' + c;
    if (grid[r][c] === 0 || seen.has(key)) return 0;
    seen.add(key);
    return 1 + size(r - 1, c) + size(r + 1, c) + size(r, c - 1) + size(r, c + 1);
  }

  let best = 0;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      best = Math.max(best, size(r, c));
    }
  }
  return best;
}
`,
      },
    ],
  },
  testCases: [
    { id: 'two', name: 'Two beds', inputDisplay: '4×4', args: [[[1, 1, 0, 0], [0, 1, 0, 1], [0, 0, 0, 1], [1, 0, 1, 1]]], expected: 4 },
    { id: 'none', name: 'Nothing planted', inputDisplay: '[[0,0],[0,0]]', args: [[[0, 0], [0, 0]]], expected: 0 },
    { id: 'one', name: 'Single cell', inputDisplay: '[[1]]', args: [[[1]]], expected: 1 },
    { id: 'corners', name: 'Only corners touch', inputDisplay: '[[1,0,1],[0,1,0],[1,0,1]]', args: [[[1, 0, 1], [0, 1, 0], [1, 0, 1]]], expected: 1 },
    { id: 'full', name: 'All planted', inputDisplay: '3×3 of 1s', args: [[[1, 1, 1], [1, 1, 1], [1, 1, 1]]], expected: 9 },
    { id: 'row', name: 'One row', inputDisplay: '[[1,1,0,1,1,1]]', args: [[[1, 1, 0, 1, 1, 1]]], expected: 3 },
    { id: 'u', name: 'U shape', inputDisplay: '3×3 U', args: [[[1, 0, 1], [1, 0, 1], [1, 1, 1]]], expected: 7 },
  ],
  complexity: { bruteForce: 'O((rows × cols)²) time, searching again from every cell', optimal: 'O(rows × cols) time and space' },
  trace,
};

export default spec;
