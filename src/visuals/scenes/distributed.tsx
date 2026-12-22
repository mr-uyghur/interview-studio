'use client';

import { Ball, Block, C3, Cyl, Glide, Label3, Rod, type Vec3 } from '../kit3d';
import { compact, num, on, rand, str, type SceneDef } from './define';

const PAL = ['#3B9CF0', '#D98A0B', '#9B7BEA', '#2BA8A0', '#E5486B', '#8FA3C4', '#C9A227', '#5FB0E8'];

/** Partitioned log (Kafka-like): ordering per partition, consumers capped by partitions. */
export const log: SceneDef = {
  controls: [
    { id: 'partitions', label: 'Partitions', type: 'range', min: 1, max: 6, value: 4 },
    { id: 'consumers', label: 'Consumers in the group', type: 'range', min: 1, max: 8, value: 2 },
    { id: 'hot', label: 'One very busy key', type: 'toggle', value: false },
  ],
  clock: { ms: 480, max: 90, autoplay: true },
  camera: [0, 6.8, 9.4],
  target: [0, 0.3, 0.2],
  body: (v, t) => {
    const P = num(v, 'partitions');
    const C = num(v, 'consumers');
    const { made, read } = logModel(P, C, on(v, 'hot'), t);
    const z = (p: number) => (p - (P - 1) / 2) * 1.05;
    return (
      <>
        {Array.from({ length: P }, (_, p) => {
          const show = 13;
          const start = Math.max(0, made[p] - show);
          const owner = p % C;
          return (
            <group key={p}>
              <Block at={[0, 0.02, z(p)]} size={[8.4, 0.05, 0.72]} color={C3.soft} />
              {Array.from({ length: made[p] - start }, (_, k) => {
                const off = start + k;
                const consumed = off < read[p];
                return (
                  <Glide key={`${p}-${off}`} at={[-3.9 + (made[p] - 1 - off) * 0.6, 0.26, z(p)]} from={[-5.2, 0.9, z(p)]}>
                    <Block size={[0.48, 0.4, 0.5]} color={consumed ? C3.base : PAL[owner % 8]} glow={consumed ? 0 : 0.4} opacity={consumed ? 0.45 : 1} />
                  </Glide>
                );
              })}
              <Label3 at={[-4.8, 0.3, z(p)]} size={11} sub={`next offset ${made[p]}`}>{`P${p}`}</Label3>
              <Rod from={[4.3, 0.1, z(p)]} to={[5.3, 0.35, (owner - (C - 1) / 2) * 0.85]} r={0.02} color={PAL[owner % 8]} glow={0.3} />
            </group>
          );
        })}
        {Array.from({ length: C }, (_, c) => (
          <group key={c}>
            <Glide at={[5.6, 0.35, (c - (C - 1) / 2) * 0.85]}>
              <Cyl r={0.26} h={0.6} color={c < P ? PAL[c % 8] : C3.soft} glow={c < P ? 0.3 : 0} />
            </Glide>
            <Label3 at={[5.6, 0.95, (c - (C - 1) / 2) * 0.85]} size={10} dim={c >= P}>{c < P ? `C${c}` : 'idle'}</Label3>
          </group>
        ))}
      </>
    );
  },
  readouts: (v, t) => {
    const P = num(v, 'partitions');
    const C = num(v, 'consumers');
    const { made, read } = logModel(P, C, on(v, 'hot'), t);
    const lag = made.map((m, i) => m - read[i]);
    const worst = Math.max(...lag);
    return [
      { label: 'Unread messages', value: String(lag.reduce((a, b) => a + b, 0)) },
      { label: 'Worst partition', value: String(worst), tone: worst > 12 ? 'bad' : worst > 5 ? 'warn' : 'ok' },
      { label: 'Idle consumers', value: String(Math.max(0, C - P)), tone: C > P ? 'warn' : 'ok' },
    ];
  },
  say: (v) => {
    const P = num(v, 'partitions');
    const C = num(v, 'consumers');
    if (on(v, 'hot')) return 'All messages for one key must go to one partition to stay in order, so a hot key swamps it. More consumers do not help.';
    if (C > P) return 'A partition has only one reader per group, so consumers beyond the partition count sit idle.';
    return 'Each message is appended to one partition and keeps its order there. Reading only moves an offset; the message stays for other groups.';
  },
};
function logModel(P: number, C: number, hot: boolean, t: number) {
  const made = Array(P).fill(0) as number[];
  const read = Array(P).fill(0) as number[];
  for (let i = 1; i <= t; i++) {
    for (let k = 0; k < 2; k++) {
      const r = rand(i * 5.3 + k * 17);
      made[hot && r < 0.75 ? 0 : Math.floor(rand(i * 9.1 + k * 31) * P)]++;
    }
    for (let c = 0; c < Math.min(C, P); c++) {
      let worst = -1;
      for (let p = c; p < P; p += C) if (worst < 0 || made[p] - read[p] > made[worst] - read[worst]) worst = p;
      if (worst >= 0 && read[worst] < made[worst]) read[worst]++;
    }
  }
  return { made, read };
}

