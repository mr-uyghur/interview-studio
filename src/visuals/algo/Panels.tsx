'use client';

import type { CSSProperties, ReactNode } from 'react';
import { TONE_VAR, toneDash, toneFill, toneInk } from '../tones';
import type {
  ArrayPanel,
  CellValue,
  GraphPanel,
  GridPanel,
  IntervalPanel,
  ListPanel,
  MapPanel,
  Panel,
  StackPanel,
  TextPanel,
  Tone,
  TreePanel,
} from './types';

const MONO = 'var(--font-mono), ui-monospace, monospace';
const glide: CSSProperties = { transition: 'transform 380ms cubic-bezier(.3,.8,.3,1), opacity 250ms' };
const tint: CSSProperties = { transition: 'fill 250ms, stroke 250ms' };

function show(v: CellValue | undefined): string {
  if (v === null || v === undefined) return '·';
  if (v === true) return 'T';
  if (v === false) return 'F';
  if (v === '') return '""';
  if (v === Infinity) return '∞';
  if (v === -Infinity) return '-∞';
  return String(v);
}

/** Monospace text width in px, close enough for layout. */
const textW = (s: string, size: number) => s.length * size * 0.61;

function fitSize(s: string, room: number, max = 15, min = 8): number {
  return Math.max(min, Math.min(max, room / Math.max(1, s.length * 0.61)));
}

function Frame({
  w,
  h,
  label,
  children,
}: {
  w: number;
  h: number;
  label?: string;
  children: ReactNode;
}) {
  return (
    <div className="min-w-0 max-w-full">
      {label && <p className="mb-1.5 font-sans text-xs font-medium text-ink-muted">{label}</p>}
      <div className="overflow-x-auto">
        <svg
          width={w}
          height={h}
          viewBox={`0 0 ${w} ${h}`}
          role="img"
          aria-label={label ?? 'data structure'}
          style={{ maxWidth: '100%', height: 'auto', minWidth: Math.min(w, 260), display: 'block' }}
        >
          {children}
        </svg>
      </div>
    </div>
  );
}

function Empty({ label, text = 'empty' }: { label?: string; text?: string }) {
  return (
    <div className="min-w-0">
      {label && <p className="mb-1.5 font-sans text-xs font-medium text-ink-muted">{label}</p>}
      <p className="rounded-md border border-dashed border-hairline px-4 py-2.5 font-mono text-xs text-ink-muted">
        {text}
      </p>
    </div>
  );
}

function Txt({
  x,
  y,
  children,
  size = 13,
  color = 'var(--ink-primary)',
  weight = 500,
  anchor = 'middle',
  halo = false,
}: {
  x: number;
  y: number;
  children: ReactNode;
  size?: number;
  color?: string;
  weight?: number;
  anchor?: 'start' | 'middle' | 'end';
  /** Outline in the background colour, so text stays readable over a line. */
  halo?: boolean;
}) {
  return (
    <text
      x={x}
      y={y}
      textAnchor={anchor}
      dominantBaseline="central"
      fontFamily={MONO}
      fontSize={size}
      fontWeight={weight}
      style={{ fill: color, ...tint, ...(halo ? { stroke: 'var(--surface-card)', strokeWidth: 5, paintOrder: 'stroke' } : {}) }}
    >
      {children}
    </text>
  );
}

function Box({
  w,
  h,
  tone,
  r = 6,
}: {
  w: number;
  h: number;
  tone?: Tone;
  r?: number;
}) {
  const strong = tone && tone !== 'idle' && tone !== 'mute';
  return (
    <rect
      x={1.5}
      y={1.5}
      width={w - 3}
      height={h - 3}
      rx={r}
      strokeWidth={strong ? 2 : 1}
      strokeDasharray={toneDash(tone)}
      style={{ fill: toneFill(tone), stroke: TONE_VAR[tone ?? 'idle'], ...tint }}
    />
  );
}

const DEFAULT_POINTER_TONES: Tone[] = ['active', 'compare', 'alt', 'done'];

