import type { CodingSpec } from '@/content/specs/types';
import type { AlgoTrace, Frame, Tone, TreePanel } from '@/visuals/algo/types';

interface Input {
  board: string[][];
  word: string;
}

/** The decision tree as far as the search has explored it. */
function makeTree(rootLabel: string) {
  const nodes: Array<{ id: string; value: string; edge?: string; badge?: string; tone: Tone; children: string[] }> = [
    { id: 'n0', value: rootLabel, tone: 'active', children: [] },
  ];
  const at = (id: string) => nodes[Number(id.slice(1))];
  return {
    at,
    add(parent: string, value: string, edge: string, tone: Tone = 'active') {
      const id = `n${nodes.length}`;
      nodes.push({ id, value, edge, tone, children: [] });
      at(parent).children.push(id);
      return id;
    },
    panel: (label: string): TreePanel => ({
      kind: 'tree',
      label,
      root: 'n0',
      nodes: nodes.map((n) => ({ ...n, children: [...n.children] })),
    }),
  };
}

const trace: AlgoTrace<Input> = {
  presets: [
    { label: 'Wrong turn first', input: { board: [['S', 'A', 'R'], ['A', 'O', 'P'], ['T', 'E', 'N']], word: 'SARP' } },
    { label: 'No reusing a cell', input: { board: [['A', 'B']], word: 'ABA' } },
    { label: 'Turns a corner', input: { board: [['C', 'A'], ['X', 'T']], word: 'CAT' } },
  ],
  validate: ({ board, word }) =>
    !Array.isArray(board) || board.length < 1 || board.length > 3 || !Array.isArray(board[0]) || board[0].length < 1 || board[0].length > 3 || board.some((r) => !Array.isArray(r) || r.length !== board[0].length || r.some((c) => !/^[A-Z]$/.test(c)))
      ? 'Use a board of up to 3 × 3 single capital letters.'
      : typeof word !== 'string' || !/^[A-Z]{1,5}$/.test(word)
        ? 'Use a word of 1 to 5 capital letters.'
        : null,
  frames: ({ board, word }) => {
    const frames: Frame[] = [];
    const tree = makeTree('start');
    const grid = board.map((r) => [...r]);
    const path: Array<[number, number]> = [];

    const show = (title: string, note: string, probe: [number, number, Tone] | null, code?: Frame['code'], result?: unknown) => {
      const tones: Record<string, Tone> = {};
      path.forEach(([r, c]) => (tones[`${r},${c}`] = 'active'));
      if (probe) tones[`${probe[0]},${probe[1]}`] = probe[2];
      frames.push({
        title,
        note,
        code,
        panels: [
          { kind: 'grid', label: 'Board (# = on the current path)', cells: grid.map((r) => [...r]), tones },
          tree.panel('Cells tried, edge = direction'),
          { kind: 'array', label: 'word', values: [...word], tones: Object.fromEntries(path.map((_, i) => [i, 'done'] as const)) },
        ],
        vars: { matched: path.length, need: word.length },
        ...(result === undefined ? {} : { result }),
      });
    };

    const moves = [['up', -1, 0], ['down', 1, 0], ['left', 0, -1], ['right', 0, 1]] as const;
    const dfs = (node: string, edge: string, r: number, c: number, i: number): boolean => {
      const letter = grid[r][c];
      if (letter !== word[i]) {
        const cut = tree.add(node, letter, edge, 'bad');
        tree.at(cut).badge = letter === '#' ? 'used' : `≠ ${word[i]}`;
        show(
          letter === '#' ? `(${r},${c}) is already in the path` : `${letter} is not ${word[i]}`,
          letter === '#' ? 'A cell may be used once per path. The # makes this test fail like any wrong letter.' : 'This branch stops here. Nothing beyond a wrong letter is worth looking at.',
          [r, c, 'bad'],
          { ts: 'if (board[r][c] !== word[i]) return false;', py: 'if board[r][c] != word[i]:' }
        );
        return false;
      }
      const child = tree.add(node, letter, edge);
      grid[r][c] = '#';
      path.push([r, c]);
      show(`${letter} matches letter ${i + 1}: mark (${r},${c})`, 'Overwrite the cell so the rest of this path cannot step on it again.', null, { ts: "board[r][c] = '#';", py: 'board[r][c] = "#"' });
      let found = i + 1 === word.length;
      if (found) {
        tree.at(child).tone = 'done';
        show(`All ${word.length} letters found`, 'Stop at once. True travels back up through every call.', null, { ts: 'if (i === word.length) return true;', py: 'if i == len(word):' });
      }
      for (const [name, dr, dc] of moves) {
        if (found) break;
        const nr = r + dr;
        const nc = c + dc;
        if (nr < 0 || nc < 0 || nr >= grid.length || nc >= grid[0].length) continue;
        found = dfs(child, name, nr, nc, i + 1);
      }
      grid[r][c] = letter;
      path.pop();
      tree.at(child).tone = found ? 'done' : 'mute';
      if (!found) show(`Dead end at (${r},${c}): restore ${letter}`, 'No neighbour continues the word. Put the letter back so a different path can use this cell.', [r, c, 'compare'], { ts: 'board[r][c] = word[i];', py: 'board[r][c] = word[i]' });
      return found;
    };

    show(`Look for "${word}"`, 'Any cell holding the first letter can be a starting point.', null);
    let answer = false;
    for (let r = 0; r < grid.length && !answer; r++)
      for (let c = 0; c < grid[0].length && !answer; c++)
        if (grid[r][c] === word[0]) answer = dfs('n0', `(${r},${c})`, r, c, 0);
    tree.at('n0').tone = answer ? 'done' : 'mute';
    show(answer ? 'Found: true' : 'Not found: false', answer ? 'One successful path is enough.' : 'Every start failed. The board is back to its original letters.', null, answer ? { ts: 'if (dfs(r, c, 0)) return true;', py: 'if dfs(r, c, 0):' } : { ts: 'return false;', py: 'return False@@3' }, answer);
    return frames;
  },
};

