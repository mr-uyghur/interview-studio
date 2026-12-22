'use client';

import { Ball, Block, C3, Glide, Label3, Rod, type Vec3 } from '../kit3d';
import { compact, num, on, rand, str, type SceneDef } from './define';

/** B-tree: how few pages a lookup touches, even over billions of rows. */
export const btree: SceneDef = {
  controls: [
    { id: 'rows', label: 'Rows in the table', type: 'range', min: 3, max: 10, step: 0.5, value: 7, format: (v) => compact(10 ** v) },
    { id: 'fanout', label: 'Keys per page', type: 'range', min: 50, max: 500, step: 50, value: 200 },
    { id: 'mode', label: 'Find one row by', type: 'choice', value: 'index', options: [{ value: 'index', label: 'Index lookup' }, { value: 'scan', label: 'Full scan' }] },
  ],
  camera: [0, 5.2, 10],
  target: [0, 1.7, 0],
  body: (v) => {
    const levels = Math.max(1, Math.ceil(Math.log(10 ** num(v, 'rows')) / Math.log(num(v, 'fanout'))));
    const scan = str(v, 'mode') === 'scan';
    const shown = Math.min(levels, 5);
    const y = (l: number) => 3.7 - l * (3.4 / Math.max(1, shown));
    const out = [];
    const width = [1, 3, 5, 7, 9];
    for (let l = 0; l <= shown; l++) {
      const n = l === shown ? 13 : width[l];
      const hit = Math.floor(n * 0.62);
      for (let i = 0; i < n; i++) {
        const x = (i - (n - 1) / 2) * (l === shown ? 0.72 : 8 / Math.max(4, n));
        const isHit = i === hit;
        const lit = scan ? l === shown : isHit;
        out.push(
          <Glide key={`${l}-${i}`} at={[x, y(l), 0]}>
            <Block size={l === shown ? [0.55, 0.36, 0.8] : [0.95, 0.26, 0.7]} color={lit ? (scan ? C3.bad : l === shown ? C3.done : C3.active) : C3.soft} glow={lit ? 0.45 : 0} />
          </Glide>
        );
        if (l > 0) {
          const pn = width[l - 1];
          const pi = Math.min(pn - 1, Math.floor((i / n) * pn));
          const px = (pi - (pn - 1) / 2) * (8 / Math.max(4, pn));
          const path = !scan && isHit && pi === Math.floor(pn * 0.62);
          out.push(<Rod key={`r${l}-${i}`} from={[px, y(l - 1) - 0.13, 0]} to={[x, y(l) + 0.16, 0]} r={path ? 0.035 : 0.012} color={path ? C3.active : C3.soft} glow={path ? 0.5 : 0} />);
        }
      }
    }
    return (
      <>
        {out}
        <Label3 at={[-2.1, y(0), 0]}>Root page (in memory)</Label3>
        <Label3 at={[0, y(shown) - 0.55, 0.4]} sub="sorted by key, linked for range scans">Leaf pages → rows</Label3>
      </>
    );
  },
  readouts: (v) => {
    const rows = 10 ** num(v, 'rows');
    const levels = Math.max(1, Math.ceil(Math.log(rows) / Math.log(num(v, 'fanout'))));
    const pages = str(v, 'mode') === 'scan' ? rows / 100 : levels + 1;
    return [
      { label: 'Tree levels', value: String(levels) },
      { label: 'Pages read', value: compact(pages), tone: pages > 1000 ? 'bad' : 'ok' },
      { label: 'At 0.1 ms per page', value: pages * 0.1 < 1000 ? `${compact(pages * 0.1)} ms` : `${compact((pages * 0.1) / 1000)} s`, tone: pages > 1000 ? 'bad' : 'ok' },
    ];
  },
  say: (v) =>
    str(v, 'mode') === 'scan'
      ? 'Without an index the database reads every page to find one row. The cost grows with the table.'
      : 'Each page rules out all but one of its children, so a table 1,000 times larger adds only a level or two.',
};