function ArrayView({ p }: { p: ArrayPanel }) {
  const n = p.values.length;
  if (n === 0) return <Empty label={p.label} />;
  const widest = Math.max(...p.values.map((v) => show(v).length));
  const cell = Math.max(n > 18 ? 28 : n > 12 ? 36 : 44, Math.min(96, textW('x'.repeat(widest), 13) + 14));
  const bars = p.as === 'bars';
  const nums = p.values.map((v) => (typeof v === 'number' ? v : 0));
  const top = Math.max(1, ...nums.map((v, i) => v + (p.fill?.[i] ?? 0)));
  const barH = 120;
  const windows = p.windows ?? [];
  // Window labels that would touch each other alternate between two rows.
  const labelled = windows.filter((w) => w.label && w.to >= w.from);
  const winMid = (w: { from: number; to: number }) => ((w.from + w.to + 1) / 2) * cell;
  const twoRows = labelled.some((a, i) => labelled.some((b, j) => j > i && Math.abs(winMid(a) - winMid(b)) < (textW(a.label!, 11) + textW(b.label!, 11)) / 2 + 6));
  const winLabelH = labelled.length ? (twoRows ? 32 : 18) : windows.length ? 6 : 0;
  const bodyH = bars ? barH + 20 : cell;
  const byIndex = new Map<number, Array<{ name: string; tone: Tone }>>();
  p.pointers?.forEach((ptr, i) => {
    const list = byIndex.get(ptr.index) ?? [];
    list.push({ name: ptr.name, tone: ptr.tone ?? DEFAULT_POINTER_TONES[i % 4] });
    byIndex.set(ptr.index, list);
  });
  const pad = p.pointers?.some((q) => q.index < 0 || q.index >= n) ? cell : 4;
  const ptrRows = Math.max(0, ...[...byIndex.values()].map((l) => l.length));
  const idxH = p.hideIndex ? 2 : 16;
  const W = Math.max(n * cell + pad * 2, ...windows.map((w) => textW(w.label ?? '', 11) + 4));
  const clampLabel = (x: number, s: string) => {
    const half = textW(s, 11) / 2 + 2;
    return Math.min(W - half, Math.max(half, x));
  };
  const H = winLabelH + bodyH + idxH + (ptrRows ? 12 + ptrRows * 16 : 0) + 4;
  const yBody = winLabelH + 1;

  return (
    <Frame w={W} h={H} label={p.label}>
      {windows.map((w, i) => {
        if (w.to < w.from) return null;
        const c = TONE_VAR[w.tone ?? 'active'];
        return (
          <g key={i}>
            <rect
              x={pad + w.from * cell - 1}
              y={yBody - 3}
              width={(w.to - w.from + 1) * cell + 2}
              height={bodyH + 6}
              rx={9}
              strokeWidth={2}
              style={{ fill: `color-mix(in oklab, ${c} 12%, transparent)`, stroke: c, transition: 'all 380ms' }}
            />
            {w.label && (
              <Txt x={clampLabel(pad + ((w.from + w.to + 1) / 2) * cell, w.label)} y={twoRows && labelled.indexOf(w) % 2 === 0 ? 22 : 8} size={11} color="var(--ink-secondary)">
                {w.label}
              </Txt>
            )}
          </g>
        );
      })}
      {p.values.map((v, i) => {
        const tone = p.tones?.[i];
        const label = show(v);
        const h = bars ? Math.max(3, (nums[i] / top) * barH) : cell;
        const f = bars ? ((p.fill?.[i] ?? 0) / top) * barH : 0;
        return (
          <g key={p.ids?.[i] ?? i} style={{ transform: `translate(${pad + i * cell}px, ${yBody}px)`, ...glide }}>
            {bars ? (
              <>
                {f > 0 && (
                  <rect
                    x={3}
                    width={cell - 6}
                    y={18 + barH - h - f}
                    height={f}
                    style={{ fill: 'color-mix(in oklab, var(--viz-active) 45%, transparent)' }}
                  />
                )}
                <rect
                  x={4}
                  width={cell - 8}
                  y={18 + barH - h}
                  height={h}
                  rx={3}
                  strokeWidth={tone && tone !== 'idle' ? 2 : 1}
                  strokeDasharray={toneDash(tone)}
                  style={{ fill: toneFill(tone), stroke: TONE_VAR[tone ?? 'idle'], ...tint }}
                />
                <Txt x={cell / 2} y={18 + barH - h - f - 9} size={12} color={toneInk(tone)}>
                  {label}
                </Txt>
              </>
            ) : (
              <>
                <Box w={cell} h={cell} tone={tone} />
                <Txt x={cell / 2} y={cell / 2 + 0.5} size={fitSize(label, cell - 8)} color={toneInk(tone)}>
                  {label}
                </Txt>
                {tone === 'bad' && (
                  <line x1={9} y1={cell - 9} x2={cell - 9} y2={9} strokeWidth={1.2} style={{ stroke: TONE_VAR.bad }} opacity={0.6} />
                )}
              </>
            )}
          </g>
        );
      })}
      {!p.hideIndex &&
        p.values.map((_, i) => (
          <Txt key={i} x={pad + i * cell + cell / 2} y={yBody + bodyH + 9} size={10} color="var(--ink-muted)" weight={400}>
            {i}
          </Txt>
        ))}
      {(p.pointers ?? []).map((ptr, i) => {
        const group = byIndex.get(ptr.index)!;
        const row = group.findIndex((g) => g.name === ptr.name);
        const tone = group[row].tone;
        const x = pad + ptr.index * cell + cell / 2;
        const y = yBody + bodyH + idxH + 2;
        return (
          <g key={ptr.name + i} style={{ transform: `translate(${x}px, ${y}px)`, ...glide }}>
            {row === 0 && <path d="M0 0 L5 7 L-5 7 Z" style={{ fill: TONE_VAR[tone] }} />}
            <Txt x={0} y={16 + row * 15} size={12} weight={700} color="var(--ink-primary)">
              {ptr.name}
            </Txt>
          </g>
        );
      })}
    </Frame>
  );
}

