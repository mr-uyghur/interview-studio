import type { CodingSpec } from '@/content/specs/types';
import type { AlgoTrace, Frame, Tone } from '@/visuals/algo/types';

interface Input {
  board: string[][];
}

const rowsOf = (...rows: string[]) => rows.map((r) => r.split(''));

const trace: AlgoTrace<Input> = {
  presets: [
    { label: 'One pocket, two exits', input: { board: rowsOf('XXXXX', 'XOXOO', 'XOXOX', 'XXXOX', 'XOXXX') } },
    { label: 'Everything escapes', input: { board: rowsOf('OO', 'OX') } },
    { label: 'Only corners touch', input: { board: rowsOf('OXX', 'XOX', 'XXX') } },
  ],
  validate: ({ board }) =>
    !Array.isArray(board) || board.length < 1 || board.length > 5 || !Array.isArray(board[0]) || board[0].length < 1 || board[0].length > 6
      ? 'Use a board of up to 5 rows and 6 columns.'
      : board.some((row) => !Array.isArray(row) || row.length !== board[0].length || row.some((v) => v !== 'X' && v !== 'O'))
        ? 'Every row needs the same length, filled with "X" and "O".'
        : null,
  frames: ({ board: input }) => {
    const frames: Frame[] = [];
    const board = input.map((row) => [...row]);
    const rows = board.length;
    const cols = board[0].length;
    const captured = new Set<string>();

    const show = (title: string, note: string, code: Frame['code'], here: string | null, extra: Partial<Frame> = {}) => {
      const tones: Record<string, Tone> = {};
      board.forEach((row, r) =>
        row.forEach((v, c) => {
          const key = `${r},${c}`;
          if (key === here) tones[key] = 'active';
          else if (captured.has(key)) tones[key] = 'bad';
          else if (v === 'S') tones[key] = 'done';
          else if (v === 'O') tones[key] = 'compare';
          else tones[key] = 'mute';
        })
      );
      frames.push({ title, note, code, panels: [{ kind: 'grid', label: 'Board (S = safe)', cells: board.map((row) => [...row]), tones }], ...extra });
    };

    const mark = (r: number, c: number) => {
      if (r < 0 || r >= rows || c < 0 || c >= cols || board[r][c] !== 'O') return;
      board[r][c] = 'S';
      const edge = r === 0 || c === 0 || r === rows - 1 || c === cols - 1;
      show(`(${r},${c}) is safe`, edge ? 'It is an O on the border, so it cannot be surrounded.' : 'It touches a safe cell, so it has a way out to the border.', { ts: "board[r][c] = 'S';", py: 'board[r][c] = "S"' }, `${r},${c}`);
      mark(r - 1, c);
      mark(r + 1, c);
      mark(r, c - 1);
      mark(r, c + 1);
    };

    show('Ask the opposite question', 'Do not hunt for surrounded regions. Find the O cells that can reach the border; all other O cells are surrounded.', { ts: 'const rows = board.length;', py: 'rows, cols = len(board), len(board[0])' }, null);
    for (let r = 0; r < rows; r++) {
      mark(r, 0);
      mark(r, cols - 1);
    }
    show('Left and right edges done', 'Any O found there pulled its whole region with it.', { ts: 'mark(r, cols - 1);', py: 'mark(r, cols - 1)' }, null);
    for (let c = 0; c < cols; c++) {
      mark(0, c);
      mark(rows - 1, c);
    }
    show('Top and bottom edges done', 'Every O that can reach the border is now S. Any O still standing is sealed in.', { ts: 'mark(rows - 1, c);', py: 'mark(rows - 1, c)' }, null);
    board.forEach((row, r) =>
      row.forEach((v, c) => {
        if (v === 'O') captured.add(`${r},${c}`);
        board[r][c] = v === 'S' ? 'O' : 'X';
      })
    );
    show(
      captured.size ? `Capture ${captured.size}, restore the rest` : 'Nothing to capture, restore the S cells',
      'One final pass: S goes back to O, and everything else becomes X.',
      { ts: "board[r][c] = board[r][c] === 'S' ? 'O' : 'X';", py: 'board[r][c] = "O" if board[r][c] == "S" else "X"' },
      null,
      { result: board.map((row) => [...row]) }
    );
    return frames;
  },
};