/** Quorums: W + R > N makes the read set and the write set share a replica. */
export const quorum: SceneDef = {
  controls: [
    { id: 'n', label: 'Replicas (N)', type: 'range', min: 3, max: 7, step: 2, value: 3 },
    { id: 'w', label: 'Write waits for (W)', type: 'range', min: 1, max: 7, value: 2 },
    { id: 'r', label: 'Read asks (R)', type: 'range', min: 1, max: 7, value: 2 },
    { id: 'down', label: 'Replicas down', type: 'range', min: 0, max: 3, value: 0 },
  ],
  camera: [0, 5.6, 8],
  target: [0, 0.8, 0],
  body: (v) => {
    const N = num(v, 'n');
    const W = Math.min(N, num(v, 'w'));
    const R = Math.min(N, num(v, 'r'));
    const D = Math.min(N, num(v, 'down'));
    const pos = (i: number): Vec3 => [(i - (N - 1) / 2) * 1.5, 0, 0];
    const alive = N - D;
    return (
      <>
        {Array.from({ length: N }, (_, i) => {
          const dead = i >= alive;
          const wrote = !dead && i < W && W <= alive;
          const reads = !dead && i >= alive - R && R <= alive;
          const both = wrote && reads;
          const p = pos(i);
          return (
            <group key={i}>
              <Glide at={p} rotation={dead ? 0.6 : 0}>
                <Cyl at={[0, 0.6, 0]} r={0.45} h={1.2} color={dead ? C3.bad : both ? C3.done : wrote ? C3.active : reads ? C3.compare : C3.base} glow={both ? 0.6 : wrote || reads ? 0.3 : 0} />
              </Glide>
              <Label3 at={[p[0], 1.6, 0]} sub={dead ? 'down' : wrote ? 'v2' : 'v1 (old)'}>{`R${i + 1}`}</Label3>
              {wrote && <Rod from={[-1.6, 2.9, -1.6]} to={[p[0], 1.25, 0]} r={0.025} color={C3.active} glow={0.5} />}
              {reads && <Rod from={[1.6, 2.9, 1.6]} to={[p[0], 1.25, 0]} r={0.025} color={C3.compare} glow={0.5} />}
            </group>
          );
        })}
        <Ball at={[-1.6, 3, -1.6]} r={0.2} color={C3.active} glow={0.6} />
        <Label3 at={[-1.6, 3.2, -1.2]}>Writer: v2</Label3>
        <Ball at={[1.6, 3, 1.6]} r={0.2} color={C3.compare} glow={0.6} />
        <Label3 at={[1.6, 3.4, 1.6]}>Reader</Label3>
      </>
    );
  },
  readouts: (v) => {
    const N = num(v, 'n');
    const W = Math.min(N, num(v, 'w'));
    const R = Math.min(N, num(v, 'r'));
    const alive = N - num(v, 'down');
    return [
      { label: 'W + R vs N', value: `${W + R} ${W + R > N ? '>' : '≤'} ${N}`, tone: W + R > N ? 'ok' : 'warn' },
      { label: 'Writes', value: W <= alive ? 'accepted' : 'rejected', tone: W <= alive ? 'ok' : 'bad' },
      { label: 'Reads', value: R <= alive ? 'answered' : 'rejected', tone: R <= alive ? 'ok' : 'bad' },
    ];
  },
  say: (v) => {
    const N = num(v, 'n');
    const W = Math.min(N, num(v, 'w'));
    const R = Math.min(N, num(v, 'r'));
    const alive = N - num(v, 'down');
    if (W > alive || R > alive) return 'Too few replicas are left to meet the quorum, so the request fails. Stricter quorums tolerate fewer failures.';
    if (W + R > N) return 'The two groups must share at least one replica (green), so a read always sees the newest acknowledged write.';
    return 'The two groups can miss each other: this read returns v1. You gain speed and availability, and accept stale reads.';
  },
};