function ListView({ p }: { p: ListPanel }) {
  if (p.nodes.length === 0) return <Empty label={p.label} text="null" />;
  const widest = Math.max(...p.nodes.map((n) => show(n.value).length));
  const bw = Math.max(42, Math.min(90, textW('x'.repeat(widest), 13) + 18));
  const step = bw + 34;
  const rowH = 96;
  const counters: Record<number, number> = {};
  const pos = new Map<string, { x: number; y: number }>();
  for (const n of p.nodes) {
    const row = n.row ?? 0;
    const col = n.col ?? counters[row] ?? 0;
    counters[row] = Math.max(counters[row] ?? 0, col + 1);
    pos.set(n.id, { x: 26 + col * step, y: 40 + row * rowH });
  }
  const rows = Math.max(...p.nodes.map((n) => n.row ?? 0)) + 1;
  const cols = Math.max(...Object.values(counters));
  const hasArc = p.nodes.some((n) => {
    const a = pos.get(n.id);
    const b = n.next ? pos.get(n.next) : undefined;
    return a && b && a.y === b.y && Math.abs(b.x - a.x - step) > 1;
  });
  const ptrAt = new Map<string, string[]>();
  p.pointers?.forEach((q) => {
    const key = q.at ?? '__null';
    ptrAt.set(key, [...(ptrAt.get(key) ?? []), q.name]);
  });
  const W = Math.max(200, 26 + cols * step + 24);
  const H = rows * rowH + (hasArc ? 26 : 0);
  const BH = 38;

  return (
    <Frame w={W} h={H} label={p.label}>
      <defs>
        <marker id="viz-arrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M0 0 L8 4 L0 8 Z" style={{ fill: 'var(--ink-muted)' }} />
        </marker>
      </defs>
      {p.nodes.map((n) => {
        const a = pos.get(n.id)!;
        const b = n.next ? pos.get(n.next) : undefined;
        const x1 = a.x + bw;
        const y1 = a.y + BH / 2;
        if (!b) {
          return (
            <g key={`e${n.id}`}>
              <line x1={x1} y1={y1} x2={x1 + 12} y2={y1} style={{ stroke: 'var(--ink-muted)' }} strokeWidth={1.5} />
              <Txt x={x1 + 19} y={y1} size={12} color="var(--ink-muted)">∅</Txt>
            </g>
          );
        }
        let d: string;
        if (a.y === b.y && Math.abs(b.x - a.x - step) < 1) d = `M${x1} ${y1} L${b.x - 1} ${b.y + BH / 2}`;
        else if (a.y === b.y) {
          const sx = a.x + bw / 2 + (b.x > a.x ? 6 : -6);
          const ex = b.x + bw / 2 + (b.x > a.x ? -6 : 6);
          const depth = Math.min(34, 16 + Math.abs(b.x - a.x) / 14);
          d = `M${sx} ${a.y + BH} C${sx} ${a.y + BH + depth} ${ex} ${a.y + BH + depth} ${ex} ${b.y + BH + 1}`;
        } else {
          const down = b.y > a.y;
          d = `M${a.x + bw / 2} ${down ? a.y + BH : a.y} L${b.x + bw / 2} ${down ? b.y - 1 : b.y + BH + 1}`;
        }
        return (
          <path
            key={`e${n.id}`}
            d={d}
            fill="none"
            strokeWidth={1.6}
            markerEnd="url(#viz-arrow)"
            style={{ stroke: 'var(--ink-muted)', transition: 'd 300ms' }}
          />
        );
      })}
      {p.nodes.map((n) => {
        const a = pos.get(n.id)!;
        const label = show(n.value);
        const names = ptrAt.get(n.id);
        return (
          <g key={n.id} style={{ transform: `translate(${a.x}px, ${a.y}px)`, ...glide }}>
            <Box w={bw} h={BH} tone={n.tone} r={BH / 2} />
            <Txt x={bw / 2} y={BH / 2 + 0.5} size={fitSize(label, bw - 12)} color={toneInk(n.tone)}>
              {label}
            </Txt>
            {names && (
              <>
                <path d={`M${bw / 2} -3 l5 -7 h-10 Z`} style={{ fill: 'var(--viz-active)' }} />
                <Txt x={bw / 2} y={-19} size={12} weight={700}>
                  {names.join(', ')}
                </Txt>
              </>
            )}
          </g>
        );
      })}
      {ptrAt.has('__null') && (
        <Txt x={W - 6} y={10} size={11} anchor="end" color="var(--ink-muted)">
          {ptrAt.get('__null')!.join(', ')} = null
        </Txt>
      )}
    </Frame>
  );
}

