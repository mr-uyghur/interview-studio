import type { CodingSpec } from '@/content/specs/types';
import type { AlgoTrace, Frame, Tone } from '@/visuals/algo/types';

interface Input {
  size: number;
  ships: number[][][];
}

const trace: AlgoTrace<Input> = {
  presets: [
    { label: 'Side by side', input: { size: 5, ships: [[[2, 1], [2, 2], [2, 3]], [[1, 1], [1, 2], [1, 3]]] } },
    { label: 'Crossing lanes', input: { size: 6, ships: [[[2, 1], [2, 2], [2, 3]], [[3, 2], [4, 2], [5, 2]]] } },
    { label: 'One in the corner', input: { size: 5, ships: [[[4, 2], [4, 3], [4, 4]]] } },
  ],
  validate: ({ size, ships }) => {
    if (!Number.isInteger(size) || size < 2 || size > 7) return 'Use a board size from 2 to 7.';
    if (!Array.isArray(ships) || ships.length < 1 || ships.length > 3) return 'Use 1 to 3 ships.';
    const used = new Set<string>();
    for (const ship of ships) {
      if (!Array.isArray(ship) || ship.length < 1 || ship.length > size) return 'Each ship is a list of [row, column] cells.';
      for (const [r, c] of ship) {
        if (!(r >= 0 && r < size && c >= 0 && c < size) || used.has(`${r},${c}`)) return 'Cells must be on the board and must not overlap.';
        used.add(`${r},${c}`);
      }
      const rows = ship.map((x) => x[0]).sort((a, b) => a - b);
      const cols = ship.map((x) => x[1]).sort((a, b) => a - b);
      const line = (same: number[], run: number[]) => same.every((v) => v === same[0]) && run.every((v, i) => v === run[0] + i);
      if (!line(rows, cols) && !line(cols, rows)) return 'Each ship must be a straight, unbroken line.';
    }
    return null;
  },
  frames: ({ size, ships }) => {
    const frames: Frame[] = [];
    const sets = ships.map((s) => new Set(s.map(([r, c]) => `${r},${c}`)));
    const hits = new Set<string>();
    const afloat = ships.map((s) => s.length);
    const fired = new Set<string>();
    const stack: [number, number][] = [];
    const marks: Record<string, string> = {};
    const tones: Record<string, Tone> = {};
    let openHits = 0;

    const show = (title: string, note: string, code: Frame['code'], done = false) => {
      frames.push({
        title,
        note,
        code,
        panels: [
          {
            kind: 'grid',
            label: 'What the solver has seen (X hit, · miss)',
            cells: Array.from({ length: size }, (_, r) => Array.from({ length: size }, (_, c) => marks[`${r},${c}`] ?? '')),
            tones: { ...tones },
          },
          {
            kind: 'stack',
            label: 'Cells to try next (top is last)',
            items: stack
              .filter(([r, c]) => r >= 0 && r < size && c >= 0 && c < size && !fired.has(`${r},${c}`))
              .map(([r, c]) => ({ value: `${r},${c}`, tone: 'compare' as Tone })),
          },
        ],
        vars: { shots: fired.size, 'open hits': openHits, afloat: afloat.join(' ') || 'none' },
        ...(done ? { result: fired.size } : {}),
      });
    };

    show('Nothing is known yet', `The shortest ship has ${Math.min(...afloat)} cells, so hunting can skip most of the board.`, { ts: 'let openHits = 0;', py: 'open_hits = 0' });
    while (afloat.length) {
      let r = 0;
      let c = 0;
      const targeting = stack.length > 0;
      if (targeting) [r, c] = stack.pop()!;
      else {
        const step = Math.min(...afloat);
        search: for (r = 0; r < size; r++) for (c = 0; c < size; c++) if ((r + c) % step === 0 && !fired.has(`${r},${c}`)) break search;
      }
      const key = `${r},${c}`;
      if (r < 0 || r >= size || c < 0 || c >= size || fired.has(key)) continue;
      fired.add(key);
      const i = sets.findIndex((s) => s.has(key));
      if (i < 0) {
        marks[key] = '·';
        tones[key] = 'mute';
        show(`${targeting ? 'Probe' : 'Hunt'} ${key}: water`, targeting ? 'This neighbour is empty. Take the next one off the stack.' : 'A miss on the hunting pattern. Move to the next pattern cell.', { ts: 'const [outcome, length] = board.fire(r, c);', py: 'outcome, length = board.fire(r, c)' });
        continue;
      }
      hits.add(key);
      openHits++;
      marks[key] = 'X';
      tones[key] = 'active';
      stack.push([r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]);
      const sunk = [...sets[i]].every((k) => hits.has(k));
      if (!sunk) {
        show(`Hit at ${key}`, 'The rest of this ship touches it, so stack all four neighbours.', { ts: 'target.push([r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]);', py: 'target += [(r - 1, c), (r + 1, c), (r, c - 1), (r, c + 1)]' });
        continue;
      }
      for (const k of sets[i]) tones[k] = 'done';
      afloat.splice(afloat.indexOf(sets[i].size), 1);
      openHits -= sets[i].size;
      if (openHits === 0) {
        stack.length = 0;
        show(`Sunk a ${sets[i].size} at ${key}: every hit explained`, 'No hit is left over, so no ship is half found. Drop the stack and go back to hunting.', { ts: 'if (openHits === 0) target.length = 0;', py: 'target.clear()' });
      } else {
        show(`Sunk a ${sets[i].size} at ${key}, ${openHits} hit unexplained`, 'A second ship has been touched. Its neighbours are on the stack, so keep it.', { ts: 'openHits -= length;', py: 'open_hits -= length' });
      }
    }
    show(`Fleet sunk in ${fired.size} shots`, `Scanning cell by cell would be allowed up to ${size * size} shots on this board.`, { ts: 'return fired.size;', py: 'return len(fired)' }, true);
    return frames;
  },
};