/** Leader/follower replication and what a failover can lose. */
export const replication: SceneDef = {
  controls: [
    { id: 'mode', label: 'Leader replies', type: 'choice', value: 'async', options: [{ value: 'async', label: 'Right away (async)' }, { value: 'sync', label: 'After a follower has it (sync)' }] },
    { id: 'lag', label: 'Follower lag (writes)', type: 'range', min: 0, max: 5, value: 3 },
    { id: 'crash', label: 'Leader crashes', type: 'toggle', value: false },
  ],
  camera: [0, 5.4, 8.6],
  target: [0, 1, 0.3],
  body: (v) => {
    const lag = num(v, 'lag');
    const sync = str(v, 'mode') === 'sync';
    const dead = on(v, 'crash');
    const col = (x: number, z: number, count: number, name: string, isDead: boolean, leader: boolean) => (
      <group key={name}>
        <Glide at={[x, 0, z]} rotation={isDead ? 0.35 : 0}>
          <Cyl at={[0, 0.12, 0]} r={0.75} h={0.24} color={isDead ? C3.bad : leader ? C3.accent : C3.base} glow={leader && !isDead ? 0.4 : 0} />
          {Array.from({ length: 8 }, (_, i) => {
            const has = i < count;
            return <Block key={i} at={[0, 0.38 + i * 0.27, 0]} size={[0.95, 0.21, 0.7]} color={has ? (isDead && i >= 8 - lag && !sync ? C3.bad : C3.active) : C3.soft} opacity={has ? 1 : 0.18} glow={has ? 0.15 : 0} />;
          })}
        </Glide>
        <Label3 at={[x, 2.9, z]} sub={isDead ? 'down' : `${count} of 8 writes`}>{name}</Label3>
      </group>
    );
    const f1 = sync ? 8 : 8 - lag;
    return (
      <>
        {col(0, -1, 8, dead ? 'Old leader' : 'Leader', dead, !dead)}
        {col(-2.7, 1, f1, dead ? 'New leader' : 'Follower 1', false, dead)}
        {col(2.7, 1, Math.max(0, 8 - lag - 1), 'Follower 2', false, false)}
        {!dead && <Rod from={[-0.8, 1, -0.7]} to={[-1.9, 1, 0.6]} r={0.03} color={C3.accent} glow={0.4} arrow />}
        {!dead && <Rod from={[0.8, 1, -0.7]} to={[1.9, 1, 0.6]} r={0.03} color={C3.accent} glow={0.4} arrow />}
        {dead && <Rod from={[-1.9, 0.9, 1]} to={[1.9, 0.9, 1]} r={0.03} color={C3.accent} glow={0.4} arrow />}
      </>
    );
  },
  readouts: (v) => {
    const sync = str(v, 'mode') === 'sync';
    const lost = on(v, 'crash') && !sync ? num(v, 'lag') : 0;
    return [
      { label: 'Write latency', value: sync ? 'one extra round trip' : 'lowest', tone: sync ? 'warn' : 'ok' },
      { label: 'Stale reads from followers', value: num(v, 'lag') ? 'possible' : 'no', tone: num(v, 'lag') ? 'warn' : 'ok' },
      { label: 'Acknowledged writes lost', value: String(lost), tone: lost ? 'bad' : 'ok' },
    ];
  },
  say: (v) => {
    const sync = str(v, 'mode') === 'sync';
    if (!on(v, 'crash')) return sync ? 'One follower always has every acknowledged write. Each write pays for the trip.' : 'The leader answers before followers catch up, so a read from a follower can miss recent writes.';
    return sync ? 'The up-to-date follower takes over and nothing acknowledged is lost.' : 'The new leader never received the last writes. Clients were told they succeeded, and they are gone.';
  },
};