function TreeView({ p }: { p: TreePanel }) {
  if (!p.root || p.nodes.length === 0) return <Empty label={p.label} text="empty tree" />;
  const byId = new Map(p.nodes.map((n) => [n.id, n]));
  const widest = Math.max(...p.nodes.map((n) => show(n.value).length));
  const nodeW = Math.max(36, Math.min(110, textW('x'.repeat(widest), 13) + 16));
  const gapX = nodeW + (p.nodes.length > 20 ? 6 : 14);
  const gapY = 62;
  const pos = new Map<string, { x: number; depth: number }>();
  let nextX = 0;
  let maxDepth = 0;
  const seen = new Set<string>();

  const place = (id: string, depth: number): number => {
    const n = byId.get(id);
    if (!n || seen.has(id)) return nextX;
    seen.add(id);
    maxDepth = Math.max(maxDepth, depth);
    const isBinary = n.children === undefined && (n.left || n.right);
    let x: number;
    if (isBinary) {
      const l = n.left && byId.has(n.left) ? place(n.left, depth + 1) : null;
      if (l === null) nextX += 0.55;
      const mid = nextX;
      const r = n.right && byId.has(n.right) ? place(n.right, depth + 1) : null;
      if (r === null) nextX = Math.max(nextX, mid) + 0.55;
      x = l !== null && r !== null ? (l + r) / 2 : l !== null ? l + 0.55 : r! - 0.55;
    } else {
      const kids = (n.children ?? []).filter((c) => byId.has(c)).map((c) => place(c, depth + 1));
      if (kids.length === 0) x = nextX++;
      else x = (kids[0] + kids[kids.length - 1]) / 2;
    }
    pos.set(id, { x, depth });
    return x;
  };
  place(p.root, 0);
  const minX = Math.min(...[...pos.values()].map((q) => q.x));
  const maxX = Math.max(...[...pos.values()].map((q) => q.x));
  const ptrAt = new Map<string, string[]>();
  p.pointers?.forEach((q) => ptrAt.set(q.at, [...(ptrAt.get(q.at) ?? []), q.name]));
  const badgeRoom = Math.max(0, ...p.nodes.map((n) => (n.badge ? textW(n.badge, 10) : 0)));
  const xy = (id: string) => {
    const q = pos.get(id)!;
    return { x: 10 + nodeW / 2 + (q.x - minX) * gapX, y: (p.pointers?.length ? 42 : 24) + q.depth * gapY };
  };
  const W = 20 + nodeW + (maxX - minX) * gapX + badgeRoom;
  const H = (p.pointers?.length ? 42 : 24) + maxDepth * gapY + 26;
  const placed = p.nodes.filter((n) => pos.has(n.id));

  return (
    <Frame w={Math.max(W, 120)} h={H} label={p.label}>
      {placed.flatMap((n) => {
        const kids = n.children ?? [n.left, n.right].filter((c): c is string => !!c);
        const a = xy(n.id);
        return kids
          .filter((c) => pos.has(c))
          .map((c) => {
            const b = xy(c);
            const child = byId.get(c)!;
            const hot = child.tone && child.tone !== 'idle' && child.tone !== 'mute';
            return (
              <g key={`${n.id}-${c}`}>
                <line
                  x1={a.x}
                  y1={a.y + 14}
                  x2={b.x}
                  y2={b.y - 16}
                  strokeWidth={hot ? 2 : 1.3}
                  strokeDasharray={toneDash(child.tone)}
                  style={{ stroke: hot ? TONE_VAR[child.tone!] : 'var(--border-strong)', ...tint }}
                />
                {child.edge && (
                  <Txt x={(a.x + b.x) / 2 + (b.x >= a.x ? 9 : -9)} y={(a.y + b.y) / 2} size={11} color="var(--ink-secondary)">
                    {child.edge}
                  </Txt>
                )}
              </g>
            );
          });
      })}
      {placed.map((n) => {
        const q = xy(n.id);
        const label = show(n.value);
        const names = ptrAt.get(n.id);
        return (
          <g key={n.id} style={{ transform: `translate(${q.x - nodeW / 2}px, ${q.y - 16}px)`, ...glide }}>
            <Box w={nodeW} h={33} tone={n.tone} r={16} />
            <Txt x={nodeW / 2} y={17} size={fitSize(label, nodeW - 10, 14)} color={toneInk(n.tone)}>
              {label}
            </Txt>
            {n.badge && (
              <Txt halo x={nodeW + 1} y={2} size={10} weight={700} anchor="start" color="var(--accent-primary)">
                {n.badge}
              </Txt>
            )}
            {names && (
              <Txt halo x={nodeW / 2} y={-11} size={11} weight={700} color="var(--viz-active)">
                {`${names.join(', ')} ▾`}
              </Txt>
            )}
          </g>
        );
      })}
    </Frame>
  );
}

