import type { CodingSpec } from '@/content/specs/types';
import type { AlgoTrace, Frame, Tone, TreePanel } from '@/visuals/algo/types';

interface Input {
  n: number;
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
    { label: '4 × 4', input: { n: 4 } },
    { label: '3 × 3, impossible', input: { n: 3 } },
    { label: '1 × 1', input: { n: 1 } },
  ],
  validate: ({ n }) => (!Number.isInteger(n) || n < 1 || n > 4 ? 'Use n from 1 to 4; larger searches are too long to watch.' : null),
  frames: ({ n }) => {
    const frames: Frame[] = [];
    const tree = makeTree('empty');
    const queens: number[] = [];
    const results: string[][] = [];
    const attacker = (r: number, c: number) => queens.findIndex((qc, qr) => qc === c || qr - qc === r - c || qr + qc === r + c);

    const show = (title: string, note: string, row: number | null, code?: Frame['code'], result?: unknown) => {
      const tones: Record<string, Tone> = {};
      queens.forEach((c, r) => (tones[`${r},${c}`] = 'active'));
      if (row !== null && row < n)
        for (let c = 0; c < n; c++) tones[`${row},${c}`] = attacker(row, c) < 0 ? 'compare' : 'bad';
      frames.push({
        title,
        note,
        code,
        panels: [
          {
            kind: 'grid',
            label: 'Board (next row: red = attacked)',
            cells: Array.from({ length: n }, (_, r) => Array.from({ length: n }, (_, c) => (queens[r] === c ? 'Q' : ''))),
            tones,
          },
          tree.panel('Edge = column chosen for that row'),
          { kind: 'queue', label: 'Solutions (queen column per row)', items: results.map((b) => ({ value: b.map((line) => line.indexOf('Q')).join(' '), tone: 'done' as const })) },
        ],
        vars: { row: queens.length, solutions: results.length },
        ...(result === undefined ? {} : { result }),
      });
    };

    show('One queen per row', 'Two queens can never share a row, so each level of the tree fills the next row.', 0, { ts: 'backtrack(0);', py: 'backtrack(0)' });
    const walk = (node: string, r: number): void => {
      if (r === n) {
        results.push(queens.map((c) => '.'.repeat(c) + 'Q' + '.'.repeat(n - c - 1)));
        tree.at(node).tone = 'done';
        show(`Solution ${results.length}: every row filled`, 'Save the board as strings, then keep searching. We want all solutions.', null, { ts: "result.push(queens.map((c) => '.'.repeat(c) + 'Q' + '.'.repeat(n - c - 1)));", py: 'result.append(["." * c + "Q" + "." * (n - c - 1) for c in queens])' });
        return;
      }
      let placed = 0;
      for (let c = 0; c < n; c++) {
        if (attacker(r, c) >= 0) continue;
        placed++;
        const child = tree.add(node, `r${r}c${c}`, `c${c}`);
        queens.push(c);
        show(
          `Row ${r}: queen in column ${c}`,
          r + 1 < n ? `Its column and both diagonals are now taken. Row ${r + 1} shows what is still open.` : 'The last row is filled.',
          r + 1,
          { ts: 'queens.push(c);', py: 'queens.append(c)' }
        );
        walk(child, r + 1);
        queens.pop();
        if (tree.at(child).tone === 'active') tree.at(child).tone = 'mute';
      }
      if (placed === 0) {
        tree.at(node).tone = 'bad';
        tree.at(node).badge = 'stuck';
        show(`Dead end: row ${r} is fully attacked`, 'No column works, so no deeper choice can help. Return and move the queen above.', r, { ts: 'if (cols.has(c) || diag.has(r - c) || anti.has(r + c)) continue;', py: 'if c in cols or r - c in diag or r + c in anti:' });
      }
    };
    walk('n0', 0);
    if (tree.at('n0').tone === 'active') tree.at('n0').tone = 'mute';
    show(
      results.length ? `${results.length} solution(s)` : 'No solution exists',
      results.length ? 'Every branch was either completed or cut at an attacked square.' : 'Every branch hit a fully attacked row, so the answer is an empty list.',
      null,
      { ts: 'return result;', py: 'return result' },
      results
    );
    return frames;
  },
};