/** Sharding: distribution, hotspots and how much moves when a shard is added. */
export const shards: SceneDef = {
  controls: [
    { id: 'by', label: 'Split data by', type: 'choice', value: 'hash', options: [{ value: 'hash', label: 'Hash of user id' }, { value: 'range', label: 'Date range' }, { value: 'country', label: 'Country' }] },
    { id: 'n', label: 'Shards', type: 'range', min: 2, max: 8, value: 4 },
    { id: 'celebrity', label: 'Add a celebrity', type: 'toggle', value: false },
  ],
  camera: [0, 5.4, 9.2],
  target: [0, 1.3, 0],
  body: (v) => {
    const load = shardLoad(v);
    const N = load.length;
    const max = Math.max(...load);
    return (
      <>
        {load.map((l, i) => {
          const h = 0.15 + (l / 60) * 3.6;
          const x = (i - (N - 1) / 2) * 1.15;
          const hot = l > (100 / N) * 1.7 && l === max;
          return (
            <group key={i}>
              <Block at={[x, 0.02, 0]} size={[0.95, 0.05, 0.95]} color={C3.soft} />
              <Glide at={[x, h / 2, 0]} scale={[1, h, 1]}>
                <Block size={[0.78, 1, 0.78]} color={hot ? C3.bad : C3.active} glow={hot ? 0.5 : 0.15} />
              </Glide>
              <Label3 at={[x, h + 0.35, 0]} sub={`${Math.round(l)}%`} size={11}>{`Shard ${i + 1}`}</Label3>
            </group>
          );
        })}
      </>
    );
  },
  readouts: (v) => {
    const load = shardLoad(v);
    const N = load.length;
    const max = Math.max(...load);
    return [
      { label: 'Fair share', value: `${Math.round(100 / N)}%` },
      { label: 'Busiest shard', value: `${Math.round(max)}%`, tone: max > 170 / N ? 'bad' : max > 130 / N ? 'warn' : 'ok' },
      { label: 'Speed-up you get', value: `${(100 / max).toFixed(1)}× of ${N}×`, tone: 100 / max < N * 0.6 ? 'bad' : 'ok' },
      { label: 'Rows moved by hash % N when adding a shard', value: `~${Math.round((N / (N + 1)) * 100)}%`, tone: 'warn' },
    ];
  },
  say: (v) => {
    if (on(v, 'celebrity')) return 'One user with huge traffic lives on one shard whatever the scheme. Split that key, or cache it.';
    if (str(v, 'by') === 'range') return 'Everyone writes today’s date, so the newest shard takes nearly everything while old shards sit idle.';
    if (str(v, 'by') === 'country') return 'Few distinct values and very uneven ones. Large countries overload their shard.';
    return 'A good hash of a high-cardinality key spreads load evenly. The price: queries that are not by user must ask every shard.';
  },
};
function shardLoad(v: Record<string, unknown>): number[] {
  const N = Number(v.n);
  const by = String(v.by);
  let w: number[];
  if (by === 'hash') w = Array.from({ length: N }, (_, i) => 1 + (rand(i + 5) - 0.5) * 0.16);
  else if (by === 'range') w = Array.from({ length: N }, (_, i) => (i === N - 1 ? N * 1.6 : 0.25 + i * 0.08));
  else w = Array.from({ length: N }, (_, i) => 3.2 / (i + 1) ** 1.15);
  const s = w.reduce((a, b) => a + b, 0);
  let load = w.map((x) => (x / s) * 100);
  if (v.celebrity === true) load = load.map((x, i) => x * 0.62 + (i === Math.min(1, N - 1) ? 38 : 0));
  return load;
}

/** Fan-out on write vs on read, and why celebrities break the simple answer. */
export const fanout: SceneDef = {
  controls: [
    { id: 'followers', label: 'Followers of the author', type: 'range', min: 1, max: 8, step: 0.5, value: 2.5, format: (x) => compact(Math.round(10 ** x)) },
    { id: 'mode', label: 'Build the feed', type: 'choice', value: 'push', options: [{ value: 'push', label: 'When posting (push)' }, { value: 'pull', label: 'When reading (pull)' }, { value: 'hybrid', label: 'Hybrid' }] },
  ],
  camera: [0, 6.4, 8.6],
  target: [0, 0.8, 0],
  body: (v) => {
    const f = num(v, 'followers');
    const mode = str(v, 'mode');
    const push = mode === 'push' || (mode === 'hybrid' && f < 5);
    const n = Math.round(6 + f * 7);
    return (
      <>
        <Cyl at={[0, 0.5, 0]} r={0.5} h={1} color={C3.compare} glow={0.4} />
        <Label3 at={[0, 1.4, 0]}>Author posts</Label3>
        {Array.from({ length: n }, (_, i) => {
          const a = i * 2.39996;
          const r = 1.4 + Math.sqrt(i / n) * 3.1;
          const p: Vec3 = [Math.cos(a) * r, 0.18, Math.sin(a) * r * 0.75];
          const reader = i % 9 === 4;
          return (
            <group key={i}>
              <Block at={p} size={[0.26, 0.32, 0.26]} color={push ? C3.active : reader ? C3.done : C3.soft} glow={push ? 0.35 : reader ? 0.5 : 0} />
              {(push || reader) && <Rod from={push ? [0, 0.6, 0] : p} to={push ? p : [0, 0.6, 0]} r={0.013} color={push ? C3.active : C3.done} glow={0.4} />}
            </group>
          );
        })}
      </>
    );
  },
  readouts: (v) => {
    const F = 10 ** num(v, 'followers');
    const mode = str(v, 'mode');
    const push = mode === 'push' || (mode === 'hybrid' && F < 1e5);
    const secs = F / 100000;
    return [
      { label: 'Writes per post', value: push ? compact(F) : '1', tone: push && F > 1e6 ? 'bad' : 'ok' },
      { label: 'At 100K writes/s, done in', value: push ? (secs < 1 ? '< 1 s' : secs < 90 ? `${Math.round(secs)} s` : `${Math.round(secs / 60)} min`) : 'instantly', tone: push && secs > 30 ? 'bad' : 'ok' },
      { label: 'Work per feed read', value: push ? 'one lookup' : mode === 'hybrid' ? 'one lookup + a few celebrities' : 'query everyone you follow', tone: mode === 'pull' ? 'bad' : 'ok' },
    ];
  },
  say: (v) => {
    const F = 10 ** num(v, 'followers');
    const mode = str(v, 'mode');
    if (mode === 'push') return F > 1e6 ? 'Millions of writes for one post. Some followers wait minutes, and other posts queue behind it.' : 'Copy the post into every follower’s ready-made feed. Reading becomes a single cheap lookup.';
    if (mode === 'pull') return 'Posting is free, but each read gathers posts from everyone you follow. Reads far outnumber posts, so this is the wrong place for the work.';
    return F >= 1e5 ? 'This author is big, so the post is stored once and merged in when followers read.' : 'Ordinary authors are pushed; only the very large ones are merged at read time.';
  },
};