function GraphView({ p }: { p: GraphPanel }) {
  if (p.nodes.length === 0) return <Empty label={p.label} />;
  const n = p.nodes.length;
  const auto = p.nodes.some((v) => v.x === undefined || v.y === undefined);
  const W = 400;
  const H = n <= 4 && auto ? 210 : 270;
  const R = 19;
  const pos = new Map(
    p.nodes.map((v, i) => {
      const t = (i / n) * Math.PI * 2 - Math.PI / 2;
      return [
        v.id,
        auto
          ? { x: W / 2 + Math.cos(t) * (W / 2 - 80), y: H / 2 + Math.sin(t) * (H / 2 - 34) }
          : { x: 34 + v.x! * (W - 68), y: 34 + v.y! * (H - 68) },
      ] as const;
    })
  );
  const key = (a: string, b: string) => `${a}>${b}`;
  const all = new Set(p.edges.map((e) => key(e.from, e.to)));

  return (
    <Frame w={W} h={H} label={p.label}>
      <defs>
        <marker id="viz-garrow" viewBox="0 0 8 8" refX="7.5" refY="4" markerWidth="7" markerHeight="7" orient="auto">
          <path d="M0 0 L8 4 L0 8 Z" fill="context-stroke" />
        </marker>
      </defs>
      {p.edges.map((e, i) => {
        const a = pos.get(e.from);
        const b = pos.get(e.to);
        if (!a || !b) return null;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const len = Math.hypot(dx, dy) || 1;
        const ux = dx / len;
        const uy = dy / len;
        const twin = e.directed && all.has(key(e.to, e.from));
        // Several edges between the same two nodes fan out instead of lying on top of each other.
        const same = p.edges.filter((o) => (o.from === e.from && o.to === e.to) || (!twin && o.from === e.to && o.to === e.from));
        const spread = same.length > 1 ? (same.indexOf(e) - (same.length - 1) / 2) * 44 * (e.from < e.to ? 1 : -1) : 0;
        const bend = twin ? 20 : spread;
        const mx = (a.x + b.x) / 2 - uy * bend;
        const my = (a.y + b.y) / 2 + ux * bend;
        const hot = e.tone && e.tone !== 'idle' && e.tone !== 'mute';
        const label = e.label;
        return (
          <g key={i}>
            <path
              d={`M${a.x + ux * R} ${a.y + uy * R} Q${mx} ${my} ${b.x - ux * (R + 2)} ${b.y - uy * (R + 2)}`}
              fill="none"
              strokeWidth={hot ? 2.6 : 1.5}
              strokeDasharray={toneDash(e.tone)}
              markerEnd={e.directed ? 'url(#viz-garrow)' : undefined}
              style={{ stroke: hot ? TONE_VAR[e.tone!] : 'var(--border-strong)', ...tint }}
            />
            {label && (
              <g transform={`translate(${mx - uy * (bend ? 0 : 9)}, ${my + ux * (bend ? 0 : 9)})`}>
                <rect
                  x={-textW(label, 11) / 2 - 3}
                  y={-8}
                  width={textW(label, 11) + 6}
                  height={16}
                  rx={4}
                  style={{ fill: 'var(--surface-card)' }}
                />
                <Txt x={0} y={0} size={11} color="var(--ink-secondary)">
                  {label}
                </Txt>
              </g>
            )}
          </g>
        );
      })}
      {p.nodes.map((v) => {
        const q = pos.get(v.id)!;
        const label = v.label ?? v.id;
        const w = Math.max(R * 2, textW(label, 13) + 14);
        return (
          <g key={v.id} style={{ transform: `translate(${q.x - w / 2}px, ${q.y - R}px)`, ...glide }}>
            <rect width={w} height={R * 2} rx={R} style={{ fill: 'var(--surface-card)' }} />
            <Box w={w} h={R * 2} tone={v.tone} r={R} />
            <Txt x={w / 2} y={R + 0.5} size={13} color={toneInk(v.tone)}>
              {label}
            </Txt>
            {v.badge && (
              <Txt x={w / 2} y={R * 2 + 9} size={11} weight={700} color="var(--accent-primary)">
                {v.badge}
              </Txt>
            )}
          </g>
        );
      })}
    </Frame>
  );
}

