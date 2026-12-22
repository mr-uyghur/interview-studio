import type { CodingSpec } from '@/content/specs/types';
import type { AlgoTrace, Frame, Tone } from '@/visuals/algo/types';

interface Input {
  grid: string[];
}

const DIRS: Record<string, [number, number]> = { '^': [-1, 0], '>': [0, 1], v: [1, 0], '<': [0, -1] };

const trace: AlgoTrace<Input> = {
  presets: [
    { label: 'A one-way shortcut', input: { grid: ['S..#.', '.#...', '.#>.#', '...#E'] } },
    { label: 'Arrow points the wrong way', input: { grid: ['S.<.E'] } },
    { label: 'Walled off', input: { grid: ['S.#', '..#', '##E'] } },
  ],
  validate: ({ grid }) => {
    if (!Array.isArray(grid) || grid.length < 1 || grid.length > 6) return 'Use 1 to 6 rows.';
    if (grid.some((r) => typeof r !== 'string' || r.length > 8 || r.length !== grid[0].length)) return 'Rows must be strings of equal length, at most 8.';
    if (grid.some((r) => !/^[#.SE<>^v]*$/.test(r))) return 'Use only # . S E < > ^ v.';
    const all = grid.join('');
    return all.split('S').length !== 2 || all.split('E').length !== 2 ? 'Use exactly one S and one E.' : null;
  },
  frames: ({ grid }) => {
    const frames: Frame[] = [];
    const key = (r: number, c: number) => `${r},${c}`;
    const find = (mark: string): [number, number] => {
      const r = grid.findIndex((row) => row.includes(mark));
      return [r, grid[r].indexOf(mark)];
    };
    const start = find('S');
    const goal = find('E');
    const parent = new Map<string, [number, number] | null>([[key(...start), null]]);
    const queue: [number, number][] = [start];
    let head = 0;

    const show = (title: string, note: string, code: Frame['code'], current: string | null, path: string[] = [], extra: Partial<Frame> = {}) => {
      const tones: Record<string, Tone> = {};
      grid.forEach((row, r) => [...row].forEach((ch, c) => {
        if (ch === '#') tones[key(r, c)] = 'mute';
      }));
      for (const k of parent.keys()) tones[k] = 'alt';
      for (const cell of queue.slice(head)) tones[key(...cell)] = 'compare';
      if (current) tones[current] = 'active';
      for (const k of path) tones[k] = 'done';
      frames.push({
        title,
        note,
        code,
        panels: [
          { kind: 'grid', label: 'Maze', cells: grid.map((row) => [...row]), tones },
          { kind: 'queue', label: 'Queue (front first)', items: queue.slice(head).map((c) => ({ value: key(...c), tone: 'compare' as const, id: key(...c) })) },
        ],
        vars: { discovered: parent.size },
        ...extra,
      });
    };

    show('Queue the start', 'The queue holds cells that are found but not yet expanded. S has no parent.', { ts: 'const queue: Cell[] = [start];', py: 'queue = deque([start])' }, null);

    while (head < queue.length) {
      const cell = queue[head++];
      const [r, c] = cell;
      if (r === goal[0] && c === goal[1]) {
        const path: [number, number][] = [];
        for (let at: [number, number] | null = cell; at; at = parent.get(key(...at))!) path.unshift(at);
        show('E leaves the queue', `Follow parents back from E to S, then reverse: ${path.length - 1} steps.`, { ts: 'return walkBack(parent, goal);', py: 'return walk_back(parent, goal)' }, null, path.map((p) => key(...p)), { result: path });
        return frames;
      }
      const forced = DIRS[grid[r][c]];
      const added: string[] = [];
      for (const [dr, dc] of forced ? [forced] : Object.values(DIRS)) {
        const nr = r + dr;
        const nc = c + dc;
        if (nr < 0 || nr >= grid.length || nc < 0 || nc >= grid[0].length || grid[nr][nc] === '#') continue;
        if (parent.has(key(nr, nc))) continue;
        parent.set(key(nr, nc), cell);
        queue.push([nr, nc]);
        added.push(key(nr, nc));
      }
      show(
        added.length ? `Expand ${key(r, c)}: found ${added.join(' and ')}` : `Expand ${key(r, c)}: nothing new`,
        forced
          ? `This arrow cell only lets you leave ${grid[r][c]}. The other three neighbours are not edges at all.`
          : added.length
            ? 'Mark each new cell now, when it joins the queue, and remember who found it.'
            : 'Every legal neighbour is a wall, off the grid or already discovered.',
        added.length ? { ts: 'parent.set(key(next), cell);', py: 'parent[nxt] = cell' } : { ts: 'if (!parent.has(key(next))) {', py: 'if nxt not in parent:' },
        key(r, c)
      );
    }
    show('The queue is empty', 'Everything reachable from S has been expanded and E was not among it.', { ts: 'return null;', py: 'return None@@2' }, null, [], { result: null });
    return frames;
  },
};

const spec: CodingSpec = {
  id: 'ai-coding/problem-breakdowns/maze-solver',
  title: 'Maze Solver',
  entryFnName: 'solveMaze',
  defaultLang: 'python',
  starterFiles: {
    python: [
      {
        path: 'maze.py',
        content: `MOVES = [(-1, 0), (0, 1), (1, 0), (0, -1)]
ARROWS = {"^": (-1, 0), ">": (0, 1), "v": (1, 0), "<": (0, -1)}


def find_cell(grid, mark):
    for r, row in enumerate(grid):
        if mark in row:
            return (r, row.index(mark))
    return None


def neighbors(grid, cell):
    """Cells one legal step away. An arrow cell can only be left its own way."""
    r, c = cell
    forced = ARROWS.get(grid[r][c])
    for dr, dc in [forced] if forced else MOVES:
        nr, nc = r + dr, c + dc
        if 0 <= nr < len(grid) and 0 <= nc < len(grid[nr]) and grid[nr][nc] != "#":
            yield (nr, nc)
`,
      },
      {
        path: 'solution.py',
        content: `from collections import deque
from maze import find_cell, neighbors


def solve_maze(grid: list[str]) -> list[list[int]] | None:
    """Shortest path from S to E as [row, col] pairs, or None."""
    start, goal = find_cell(grid, "S"), find_cell(grid, "E")
    if start is None or goal is None:
        return None
    parent = {start: None}
    queue = deque([start])

    while queue:
        cell = queue.popleft()
        if cell == goal:
            return walk_back(parent, goal)
        for nxt in neighbors(grid, cell):
            if nxt not in parent:
                parent[nxt] = cell
                queue.append(nxt)

    return None


def walk_back(parent, cell):
    path = []
    while cell is not None:
        path.append([cell[0], cell[1]])
        cell = parent[cell]
    return path[::-1]
`,
      },
    ],
    typescript: [
      {
        path: 'maze.ts',
        content: `export type Cell = [number, number];

const MOVES: Cell[] = [[-1, 0], [0, 1], [1, 0], [0, -1]];
const ARROWS: Record<string, Cell> = { '^': [-1, 0], '>': [0, 1], v: [1, 0], '<': [0, -1] };

export function findCell(grid: string[], mark: string): Cell | null {
  const r = grid.findIndex((row) => row.includes(mark));
  return r < 0 ? null : [r, grid[r].indexOf(mark)];
}

/** Cells one legal step away. An arrow cell can only be left its own way. */
export function neighbors(grid: string[], [r, c]: Cell): Cell[] {
  const forced = ARROWS[grid[r][c]];
  return (forced ? [forced] : MOVES)
    .map(([dr, dc]): Cell => [r + dr, c + dc])
    .filter(([nr, nc]) => grid[nr]?.[nc] !== undefined && grid[nr][nc] !== '#');
}
`,
      },
      {
        path: 'solution.ts',
        content: `import { findCell, neighbors, type Cell } from './maze';

const key = ([r, c]: Cell) => \`\${r},\${c}\`;

export function solveMaze(grid: string[]): Cell[] | null {
  const start = findCell(grid, 'S');
  const goal = findCell(grid, 'E');
  if (!start || !goal) return null;
  const parent = new Map<string, Cell | null>([[key(start), null]]);
  const queue: Cell[] = [start];

  for (let head = 0; head < queue.length; head++) {
    const cell = queue[head];
    if (key(cell) === key(goal)) {
      return walkBack(parent, goal);
    }
    for (const next of neighbors(grid, cell)) {
      if (!parent.has(key(next))) {
        parent.set(key(next), cell);
        queue.push(next);
      }
    }
  }

  return null;
}

function walkBack(parent: Map<string, Cell | null>, goal: Cell): Cell[] {
  const path: Cell[] = [];
  for (let at: Cell | null = goal; at; at = parent.get(key(at)) ?? null) path.push(at);
  return path.reverse();
}
`,
      },
    ],
  },
  testCases: [
    { id: 'corridor', name: 'Straight corridor', inputDisplay: '["S..E"]', args: [['S..E']], expected: [[0, 0], [0, 1], [0, 2], [0, 3]] },
    { id: 'around', name: 'Around a wall', inputDisplay: '["S#E", ".#.", "..."]', args: [['S#E', '.#.', '...']], expected: [[0, 0], [1, 0], [2, 0], [2, 1], [2, 2], [1, 2], [0, 2]] },
    { id: 'walled', name: 'No route', inputDisplay: '["S#E"]', args: [['S#E']], expected: null },
    { id: 'with-arrow', name: 'Arrow in your favour', inputDisplay: '["S>E"]', args: [['S>E']], expected: [[0, 0], [0, 1], [0, 2]] },
    { id: 'against-arrow', name: 'Arrow against you', inputDisplay: '["S<E"]', args: [['S<E']], expected: null },
    { id: 'detour', name: 'Arrow forces a detour', inputDisplay: '["S<E", "..."]', args: [['S<E', '...']], expected: [[0, 0], [1, 0], [1, 1], [1, 2], [0, 2]] },
    { id: 'no-exit', name: 'No exit marked', inputDisplay: '["S.."]', args: [['S..']], expected: null },
  ],
  complexity: { bruteForce: 'Exponential: every simple path', optimal: 'O(rows × cols) time and space' },
  trace,
};

export default spec;
