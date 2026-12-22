import type { CodingSpec } from '@/content/specs/types';
import type { AlgoTrace, Frame, GridPanel, Tone } from '@/visuals/algo/types';

interface Input {
  heights: number[][];
}

const trace: AlgoTrace<Input> = {
  presets: [
    { label: 'A peak in the middle', input: { heights: [[1, 2, 6], [3, 7, 4], [5, 2, 1]] } },
    { label: 'Steady slope', input: { heights: [[1, 2, 3, 4], [2, 3, 4, 5]] } },
    { label: 'Flat ground', input: { heights: [[7, 7], [7, 7]] } },
  ],
  validate: ({ heights }) =>
    !Array.isArray(heights) || heights.length < 1 || heights.length > 4 || !Array.isArray(heights[0]) || heights[0].length < 1 || heights[0].length > 5
      ? 'Use a map of up to 4 rows and 5 columns.'
      : heights.some((row) => !Array.isArray(row) || row.length !== heights[0].length || row.some((v) => !Number.isInteger(v) || v < 0 || v > 99))
        ? 'Every row needs the same length, with heights 0 to 99.'
        : null,
  frames: ({ heights }) => {
    const frames: Frame[] = [];
    const rows = heights.length;
    const cols = heights[0].length;
    let pacific = new Set<string>();
    let atlantic = new Set<string>();

    const show = (title: string, note: string, code: Frame['code'], here: [number, number] | null = null, from: [number, number] | null = null, extra: Partial<Frame> = {}) => {
      const tones: Record<string, Tone> = {};
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const k = `${r},${c}`;
          const p = pacific.has(k);
          const a = atlantic.has(k);
          if (p && a) tones[k] = 'done';
          else if (p) tones[k] = 'compare';
          else if (a) tones[k] = 'alt';
        }
      }
      if (here) tones[`${here[0]},${here[1]}`] = 'active';
      const arrows: GridPanel['arrows'] = here && from ? [{ from, to: here, tone: 'active' }] : [];
      frames.push({
        title,
        note,
        code,
        panels: [{ kind: 'grid', label: 'Heights (Pacific: top and left. Atlantic: bottom and right)', cells: heights, tones, arrows }],
        vars: { pacific: pacific.size, atlantic: atlantic.size },
        ...extra,
      });
    };

    const reachable = (seen: Set<string>, ocean: string, starts: [number, number][]) => {
      const climb = (r: number, c: number, from: [number, number] | null) => {
        const k = `${r},${c}`;
        if (seen.has(k)) return;
        seen.add(k);
        show(
          `${ocean}: claim (${r},${c}), height ${heights[r][c]}`,
          from ? `${heights[r][c]} is at least ${heights[from[0]][from[1]]}, so rain here can run down to that cell and on to the ${ocean}.` : `It lies on the ${ocean} shore.`,
          { ts: 'seen.add(r + \',\' + c);', py: 'seen.add((r, c))' },
          [r, c],
          from
        );
        for (const [nr, nc] of [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]]) {
          if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && heights[nr][nc] >= heights[r][c]) climb(nr, nc, [r, c]);
        }
      };
      for (const [r, c] of starts) climb(r, c, null);
    };

    show('Walk uphill from the sea', 'Rain flows to an equal or lower neighbour. So from a shore, step only to equal or higher cells.', { ts: 'const rows = heights.length;', py: 'rows, cols = len(heights), len(heights[0])' });
    pacific = new Set();
    const top: [number, number][] = Array.from({ length: cols }, (_, c) => [0, c]);
    const left: [number, number][] = Array.from({ length: rows }, (_, r) => [r, 0]);
    reachable(pacific, 'Pacific', [...top, ...left]);
    const bottom: [number, number][] = Array.from({ length: cols }, (_, c) => [rows - 1, c]);
    const right: [number, number][] = Array.from({ length: rows }, (_, r) => [r, cols - 1]);
    reachable(atlantic, 'Atlantic', [...bottom, ...right]);

    const result: number[][] = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) if (pacific.has(`${r},${c}`) && atlantic.has(`${r},${c}`)) result.push([r, c]);
    }
    show(`${result.length} cell${result.length === 1 ? '' : 's'} drain to both`, 'They are the cells claimed by both searches.', { ts: 'if (pacific.has(key) && atlantic.has(key)) both.push([r, c]);', py: 'return [[r, c] for r in range(rows) for c in range(cols) if (r, c) in pacific and (r, c) in atlantic]' }, null, null, { result });
    return frames;
  },
};