/** Rate limiting algorithms against the same burst. */
export const limiter: SceneDef = {
  controls: [
    { id: 'algo', label: 'Algorithm', type: 'choice', value: 'bucket', options: [{ value: 'bucket', label: 'Token bucket' }, { value: 'fixed', label: 'Fixed window' }, { value: 'sliding', label: 'Sliding window' }] },
    { id: 'limit', label: 'Limit per 10 s', type: 'range', min: 4, max: 16, step: 2, value: 10 },
    { id: 'burst', label: 'Burst right at the 10 s mark', type: 'toggle', value: true },
  ],
  camera: [0, 4.6, 9.6],
  target: [0, 1.2, 0],
  body: (v) => {
    const s = limiterModel(v);
    return (
      <>
        {s.map((slot, i) => {
          const x = (i - 9.5) * 0.46;
          return (
            <group key={i}>
              {Array.from({ length: slot.ok + slot.no }, (_, k) => (
                <Block key={k} at={[x, 0.16 + k * 0.29, 0]} size={[0.36, 0.24, 0.5]} color={k < slot.ok ? C3.done : C3.bad} glow={0.25} opacity={k < slot.ok ? 1 : 0.6} />
              ))}
              {i % 5 === 0 && <Label3 at={[x, -0.3, 0.6]} size={10} color="#A9B1C0">{`${i} s`}</Label3>}
            </group>
          );
        })}
        {str(v, 'algo') === 'fixed' && <Block at={[-0.0, 1.8, 0]} size={[0.03, 3.6, 0.9]} color={C3.compare} opacity={0.5} />}
        {str(v, 'algo') === 'fixed' && <Label3 at={[0, 3.8, 0]} color="#FFCB73">counter resets here</Label3>}
      </>
    );
  },
  readouts: (v) => {
    const s = limiterModel(v);
    const ok = s.map((x) => x.ok);
    let worst = 0;
    for (let i = 0; i + 10 <= ok.length; i++) worst = Math.max(worst, ok.slice(i, i + 10).reduce((a, b) => a + b, 0));
    const lim = num(v, 'limit');
    return [
      { label: 'Allowed', value: String(ok.reduce((a, b) => a + b, 0)), tone: 'ok' },
      { label: 'Rejected (429)', value: String(s.reduce((a, b) => a + b.no, 0)) },
      { label: 'Most let through in any 10 s', value: `${worst} (limit ${lim})`, tone: worst > lim * 1.4 ? 'bad' : worst > lim ? 'warn' : 'ok' },
    ];
  },
  say: (v) => {
    const a = str(v, 'algo');
    if (a === 'fixed') return 'Simple and cheap, but a burst across the reset gets a full allowance on both sides: up to twice the limit.';
    if (a === 'sliding') return 'Counts the last 10 seconds at every moment, so the limit always holds. It has to remember more per user.';
    return 'Tokens refill steadily and unused ones are saved up to a cap. Short bursts pass, and the long-run rate holds.';
  },
};
function limiterModel(v: Record<string, unknown>) {
  const lim = Number(v.limit);
  const algo = String(v.algo);
  const demand = Array.from({ length: 20 }, (_, i) => (v.burst === true && (i === 8 || i === 9 || i === 10 || i === 11) ? 5 : 1));
  let tokens = lim;
  const ok: number[] = [];
  return demand.map((d, i) => {
    let allow: number;
    if (algo === 'bucket') {
      tokens = Math.min(lim, tokens + (i ? lim / 10 : 0));
      allow = Math.min(d, Math.floor(tokens));
      tokens -= allow;
    } else {
      const from = algo === 'fixed' ? Math.floor(i / 10) * 10 : Math.max(0, i - 9);
      const used = ok.slice(from).reduce((a, b) => a + b, 0);
      allow = Math.max(0, Math.min(d, lim - used));
    }
    ok.push(allow);
    return { ok: allow, no: d - allow };
  });
}

