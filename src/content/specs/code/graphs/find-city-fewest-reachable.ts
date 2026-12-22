import type { CodingSpec } from '@/content/specs/types';
import type { AlgoTrace, Frame, Tone } from '@/visuals/algo/types';

interface Input {
  n: number;
  edges: [number, number, number][];
  distanceThreshold: number;
}

const PRESETS: { label: string; input: Input; at: [number, number][] }[] = [
  {
    label: 'Five towns',
    input: { n: 5, edges: [[0, 1, 2], [1, 2, 3], [2, 3, 2], [3, 4, 6], [0, 2, 9], [1, 3, 8]], distanceThreshold: 5 },
    at: [[0, 0.55], [0.25, 0], [0.5, 1], [0.75, 0], [1, 0.55]],
  },
  {
    label: 'A tie at the ends',
    input: { n: 4, edges: [[0, 1, 1], [1, 2, 1], [2, 3, 1]], distanceThreshold: 1 },
    at: [[0, 0.5], [0.33, 0.5], [0.67, 0.5], [1, 0.5]],
  },
  { label: 'One town has no road', input: { n: 3, edges: [[0, 1, 4]], distanceThreshold: 10 }, at: [[0, 0.3], [0.5, 0.3], [1, 0.8]] },
];

const trace: AlgoTrace<Input> = {
  presets: PRESETS.map(({ label, input }) => ({ label, input })),
  validate: ({ n, edges, distanceThreshold }) => {
    if (!Number.isInteger(n) || n < 2 || n > 6) return 'Use 2 to 6 towns.';
    const town = (v: number) => Number.isInteger(v) && v >= 0 && v < n;
    if (!Array.isArray(edges) || edges.length > 10) return 'Use at most 10 roads.';
    if (!edges.every((e) => Array.isArray(e) && town(e[0]) && town(e[1]) && e[0] !== e[1] && Number.isInteger(e[2]) && e[2] >= 1 && e[2] <= 99))
      return 'Each road is [a, b, length] between two different towns, length 1 to 99.';
    return Number.isInteger(distanceThreshold) && distanceThreshold >= 0 ? null : 'The limit must be a whole number, 0 or more.';
  },
  frames: ({ n, edges, distanceThreshold }) => {
    const frames: Frame[] = [];
    const layout = PRESETS.find((p) => JSON.stringify(p.input) === JSON.stringify({ n, edges, distanceThreshold }))?.at;
    const dist = Array.from({ length: n }, () => Array<number>(n).fill(Infinity));
    for (let i = 0; i < n; i++) dist[i][i] = 0;
    for (const [a, b, w] of edges) {
      dist[a][b] = Math.min(dist[a][b], w);
      dist[b][a] = dist[a][b];
    }
    const labels = Array.from({ length: n }, (_, i) => String(i));
    const badges: Record<number, string> = {};

    const show = (title: string, note: string, code: Frame['code'], nodeTones: Record<number, Tone>, cellTones: Record<string, Tone>, extra: Partial<Frame> = {}) => {
      frames.push({
        title,
        note,
        code,
        panels: [
          {
            kind: 'graph',
            label: 'Two-way roads',
            nodes: Array.from({ length: n }, (_, i) => ({ id: String(i), tone: nodeTones[i], badge: badges[i], ...(layout ? { x: layout[i][0], y: layout[i][1] } : {}) })),
            edges: edges.map(([a, b, w]) => ({ from: String(a), to: String(b), label: String(w) })),
          },
          { kind: 'grid', label: 'Shortest distance found so far', cells: dist.map((r) => r.map((v) => (Number.isFinite(v) ? v : '∞'))), tones: cellTones, rowLabels: labels, colLabels: labels },
        ],
        ...extra,
      });
    };

    show('Begin with single roads only', 'A town is 0 from itself. Pairs with no direct road are unknown.', { ts: 'dist[a][b] = Math.min(dist[a][b], weight);', py: 'dist[a][b] = min(dist[a][b], weight)' }, {}, {});

    for (let mid = 0; mid < n; mid++) {
      const changed: string[] = [];
      const cells: Record<string, Tone> = {};
      for (let i = 0; i < n; i++) {
        for (let j = 0; j < n; j++) {
          if (dist[i][mid] + dist[mid][j] < dist[i][j]) {
            dist[i][j] = dist[i][mid] + dist[mid][j];
            cells[`${i},${j}`] = 'done';
            if (i < j) changed.push(`${i}–${j} = ${dist[i][j]}`);
          }
        }
      }
      for (let i = 0; i < n; i++) {
        if (!cells[`${mid},${i}`]) cells[`${mid},${i}`] = 'compare';
        if (!cells[`${i},${mid}`]) cells[`${i},${mid}`] = 'compare';
      }
      show(
        `Allow passing through town ${mid}`,
        changed.length ? `Going via ${mid} improves: ${changed.join(', ')}.` : `No pair gets shorter by going via ${mid}.`,
        changed.length ? { ts: 'dist[i][j] = dist[i][mid] + dist[mid][j];', py: 'dist[i][j] = dist[i][mid] + dist[mid][j]' } : { ts: 'for (let mid = 0; mid < n; mid++) {', py: 'for mid in range(n):' },
        { [mid]: 'active' },
        cells
      );
    }

    let bestCity = 0;
    let fewest = n;
    for (let city = 0; city < n; city++) {
      const near = labels.map(Number).filter((o) => o !== city && dist[city][o] <= distanceThreshold);
      const wins = near.length <= fewest;
      const previous = bestCity;
      if (wins) {
        bestCity = city;
        fewest = near.length;
      }
      badges[city] = `reaches ${near.length}`;
      show(
        `Town ${city} reaches ${near.length} within ${distanceThreshold}`,
        wins
          ? city > 0 && near.length === dist[previous].filter((d, o) => o !== previous && d <= distanceThreshold).length
            ? `A tie with town ${previous}. The higher number wins, so ${city} takes over.`
            : `Fewest so far, so town ${city} is the current pick.`
          : `More than ${fewest}, so town ${bestCity} stays the pick.`,
        wins ? { ts: 'bestCity = city;', py: 'best_city, fewest = city, reach' } : { ts: 'if (reach <= fewest) {', py: 'if reach <= fewest:' },
        { [bestCity]: 'done', ...(city !== bestCity ? { [city]: 'bad' as const } : {}) },
        Object.fromEntries(near.map((o) => [`${city},${o}`, 'active' as const]))
      );
    }

    show(`Town ${bestCity} is the most cut off`, `It reaches ${fewest} other town${fewest === 1 ? '' : 's'} within the limit.`, { ts: 'return bestCity;', py: 'return best_city' }, { [bestCity]: 'done' }, {}, { result: bestCity });
    return frames;
  },
};