function GridView({ p }: { p: GridPanel }) {
  const rows = p.cells.length;
  const cols = Math.max(0, ...p.cells.map((r) => r.length));
  if (rows === 0 || cols === 0) return <Empty label={p.label} />;
  const widest = Math.max(...p.cells.flat().map((v) => show(v).length));
  const heading = Math.max(0, ...(p.colLabels ?? []).map((s) => textW(s, 11) + 8));
  const cell = Math.max(cols > 12 || rows > 9 ? 27 : 36, Math.min(84, Math.max(heading, textW('x'.repeat(widest), 12) + 10)));
  const ch = Math.min(cell, 40);
  const left = p.rowLabels ? Math.max(...p.rowLabels.map((s) => textW(s, 11))) + 10 : 2;
  const top = p.colLabels ? 20 : 2;
  const c = (r: number, k: number) => ({ x: left + k * cell + cell / 2, y: top + r * ch + ch / 2 });
  return (
    <Frame w={left + cols * cell + 4} h={top + rows * ch + 4} label={p.label}>
      <defs>
        <marker id="viz-dparrow" viewBox="0 0 8 8" refX="6" refY="4" markerWidth="6" markerHeight="6" orient="auto">
          <path d="M0 0 L8 4 L0 8 Z" fill="context-stroke" />
        </marker>
      </defs>
      {p.colLabels?.map((s, i) => (
        <Txt key={`c${i}`} x={left + i * cell + cell / 2} y={10} size={11} color="var(--ink-muted)">
          {s}
        </Txt>
      ))}
      {p.rowLabels?.map((s, i) => (
        <Txt key={`r${i}`} x={left - 7} y={top + i * ch + ch / 2} size={11} anchor="end" color="var(--ink-muted)">
          {s}
        </Txt>
      ))}
      {p.cells.map((row, r) =>
        row.map((v, k) => {
          const tone = p.tones?.[`${r},${k}`];
          // An empty string is a blank square here, not a value.
          const label = v === '' ? '' : show(v);
          return (
            <g key={`${r},${k}`} transform={`translate(${left + k * cell}, ${top + r * ch})`}>
              <Box w={cell} h={ch} tone={tone} r={4} />
              <Txt x={cell / 2} y={ch / 2 + 0.5} size={fitSize(label, cell - 7, 14)} color={v === null ? 'var(--ink-muted)' : toneInk(tone)}>
                {label}
              </Txt>
            </g>
          );
        })
      )}
      {p.arrows?.map((a, i) => {
        const f = c(...a.from);
        const t = c(...a.to);
        const len = Math.hypot(t.x - f.x, t.y - f.y) || 1;
        const ux = (t.x - f.x) / len;
        const uy = (t.y - f.y) / len;
        return (
          <line
            key={i}
            x1={f.x + ux * 9}
            y1={f.y + uy * 9}
            x2={t.x - ux * 11}
            y2={t.y - uy * 11}
            strokeWidth={2}
            markerEnd="url(#viz-dparrow)"
            style={{ stroke: TONE_VAR[a.tone ?? 'compare'] }}
          />
        );
      })}
    </Frame>
  );
}

