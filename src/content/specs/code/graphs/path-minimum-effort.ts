import type { CodingSpec } from '@/content/specs/types';
import type { AlgoTrace, Frame, Tone } from '@/visuals/algo/types';

interface Input {
  heights: number[][];
}

const trace: AlgoTrace<Input> = {
  presets: [
    { label: 'Ridge in the middle', input: { heights: [[1, 3, 9], [8, 4, 9], [7, 5, 6]] } },
    { label: 'No gentle way', input: { heights: [[1, 10], [12, 20]] } },
    { label: 'Flat ground', input: { heights: [[5, 5], [5, 5]] } },
  ],
  validate: ({ heights }) => {
    if (!Array.isArray(heights) || heights.length < 1 || heights.length > 4) return 'Use 1 to 4 rows.';
    const width = Array.isArray(heights[0]) ? heights[0].length : 0;
    if (width < 1 || width > 4) return 'Use 1 to 4 columns.';
    return heights.every((r) => Array.isArray(r) && r.length === width && r.every((h) => Number.isInteger(h) && h >= 0 && h <= 99)) ? null : 'Rows must be equally long, with heights 0 to 99.';
  },
  frames: ({ heights }) => {
    const frames: Frame[] = [];
    const rows = heights.length;
    const cols = heights[0].length;
    const best = Array.from({ length: rows }, () => Array<number>(cols).fill(Infinity));
    best[0][0] = 0;
    const heap: [number, number, number][] = [[0, 0, 0]];
    const settled = new Set<string>();
    let current: string | null = null;

    const show = (title: string, note: string, code: Frame['code'], extra: Partial<Frame> = {}) => {
      const tones: Record<string, Tone> = {};
      for (const [, r, c] of heap) tones[`${r},${c}`] = 'compare';
      for (const key of settled) tones[key] = 'done';
      if (current) tones[current] = 'active';
      frames.push({
        title,
        note,
        code,
        panels: [
          { kind: 'grid', label: 'Heights', cells: heights, tones },
          { kind: 'grid', label: 'Smallest worst step found to reach each cell', cells: best.map((r) => r.map((v) => (Number.isFinite(v) ? v : '∞'))), tones },
          { kind: 'queue', label: 'Heap (effort @ row,col)', items: heap.map(([e, r, c]) => ({ value: `${e} @ ${r},${c}`, tone: e > best[r][c] ? ('mute' as const) : ('compare' as const) })) },
        ],
        ...extra,
      });
    };

    show('Start in the top-left corner', 'No step has been taken, so the worst step so far is 0.', { ts: 'heap.push([0, 0, 0]);', py: 'heap = [(0, 0, 0)]' });

    while (heap.length > 0) {
      const [effort, r, c] = heap.shift()!;
      current = `${r},${c}`;
      if (r === rows - 1 && c === cols - 1) {
        settled.add(current);
        show(`Reached the far corner with effort ${effort}`, 'This was the smallest entry in the heap. Every other unfinished route already has a step at least this big.', { ts: 'if (r === rows - 1 && c === cols - 1) return effort;', py: 'return effort' }, { result: effort });
        return frames;
      }
      if (effort > best[r][c]) continue;
      settled.add(current);
      const improved: string[] = [];
      for (const [nr, nc] of [[r + 1, c], [r - 1, c], [r, c + 1], [r, c - 1]]) {
        if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) continue;
        const candidate = Math.max(effort, Math.abs(heights[nr][nc] - heights[r][c]));
        if (candidate < best[nr][nc]) {
          best[nr][nc] = candidate;
          heap.push([candidate, nr, nc]);
          improved.push(`(${nr},${nc}) → ${candidate}`);
        }
      }
      heap.sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]);
      show(
        `Expand (${r},${c}) at effort ${effort}`,
        improved.length
          ? `A route through here costs the larger of ${effort} and the next step. Better: ${improved.join(', ')}.`
          : 'No neighbour gets a smaller worst step through here.',
        improved.length ? { ts: 'best[nr][nc] = candidate;', py: 'best[nr][nc] = candidate' } : { ts: 'if (candidate < best[nr][nc]) {', py: 'if candidate < best[nr][nc]:' }
      );
    }
    show('Nothing left to try', 'Unreachable on a connected grid.', { ts: 'return 0;', py: 'return 0' }, { result: 0 });
    return frames;
  },
};