/** LSM tree: fast sequential writes, paid for by compaction and extra read work. */
export const lsm: SceneDef = {
  controls: [
    { id: 'bloom', label: 'Bloom filters', type: 'toggle', value: true },
    { id: 'compact', label: 'Compaction', type: 'toggle', value: true },
  ],
  clock: { ms: 520, max: 60, autoplay: true },
  camera: [0, 5.6, 9.6],
  target: [0, 1.5, 0],
  body: (v, t) => {
    const cap = 4;
    const flushed = Math.floor(t / cap);
    const mem = t % cap;
    const merging = on(v, 'compact');
    const l0 = merging ? flushed % 4 : Math.min(flushed, 12);
    const l1 = merging ? Math.floor(flushed / 4) : 0;
    return (
      <>
        <Block at={[0, 3.2, 0]} size={[4.4, 0.08, 1.5]} color={C3.compare} opacity={0.25} />
        <Label3 at={[-3.6, 3.4, 0]} sub="sorted, in RAM">Memtable</Label3>
        {Array.from({ length: mem }, (_, i) => (
          <Glide key={`m${flushed}-${i}`} at={[(i - 1.5) * 1, 3.5, 0]} from={[(i - 1.5) * 1, 5.2, 0]}>
            <Block size={[0.8, 0.5, 0.9]} color={C3.compare} glow={0.35} />
          </Glide>
        ))}
        <Label3 at={[-3.6, 1.7, 0]} sub="new files, may overlap">Level 0</Label3>
        {Array.from({ length: l0 }, (_, i) => {
          const id = merging ? flushed - l0 + i : i;
          return (
            <Glide key={`a${id}`} at={[(i - (Math.max(l0, 4) - 1) / 2) * (l0 > 5 ? 0.62 : 1.15), 1.7, 0]} from={[0, 3.2, 0]}>
              <Block size={[l0 > 5 ? 0.5 : 0.95, 0.4, 1.1]} color={C3.active} glow={0.25} />
            </Glide>
          );
        })}
        <Label3 at={[-3.6, 0.35, 0]} sub="merged, no duplicates">Level 1</Label3>
        {Array.from({ length: l1 }, (_, i) => (
          <Glide key={`b${i}`} at={[(i - 1.5) * 1.6, 0.35, 0]} from={[0, 1.7, 0]}>
            <Block size={[1.45, 0.5, 1.3]} color={C3.done} glow={0.2} />
          </Glide>
        ))}
      </>
    );
  },
  readouts: (v, t) => {
    const flushed = Math.floor(t / 4);
    const files = on(v, 'compact') ? (flushed % 4) + Math.floor(flushed / 4) : flushed;
    const reads = on(v, 'bloom') ? Math.min(1, files) : (on(v, 'compact') ? flushed % 4 + (flushed >= 4 ? 1 : 0) : files);
    return [
      { label: 'Writes accepted', value: String(t) },
      { label: 'Files on disk', value: String(files), tone: files > 6 ? 'bad' : 'ok' },
      { label: 'Files a read may open', value: on(v, 'bloom') ? `~${reads}` : String(reads), tone: reads > 5 ? 'bad' : reads > 2 ? 'warn' : 'ok' },
    ];
  },
  say: (v) =>
    !on(v, 'compact')
      ? 'With no compaction, files pile up. Every read may have to check all of them, and old versions never go away.'
      : on(v, 'bloom')
        ? 'Writes only append: memory first, then a sorted file. Compaction merges files, and Bloom filters skip files that cannot hold the key.'
        : 'Compaction keeps the file count down, but without Bloom filters a read still opens every file that could hold the key.',
};

const EVICT = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j', 'k', 'l', 'm', 'n', 'o', 'p', 'q', 'r', 's', 't'];