function StackView({ p }: { p: StackPanel }) {
  const queue = p.kind === 'queue';
  if (p.items.length === 0) return <Empty label={p.label} />;
  const widest = Math.max(...p.items.map((i) => show(i.value).length));
  const w = Math.max(46, Math.min(230, textW('x'.repeat(widest), 13) + 18));
  if (queue) {
    return (
      <Frame w={p.items.length * w + 60} h={58} label={p.label}>
        {p.items.map((it, i) => (
          <g key={it.id ?? i} style={{ transform: `translate(${4 + i * w}px, 2px)`, ...glide }}>
            <Box w={w} h={34} tone={it.tone} />
            <Txt x={w / 2} y={17.5} size={fitSize(show(it.value), w - 8)} color={toneInk(it.tone)}>
              {show(it.value)}
            </Txt>
          </g>
        ))}
        <Txt x={4 + w / 2} y={47} size={10} color="var(--ink-muted)">front</Txt>
        {p.items.length > 1 && (
          <Txt x={4 + (p.items.length - 0.5) * w} y={47} size={10} color="var(--ink-muted)">back</Txt>
        )}
      </Frame>
    );
  }
  const h = 30;
  const H = Math.max(p.items.length, 2) * h + 10;
  return (
    <Frame w={w + 52} h={H} label={p.label}>
      <path d={`M2 0 V${H - 4} H${w + 8} V0`} fill="none" strokeWidth={1.5} style={{ stroke: 'var(--border-strong)' }} />
      {p.items.map((it, i) => (
        <g key={it.id ?? i} style={{ transform: `translate(5px, ${H - 6 - (i + 1) * h}px)`, ...glide }}>
          <Box w={w} h={h} tone={it.tone} r={5} />
          <Txt x={w / 2} y={h / 2 + 0.5} size={fitSize(show(it.value), w - 8)} color={toneInk(it.tone)}>
            {show(it.value)}
          </Txt>
        </g>
      ))}
      <Txt x={w + 14} y={H - 6 - (p.items.length - 0.5) * h} size={10} anchor="start" color="var(--ink-muted)">
        ◂ top
      </Txt>
    </Frame>
  );
}

function MapView({ p }: { p: MapPanel }) {
  if (p.entries.length === 0) return <Empty label={p.label} />;
  return (
    <div className="min-w-0">
      {p.label && <p className="mb-1.5 font-sans text-xs font-medium text-ink-muted">{p.label}</p>}
      <ul className="flex flex-wrap gap-1.5">
        {p.entries.map((e, i) => (
          <li
            key={`${String(e.key)}-${i}`}
            className="inline-flex overflow-hidden rounded-md border font-mono text-[13px] text-ink"
            style={{
              borderColor: TONE_VAR[e.tone ?? 'idle'],
              borderStyle: toneDash(e.tone) ? 'dashed' : 'solid',
              background: toneFill(e.tone),
              transition: 'background 250ms, border-color 250ms',
            }}
          >
            <span className="px-2 py-1 font-semibold">{show(e.key)}</span>
            {e.value !== undefined && <span className="border-l border-hairline px-2 py-1">{show(e.value)}</span>}
          </li>
        ))}
      </ul>
    </div>
  );
}