const boardPy = `class Board:
    """The referee. A solver may only call fire() and fleet()."""

    def __init__(self, size: int, ships: list):
        self.size = size
        self._ships = [{(r, c) for r, c in ship} for ship in ships]
        self._hits = set()

    def fleet(self) -> list:
        return [len(ship) for ship in self._ships]

    def fire(self, r: int, c: int):
        for ship in self._ships:
            if (r, c) in ship:
                self._hits.add((r, c))
                if ship <= self._hits:
                    return "sunk", len(ship)
                return "hit", 0
        return "miss", 0
`;

const boardTs = `export type Outcome = 'miss' | 'hit' | 'sunk';

/** The referee. A solver may only call fire() and fleet(). */
export class Board {
  private ships: Set<string>[];
  private hits = new Set<string>();

  constructor(readonly size: number, ships: number[][][]) {
    this.ships = ships.map((ship) => new Set(ship.map(([r, c]) => r + ',' + c)));
  }

  fleet(): number[] {
    return this.ships.map((ship) => ship.size);
  }

  fire(r: number, c: number): [Outcome, number] {
    const key = r + ',' + c;
    const ship = this.ships.find((s) => s.has(key));
    if (!ship) return ['miss', 0];
    this.hits.add(key);
    const sunk = [...ship].every((k) => this.hits.has(k));
    return sunk ? ['sunk', ship.size] : ['hit', 0];
  }
}
`;

const t = (id: string, name: string, size: number, ships: number[][][], expected: number) => ({
  id,
  name,
  inputDisplay: `size ${size}, ships ${JSON.stringify(ships)}`,
  args: [size, ships],
  expected,
});

const spec: CodingSpec = {
  id: 'ai-coding/problem-breakdowns/battleship',
  title: 'Hidden fleet solver',
  entryFnName: 'huntFleet',
  defaultLang: 'python',
  starterFiles: {
    python: [
      { path: 'board.py', content: boardPy },
      {
        path: 'solution.py',
        content: `from board import Board

def hunt_fleet(size: int, ships: list) -> int:
    """Sink every ship and return the number of shots fired."""
    board = Board(size, ships)
    afloat = board.fleet()
    fired = set()
    target = []  # cells next to unexplained hits
    open_hits = 0

    while afloat:
        if target:
            r, c = target.pop()
        else:
            step = min(afloat)
            r, c = next((r, c) for r in range(size) for c in range(size)
                        if (r + c) % step == 0 and (r, c) not in fired)
        if not (0 <= r < size and 0 <= c < size) or (r, c) in fired:
            continue

        fired.add((r, c))
        outcome, length = board.fire(r, c)
        if outcome == "miss":
            continue

        open_hits += 1
        target += [(r - 1, c), (r + 1, c), (r, c - 1), (r, c + 1)]
        if outcome == "sunk":
            afloat.remove(length)
            open_hits -= length
            if open_hits == 0:
                target.clear()

    return len(fired)
`,
      },
    ],
    typescript: [
      { path: 'board.ts', content: boardTs },
      {
        path: 'solution.ts',
        content: `import { Board } from './board';

export function huntFleet(size: number, ships: number[][][]): number {
  const board = new Board(size, ships);
  const afloat = board.fleet();
  const fired = new Set<string>();
  const target: [number, number][] = []; // cells next to unexplained hits
  let openHits = 0;

  const nextHunt = (step: number): [number, number] => {
    for (let r = 0; r < size; r++)
      for (let c = 0; c < size; c++)
        if ((r + c) % step === 0 && !fired.has(r + ',' + c)) return [r, c];
    throw new Error('No cell left to hunt');
  };

  while (afloat.length) {
    const [r, c] = target.length ? target.pop()! : nextHunt(Math.min(...afloat));
    if (r < 0 || r >= size || c < 0 || c >= size || fired.has(r + ',' + c)) continue;

    fired.add(r + ',' + c);
    const [outcome, length] = board.fire(r, c);
    if (outcome === 'miss') continue;

    openHits++;
    target.push([r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]);
    if (outcome === 'sunk') {
      afloat.splice(afloat.indexOf(length), 1);
      openHits -= length;
      if (openHits === 0) target.length = 0;
    }
  }

  return fired.size;
}
`,
      },
    ],
  },
  testCases: [
    t('two', 'Two ships apart', 6, [[[1, 1], [1, 2], [1, 3]], [[3, 4], [4, 4], [5, 4]]], 21),
    t('side', 'Ships side by side', 5, [[[2, 1], [2, 2], [2, 3]], [[1, 1], [1, 2], [1, 3]]], 12),
    t('cross', 'Ships that touch end to side', 6, [[[2, 1], [2, 2], [2, 3]], [[3, 2], [4, 2], [5, 2]]], 17),
    t('corner', 'One ship in a corner', 5, [[[4, 2], [4, 3], [4, 4]]], 10),
    t('one', 'Single cell ship', 3, [[[0, 0]]], 1),
    t('mixed', 'Different lengths', 6, [[[0, 4], [1, 4]], [[4, 0], [4, 1], [4, 2], [4, 3]]], 14),
  ],
  complexity: { bruteForce: 'O(n²) shots by scanning every cell', optimal: 'O(n²) worst case, far fewer shots in practice' },
  trace,
};

export default spec;
