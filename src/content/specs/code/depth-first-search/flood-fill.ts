import type { CodingSpec } from '@/content/specs/types';
import { toneMap } from '@/visuals/algo/build';
import type { AlgoTrace, Frame } from '@/visuals/algo/types';

interface Input {
  image: number[][];
  sr: number;
  sc: number;
  color: number;
}

const trace: AlgoTrace<Input> = {
  presets: [
    { label: 'Pour into the pond', input: { image: [[3, 3, 3, 5], [3, 5, 5, 5], [3, 3, 5, 3], [5, 3, 5, 3]], sr: 0, sc: 0, color: 8 } },
    { label: 'Same colour', input: { image: [[2, 2], [2, 7]], sr: 0, sc: 0, color: 2 } },
    { label: 'A single pixel', input: { image: [[1, 4, 1], [4, 1, 4], [1, 4, 1]], sr: 1, sc: 1, color: 9 } },
  ],
  validate: ({ image, sr, sc, color }) => {
    if (!Array.isArray(image) || image.length < 1 || image.length > 5 || !Array.isArray(image[0]) || image[0].length < 1 || image[0].length > 6) return 'Use a picture of up to 5 rows and 6 columns.';
    if (image.some((row) => !Array.isArray(row) || row.length !== image[0].length || row.some((v) => !Number.isInteger(v) || v < 0 || v > 99))) return 'Every row needs the same length, with colours 0 to 99.';
    if (!Number.isInteger(sr) || !Number.isInteger(sc) || image[sr]?.[sc] === undefined) return 'The start pixel must be inside the picture.';
    return Number.isInteger(color) && color >= 0 && color <= 99 ? null : 'The new colour must be 0 to 99.';
  },
  frames: ({ image, sr, sc, color }) => {
    const frames: Frame[] = [];
    const grid = image.map((row) => [...row]);
    const rows = grid.length;
    const cols = grid[0].length;
    const old = grid[sr][sc];
    const painted = new Set<string>();
    const path: string[] = [];

    const show = (title: string, note: string, code: Frame['code'], extra: Partial<Frame> = {}) => {
      const top = path[path.length - 1];
      frames.push({
        title,
        note,
        code,
        panels: [
          { kind: 'grid', label: 'Picture', cells: grid.map((row) => [...row]), tones: toneMap(painted, 'done', top ? [top] : [], 'active') },
          { kind: 'stack', label: 'Call stack (row,col)', items: path.map((k) => ({ id: k, value: k })) },
        ],
        vars: { old, color },
        ...extra,
      });
    };

    show(`The start pixel has colour ${old}`, `Remember it. Only pixels of colour ${old} that connect to (${sr},${sc}) will change.`, { ts: 'const old = image[sr][sc];', py: 'old = image[sr][sc]' });
    if (old === color) {
      show('New colour equals old: stop', 'Painting would change nothing, and a painted pixel would still look unpainted. The search would bounce until the stack overflows.', { ts: 'if (old === color) return image;', py: 'if old == color:' });
      show('Return the picture as it is', 'It already has the requested colour.', { ts: 'if (old === color) return image;', py: 'return image' }, { result: grid.map((row) => [...row]) });
      return frames;
    }

    const paint = (r: number, c: number) => {
      if (r < 0 || r >= rows || c < 0 || c >= cols || grid[r][c] !== old) return;
      grid[r][c] = color;
      painted.add(`${r},${c}`);
      path.push(`${r},${c}`);
      show(`Paint (${r},${c})`, `It had colour ${old}. Painting it first means no later call will enter it again.`, { ts: 'image[r][c] = color;', py: 'image[r][c] = color' });
      paint(r - 1, c);
      paint(r + 1, c);
      paint(r, c - 1);
      paint(r, c + 1);
      path.pop();
    };

    paint(sr, sc);
    const left = grid.some((row) => row.includes(old));
    show(
      `${painted.size} pixel${painted.size > 1 ? 's' : ''} painted`,
      left ? `Some pixels still have colour ${old}. No chain of side by side ${old}s links them to the start.` : 'The whole connected region has the new colour.',
      { ts: 'return image;', py: 'return image@@2' },
      { result: grid.map((row) => [...row]) }
    );
    return frames;
  },
};

const spec: CodingSpec = {
  id: 'code/depth-first-search/flood-fill',
  title: 'Flood Fill',
  entryFnName: 'floodFill',
  defaultLang: 'python',
  starterFiles: {
    python: [
      {
        path: 'solution.py',
        content: `def flood_fill(image: list[list[int]], sr: int, sc: int, color: int) -> list[list[int]]:
    """Repaint the region of one colour that contains (sr, sc)."""
    old = image[sr][sc]
    if old == color:
        return image
    rows, cols = len(image), len(image[0])

    def paint(r: int, c: int) -> None:
        if not (0 <= r < rows and 0 <= c < cols) or image[r][c] != old:
            return
        image[r][c] = color
        paint(r - 1, c)
        paint(r + 1, c)
        paint(r, c - 1)
        paint(r, c + 1)

    paint(sr, sc)
    return image
`,
      },
    ],
    typescript: [
      {
        path: 'solution.ts',
        content: `export function floodFill(image: number[][], sr: number, sc: number, color: number): number[][] {
  const old = image[sr][sc];
  if (old === color) return image;
  const rows = image.length;
  const cols = image[0].length;

  function paint(r: number, c: number): void {
    if (r < 0 || r >= rows || c < 0 || c >= cols || image[r][c] !== old) return;
    image[r][c] = color;
    paint(r - 1, c);
    paint(r + 1, c);
    paint(r, c - 1);
    paint(r, c + 1);
  }

  paint(sr, sc);
  return image;
}
`,
      },
    ],
  },
  testCases: [
    { id: 'pond', name: 'Winding region', inputDisplay: '4×4, start (0,0), colour 8', args: [[[3, 3, 3, 5], [3, 5, 5, 5], [3, 3, 5, 3], [5, 3, 5, 3]], 0, 0, 8], expected: [[8, 8, 8, 5], [8, 5, 5, 5], [8, 8, 5, 3], [5, 8, 5, 3]] },
    { id: 'same', name: 'Same colour', inputDisplay: '[[2,2],[2,7]], (0,0), 2', args: [[[2, 2], [2, 7]], 0, 0, 2], expected: [[2, 2], [2, 7]] },
    { id: 'one', name: 'One pixel picture', inputDisplay: '[[0]], (0,0), 6', args: [[[0]], 0, 0, 6], expected: [[6]] },
    { id: 'diag', name: 'Diagonals do not connect', inputDisplay: '3×3 checker, centre', args: [[[1, 4, 1], [4, 1, 4], [1, 4, 1]], 1, 1, 9], expected: [[1, 4, 1], [4, 9, 4], [1, 4, 1]] },
    { id: 'full', name: 'Everything matches', inputDisplay: '2×3 of 5s', args: [[[5, 5, 5], [5, 5, 5]], 1, 2, 1], expected: [[1, 1, 1], [1, 1, 1]] },
    { id: 'into', name: 'New colour already nearby', inputDisplay: '[[1,2,1]], (0,0), 2', args: [[[1, 2, 1]], 0, 0, 2], expected: [[2, 2, 1]] },
  ],
  complexity: { bruteForce: 'O((rows × cols)²) time, rescanning until nothing changes', optimal: 'O(rows × cols) time and space' },
  trace,
};

export default spec;
