import type { CodingSpec } from '@/content/specs/types';
import type { AlgoTrace, Frame, Tone } from '@/visuals/algo/types';

type Task = [string, number, string[]];

interface Input {
  tasks: Task[];
  workers: number;
}

const POS: Record<string, [number, number]> = { parse: [0, 0], build: [0.5, 0], test: [1, 0], docs: [0.15, 0.9], lint: [0.55, 0.9] };

const PIPE: Task[] = [
  ['docs', 4, []],
  ['lint', 4, []],
  ['parse', 2, []],
  ['build', 3, ['parse']],
  ['test', 3, ['build']],
];

const trace: AlgoTrace<Input> = {
  presets: [
    { label: 'Long chain, two workers', input: { tasks: PIPE, workers: 2 } },
    { label: 'A cycle', input: { tasks: [['a', 1, ['c']], ['b', 1, ['a']], ['c', 1, ['b']]], workers: 2 } },
    { label: 'One worker', input: { tasks: [['parse', 2, []], ['build', 3, ['parse']], ['docs', 1, []]], workers: 1 } },
  ],
  validate: ({ tasks, workers }) => {
    if (!Number.isInteger(workers) || workers < 1 || workers > 3) return 'Use 1 to 3 workers.';
    if (!Array.isArray(tasks) || tasks.length < 1 || tasks.length > 7) return 'Use 1 to 7 tasks.';
    const names = new Set(tasks.map((t) => t?.[0]));
    return tasks.some((t) => !Array.isArray(t) || typeof t[0] !== 'string' || !Number.isInteger(t[1]) || t[1] < 1 || t[1] > 9 || !Array.isArray(t[2]) || t[2].some((d) => !names.has(d))) || names.size !== tasks.length
      ? 'Each task is [unique name, duration 1 to 9, known dependency names].'
      : null;
  },
  frames: ({ tasks, workers }) => {
    const frames: Frame[] = [];
    const duration = new Map(tasks.map((t) => [t[0], t[1]]));
    const deps = new Map(tasks.map((t) => [t[0], [...new Set(t[2])]]));
    const dependents = new Map<string, string[]>(tasks.map((t) => [t[0], []]));
    for (const [name, list] of deps) for (const d of list) dependents.get(d)!.push(name);
    const waiting = new Map([...deps].map(([n, d]) => [n, d.length]));
    const priority = new Map<string, number>();
    const timeline: [string, number, number, number][] = [];
    const done = new Set<string>();
    const running: { end: number; name: string; worker: number }[] = [];
    let ready: string[] = [];
    const order: string[] = [];
    const horizon = tasks.reduce((sum, t) => sum + t[1], 0);

    const show = (title: string, note: string, code: Frame['code'], time: number, focus: string[] = [], extra: Partial<Frame> = {}) => {
      const tone = (n: string): Tone => focus.includes(n) ? 'active' : done.has(n) ? 'done' : running.some((r) => r.name === n) ? 'alt' : ready.includes(n) ? 'compare' : 'idle';
      frames.push({
        title,
        note,
        code,
        panels: [
          {
            kind: 'graph',
            label: 'Dependencies (badge: longest chain from here)',
            nodes: tasks.map(([n, d]) => ({ id: n, label: `${n} ${d}`, x: POS[n]?.[0], y: POS[n]?.[1], tone: tone(n), badge: priority.has(n) ? `${priority.get(n)}` : undefined })),
            edges: tasks.flatMap(([n]) => deps.get(n)!.map((d) => ({ from: d, to: n, directed: true }))),
          },
          { kind: 'queue', label: 'Ready (longest chain first)', items: ready.map((n) => ({ value: n, id: n, tone: 'compare' as const })) },
          { kind: 'intervals', label: `Workers 0 to ${workers - 1}`, items: timeline.map(([n, w, s, e]) => ({ id: n, label: n, start: s, end: e, row: w, tone: done.has(n) ? ('done' as const) : ('alt' as const) })), min: 0, max: Math.max(1, ...timeline.map((t) => t[3]), Math.min(horizon, 10)), cursors: [{ at: time, label: `t=${time}` }] },
        ],
        ...extra,
      });
    };

    const blocked = [...waiting].filter(([, c]) => c > 0).length;
    show(`${tasks.length - blocked} of ${tasks.length} tasks have no dependencies`, 'Each arrow is a "must finish first". Start by checking that the arrows never form a loop.', { ts: 'const graph = buildGraph(tasks);', py: 'graph = build_graph(tasks)' }, 0);

    // Kahn's algorithm, smallest name first.
    const free = [...waiting].filter(([, c]) => c === 0).map(([n]) => n);
    const left = new Map(waiting);
    while (free.length) {
      free.sort();
      const name = free.shift()!;
      order.push(name);
      for (const next of dependents.get(name)!) {
        left.set(next, left.get(next)! - 1);
        if (left.get(next) === 0) free.push(next);
      }
    }
    if (order.length < tasks.length) {
      const stuck = tasks.map((t) => t[0]).filter((n) => !order.includes(n));
      show(`${stuck.join(', ')} never become free`, "Kahn's algorithm removes free tasks one by one. These still have an unmet dependency when nothing is left to remove.", { ts: 'const order = topoOrder(graph);', py: 'order = topo_order(graph)' }, 0, stuck);
      show('No valid order: there is a cycle', `Only ${order.length} of ${tasks.length} tasks could be peeled off. The rest wait on each other, so return nothing instead of a partial plan.`, { ts: 'if (order === null) return null;', py: 'if order is None:' }, 0, [], { result: null });
      return frames;
    }
    show('A valid order exists', `Peeling tasks with no unmet dependency gives: ${order.join(', ')}. An order is not yet a schedule.`, { ts: 'const order = topoOrder(graph);', py: 'order = topo_order(graph)' }, 0);
    for (const name of [...order].reverse()) {
      priority.set(name, duration.get(name)! + Math.max(0, ...dependents.get(name)!.map((n) => priority.get(n)!)));
      show(`${name}: ${priority.get(name)} units of work still hang on it`, 'Its own duration plus the longest chain among the tasks that wait for it. Walk the order backwards so those are known.', { ts: 'const priority = chainLengths(graph, order);', py: 'priority = chain_lengths(graph, order)' }, 0, [name]);
    }
    const sortReady = () => ready.sort((a, b) => priority.get(b)! - priority.get(a)! || (a < b ? -1 : 1));
    ready = order.filter((n) => waiting.get(n) === 0);
    sortReady();
    const idle = Array.from({ length: workers }, (_, i) => i);
    let time = 0;
    show('Time 0', 'Only tasks with no dependencies are ready.', { ts: 'let time = 0;', py: 'time = 0' }, time);
    while (ready.length || running.length) {
      while (ready.length && idle.length) {
        const name = ready.shift()!;
        const worker = idle.shift()!;
        const end = time + duration.get(name)!;
        timeline.push([name, worker, time, end]);
        running.push({ end, name, worker });
        show(`t=${time}: worker ${worker} takes ${name}`, `It has the longest chain (${priority.get(name)}) among ready tasks.`, { ts: 'timeline.push([name, worker, time, end]);', py: 'timeline.append([name, worker, time, end])' }, time, [name]);
      }
      running.sort((a, b) => a.end - b.end || (a.name < b.name ? -1 : 1));
      time = running[0].end;
      const finished: string[] = [];
      while (running.length && running[0].end === time) {
        const { name, worker } = running.shift()!;
        done.add(name);
        finished.push(name);
        idle.push(worker);
        idle.sort((a, b) => a - b);
        for (const next of dependents.get(name)!) {
          waiting.set(next, waiting.get(next)! - 1);
          if (waiting.get(next) === 0) ready.push(next);
        }
      }
      sortReady();
      show(`Jump to t=${time}: ${finished.join(' and ')} finished`, 'Nothing changes between completions, so skip straight there. Handle every task ending now before assigning.', { ts: 'time = running.peek()!.end;', py: 'time = running[0][0]' }, time, finished);
    }
    show(`Makespan ${time}`, 'No task is ready or running, and every task has a slot.', { ts: 'return { order, makespan: time, timeline };', py: 'return {"order": order, "makespan": time, "timeline": timeline}' }, time, [], { result: { order, makespan: time, timeline } });
    return frames;
  },
};