function simulateCache(policy: string, capacity: number, skew: number, steps: number) {
  const weights = EVICT.map((_, i) => 1 / (i + 1) ** skew);
  const total = weights.reduce((a, b) => a + b, 0);
  let cache: Array<{ key: string; used: number; hits: number; added: number }> = [];
  let hits = 0;
  let last = { key: '', hit: false };
  for (let t = 1; t <= steps; t++) {
    let r = rand(t * 3.7) * total;
    let k = 0;
    while (k < EVICT.length - 1 && (r -= weights[k]) > 0) k++;
    const key = EVICT[k];
    const e = cache.find((c) => c.key === key);
    if (e) {
      hits++;
      e.used = t;
      e.hits++;
    } else {
      if (cache.length >= capacity) {
        const field = policy === 'lru' ? 'used' : policy === 'lfu' ? 'hits' : 'added';
        const victim = cache.reduce((a, b) => (b[field] < a[field] ? b : a));
        cache = cache.filter((c) => c !== victim);
      }
      cache.push({ key, used: t, hits: 1, added: t });
    }
    last = { key, hit: !!e };
  }
  return { cache, hits, last };
}

/** Cache: capacity and skew decide the hit rate far more than the policy does. */
export const cache: SceneDef = {
  controls: [
    { id: 'policy', label: 'When full, evict', type: 'choice', value: 'lru', options: [{ value: 'lru', label: 'Least recent (LRU)' }, { value: 'lfu', label: 'Least used (LFU)' }, { value: 'fifo', label: 'Oldest (FIFO)' }] },
    { id: 'capacity', label: 'Slots (of 20 keys)', type: 'range', min: 2, max: 12, value: 6 },
    { id: 'skew', label: 'Popularity skew', type: 'range', min: 0, max: 2, step: 0.25, value: 1, format: (v) => (v === 0 ? 'uniform' : v < 1 ? 'mild' : v < 1.75 ? 'typical' : 'extreme') },
  ],
  clock: { ms: 420, max: 400, autoplay: true },
  camera: [0, 6, 8.4],
  target: [0, 0.6, 0.4],
  body: (v, t) => {
    const cap = num(v, 'capacity');
    const s = simulateCache(str(v, 'policy'), cap, num(v, 'skew'), t);
    const slot = (i: number): Vec3 => [((i % 6) - (Math.min(cap, 6) - 1) / 2) * 1.25, 0, Math.floor(i / 6) * 1.4 - (cap > 6 ? 0.6 : 0)];
    return (
      <>
        {Array.from({ length: cap }, (_, i) => (
          <Block key={i} at={[slot(i)[0], 0, slot(i)[2]]} size={[1.05, 0.08, 1.05]} color={C3.soft} />
        ))}
        {s.cache.map((c, i) => {
          const h = 0.3 + Math.min(2.4, c.hits * 0.12);
          const hot = c.key === s.last.key;
          const p = slot(i);
          return (
            <Glide key={c.key} at={p} from={[p[0], 3, p[2]]}>
              <Block at={[0, h / 2 + 0.05, 0]} size={[0.8, h, 0.8]} color={hot ? (s.last.hit ? C3.done : C3.compare) : C3.active} glow={hot ? 0.6 : 0.1} />
              <group />
            </Glide>
          );
        })}
        {s.cache.map((c, i) => (
          <Label3 key={`l${c.key}`} at={[slot(i)[0], 0.75 + Math.min(2.4, c.hits * 0.12), slot(i)[2]]} sub={`${c.hits}`}>
            {c.key}
          </Label3>
        ))}
        {t > 0 && <Label3 at={[0, 2.3, -1.2]} size={14} color={s.last.hit ? '#7FE0B4' : '#FFCB73'}>{`get ${s.last.key}: ${s.last.hit ? 'hit' : 'miss'}`}</Label3>}
      </>
    );
  },
  readouts: (v, t) => {
    const s = simulateCache(str(v, 'policy'), num(v, 'capacity'), num(v, 'skew'), t);
    const rate = t ? s.hits / t : 0;
    return [
      { label: 'Requests', value: String(t) },
      { label: 'Hit rate', value: `${Math.round(rate * 100)}%`, tone: rate > 0.7 ? 'ok' : rate > 0.4 ? 'warn' : 'bad' },
      { label: 'Sent to the database', value: String(t - s.hits) },
    ];
  },
  say: (v) =>
    num(v, 'skew') === 0
      ? 'When every key is equally popular, a cache only helps in proportion to its size. Real traffic is rarely like this.'
      : 'Popular keys stay and grow tall. A small cache catches most traffic because a few keys get most of the requests.',
};