/** Queueing: utilisation near 100% means waiting explodes. */
export const backpressure: SceneDef = {
  controls: [
    { id: 'rate', label: 'Jobs arriving per second', type: 'range', min: 2, max: 20, value: 9 },
    { id: 'workers', label: 'Workers (2 jobs/s each)', type: 'range', min: 1, max: 10, value: 5 },
    { id: 'cap', label: 'Reject when the queue is full', type: 'toggle', value: false },
  ],
  clock: { ms: 500, max: 60, autoplay: true },
  camera: [0, 6, 9.2],
  target: [0.4, 0.5, 0],
  body: (v, t) => {
    const W = num(v, 'workers');
    const q = queueModel(v, t);
    const shown = Math.min(60, q.depth);
    return (
      <>
        {Array.from({ length: shown }, (_, i) => (
          <Glide key={i} at={[1.6 - Math.floor(i / 5) * 0.42, 0.18, ((i % 5) - 2) * 0.42]} from={[-5, 0.18, 0]}>
            <Block size={[0.32, 0.32, 0.32]} color={q.depth > 30 ? C3.bad : C3.compare} glow={0.3} />
          </Glide>
        ))}
        {Array.from({ length: W }, (_, i) => (
          <mesh key={i} position={[3.2 + Math.floor(i / 5) * 1, 0.4, ((i % 5) - 2) * 0.85]}>
            <cylinderGeometry args={[0.32, 0.32, 0.7, 6]} />
            <meshStandardMaterial color={C3.done} emissive={C3.done} emissiveIntensity={0.25} />
          </mesh>
        ))}
        <Label3 at={[-1, 1.5, -1.4]} sub={q.depth > 60 ? `+${q.depth - 60} more` : undefined}>{`Queue: ${q.depth}`}</Label3>
        <Label3 at={[3.5, 1.5, -2]}>Workers</Label3>
      </>
    );
  },
  readouts: (v, t) => {
    const cap = num(v, 'workers') * 2;
    const load = num(v, 'rate') / cap;
    const q = queueModel(v, t);
    return [
      { label: 'Load', value: `${Math.round(load * 100)}%`, tone: load >= 1 ? 'bad' : load > 0.8 ? 'warn' : 'ok' },
      { label: 'Wait for a new job', value: `${(q.depth / cap).toFixed(1)} s`, tone: q.depth / cap > 5 ? 'bad' : q.depth / cap > 1.5 ? 'warn' : 'ok' },
      { label: 'Rejected', value: String(q.rejected) },
    ];
  },
  say: (v) => {
    const load = num(v, 'rate') / (num(v, 'workers') * 2);
    if (load >= 1) return on(v, 'cap') ? 'Demand still exceeds capacity, but turning work away keeps the wait short for jobs you accept.' : 'Work arrives faster than it is finished. The queue hides the problem at first, then the wait grows forever.';
    if (load > 0.8) return 'Close to full. Small bursts leave a backlog that takes a long time to drain.';
    return 'Spare capacity absorbs bursts, so the queue keeps returning to empty.';
  },
};
function queueModel(v: Record<string, unknown>, t: number) {
  const rate = Number(v.rate) / 2;
  const cap = Number(v.workers);
  let depth = 0;
  let rejected = 0;
  let carry = 0;
  for (let i = 1; i <= t; i++) {
    const burst = rate * (0.5 + rand(i * 2.7));
    carry += burst;
    const inn = Math.floor(carry);
    carry -= inn;
    depth += inn;
    if (v.cap === true && depth > 20) {
      rejected += depth - 20;
      depth = 20;
    }
    depth = Math.max(0, depth - cap);
  }
  return { depth, rejected };
}