const spec: CodingSpec = {
  id: 'code/depth-first-search/pacific-atlantic-water-flow',
  title: 'Pacific Atlantic Water Flow',
  entryFnName: 'pacificAtlantic',
  defaultLang: 'python',
  starterFiles: {
    python: [
      {
        path: 'solution.py',
        content: `def pacific_atlantic(heights: list[list[int]]) -> list[list[int]]:
    """Cells whose rain can reach both oceans, in row then column order."""
    rows, cols = len(heights), len(heights[0])

    def reachable(starts):
        seen = set()

        def climb(r: int, c: int) -> None:
            if (r, c) in seen:
                return
            seen.add((r, c))
            for nr, nc in ((r - 1, c), (r + 1, c), (r, c - 1), (r, c + 1)):
                if 0 <= nr < rows and 0 <= nc < cols and heights[nr][nc] >= heights[r][c]:
                    climb(nr, nc)

        for r, c in starts:
            climb(r, c)
        return seen

    pacific = reachable([(0, c) for c in range(cols)] + [(r, 0) for r in range(rows)])
    atlantic = reachable([(rows - 1, c) for c in range(cols)] + [(r, cols - 1) for r in range(rows)])
    return [[r, c] for r in range(rows) for c in range(cols) if (r, c) in pacific and (r, c) in atlantic]
`,
      },
    ],
    typescript: [
      {
        path: 'solution.ts',
        content: `export function pacificAtlantic(heights: number[][]): number[][] {
  const rows = heights.length;
  const cols = heights[0].length;

  function reachable(starts: number[][]): Set<string> {
    const seen = new Set<string>();

    function climb(r: number, c: number): void {
      if (seen.has(r + ',' + c)) return;
      seen.add(r + ',' + c);
      for (const [nr, nc] of [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]]) {
        if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && heights[nr][nc] >= heights[r][c]) {
          climb(nr, nc);
        }
      }
    }

    for (const [r, c] of starts) climb(r, c);
    return seen;
  }

  const top = heights[0].map((_, c) => [0, c]);
  const left = heights.map((_, r) => [r, 0]);
  const bottom = heights[0].map((_, c) => [rows - 1, c]);
  const right = heights.map((_, r) => [r, cols - 1]);
  const pacific = reachable([...top, ...left]);
  const atlantic = reachable([...bottom, ...right]);

  const both: number[][] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const key = r + ',' + c;
      if (pacific.has(key) && atlantic.has(key)) both.push([r, c]);
    }
  }
  return both;
}
`,
      },
    ],
  },
  testCases: [
    { id: 'peak', name: 'A peak in the middle', inputDisplay: '[[1,2,6],[3,7,4],[5,2,1]]', args: [[[1, 2, 6], [3, 7, 4], [5, 2, 1]]], expected: [[0, 2], [1, 1], [2, 0]], unorderedArray: 'outer' },
    { id: 'slope', name: 'Steady slope', inputDisplay: '[[1,2,3,4],[2,3,4,5]]', args: [[[1, 2, 3, 4], [2, 3, 4, 5]]], expected: [[0, 3], [1, 0], [1, 1], [1, 2], [1, 3]], unorderedArray: 'outer' },
    { id: 'one', name: 'Single cell', inputDisplay: '[[5]]', args: [[[5]]], expected: [[0, 0]], unorderedArray: 'outer' },
    { id: 'flat', name: 'Flat ground', inputDisplay: '[[7,7],[7,7]]', args: [[[7, 7], [7, 7]]], expected: [[0, 0], [0, 1], [1, 0], [1, 1]], unorderedArray: 'outer' },
    { id: 'row', name: 'One row', inputDisplay: '[[4,1,9]]', args: [[[4, 1, 9]]], expected: [[0, 0], [0, 1], [0, 2]], unorderedArray: 'outer' },
    { id: 'pit', name: 'A pit holds its water', inputDisplay: '[[5,5,5],[5,1,5],[5,5,5]]', args: [[[5, 5, 5], [5, 1, 5], [5, 5, 5]]], expected: [[0, 0], [0, 1], [0, 2], [1, 0], [1, 2], [2, 0], [2, 1], [2, 2]], unorderedArray: 'outer' },
  ],
  complexity: { bruteForce: 'O((rows × cols)²) time, one search from every cell', optimal: 'O(rows × cols) time and space' },
  trace,
};

export default spec;