const spec: CodingSpec = {
  id: 'code/graphs/path-minimum-effort',
  title: 'Path With Minimum Effort',
  entryFnName: 'minimumEffortPath',
  defaultLang: 'python',
  starterFiles: {
    python: [
      {
        path: 'solution.py',
        content: `def minimum_effort_path(heights: list[list[int]]) -> int:
    """Smallest possible biggest height change from top-left to bottom-right."""
    rows, cols = len(heights), len(heights[0])
    best = [[math.inf] * cols for _ in range(rows)]
    best[0][0] = 0
    heap = [(0, 0, 0)]

    while heap:
        effort, r, c = heapq.heappop(heap)
        if r == rows - 1 and c == cols - 1:
            return effort
        if effort > best[r][c]:
            continue
        for nr, nc in ((r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)):
            if 0 <= nr < rows and 0 <= nc < cols:
                step = abs(heights[nr][nc] - heights[r][c])
                candidate = max(effort, step)
                if candidate < best[nr][nc]:
                    best[nr][nc] = candidate
                    heapq.heappush(heap, (candidate, nr, nc))

    return 0
`,
      },
    ],
    typescript: [
      {
        path: 'solution.ts',
        content: `export function minimumEffortPath(heights: number[][]): number {
  const rows = heights.length;
  const cols = heights[0].length;
  const best = Array.from({ length: rows }, () => new Array<number>(cols).fill(Infinity));
  best[0][0] = 0;
  const heap = new MinHeap<[number, number, number]>((a, b) => a[0] - b[0]);
  heap.push([0, 0, 0]);

  while (heap.size > 0) {
    const [effort, r, c] = heap.pop()!;
    if (r === rows - 1 && c === cols - 1) return effort;
    if (effort > best[r][c]) continue;
    for (const [nr, nc] of [[r + 1, c], [r - 1, c], [r, c + 1], [r, c - 1]]) {
      if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) continue;
      const step = Math.abs(heights[nr][nc] - heights[r][c]);
      const candidate = Math.max(effort, step);
      if (candidate < best[nr][nc]) {
        best[nr][nc] = candidate;
        heap.push([candidate, nr, nc]);
      }
    }
  }

  return 0;
}
`,
      },
    ],
  },
  testCases: [
    { id: 'ridge', name: 'Ridge in the middle', inputDisplay: '3×3', args: [[[1, 3, 9], [8, 4, 9], [7, 5, 6]]], expected: 2 },
    { id: 'cliffs', name: 'No gentle way', inputDisplay: '[[1,10],[12,20]]', args: [[[1, 10], [12, 20]]], expected: 10 },
    { id: 'one', name: 'Single cell', inputDisplay: '[[7]]', args: [[[7]]], expected: 0 },
    { id: 'row', name: 'One row, no choice', inputDisplay: '[[1,10,6,7,9,10,4,9]]', args: [[[1, 10, 6, 7, 9, 10, 4, 9]]], expected: 9 },
    { id: 'flat', name: 'Flat ground', inputDisplay: '2×2', args: [[[5, 5], [5, 5]]], expected: 0 },
    { id: 'snake', name: 'Flat route doubles back', inputDisplay: '5×3', args: [[[1, 1, 1], [9, 9, 1], [1, 1, 1], [1, 9, 9], [1, 1, 1]]], expected: 0 },
  ],
  complexity: { bruteForce: 'Exponential time: try every path', optimal: 'O(R·C log(R·C)) time, O(R·C) space' },
  trace,
};

export default spec;