const x = rowsOf;

const spec: CodingSpec = {
  id: 'code/depth-first-search/surrounded-regions',
  title: 'Surrounded Regions',
  entryFnName: 'captureRegions',
  defaultLang: 'python',
  starterFiles: {
    python: [
      {
        path: 'solution.py',
        content: `def capture_regions(board: list[list[str]]) -> None:
    """Turn every enclosed region of "O" into "X", in place."""
    rows, cols = len(board), len(board[0])

    def mark(r: int, c: int) -> None:
        if not (0 <= r < rows and 0 <= c < cols) or board[r][c] != "O":
            return
        board[r][c] = "S"
        mark(r - 1, c)
        mark(r + 1, c)
        mark(r, c - 1)
        mark(r, c + 1)

    for r in range(rows):
        mark(r, 0)
        mark(r, cols - 1)
    for c in range(cols):
        mark(0, c)
        mark(rows - 1, c)

    for r in range(rows):
        for c in range(cols):
            board[r][c] = "O" if board[r][c] == "S" else "X"
`,
      },
    ],
    typescript: [
      {
        path: 'solution.ts',
        content: `export function captureRegions(board: string[][]): void {
  const rows = board.length;
  const cols = board[0].length;

  function mark(r: number, c: number): void {
    if (r < 0 || r >= rows || c < 0 || c >= cols || board[r][c] !== 'O') return;
    board[r][c] = 'S';
    mark(r - 1, c);
    mark(r + 1, c);
    mark(r, c - 1);
    mark(r, c + 1);
  }

  for (let r = 0; r < rows; r++) {
    mark(r, 0);
    mark(r, cols - 1);
  }
  for (let c = 0; c < cols; c++) {
    mark(0, c);
    mark(rows - 1, c);
  }

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      board[r][c] = board[r][c] === 'S' ? 'O' : 'X';
    }
  }
}
`,
      },
    ],
  },
  testCases: [
    { id: 'mix', name: 'Two pockets, one exit', inputDisplay: '5×5', args: [x('XXXXX', 'XOOXX', 'XXXOX', 'XOXOX', 'XOXXX')], expected: x('XXXXX', 'XXXXX', 'XXXXX', 'XOXXX', 'XOXXX'), inPlaceArgIndex: 0 },
    { id: 'open', name: 'Everything escapes', inputDisplay: '[["O","O"],["O","X"]]', args: [x('OO', 'OX')], expected: x('OO', 'OX'), inPlaceArgIndex: 0 },
    { id: 'one', name: 'Single O', inputDisplay: '[["O"]]', args: [x('O')], expected: x('O'), inPlaceArgIndex: 0 },
    { id: 'centre', name: 'Trapped centre', inputDisplay: '3×3', args: [x('XXX', 'XOX', 'XXX')], expected: x('XXX', 'XXX', 'XXX'), inPlaceArgIndex: 0 },
    { id: 'diag', name: 'Corner contact is no exit', inputDisplay: '3×3', args: [x('OXX', 'XOX', 'XXX')], expected: x('OXX', 'XXX', 'XXX'), inPlaceArgIndex: 0 },
    { id: 'tunnel', name: 'Long way out', inputDisplay: '4×4', args: [x('XXXX', 'XOOX', 'XXOX', 'XXOX')], expected: x('XXXX', 'XOOX', 'XXOX', 'XXOX'), inPlaceArgIndex: 0 },
  ],
  complexity: { bruteForce: 'O((rows × cols)²) time, checking each region for an exit again from every cell', optimal: 'O(rows × cols) time and space' },
  trace,
};

export default spec;