const spec: CodingSpec = {
  id: 'code/graphs/find-city-fewest-reachable',
  title: 'Find the City With Fewest Reachable Neighbors',
  entryFnName: 'findTheCity',
  defaultLang: 'python',
  starterFiles: {
    python: [
      {
        path: 'solution.py',
        content: `def find_the_city(n: int, edges: list[list[int]], distance_threshold: int) -> int:
    """City reaching the fewest others within the limit; ties go to the larger number."""
    dist = [[math.inf] * n for _ in range(n)]
    for i in range(n):
        dist[i][i] = 0
    for a, b, weight in edges:
        dist[a][b] = min(dist[a][b], weight)
        dist[b][a] = dist[a][b]

    for mid in range(n):
        for i in range(n):
            for j in range(n):
                if dist[i][mid] + dist[mid][j] < dist[i][j]:
                    dist[i][j] = dist[i][mid] + dist[mid][j]

    best_city, fewest = 0, n
    for city in range(n):
        reach = sum(1 for other in range(n) if other != city and dist[city][other] <= distance_threshold)
        if reach <= fewest:
            best_city, fewest = city, reach

    return best_city
`,
      },
    ],
    typescript: [
      {
        path: 'solution.ts',
        content: `export function findTheCity(n: number, edges: number[][], distanceThreshold: number): number {
  const dist = Array.from({ length: n }, () => new Array<number>(n).fill(Infinity));
  for (let i = 0; i < n; i++) dist[i][i] = 0;
  for (const [a, b, weight] of edges) {
    dist[a][b] = Math.min(dist[a][b], weight);
    dist[b][a] = dist[a][b];
  }

  for (let mid = 0; mid < n; mid++) {
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        if (dist[i][mid] + dist[mid][j] < dist[i][j]) {
          dist[i][j] = dist[i][mid] + dist[mid][j];
        }
      }
    }
  }

  let bestCity = 0;
  let fewest = n;
  for (let city = 0; city < n; city++) {
    const reach = dist[city].filter((d, other) => other !== city && d <= distanceThreshold).length;
    if (reach <= fewest) {
      bestCity = city;
      fewest = reach;
    }
  }

  return bestCity;
}
`,
      },
    ],
  },
  testCases: [
    { id: 'five', name: 'Five towns', inputDisplay: 'n=5, limit 5', args: [5, [[0, 1, 2], [1, 2, 3], [2, 3, 2], [3, 4, 6], [0, 2, 9], [1, 3, 8]], 5], expected: 4 },
    { id: 'tie', name: 'Tie goes to the larger number', inputDisplay: 'n=4, limit 1', args: [4, [[0, 1, 1], [1, 2, 1], [2, 3, 1]], 1], expected: 3 },
    { id: 'alone', name: 'Town with no road', inputDisplay: 'n=3, limit 10', args: [3, [[0, 1, 4]], 10], expected: 2 },
    { id: 'none', name: 'Limit too small for any road', inputDisplay: 'n=3, limit 0', args: [3, [[0, 1, 1], [1, 2, 1]], 0], expected: 2 },
    { id: 'parallel', name: 'Two roads between a pair', inputDisplay: 'n=3, limit 2', args: [3, [[0, 1, 2], [0, 1, 9], [1, 2, 5]], 2], expected: 2 },
    { id: 'detour', name: 'Detour beats the direct road', inputDisplay: 'n=4, limit 4', args: [4, [[0, 1, 9], [0, 2, 2], [2, 1, 2], [1, 3, 4]], 4], expected: 3 },
  ],
  complexity: { bruteForce: 'Exponential time: every path between every pair', optimal: 'O(n³) time, O(n²) space' },
  trace,
};

export default spec;