/** Spatial indexes: only look in the cells near you. */
export const geo: SceneDef = {
  controls: [
    { id: 'index', label: 'Index', type: 'choice', value: 'geohash', options: [{ value: 'none', label: 'None' }, { value: 'geohash', label: 'Fixed grid (geohash)' }, { value: 'quad', label: 'Quadtree' }] },
    { id: 'radius', label: 'Search radius', type: 'range', min: 0.5, max: 2.5, step: 0.25, value: 1, format: (v) => `${v} km` },
    { id: 'where', label: 'You are', type: 'choice', value: 'city', options: [{ value: 'city', label: 'Downtown' }, { value: 'rural', label: 'In the country' }] },
  ],
  camera: [0, 8, 6.6],
  target: [0, 0, 0.3],
  body: (v) => {
    const g = geoModel(v);
    return (
      <>
        <Block at={[0, -0.03, 0]} size={[8, 0.04, 6]} color={C3.soft} opacity={0.5} />
        {g.cells.map((c) => (
          <Block key={`${c.x},${c.z},${c.w}`} at={[c.x + c.w / 2, c.hit ? 0.03 : 0.01, c.z + c.d / 2]} size={[c.w - 0.05, c.hit ? 0.1 : 0.03, c.d - 0.05]} color={c.hit ? C3.active : C3.base} opacity={c.hit ? 0.5 : 0.25} glow={c.hit ? 0.3 : 0} />
        ))}
        {GPTS.map((p, i) => {
          const near = Math.hypot(p.x - g.q[0], p.z - g.q[2]) <= num(v, 'radius');
          const checked = g.checked.has(i);
          return <Ball key={i} at={[p.x, 0.16, p.z]} r={0.075} color={near ? C3.done : checked ? C3.compare : C3.base} glow={near ? 0.8 : checked ? 0.4 : 0} />;
        })}
        <mesh position={[g.q[0], 0.12, g.q[2]]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[num(v, 'radius') - 0.03, num(v, 'radius') + 0.03, 56]} />
          <meshBasicMaterial color={C3.ink} />
        </mesh>
        <Ball at={[g.q[0], 0.25, g.q[2]]} r={0.14} color={C3.accent} glow={0.9} />
        <Label3 at={[g.q[0], 0.7, g.q[2]]}>you</Label3>
      </>
    );
  },
  readouts: (v) => {
    const g = geoModel(v);
    const found = GPTS.filter((p) => Math.hypot(p.x - g.q[0], p.z - g.q[2]) <= num(v, 'radius')).length;
    const c = g.checked.size;
    return [
      { label: 'Places checked', value: `${c} of ${GPTS.length}`, tone: c === GPTS.length ? 'bad' : c > found * 4 + 12 ? 'warn' : 'ok' },
      { label: 'In range', value: String(found) },
      { label: 'Cells opened', value: str(v, 'index') === 'none' ? '—' : String(g.cells.filter((x) => x.hit).length) },
    ];
  },
  say: (v) =>
    str(v, 'index') === 'none'
      ? 'With no spatial index, every place is measured against your position on every search.'
      : str(v, 'index') === 'quad'
        ? 'Crowded areas split into smaller squares, so each cell holds a similar number of places. Good when density varies a lot.'
        : 'The map is cut into equal cells. Open your cell and its neighbours, then drop the few that are just outside the circle.',
};
const GPTS = Array.from({ length: 150 }, (_, i) =>
  i < 95
    ? { x: -1.6 + (rand(i + 3) + rand(i + 903) - 1) * 1.5, z: 0.4 + (rand(i + 203) + rand(i + 1203) - 1) * 1.3 }
    : { x: (rand(i + 3) - 0.5) * 7.8, z: (rand(i + 203) - 0.5) * 5.8 }
);
function geoModel(v: Record<string, unknown>) {
  const q: Vec3 = v.where === 'city' ? [-1.5, 0, 0.5] : [2.5, 0, -1.3];
  const R = Number(v.radius);
  type C = { x: number; z: number; w: number; d: number; hit: boolean };
  const cells: C[] = [];
  const hit = (x: number, z: number, w: number, d: number) => {
    const cx = Math.max(x, Math.min(q[0], x + w));
    const cz = Math.max(z, Math.min(q[2], z + d));
    return Math.hypot(cx - q[0], cz - q[2]) <= R;
  };
  const inside = (c: C) => GPTS.map((_, i) => i).filter((i) => GPTS[i].x >= c.x && GPTS[i].x < c.x + c.w && GPTS[i].z >= c.z && GPTS[i].z < c.z + c.d);
  if (v.index === 'geohash') {
    for (let i = 0; i < 8; i++) for (let j = 0; j < 6; j++) cells.push({ x: -4 + i, z: -3 + j, w: 1, d: 1, hit: hit(-4 + i, -3 + j, 1, 1) });
  } else if (v.index === 'quad') {
    const split = (x: number, z: number, w: number, d: number, depth: number) => {
      const c = { x, z, w, d, hit: hit(x, z, w, d) };
      if (inside(c).length > 8 && depth < 5) {
        split(x, z, w / 2, d / 2, depth + 1);
        split(x + w / 2, z, w / 2, d / 2, depth + 1);
        split(x, z + d / 2, w / 2, d / 2, depth + 1);
        split(x + w / 2, z + d / 2, w / 2, d / 2, depth + 1);
      } else cells.push(c);
    };
    split(-4, -3, 8, 6, 0);
  }
  const checked = new Set(v.index === 'none' ? GPTS.map((_, i) => i) : cells.filter((c) => c.hit).flatMap(inside));
  return { q, cells, checked };
}

