import { z } from 'zod';

export const NODE_KINDS = [
  'client', 'mobile', 'gateway', 'lb', 'service', 'worker', 'db', 'cache', 'queue', 'stream',
  'blob', 'cdn', 'search', 'coordinator', 'scheduler', 'model', 'external', 'notify',
] as const;
export type NodeKind = (typeof NODE_KINDS)[number];

export const ArchNodeSchema = z.strictObject({
  id: z.string(),
  kind: z.enum(NODE_KINDS),
  label: z.string().max(26),
  /** One short line, e.g. the product or the key it stores. */
  sub: z.string().max(34).optional(),
  /** [column, row]. Columns run left to right (0–6), rows top to bottom (0–4). Fractions allowed. */
  at: z.tuple([z.number().min(0).max(7), z.number().min(0).max(5)]),
  /** Draw as this many copies (replicas, partitions, pool). */
  copies: z.number().int().min(1).max(5).optional(),
  /** Appears from this stage on (index into `stages`). */
  since: z.number().int().min(0).optional(),
  /** Disappears after this stage. */
  until: z.number().int().min(0).optional(),
  /** What it does and why it is here. Shown when the reader selects it. */
  why: z.string().max(260).optional(),
});

export const ArchEdgeSchema = z.strictObject({
  from: z.string(),
  to: z.string(),
  label: z.string().max(28).optional(),
  /** Asynchronous or background link. */
  dashed: z.boolean().optional(),
  since: z.number().int().min(0).optional(),
  until: z.number().int().min(0).optional(),
});

export const ArchFlowStepSchema = z.strictObject({
  from: z.string(),
  to: z.string(),
  /** What happens in this hop. One short sentence. */
  say: z.string().max(220),
  /** Text carried by the packet. */
  packet: z.string().max(22).optional(),
  tone: z.enum(['ok', 'slow', 'fail', 'async']).optional(),
  /** Nodes that are down during this step. */
  down: z.array(z.string()).optional(),
});

export const ArchFlowSchema = z.strictObject({
  title: z.string().optional(),
  caption: z.string().optional(),
  nodes: z.array(ArchNodeSchema).min(2).max(18),
  edges: z.array(ArchEdgeSchema),
  /** Names of the design's versions, simplest first. */
  stages: z.array(z.string()).max(6).optional(),
  flows: z
    .array(
      z.strictObject({
        id: z.string(),
        label: z.string().max(32),
        /** Switch the diagram to this stage when the flow is picked. */
        stage: z.number().int().min(0).optional(),
        steps: z.array(ArchFlowStepSchema).min(1).max(12),
      })
    )
    .max(6)
    .optional(),
  height: z.number().optional(),
}).superRefine((d, ctx) => {
  const ids = new Set(d.nodes.map((n) => n.id));
  const miss = (id: string, path: (string | number)[]) => {
    if (!ids.has(id)) ctx.addIssue({ code: 'custom', message: `unknown node "${id}"`, path });
  };
  if (ids.size !== d.nodes.length) ctx.addIssue({ code: 'custom', message: 'duplicate node id', path: ['nodes'] });
  d.edges.forEach((e, i) => { miss(e.from, ['edges', i, 'from']); miss(e.to, ['edges', i, 'to']); });
  const last = (d.stages?.length ?? 1) - 1;
  d.nodes.forEach((n, i) => {
    if ((n.since ?? 0) > last) ctx.addIssue({ code: 'custom', message: `since ${n.since} has no stage`, path: ['nodes', i] });
    for (let j = 0; j < i; j++) {
      const m = d.nodes[j];
      const together = (n.since ?? 0) <= (m.until ?? last) && (m.since ?? 0) <= (n.until ?? last);
      if (together && Math.abs(n.at[0] - m.at[0]) < 0.95 && Math.abs(n.at[1] - m.at[1]) < 0.8) {
        ctx.addIssue({ code: 'custom', message: `"${n.id}" overlaps "${m.id}"; keep nodes 1 column or 0.8 rows apart`, path: ['nodes', i, 'at'] });
      }
    }
  });
  d.flows?.forEach((f, i) => {
    const stage = f.stage ?? last;
    const visible = (id: string) => {
      const n = d.nodes.find((x) => x.id === id);
      return !n || ((n.since ?? 0) <= stage && stage <= (n.until ?? last));
    };
    f.steps.forEach((s, j) => {
      miss(s.from, ['flows', i, 'steps', j, 'from']);
      miss(s.to, ['flows', i, 'steps', j, 'to']);
      for (const id of [s.from, s.to]) {
        if (!visible(id)) ctx.addIssue({ code: 'custom', message: `"${id}" is not on screen at stage ${stage}`, path: ['flows', i, 'steps', j] });
      }
      const linked = d.edges.some((e) =>
        ((e.from === s.from && e.to === s.to) || (e.from === s.to && e.to === s.from)) &&
        (e.since ?? 0) <= stage && stage <= (e.until ?? last));
      if (!linked && s.from !== s.to) {
        ctx.addIssue({ code: 'custom', message: `flow "${f.id}" goes ${s.from} → ${s.to}, but no edge joins them at stage ${stage}`, path: ['flows', i, 'steps', j] });
      }
      s.down?.forEach((id) => miss(id, ['flows', i, 'steps', j, 'down']));
    });
  });
});