function IntervalView({ p }: { p: IntervalPanel }) {
  if (p.items.length === 0) return <Empty label={p.label} />;
  const lo = p.min ?? Math.min(...p.items.map((i) => i.start), ...(p.cursors ?? []).map((c) => c.at));
  const hi = p.max ?? Math.max(...p.items.map((i) => i.end), ...(p.cursors ?? []).map((c) => c.at));
  const span = Math.max(1, hi - lo);
  const W = 460;
  const x = (v: number) => 22 + ((v - lo) / span) * (W - 44);
  const rows = p.items.map((it, i) => it.row ?? i);
  const top = p.cursors?.length ? 22 : 4;
  const text = (it: (typeof p.items)[number]) => it.label ?? `[${it.start}, ${it.end}]`;
  const width = (it: (typeof p.items)[number]) => Math.max(6, x(it.end) - x(it.start));
  const fits = (it: (typeof p.items)[number]) => textW(text(it), 11) + 8 < width(it);
  // A label beside a short bar can run into the next bar of the row. Then such labels go above their bars.
  const above = p.items.some((a, i) => !fits(a) && p.items.some((b, j) => i !== j && rows[i] === rows[j] && b.start >= a.end && x(b.start) < x(a.end) + textW(text(a), 11) + 8));
  const clampX = (at: number, s: string) => Math.min(W - textW(s, 11) / 2 - 2, Math.max(textW(s, 11) / 2 + 2, at));
  // Labels above that would touch each other move up a level.
  const levels = new Map<number, number>();
  if (above) {
    const mid = (i: number) => clampX(x(p.items[i].start) + width(p.items[i]) / 2, text(p.items[i]));
    const order = p.items.map((_, i) => i).filter((i) => !fits(p.items[i])).sort((a, b) => mid(a) - mid(b));
    for (const i of order) {
      let level = 0;
      while ([...levels].some(([j, l]) => l === level && rows[j] === rows[i] && Math.abs(mid(i) - mid(j)) < (textW(text(p.items[i]), 11) + textW(text(p.items[j]), 11)) / 2 + 4)) level++;
      levels.set(i, level);
    }
  }
  const lift = above ? 14 * (Math.max(0, ...levels.values()) + 1) : 0;
  const rowH = 30 + lift;
  const H = top + (Math.max(...rows) + 1) * rowH + 24;
  const stepRaw = span / 10;
  const mag = 10 ** Math.floor(Math.log10(Math.max(stepRaw, 0.1)));
  const step = Math.max(1, [1, 2, 5, 10].map((m) => m * mag).find((m) => m >= stepRaw) ?? 1);
  const ticks: number[] = [];
  for (let t = Math.ceil(lo / step) * step; t <= hi; t += step) ticks.push(t);
  return (
    <Frame w={W} h={H} label={p.label}>
      {ticks.map((t) => (
        <g key={t}>
          <line x1={x(t)} x2={x(t)} y1={top} y2={H - 18} strokeWidth={1} style={{ stroke: 'var(--border-hairline)' }} />
          <Txt x={x(t)} y={H - 8} size={10} color="var(--ink-muted)" weight={400}>
            {t}
          </Txt>
        </g>
      ))}
      {p.items.map((it, i) => {
        const w = width(it);
        const label = text(it);
        const inside = fits(it);
        const over = above && !inside;
        const flip = !inside && x(it.start) + w + textW(label, 11) + 8 > W;
        return (
          <g key={it.id ?? i} style={{ transform: `translate(${x(it.start)}px, ${top + rows[i] * rowH + lift}px)`, ...glide }}>
            <rect
              y={3}
              width={w}
              height={22}
              rx={5}
              strokeWidth={it.tone && it.tone !== 'idle' ? 2 : 1}
              strokeDasharray={toneDash(it.tone)}
              style={{ fill: toneFill(it.tone), stroke: TONE_VAR[it.tone ?? 'idle'], transition: 'width 380ms, fill 250ms' }}
            />
            <Txt x={over ? clampX(x(it.start) + w / 2, label) - x(it.start) : inside ? w / 2 : flip ? -5 : w + 5} y={over ? -4 - 14 * (levels.get(i) ?? 0) : 14.5} size={11} anchor={inside || over ? 'middle' : flip ? 'end' : 'start'} color={toneInk(it.tone)}>
              {label}
            </Txt>
          </g>
        );
      })}
      {p.cursors?.map((c, i) => (
        <g key={i} style={{ transform: `translate(${x(c.at)}px, 0)`, ...glide }}>
          <line y1={16} y2={H - 18} strokeWidth={2} strokeDasharray="5 4" style={{ stroke: 'var(--viz-compare)' }} />
          <Txt x={clampX(x(c.at), c.label ?? '') - x(c.at)} y={8} size={11} weight={700}>
            {c.label}
          </Txt>
        </g>
      ))}
    </Frame>
  );
}

function TextView({ p }: { p: TextPanel }) {
  return (
    <div className="min-w-0">
      {p.label && <p className="mb-1.5 font-sans text-xs font-medium text-ink-muted">{p.label}</p>}
      <p
        className="whitespace-pre-wrap rounded-md border px-3 py-2 font-mono text-[13px] text-ink"
        style={{
          borderColor: TONE_VAR[p.tone ?? 'idle'],
          borderStyle: toneDash(p.tone) ? 'dashed' : 'solid',
          background: toneFill(p.tone),
        }}
      >
        {p.value || '\u00a0'}
      </p>
    </div>
  );
}

export function PanelView({ panel }: { panel: Panel }) {
  switch (panel.kind) {
    case 'array':
      return <ArrayView p={panel} />;
    case 'list':
      return <ListView p={panel} />;
    case 'tree':
      return <TreeView p={panel} />;
    case 'graph':
      return <GraphView p={panel} />;
    case 'grid':
      return <GridView p={panel} />;
    case 'stack':
    case 'queue':
      return <StackView p={panel} />;
    case 'map':
      return <MapView p={panel} />;
    case 'intervals':
      return <IntervalView p={panel} />;
    case 'text':
      return <TextView p={panel} />;
  }
}
