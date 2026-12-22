import type { CodingSpec } from '@/content/specs/types';
import { toneMap } from '@/visuals/algo/build';
import type { AlgoTrace, Frame } from '@/visuals/algo/types';

interface Input {
  mat: number[][];
}

const trace: AlgoTrace<Input> = {
  presets: [
    { label: 'Two zeros', input: { mat: [[0, 1, 1, 1], [1, 1, 1, 1], [1, 1, 1, 0]] } },
    { label: 'One zero in a corner', input: { mat: [[1, 1, 1], [1, 1, 1], [1, 1, 0]] } },
    { label: 'All zeros', input: { mat: [[0, 0], [0, 0]] } },
    { label: 'No zero at all', input: { mat: [[1, 1], [1, 1]] } },
  ],
  validate: ({ mat }) =>
    !Array.isArray(mat) || mat.length < 1 || mat.length > 4 || !mat.every((r) => Array.isArray(r) && r.length === mat[0].length && r.length >= 1 && r.length <= 5)
      ? 'Use a rectangle of up to 4 rows and 5 columns.'
      : mat.some((r) => r.some((v) => v !== 0 && v !== 1))
        ? 'Cells must be 0 or 1.'
        : null,
  frames: ({ mat }) => {
    const frames: Frame[] = [];
    const rows = mat.length;
    const cols = mat[0].length;
    const dist: number[][] = mat.map((r) => r.map((v) => (v === 0 ? 0 : -1)));
    const queue: [number, number][] = [];
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) if (mat[r][c] === 0) queue.push([r, c]);
    const done: string[] = [];
    let level = 0;
    let current: string | null = null;

    const show = (title: string, note: string, code: Frame['code'], added: string[] = [], extra: Partial<Frame> = {}) => {
      const now = queue.filter(([r, c]) => dist[r][c] === level).length;
      frames.push({
        title,
        note,
        code,
        panels: [
          {
            kind: 'grid',
            label: 'Distance to the nearest 0 (? = not reached)',
            cells: dist.map((r) => r.map((v) => (v < 0 ? '?' : v))),
            tones: toneMap(done, 'done', queue.map(String), 'compare', queue.filter(([r, c]) => dist[r][c] === level).map(String), 'alt', added, 'compare', current ? [current] : [], 'active'),
          },
          {
            kind: 'queue',
            label: `Queue (row,col) · level ${level}: ${now} left, ${queue.length - now} for level ${level + 1}`,
            items: queue.map(([r, c]) => ({ id: `${r},${c}`, value: `${r},${c}`, tone: dist[r][c] === level ? ('alt' as const) : ('compare' as const) })),
          },
        ],
        vars: { level },
        ...extra,
      });
    };

    show(queue.length ? `Queue all ${queue.length} zero${queue.length > 1 ? 's' : ''} at once` : 'No zero to start from', queue.length ? 'Each is at distance 0. Searching from all of them together means the first wave to reach a cell came from its closest zero.' : 'The queue starts empty, so the loop never runs and every cell stays -1.', {
      ts: 'if (mat[r][c] === 0) {',
      py: 'if mat[r][c] == 0:',
    });
    if (!queue.length) show('The loop never starts', 'With no zero there is no wave, so no cell is ever given a distance.', { ts: 'while (queue.size > 0) {', py: 'while queue:' });
    while (queue.length > 0) {
      const [r, c] = queue.shift()!;
      if (dist[r][c] > level) {
        level = dist[r][c];
        current = null;
        queue.unshift([r, c]);
        show(`Level ${level} begins`, `Everything at distance ${level - 1} is expanded. The queue now holds exactly the cells at distance ${level}.`, { ts: 'while (queue.size > 0) {', py: 'while queue:' });
        queue.shift();
      }
      current = `${r},${c}`;
      const added: string[] = [];
      for (const [nr, nc] of [[r + 1, c], [r - 1, c], [r, c + 1], [r, c - 1]]) {
        if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && dist[nr][nc] === -1) {
          dist[nr][nc] = dist[r][c] + 1;
          queue.push([nr, nc]);
          added.push(`${nr},${nc}`);
        }
      }
      show(
        added.length ? `From ${r},${c}: reach ${added.join(' and ')}` : `From ${r},${c}: nothing new`,
        added.length ? `${added.length > 1 ? 'They are' : 'It is'} still unset, so this is the first and therefore shortest arrival: ${level + 1}.` : 'Every neighbour already has a distance no larger than the one on offer.',
        added.length ? { ts: 'dist[nr][nc] = dist[r][c] + 1;', py: 'dist[nr][nc] = dist[r][c] + 1' } : { ts: 'const [r, c] = queue.popFront()!;', py: 'r, c = queue.popleft()' },
        added
      );
      done.push(current);
    }
    current = null;
    show(dist[0][0] < 0 ? 'No cell can reach a zero' : 'Every cell has its distance', dist[0][0] < 0 ? 'The answer is -1 everywhere (shown as ?).' : 'The queue is empty. Each cell was set once and expanded once.', { ts: 'return dist;', py: 'return dist' }, [], { result: dist });
    return frames;
  },
};