export type ArchNode = z.infer<typeof ArchNodeSchema>;
export type ArchEdge = z.infer<typeof ArchEdgeSchema>;
export type ArchStep = z.infer<typeof ArchFlowStepSchema>;
export type ArchFlowProps = z.infer<typeof ArchFlowSchema>;

/** For each labelled edge, the point along it (0 to 1) where its label covers no box and no other label. */
export function placeEdgeLabels(nodes: ArchNode[], edges: ArchEdge[]): Map<ArchEdge, number> {
  const byId = new Map(nodes.map((n) => [n.id, n.at]));
  const spots = new Map<ArchEdge, number>();
  const boxes = nodes.map((n) => ({ c: n.at[0], r: n.at[1], w: 0.42, h: 0.3 }));
  for (const e of edges) {
    const a = byId.get(e.from);
    const b = byId.get(e.to);
    if (!e.label || !a || !b) continue;
    const w = e.label.length * 0.019;
    let best = { t: 0.5, clash: Infinity };
    for (const t of [0.5, 0.42, 0.58, 0.35, 0.65, 0.28, 0.72]) {
      const c = a[0] + (b[0] - a[0]) * t;
      const r = a[1] + (b[1] - a[1]) * t - 0.08;
      const clash = boxes.reduce((sum, x) => {
        const over = Math.min(x.w + w - Math.abs(x.c - c), 2 * w);
        const down = x.h + 0.06 - Math.abs(x.r - r);
        return over > 0 && down > 0 ? sum + over * down : sum;
      }, 0);
      if (clash < best.clash - 1e-6) best = { t, clash };
    }
    spots.set(e, best.t);
    boxes.push({ c: a[0] + (b[0] - a[0]) * best.t, r: a[1] + (b[1] - a[1]) * best.t - 0.08, w, h: 0.07 });
  }
  return spots;
}

export const STEP_COLOR = {
  ok: '#2DD4BF',
  slow: '#D98A0B',
  fail: '#E5486B',
  async: '#9B7BEA',
} as const;

export const KIND_COLOR: Record<NodeKind, string> = {
  client: '#8FA3C4', mobile: '#8FA3C4', external: '#7B869B',
  gateway: '#3B9CF0', lb: '#3B9CF0', cdn: '#3B9CF0',
  service: '#2BA8A0', worker: '#2BA8A0', scheduler: '#2BA8A0', model: '#2BA8A0', notify: '#2BA8A0',
  db: '#9B7BEA', blob: '#9B7BEA', search: '#9B7BEA', coordinator: '#9B7BEA',
  cache: '#D98A0B', queue: '#D98A0B', stream: '#D98A0B',
};