/** Log-scaled latency towers. */
export const latency: SceneDef = {
  controls: [
    { id: 'scale', label: 'Heights', type: 'choice', value: 'log', options: [{ value: 'log', label: 'Log scale' }, { value: 'linear', label: 'True scale' }] },
  ],
  camera: [0, 4.2, 10.5],
  target: [0, 1.7, 0],
  body: (v) => {
    const items = LAT;
    const linear = str(v, 'scale') === 'linear';
    return (
      <>
        {items.map((it, i) => {
          const h = linear ? Math.max(0.02, (it.ns / 1e8) * 4) : (Math.log10(it.ns) / 8) * 4;
          const x = (i - (items.length - 1) / 2) * 1.5;
          return (
            <group key={it.name}>
              <Glide at={[x, h / 2, 0]} scale={[1, h, 1]}>
                <Block size={[0.85, 1, 0.85]} color={it.c} glow={0.2} />
              </Glide>
              <Label3 at={[x, h + 0.42, 0]} sub={it.text} size={11}>{it.name}</Label3>
            </group>
          );
        })}
      </>
    );
  },
  readouts: () => [
    { label: 'Memory → SSD', value: '~1,000×' },
    { label: 'Memory → another continent', value: '~1,000,000×', tone: 'warn' },
  ],
  say: (v) =>
    str(v, 'scale') === 'linear'
      ? 'At true scale everything local vanishes next to one trip across an ocean. Remove long round trips first.'
      : 'Each step up is roughly 10 times slower. Figures are orders of magnitude for reasoning, not benchmarks.',
};
const LAT = [
  { name: 'Memory', ns: 100, text: '~100 ns', c: C3.done },
  { name: 'SSD read', ns: 1e5, text: '~100 µs', c: C3.active },
  { name: 'Same data center', ns: 5e5, text: '~0.5 ms', c: C3.active },
  { name: 'Indexed DB query', ns: 5e6, text: '~1–5 ms', c: C3.compare },
  { name: 'Disk seek (HDD)', ns: 1e7, text: '~10 ms', c: C3.compare },
  { name: 'Across the world', ns: 1e8, text: '~100+ ms', c: C3.bad },
];

