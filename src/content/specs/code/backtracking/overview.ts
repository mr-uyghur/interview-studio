import type { CodingSpec } from '@/content/specs/types';
import type { AlgoTrace, Frame, Tone, TreePanel } from '@/visuals/algo/types';

interface Input {
  names: string[];
  rivals: string[][];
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
    { label: 'Three guests, one feud', input: { names: ['Ana', 'Bo', 'Cy'], rivals: [['Ana', 'Bo']] } },
    { label: 'Nobody can sit', input: { names: ['Ana', 'Bo'], rivals: [['Ana', 'Bo']] } },
    { label: 'Three guests, no feud', input: { names: ['Ana', 'Bo', 'Cy'], rivals: [] } },
  ],
  validate: ({ names, rivals }) =>
    !Array.isArray(names) || names.length < 1 || names.length > 3 || new Set(names).size !== names.length || names.some((n) => typeof n !== 'string' || n.length < 1 || n.length > 6)
      ? 'Use 1 to 3 different short names.'
      : !Array.isArray(rivals) || rivals.length > 6 || rivals.some((p) => !Array.isArray(p) || p.length !== 2)
        ? 'Rivals must be a list of pairs, like [["Ana", "Bo"]].'
        : null,
  frames: ({ names, rivals }) => {
    const frames: Frame[] = [];
    const tree = makeTree('[ ]');
    const banned = new Set(rivals.flatMap(([a, b]) => [`${a}|${b}`, `${b}|${a}`]));
    const row: string[] = [];
    const found: string[] = [];

    const show = (title: string, note: string, code?: Frame['code'], result?: unknown) =>
      frames.push({
        title,
        note,
        code,
        panels: [
          tree.panel('Decision tree'),
          { kind: 'stack', label: 'Current row (top = right end)', items: row.map((value) => ({ value, tone: 'active' as const })) },
          { kind: 'queue', label: 'Finished rows', items: found.map((value) => ({ value, tone: 'done' as const })) },
        ],
        vars: { seated: row.length, finished: found.length },
        ...(result === undefined ? {} : { result }),
      });

    const results: string[][] = [];
    show('Empty row', 'The root of the tree: nothing chosen yet. Each level down seats one more guest.', { ts: 'backtrack();@@2', py: 'backtrack()@@2' });

    const walk = (node: string): void => {
      if (row.length === names.length) {
        results.push([...row]);
        found.push(row.join(' '));
        tree.at(node).tone = 'done';
        show(`Full row: ${row.join(' ')}`, 'Everyone is seated, so save a copy. The row itself keeps changing afterwards.', { ts: 'result.push([...row]);', py: 'result.append(row[:])' });
        return;
      }
      for (const name of names) {
        if (row.includes(name)) continue;
        const last = row[row.length - 1];
        if (row.length && banned.has(`${last}|${name}`)) {
          const cut = tree.add(node, name, name, 'bad');
          tree.at(cut).badge = 'feud';
          show(`Prune: ${name} cannot sit next to ${last}`, 'Every row that starts this way is broken, so the whole branch is skipped without building it.', { ts: 'if (last !== undefined && banned.has(`${last}|${name}`)) continue;', py: 'if row and frozenset((row[-1], name)) in banned:' });
          continue;
        }
        const child = tree.add(node, name, name);
        row.push(name);
        show(`Choose ${name}`, 'Add the guest to the row and go one level deeper.', { ts: 'row.push(name);', py: 'row.append(name)' });
        walk(child);
        row.pop();
        if (tree.at(child).tone !== 'done') tree.at(child).tone = 'mute';
        show(`Undo ${name}`, `Everything below ${name} has been tried. Take them out so the next guest can have this seat.`, { ts: 'row.pop();', py: 'row.pop()' });
      }
    };
    walk('n0');
    tree.at('n0').tone = 'mute';
    show(`${results.length} valid rows`, 'The tree is exhausted. The row is empty again because every choice was undone.', { ts: 'return result;', py: 'return result' }, results);
    return frames;
  },
};