const spec: CodingSpec = {
  id: 'code/backtracking/word-search',
  title: 'Word Search',
  entryFnName: 'wordExists',
  defaultLang: 'python',
  starterFiles: {
    python: [
      {
        path: 'solution.py',
        content: `def word_exists(board: list[list[str]], word: str) -> bool:
    """Can word be traced through neighbouring cells without reusing one?"""
    rows, cols = len(board), len(board[0])

    def dfs(r: int, c: int, i: int) -> bool:
        if i == len(word):
            return True
        if r < 0 or c < 0 or r >= rows or c >= cols:
            return False
        if board[r][c] != word[i]:
            return False
        board[r][c] = "#"
        found = (
            dfs(r - 1, c, i + 1)
            or dfs(r + 1, c, i + 1)
            or dfs(r, c - 1, i + 1)
            or dfs(r, c + 1, i + 1)
        )
        board[r][c] = word[i]
        return found

    for r in range(rows):
        for c in range(cols):
            if dfs(r, c, 0):
                return True
    return False
`,
      },
    ],
    typescript: [
      {
        path: 'solution.ts',
        content: `export function wordExists(board: string[][], word: string): boolean {
  const rows = board.length;
  const cols = board[0].length;

  const dfs = (r: number, c: number, i: number): boolean => {
    if (i === word.length) return true;
    if (r < 0 || c < 0 || r >= rows || c >= cols) return false;
    if (board[r][c] !== word[i]) return false;
    board[r][c] = '#';
    const found =
      dfs(r - 1, c, i + 1) ||
      dfs(r + 1, c, i + 1) ||
      dfs(r, c - 1, i + 1) ||
      dfs(r, c + 1, i + 1);
    board[r][c] = word[i];
    return found;
  };

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (dfs(r, c, 0)) return true;
    }
  }
  return false;
}
`,
      },
    ],
  },
  testCases: [
    { id: 'turn', name: 'Wrong turn first', inputDisplay: 'SAR/AOP/TEN, word=SARP', args: [[['S','A','R'],['A','O','P'],['T','E','N']], 'SARP'], expected: true },
    { id: 'reuse', name: 'Cannot reuse a cell', inputDisplay: 'AB, word=ABA', args: [[['A','B']], 'ABA'], expected: false },
    { id: 'single', name: 'One cell', inputDisplay: 'Q, word=Q', args: [[['Q']], 'Q'], expected: true },
    { id: 'missing', name: 'Letter not on board', inputDisplay: 'AB/CD, word=ABZ', args: [[['A','B'],['C','D']], 'ABZ'], expected: false },
    { id: 'diag', name: 'Diagonals do not count', inputDisplay: 'AB/CD, word=AD', args: [[['A','B'],['C','D']], 'AD'], expected: false },
    { id: 'snake', name: 'Uses every cell', inputDisplay: 'AB/CD, word=ABDC', args: [[['A','B'],['C','D']], 'ABDC'], expected: true },
    { id: 'repeat', name: 'Repeated letters', inputDisplay: 'AAA/AAA, word=AAAAAAA', args: [[['A','A','A'],['A','A','A']], 'AAAAAAA'], expected: false },
  ],
  complexity: { bruteForce: 'O(R · C · 4^L) time: walk every path of length L, then compare', optimal: 'O(R · C · 3^L) time, O(L) stack' },
  trace,
};

export default spec;