/** Bloom filter / count-min sketch / HyperLogLog intuition. */
export const sketch: SceneDef = {
  controls: [
    { id: 'kind', label: 'Structure', type: 'choice', value: 'bloom', options: [{ value: 'bloom', label: 'Bloom filter' }, { value: 'cms', label: 'Count-min sketch' }] },
    { id: 'items', label: 'Items added', type: 'range', min: 0, max: 60, value: 12 },
    { id: 'width', label: 'Slots per row', type: 'range', min: 8, max: 24, step: 4, value: 16 },
  ],
  camera: [0, 6.4, 8.6],
  target: [0, 0.5, 0],
  body: (v) => {
    const w = num(v, 'width');
    const n = num(v, 'items');
    const bloom = str(v, 'kind') === 'bloom';
    const rows = 3;
    const cells = new Map<string, number>();
    const slot = (key: number, row: number) => Math.floor(rand(key * 7.13 + row * 91.7) * w);
    for (let i = 0; i < n; i++) {
      const key = bloom ? i : Math.floor(i ** 0.62);
      for (let r = 0; r < rows; r++) {
        const id = `${bloom ? 0 : r},${slot(key, r)}`;
        cells.set(id, (cells.get(id) ?? 0) + 1);
      }
    }
    const probe = new Set(Array.from({ length: rows }, (_, r) => `${bloom ? 0 : r},${slot(bloom ? 999 : 1, r)}`));
    return (
      <>
        {Array.from({ length: bloom ? 1 : rows }, (_, r) =>
          Array.from({ length: w }, (_, c) => {
            const id = `${r},${c}`;
            const count = cells.get(id) ?? 0;
            const h = bloom ? (count ? 0.8 : 0.12) : 0.12 + Math.min(2.6, count * 0.22);
            const hot = probe.has(id);
            const x = (c - (w - 1) / 2) * (8.6 / w);
            const z = bloom ? 0 : (r - 1) * 1.5;
            return (
              <Glide key={id} at={[x, h / 2, z]} scale={[1, h, 1]}>
                <Block size={[(8.6 / w) * 0.8, 1, 0.9]} color={hot ? C3.compare : count ? C3.active : C3.soft} glow={hot ? 0.5 : count ? 0.2 : 0} />
              </Glide>
            );
          })
        )}
        <Label3 at={[0, bloom ? 1.7 : 3.2, bloom ? -0.6 : -1.5]} color="#FFCB73">
          {bloom ? 'Is “zebra” in the set?' : 'How often did “cat” appear?'}
        </Label3>
      </>
    );
  },
  readouts: (v) => {
    const w = num(v, 'width');
    const n = num(v, 'items');
    if (str(v, 'kind') === 'bloom') {
      const fp = (1 - Math.exp((-3 * n) / w)) ** 3;
      return [
        { label: 'Memory', value: `${w} bits` },
        { label: 'Chance of a false “yes”', value: `${Math.round(fp * 100)}%`, tone: fp > 0.3 ? 'bad' : fp > 0.05 ? 'warn' : 'ok' },
        { label: 'False “no”', value: 'never', tone: 'ok' },
      ];
    }
    return [
      { label: 'Memory', value: `${w * 3} counters, fixed` },
      { label: 'Typical overcount', value: `≤ ${Math.ceil((2.72 * n) / w)}`, tone: n / w > 2 ? 'warn' : 'ok' },
      { label: 'Undercount', value: 'never', tone: 'ok' },
    ];
  },
  say: (v) =>
    str(v, 'kind') === 'bloom'
      ? 'Three hashes pick three bits. Any 0 means “definitely not here”. All 1s means “maybe”, and the more bits you fill, the weaker that maybe gets.'
      : 'Each row counts the item in one slot. Collisions only ever add, so the smallest of the three counters is the best estimate.',
};