const spec: CodingSpec = {
  id: 'code/backtracking/overview',
  title: 'Seat the Guests',
  entryFnName: 'seatings',
  defaultLang: 'python',
  starterFiles: {
    python: [
      {
        path: 'solution.py',
        content: `def seatings(names: list[str], rivals: list[list[str]]) -> list[list[str]]:
    """Every row of all guests in which no two rivals are neighbours."""
    banned = {frozenset(pair) for pair in rivals}
    result: list[list[str]] = []
    row: list[str] = []
    used: set[str] = set()

    def backtrack() -> None:
        if len(row) == len(names):
            result.append(row[:])
            return
        for name in names:
            if name in used:
                continue
            if row and frozenset((row[-1], name)) in banned:
                continue
            row.append(name)
            used.add(name)
            backtrack()
            row.pop()
            used.remove(name)

    backtrack()
    return result
`,
      },
    ],
    typescript: [
      {
        path: 'solution.ts',
        content: `export function seatings(names: string[], rivals: string[][]): string[][] {
  const banned = new Set(rivals.flatMap(([a, b]) => [\`\${a}|\${b}\`, \`\${b}|\${a}\`]));
  const result: string[][] = [];
  const row: string[] = [];
  const used = new Set<string>();

  const backtrack = (): void => {
    if (row.length === names.length) {
      result.push([...row]);
      return;
    }
    for (const name of names) {
      if (used.has(name)) continue;
      const last = row[row.length - 1];
      if (last !== undefined && banned.has(\`\${last}|\${name}\`)) continue;
      row.push(name);
      used.add(name);
      backtrack();
      row.pop();
      used.delete(name);
    }
  };

  backtrack();
  return result;
}
`,
      },
    ],
  },
  testCases: [
    { id: 'feud', name: 'One feud', inputDisplay: 'names=[Ana,Bo,Cy], rivals=[[Ana,Bo]]', args: [['Ana','Bo','Cy'], [['Ana','Bo']]], expected: [['Ana','Cy','Bo'], ['Bo','Cy','Ana']], unorderedArray: 'outer' },
    { id: 'none', name: 'Nobody can sit', inputDisplay: 'names=[Ana,Bo], rivals=[[Ana,Bo]]', args: [['Ana','Bo'], [['Ana','Bo']]], expected: [], unorderedArray: 'outer' },
    { id: 'one', name: 'One guest', inputDisplay: 'names=[Ana], rivals=[]', args: [['Ana'], []], expected: [['Ana']], unorderedArray: 'outer' },
    { id: 'free', name: 'No rivals', inputDisplay: 'names=[A,B,C], rivals=[]', args: [['A','B','C'], []], expected: [['A','B','C'],['A','C','B'],['B','A','C'],['B','C','A'],['C','A','B'],['C','B','A']], unorderedArray: 'outer' },
    { id: 'reverse', name: 'Feud listed backwards', inputDisplay: 'names=[A,B,C], rivals=[[C,A]]', args: [['A','B','C'], [['C','A']]], expected: [['A','B','C'],['C','B','A']], unorderedArray: 'outer' },
    { id: 'two', name: 'Two feuds', inputDisplay: 'names=[A,B,C,D], rivals=[[A,B],[C,D]]', args: [['A','B','C','D'], [['A','B'],['C','D']]], expected: [['A','C','B','D'],['A','D','B','C'],['B','C','A','D'],['B','D','A','C'],['C','A','D','B'],['C','B','D','A'],['D','A','C','B'],['D','B','C','A']], unorderedArray: 'outer' },
  ],
  complexity: { bruteForce: 'O(n · n!) time: build every row, then filter', optimal: 'O(n · n!) worst case, far fewer rows built; O(n) stack' },
  trace,
};

export default spec;