const spec: CodingSpec = {
  id: 'code/breadth-first-search/01-matrix',
  title: '01 Matrix',
  entryFnName: 'updateMatrix',
  defaultLang: 'python',
  starterFiles: {
    python: [
      {
        path: 'solution.py',
        content: `def update_matrix(mat: list[list[int]]) -> list[list[int]]:
    """Distance from every cell to its nearest 0, moving up, down, left, right."""
    rows, cols = len(mat), len(mat[0])
    dist = [[-1] * cols for _ in range(rows)]
    queue = deque()

    for r in range(rows):
        for c in range(cols):
            if mat[r][c] == 0:
                dist[r][c] = 0
                queue.append((r, c))

    while queue:
        r, c = queue.popleft()
        for nr, nc in ((r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)):
            if 0 <= nr < rows and 0 <= nc < cols and dist[nr][nc] == -1:
                dist[nr][nc] = dist[r][c] + 1
                queue.append((nr, nc))

    return dist
`,
      },
    ],
    typescript: [
      {
        path: 'solution.ts',
        content: `export function updateMatrix(mat: number[][]): number[][] {
  const rows = mat.length;
  const cols = mat[0].length;
  const dist: number[][] = mat.map((row) => row.map(() => -1));
  const queue = new Deque<[number, number]>();

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (mat[r][c] === 0) {
        dist[r][c] = 0;
        queue.pushBack([r, c]);
      }
    }
  }

  while (queue.size > 0) {
    const [r, c] = queue.popFront()!;
    for (const [nr, nc] of [[r + 1, c], [r - 1, c], [r, c + 1], [r, c - 1]]) {
      if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && dist[nr][nc] === -1) {
        dist[nr][nc] = dist[r][c] + 1;
        queue.pushBack([nr, nc]);
      }
    }
  }

  return dist;
}
`,
      },
    ],
  },
  testCases: [
    { id: 'two', name: 'Two zeros', inputDisplay: '3×4', args: [[[0, 1, 1, 1], [1, 1, 1, 1], [1, 1, 1, 0]]], expected: [[0, 1, 2, 2], [1, 2, 2, 1], [2, 2, 1, 0]] },
    { id: 'single', name: 'Single cell', inputDisplay: '[[0]]', args: [[[0]]], expected: [[0]] },
    { id: 'corner', name: 'One zero in a corner', inputDisplay: '3×3', args: [[[1, 1, 1], [1, 1, 1], [1, 1, 0]]], expected: [[4, 3, 2], [3, 2, 1], [2, 1, 0]] },
    { id: 'zeros', name: 'All zeros', inputDisplay: '2×2', args: [[[0, 0], [0, 0]]], expected: [[0, 0], [0, 0]] },
    { id: 'none', name: 'No zero', inputDisplay: '[[1,1],[1,1]]', args: [[[1, 1], [1, 1]]], expected: [[-1, -1], [-1, -1]] },
    { id: 'row', name: 'One row', inputDisplay: '[[1,1,0,1,1,1]]', args: [[[1, 1, 0, 1, 1, 1]]], expected: [[2, 1, 0, 1, 2, 3]] },
  ],
  complexity: { bruteForce: 'O((R·C)²) time: a separate search from every 1', optimal: 'O(R·C) time, O(R·C) space' },
  trace,
};

export default spec;