/** Event-time windows, watermarks and late events. */
export const windows: SceneDef = {
  controls: [
    { id: 'kind', label: 'Window', type: 'choice', value: 'tumbling', options: [{ value: 'tumbling', label: 'Tumbling (no overlap)' }, { value: 'sliding', label: 'Sliding (overlapping)' }] },
    { id: 'wait', label: 'Wait for late events', type: 'range', min: 0, max: 6, value: 2, format: (v) => `${v} s` },
  ],
  clock: { ms: 480, max: 34, autoplay: true },
  camera: [0, 5.6, 8.8],
  target: [0, 0.7, 0],
  body: (v, t) => {
    const evs = EVENTS.slice(0, t);
    const mark = watermark(evs, num(v, 'wait'));
    const x = (s: number) => (s - 10) * 0.42;
    const wins = str(v, 'kind') === 'tumbling' ? [0, 5, 10, 15] : [0, 2.5, 5, 7.5, 10, 12.5, 15];
    return (
      <>
        {wins.map((w, i) => {
          const closed = mark >= w + 5;
          const z = str(v, 'kind') === 'tumbling' ? 0 : (i % 2) * 1.5 - 0.75;
          return (
            <group key={w}>
              <Block at={[x(w + 2.5), 0.02, z]} size={[2.02, 0.06, 1.3]} color={closed ? C3.done : C3.active} opacity={0.55} glow={0.15} />
              <Label3 at={[x(w + 2.5), -0.1, z + 1]} size={10} color="#A9B1C0">{closed ? 'closed' : `${w}–${w + 5} s`}</Label3>
            </group>
          );
        })}
        {evs.map((e, i) => {
          const late = isLate(i, num(v, 'wait'));
          const h = evs.slice(0, i).filter((o) => Math.floor(o) === Math.floor(e)).length;
          return (
            <Glide key={i} at={[x(e), late ? 2.6 : 0.25 + h * 0.34, 0]} from={[4.6, 3.4, 0]}>
              <Ball r={0.15} color={late ? C3.bad : C3.compare} glow={0.5} />
            </Glide>
          );
        })}
        {t > 0 && <Block at={[x(mark), 1.3, 0]} size={[0.04, 2.6, 2.4]} color={C3.ink} opacity={0.35} />}
        {t > 0 && <Label3 at={[x(mark), 2.9, 0]} sub="everything before this has arrived, we think">Watermark</Label3>}
      </>
    );
  },
  readouts: (v, t) => {
    const late = EVENTS.slice(0, t).filter((_, i) => isLate(i, num(v, 'wait'))).length;
    return [
      { label: 'Events', value: String(Math.min(t, EVENTS.length)) },
      { label: 'Arrived too late', value: String(late), tone: late ? 'bad' : 'ok' },
      { label: 'Result delayed by', value: `${num(v, 'wait')} s`, tone: num(v, 'wait') > 4 ? 'warn' : 'ok' },
    ];
  },
  say: (v) =>
    num(v, 'wait') === 0
      ? 'Closing windows immediately gives fast answers and drops anything delayed on the network (red).'
      : 'Events are placed by when they happened, not when they arrived. Waiting longer catches stragglers but delays every result.',
};
const EVENTS = [0.5, 1.2, 2, 1.6, 3.1, 4.2, 3.7, 5.3, 4.6, 6.1, 7.2, 5.9, 8, 7.4, 9.3, 8.2, 4.9, 10.4, 11, 9.7, 12.2, 11.6, 13.1, 12.6, 14.3, 11.3, 15.2, 14.8, 16.3, 17, 15.9, 18.2, 17.4, 19.1];
function watermark(evs: number[], wait: number): number {
  return evs.length ? Math.max(0, Math.max(...evs) - wait) : 0;
}
function isLate(i: number, wait: number): boolean {
  const e = EVENTS[i];
  return watermark(EVENTS.slice(0, i), wait) >= Math.floor(e / 5) * 5 + 5;
}