/** Vector search: brute force compares everything, a layered graph hops to the right area. */
export const vectors: SceneDef = {
  controls: [
    { id: 'mode', label: 'Search', type: 'choice', value: 'hnsw', options: [{ value: 'hnsw', label: 'Layered graph (HNSW)' }, { value: 'brute', label: 'Compare everything' }] },
    { id: 'step', label: 'Hop', type: 'range', min: 0, max: 7, value: 7 },
    { id: 'scale', label: 'Vectors stored', type: 'range', min: 4, max: 9, value: 7, format: (v) => compact(10 ** v) },
  ],
  camera: [5.4, 5.4, 8.2],
  target: [0, 1.6, 0],
  body: (v) => {
    const pts = VPOINTS;
    const brute = str(v, 'mode') === 'brute';
    const upto = num(v, 'step');
    const layerY = [0, 1.7, 3.4];
    const Q: Vec3 = [2.1, 0, -1.1];
    const route = VROUTE.slice(0, upto + 1);
    const nearest = VNEAR;
    return (
      <>
        {layerY.map((y, l) => (brute && l > 0 ? null : <Block key={l} at={[0, y - 0.12, 0]} size={[7, 0.03, 5]} color={C3.soft} opacity={0.35} />))}
        {pts.map((p, i) =>
          layerY.map((y, l) => {
            if (l > p.level || (brute && l > 0)) return null;
            const done = route.length === VROUTE.length || brute;
            const near = l === 0 && nearest.has(i) && done;
            const onRoute = !brute && route.some((r) => r[0] === i && r[1] === l);
            return <Ball key={`${i}-${l}`} at={[p.x, y, p.z]} r={l === 0 ? 0.1 : 0.14} color={near ? C3.done : onRoute || brute ? C3.active : C3.base} glow={near || onRoute ? 0.7 : 0.08} />;
          })
        )}
        {!brute && route.slice(1).map((r, i) => {
          const a = route[i];
          return <Rod key={i} from={[pts[a[0]].x, layerY[a[1]], pts[a[0]].z]} to={[pts[r[0]].x, layerY[r[1]], pts[r[0]].z]} r={0.035} color={C3.active} glow={0.6} />;
        })}
        {brute && pts.map((p, i) => <Rod key={i} from={Q} to={[p.x, 0, p.z]} r={0.007} color={C3.bad} glow={0.3} />)}
        <Ball at={Q} r={0.17} color={C3.compare} glow={0.9} />
        <Label3 at={[Q[0], 0.42, Q[2]]} color="#FFCB73">query</Label3>
        {!brute && <Label3 at={[-3.4, 3.6, 2.4]} sub="few points, long hops">Top layer</Label3>}
        <Label3 at={[-3.4, 0.25, 2.4]} sub="every point, short hops">Bottom layer</Label3>
      </>
    );
  },
  readouts: (v) => {
    const n = 10 ** num(v, 'scale');
    const brute = str(v, 'mode') === 'brute';
    const cmp = brute ? n : Math.round(Math.log2(n) * 40);
    return [
      { label: 'Distance checks', value: compact(cmp), tone: cmp > 1e5 ? 'bad' : 'ok' },
      { label: 'Finds the true nearest', value: brute ? 'always' : 'usually (~95–99%)', tone: brute ? 'ok' : 'warn' },
    ];
  },
  say: (v) =>
    str(v, 'mode') === 'brute'
      ? 'Exact, and fine for thousands of vectors. At millions, comparing with every one on every query is too slow.'
      : 'Enter at the top, hop to whichever neighbour is closer, drop a layer, repeat. You trade a little accuracy for thousands of times less work.',
};
const VPOINTS = Array.from({ length: 64 }, (_, i) => ({
  x: (rand(i + 1) - 0.5) * 6.6,
  z: (rand(i + 101) - 0.5) * 4.6,
  level: i % 16 === 0 ? 2 : i % 5 === 0 ? 1 : 0,
}));
const VD = (i: number) => Math.hypot(VPOINTS[i].x - 2.1, VPOINTS[i].z + 1.1);
const VNEAR = new Set(VPOINTS.map((_, i) => i).sort((a, b) => VD(a) - VD(b)).slice(0, 4));
/** Greedy descent over 8 nearest neighbours per layer: [point, layer] hops. */
const VROUTE: Array<[number, number]> = (() => {
  let cur = VPOINTS.map((_, i) => i).filter((i) => VPOINTS[i].level === 2).sort((a, b) => VD(b) - VD(a))[0];
  const out: Array<[number, number]> = [[cur, 2]];
  for (const layer of [2, 1, 0]) {
    if (layer < 2) out.push([cur, layer]);
    for (let guard = 0; guard < 6; guard++) {
      const near = VPOINTS.map((_, i) => i)
        .filter((i) => i !== cur && VPOINTS[i].level >= layer)
        .sort((a, b) => Math.hypot(VPOINTS[a].x - VPOINTS[cur].x, VPOINTS[a].z - VPOINTS[cur].z) - Math.hypot(VPOINTS[b].x - VPOINTS[cur].x, VPOINTS[b].z - VPOINTS[cur].z))
        .slice(0, 6);
      const best = near.sort((a, b) => VD(a) - VD(b))[0];
      if (best === undefined || VD(best) >= VD(cur)) break;
      cur = best;
      out.push([cur, layer]);
    }
  }
  return out;
})();