const SHOW = JSON.stringify(PIPE);

const spec: CodingSpec = {
  id: 'ai-coding/problem-breakdowns/task-scheduler',
  title: 'Task Scheduler',
  entryFnName: 'scheduleTasks',
  defaultLang: 'python',
  starterFiles: {
    python: [
      {
        path: 'graph.py',
        content: `import heapq


def build_graph(tasks):
    """tasks: [name, duration, dependency names]."""
    graph = {"duration": {}, "deps": {}, "dependents": {}}
    for name, duration, deps in tasks:
        graph["duration"][name] = duration
        graph["deps"][name] = sorted(set(deps))
        graph["dependents"][name] = []
    for name, deps in graph["deps"].items():
        for dep in deps:
            graph["dependents"][dep].append(name)
    return graph


def topo_order(graph):
    """Kahn's algorithm, smallest name first. None if there is a cycle."""
    waiting = {name: len(deps) for name, deps in graph["deps"].items()}
    free = [name for name, count in waiting.items() if count == 0]
    heapq.heapify(free)
    order = []
    while free:
        name = heapq.heappop(free)
        order.append(name)
        for nxt in graph["dependents"][name]:
            waiting[nxt] -= 1
            if waiting[nxt] == 0:
                heapq.heappush(free, nxt)
    return order if len(order) == len(waiting) else None
`,
      },
      {
        path: 'solution.py',
        content: `import heapq
from graph import build_graph, topo_order


def schedule_tasks(tasks: list, workers: int) -> dict | None:
    """{"order", "makespan", "timeline": [name, worker, start, end]}, or None."""
    graph = build_graph(tasks)
    order = topo_order(graph)
    if order is None:
        return None
    priority = chain_lengths(graph, order)

    waiting = {name: len(graph["deps"][name]) for name in order}
    ready = [(-priority[n], n) for n in order if waiting[n] == 0]
    heapq.heapify(ready)
    idle = list(range(workers))
    running = []  # (end, name, worker)
    time = 0
    timeline = []

    while ready or running:
        while ready and idle:
            _, name = heapq.heappop(ready)
            worker = heapq.heappop(idle)
            end = time + graph["duration"][name]
            timeline.append([name, worker, time, end])
            heapq.heappush(running, (end, name, worker))
        time = running[0][0]
        while running and running[0][0] == time:
            _, name, worker = heapq.heappop(running)
            heapq.heappush(idle, worker)
            for nxt in graph["dependents"][name]:
                waiting[nxt] -= 1
                if waiting[nxt] == 0:
                    heapq.heappush(ready, (-priority[nxt], nxt))

    return {"order": order, "makespan": time, "timeline": timeline}


def chain_lengths(graph, order):
    """Own duration plus the longest chain of tasks waiting on this one."""
    length = {}
    for name in reversed(order):
        after = [length[n] for n in graph["dependents"][name]]
        length[name] = graph["duration"][name] + max(after, default=0)
    return length
`,
      },
    ],
    typescript: [
      {
        path: 'graph.ts',
        content: `export type Task = [name: string, duration: number, deps: string[]];

export interface Graph {
  duration: Map<string, number>;
  deps: Map<string, string[]>;
  dependents: Map<string, string[]>;
}

export function buildGraph(tasks: Task[]): Graph {
  const graph: Graph = { duration: new Map(), deps: new Map(), dependents: new Map() };
  for (const [name, duration, deps] of tasks) {
    graph.duration.set(name, duration);
    graph.deps.set(name, [...new Set(deps)]);
    graph.dependents.set(name, []);
  }
  for (const [name, deps] of graph.deps) for (const dep of deps) graph.dependents.get(dep)!.push(name);
  return graph;
}

/** Kahn's algorithm, smallest name first. null if there is a cycle. */
export function topoOrder(graph: Graph): string[] | null {
  const waiting = new Map([...graph.deps].map(([name, deps]) => [name, deps.length]));
  const free = new MinHeap<string>((a, b) => (a < b ? -1 : 1));
  for (const [name, count] of waiting) if (count === 0) free.push(name);
  const order: string[] = [];
  while (free.size > 0) {
    const name = free.pop()!;
    order.push(name);
    for (const next of graph.dependents.get(name)!) {
      waiting.set(next, waiting.get(next)! - 1);
      if (waiting.get(next) === 0) free.push(next);
    }
  }
  return order.length === waiting.size ? order : null;
}
`,
      },
      {
        path: 'solution.ts',
        content: `import { buildGraph, topoOrder, type Graph, type Task } from './graph';

type Slot = [name: string, worker: number, start: number, end: number];

export function scheduleTasks(tasks: Task[], workers: number) {
  const graph = buildGraph(tasks);
  const order = topoOrder(graph);
  if (order === null) return null;
  const priority = chainLengths(graph, order);

  const waiting = new Map(order.map((n) => [n, graph.deps.get(n)!.length]));
  const ready = new MinHeap<string>((a, b) => priority.get(b)! - priority.get(a)! || (a < b ? -1 : 1));
  for (const n of order) if (waiting.get(n) === 0) ready.push(n);
  const idle = new MinHeap<number>();
  for (let w = 0; w < workers; w++) idle.push(w);
  const running = new MinHeap<{ end: number; name: string; worker: number }>(
    (a, b) => a.end - b.end || (a.name < b.name ? -1 : 1)
  );
  let time = 0;
  const timeline: Slot[] = [];

  while (ready.size > 0 || running.size > 0) {
    while (ready.size > 0 && idle.size > 0) {
      const name = ready.pop()!;
      const worker = idle.pop()!;
      const end = time + graph.duration.get(name)!;
      timeline.push([name, worker, time, end]);
      running.push({ end, name, worker });
    }
    time = running.peek()!.end;
    while (running.size > 0 && running.peek()!.end === time) {
      const { name, worker } = running.pop()!;
      idle.push(worker);
      for (const next of graph.dependents.get(name)!) {
        waiting.set(next, waiting.get(next)! - 1);
        if (waiting.get(next) === 0) ready.push(next);
      }
    }
  }

  return { order, makespan: time, timeline };
}

/** Own duration plus the longest chain of tasks waiting on this one. */
function chainLengths(graph: Graph, order: string[]): Map<string, number> {
  const length = new Map<string, number>();
  for (const name of [...order].reverse()) {
    const after = graph.dependents.get(name)!.map((n) => length.get(n)!);
    length.set(name, graph.duration.get(name)! + Math.max(0, ...after));
  }
  return length;
}
`,
      },
    ],
  },
  testCases: [
    { id: 'pipe', name: 'Long chain beats long jobs', inputDisplay: `${SHOW}, 2 workers`, args: [PIPE, 2], expected: { order: ['docs', 'lint', 'parse', 'build', 'test'], makespan: 8, timeline: [['parse', 0, 0, 2], ['docs', 1, 0, 4], ['build', 0, 2, 5], ['lint', 1, 4, 8], ['test', 0, 5, 8]] } },
    { id: 'single', name: 'One worker', inputDisplay: '[["a",2,[]],["b",3,["a"]]], 1 worker', args: [[['a', 2, []], ['b', 3, ['a']]], 1], expected: { order: ['a', 'b'], makespan: 5, timeline: [['a', 0, 0, 2], ['b', 0, 2, 5]] } },
    { id: 'diamond', name: 'Join waits for the slower branch', inputDisplay: 'a then b(5) and c(1), then d', args: [[['a', 1, []], ['b', 5, ['a']], ['c', 1, ['a']], ['d', 1, ['b', 'c']]], 2], expected: { order: ['a', 'b', 'c', 'd'], makespan: 7, timeline: [['a', 0, 0, 1], ['b', 0, 1, 6], ['c', 1, 1, 2], ['d', 0, 6, 7]] } },
    { id: 'cycle', name: 'Cycle of three', inputDisplay: 'a needs c, b needs a, c needs b', args: [[['a', 1, ['c']], ['b', 1, ['a']], ['c', 1, ['b']]], 2], expected: null },
    { id: 'spare', name: 'More workers than tasks', inputDisplay: '[["y",2,[]],["x",2,[]]], 4 workers', args: [[['y', 2, []], ['x', 2, []]], 4], expected: { order: ['x', 'y'], makespan: 2, timeline: [['x', 0, 0, 2], ['y', 1, 0, 2]] } },
    { id: 'empty', name: 'No tasks', inputDisplay: '[], 2 workers', args: [[], 2], expected: { order: [], makespan: 0, timeline: [] } },
  ],
  complexity: { bruteForce: 'Exponential: try every assignment', optimal: 'O((V + E) log V) time, O(V + E) space' },
  trace,
};

export default spec;