const spec: CodingSpec = {
  id: 'code/backtracking/n-queens',
  title: 'N-Queens',
  entryFnName: 'solveNQueens',
  defaultLang: 'python',
  starterFiles: {
    python: [
      {
        path: 'solution.py',
        content: `def solve_n_queens(n: int) -> list[list[str]]:
    """All ways to place n queens so that none attacks another."""
    result: list[list[str]] = []
    queens: list[int] = []
    cols: set[int] = set()
    diag: set[int] = set()
    anti: set[int] = set()

    def backtrack(r: int) -> None:
        if r == n:
            result.append(["." * c + "Q" + "." * (n - c - 1) for c in queens])
            return
        for c in range(n):
            if c in cols or r - c in diag or r + c in anti:
                continue
            queens.append(c)
            cols.add(c)
            diag.add(r - c)
            anti.add(r + c)
            backtrack(r + 1)
            queens.pop()
            cols.remove(c)
            diag.remove(r - c)
            anti.remove(r + c)

    backtrack(0)
    return result
`,
      },
    ],
    typescript: [
      {
        path: 'solution.ts',
        content: `export function solveNQueens(n: number): string[][] {
  const result: string[][] = [];
  const queens: number[] = [];
  const cols = new Set<number>();
  const diag = new Set<number>();
  const anti = new Set<number>();

  const backtrack = (r: number): void => {
    if (r === n) {
      result.push(queens.map((c) => '.'.repeat(c) + 'Q' + '.'.repeat(n - c - 1)));
      return;
    }
    for (let c = 0; c < n; c++) {
      if (cols.has(c) || diag.has(r - c) || anti.has(r + c)) continue;
      queens.push(c);
      cols.add(c);
      diag.add(r - c);
      anti.add(r + c);
      backtrack(r + 1);
      queens.pop();
      cols.delete(c);
      diag.delete(r - c);
      anti.delete(r + c);
    }
  };

  backtrack(0);
  return result;
}
`,
      },
    ],
  },
  testCases: [
    { id: 'n1', name: '1 by 1', inputDisplay: 'n=1', args: [1], expected: [['Q']], unorderedArray: 'outer' },
    { id: 'n2', name: '2 by 2', inputDisplay: 'n=2', args: [2], expected: [], unorderedArray: 'outer' },
    { id: 'n3', name: '3 by 3', inputDisplay: 'n=3', args: [3], expected: [], unorderedArray: 'outer' },
    { id: 'n4', name: '4 by 4', inputDisplay: 'n=4', args: [4], expected: [['.Q..','...Q','Q...','..Q.'],['..Q.','Q...','...Q','.Q..']], unorderedArray: 'outer' },
    { id: 'n5', name: '5 by 5', inputDisplay: 'n=5', args: [5], expected: [['Q....','..Q..','....Q','.Q...','...Q.'],['Q....','...Q.','.Q...','....Q','..Q..'],['.Q...','...Q.','Q....','..Q..','....Q'],['.Q...','....Q','..Q..','Q....','...Q.'],['..Q..','Q....','...Q.','.Q...','....Q'],['..Q..','....Q','.Q...','...Q.','Q....'],['...Q.','Q....','..Q..','....Q','.Q...'],['...Q.','.Q...','....Q','..Q..','Q....'],['....Q','.Q...','...Q.','Q....','..Q..'],['....Q','..Q..','Q....','...Q.','.Q...']], unorderedArray: 'outer' },
    { id: 'n6', name: '6 by 6', inputDisplay: 'n=6', args: [6], expected: [['.Q....','...Q..','.....Q','Q.....','..Q...','....Q.'],['..Q...','.....Q','.Q....','....Q.','Q.....','...Q..'],['...Q..','Q.....','....Q.','.Q....','.....Q','..Q...'],['....Q.','..Q...','Q.....','.....Q','...Q..','.Q....']], unorderedArray: 'outer' },
  ],
  complexity: { bruteForce: 'O(n^n · n): try every column in every row, then check', optimal: 'O(n · n!) upper bound search, plus O(n²) per solution; O(n) extra space' },
  trace,
};

export default spec;
