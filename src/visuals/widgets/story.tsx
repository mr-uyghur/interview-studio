'use client';

import { Inline } from '../Inline';
import {
  AlertTriangle, ArrowRight, Check, ChevronLeft, ChevronRight, Clock, Database, Eye, Gauge, GitBranch, Key, Layers, Lightbulb,
  Lock, MessageSquare, Pause, Play, RefreshCw, RotateCcw, Scale, Search, Server, Shield, Target, TrendingUp, Users, X, Zap,
  type LucideIcon,
} from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { z } from 'zod';
import { checkProps } from '../checkProps';
import { TONE_VAR, toneDash, toneFill } from '../tones';
import type { Tone } from '../algo/types';
import { VisualFrame } from '../VisualFrame';

const ICONS = {
  alert: AlertTriangle, branch: GitBranch, chat: MessageSquare, check: Check, clock: Clock, database: Database, eye: Eye,
  gauge: Gauge, idea: Lightbulb, key: Key, layers: Layers, lock: Lock, money: Scale, refresh: RefreshCw, scale: Scale,
  search: Search, server: Server, shield: Shield, target: Target, trend: TrendingUp, users: Users, zap: Zap,
} satisfies Record<string, LucideIcon>;

const KeyIdeasSchema = z.object({
  items: z.array(z.strictObject({
    icon: z.enum(Object.keys(ICONS) as [keyof typeof ICONS, ...Array<keyof typeof ICONS>]),
    title: z.string().max(48),
    text: z.string().max(170),
  })).min(2).max(4),
});

/** The lesson in three or four glanceable tiles. */
export function KeyIdeas(props: z.infer<typeof KeyIdeasSchema>) {
  checkProps('KeyIdeas', KeyIdeasSchema, props);
  return (
    <ul className="visual-wide my-7 grid gap-3 sm:grid-cols-[repeat(auto-fit,minmax(13rem,1fr))]">
      {props.items.map((i) => {
        const Icon = ICONS[i.icon];
        return (
          <li key={i.title} className="rounded-xl border border-hairline bg-surface p-4">
            <Icon className="h-5 w-5 text-accent" aria-hidden />
            <p className="mt-2.5 font-sans text-sm font-semibold leading-snug text-ink"><Inline>{i.title}</Inline></p>
            <p className="mt-1 font-sans text-sm leading-relaxed text-ink-secondary"><Inline>{i.text}</Inline></p>
          </li>
        );
      })}
    </ul>
  );
}

const ApproachesSchema = z.object({
  title: z.string().optional(),
  items: z.array(z.strictObject({
    name: z.string().max(44),
    /** breaks: fails the requirement. works: fine at modest scale. scales: what you would defend. */
    verdict: z.enum(['breaks', 'works', 'scales']),
    how: z.string().max(520),
    good: z.array(z.string().max(130)).max(4).optional(),
    bad: z.array(z.string().max(130)).max(4).optional(),
    /** When this is the right pick. */
    pick: z.string().max(180).optional(),
  })).min(2).max(5),
});
const VERDICT = {
  breaks: { label: 'Breaks', tone: 'bad' as Tone, Icon: X },
  works: { label: 'Works', tone: 'compare' as Tone, Icon: Check },
  scales: { label: 'Holds up', tone: 'done' as Tone, Icon: TrendingUp },
};

/** Options for one design decision, compared side by side instead of in paragraphs. */
export function Approaches(props: z.infer<typeof ApproachesSchema>) {
  checkProps('Approaches', ApproachesSchema, props);
  const [i, setI] = useState(0);
  const it = props.items[i];
  return (
    <VisualFrame title={props.title}>
      <div role="tablist" aria-label={props.title ?? 'Approaches'} className="grid border-b border-hairline sm:grid-flow-col sm:auto-cols-fr">
        {props.items.map((a, k) => {
          const v = VERDICT[a.verdict];
          return (
            <button key={a.name} type="button" role="tab" aria-selected={k === i} onClick={() => setI(k)} className={`flex flex-col gap-1 border-b-2 px-4 py-3 text-left transition-colors ${k === i ? 'bg-subtle' : 'hover:bg-subtle/60'}`} style={{ borderBottomColor: k === i ? TONE_VAR[v.tone] : 'transparent' }}>
              <span className="inline-flex items-center gap-1 font-sans text-xs font-semibold" style={{ color: TONE_VAR[v.tone] }}>
                <v.Icon className="h-3.5 w-3.5" aria-hidden />
                {v.label}
              </span>
              <span className="font-sans text-sm font-semibold leading-snug text-ink">{a.name}</span>
            </button>
          );
        })}
      </div>
      <div role="tabpanel" className="px-5 py-4">
        <p className="max-w-measure font-sans text-[0.9375rem] leading-relaxed text-ink-secondary"><Inline>{it.how}</Inline></p>
        {(it.good || it.bad) && (
          <div className="mt-3 grid gap-x-8 gap-y-3 grid-cols-[repeat(auto-fit,minmax(min(100%,13rem),1fr))]">
            {([['good', it.good, Check, 'done'], ['bad', it.bad, X, 'bad']] as const).map(([k, list, Icon, tone]) =>
              list?.length ? (
                <ul key={k} className="space-y-1.5">
                  {list.map((s) => (
                    <li key={s} className="flex gap-2 font-sans text-sm leading-relaxed text-ink-secondary">
                      <Icon className="mt-1 h-3.5 w-3.5 shrink-0" style={{ color: TONE_VAR[tone] }} aria-label={k === 'good' ? 'Strength' : 'Weakness'} />
                      <span><Inline>{s}</Inline></span>
                    </li>
                  ))}
                </ul>
              ) : null
            )}
          </div>
        )}
        {it.pick && (
          <p className="mt-3.5 rounded-lg bg-accent-soft px-3.5 py-2.5 font-sans text-sm leading-relaxed text-ink">
            <strong className="font-semibold">Pick it when:</strong> <Inline>{it.pick}</Inline>
          </p>
        )}
      </div>
    </VisualFrame>
  );
}

const SequenceSchema = z.object({
  title: z.string().optional(),
  caption: z.string().optional(),
  actors: z.array(z.strictObject({ id: z.string(), label: z.string().max(22) })).min(2).max(6),
  steps: z.array(z.strictObject({
    from: z.string(),
    /** Same as `from` for work inside one actor. */
    to: z.string(),
    text: z.string().max(46),
    note: z.string().max(240).optional(),
    tone: z.enum(['idle', 'active', 'compare', 'done', 'bad', 'alt', 'mute']).optional(),
    dashed: z.boolean().optional(),
    /** Shared values after this step, e.g. { balance: 100 }. */
    state: z.record(z.string(), z.union([z.string(), z.number(), z.boolean(), z.null()])).optional(),
  })).min(2).max(16),
}).superRefine((p, ctx) => {
  const ids = new Set(p.actors.map((a) => a.id));
  p.steps.forEach((s, i) => {
    for (const k of ['from', 'to'] as const) if (!ids.has(s[k])) ctx.addIssue({ code: 'custom', message: `unknown actor "${s[k]}"`, path: ['steps', i, k] });
  });
});

/** Who does what, in order. Good for protocols, retries and thread interleavings. */
export function SequencePlayer(props: z.infer<typeof SequenceSchema>) {
  checkProps('SequencePlayer', SequenceSchema, props);
  const { title, caption, actors, steps } = props;
  const [at, setAt] = useState(0);
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    if (!playing) return;
    if (at >= steps.length - 1) {
      setPlaying(false);
      return;
    }
    const t = setTimeout(() => setAt(at + 1), 1500 + (steps[at].note?.length ?? 0) * 22);
    return () => clearTimeout(t);
  }, [playing, at, steps]);
  const CW = Math.max(150, Math.min(230, 860 / actors.length));
  const RH = 46;
  const W = CW * actors.length;
  const H = 52 + steps.length * RH + 8;
  const x = (id: string) => (actors.findIndex((a) => a.id === id) + 0.5) * CW;
  const cur = steps[at];
  const state = [...steps.slice(0, at + 1)].reverse().find((s) => s.state)?.state;
  const btn = 'rounded-md border border-hairline p-1.5 text-ink-secondary hover:text-ink disabled:opacity-40';
  return (
    <VisualFrame title={title} caption={caption}>
      <div className="overflow-x-auto px-3 pt-3">
        <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} style={{ maxWidth: '100%', height: 'auto', minWidth: Math.min(W, 520), display: 'block', margin: '0 auto' }} role="img" aria-label={title ?? 'Sequence diagram'}>
          <defs>
            <marker id="seq-arrow" viewBox="0 0 8 8" refX="7.5" refY="4" markerWidth="8" markerHeight="8" orient="auto">
              <path d="M0 0 L8 4 L0 8 Z" fill="context-stroke" />
            </marker>
          </defs>
          {actors.map((a) => (
            <g key={a.id}>
              <line x1={x(a.id)} x2={x(a.id)} y1={38} y2={H} strokeWidth={1} style={{ stroke: 'var(--border-strong)' }} />
              <rect x={x(a.id) - CW / 2 + 10} y={6} width={CW - 20} height={32} rx={8} style={{ fill: 'var(--surface-subtle)', stroke: 'var(--border-strong)' }} />
              <text x={x(a.id)} y={26} textAnchor="middle" fontSize={13} fontWeight={650} style={{ fill: 'var(--ink-primary)' }}>{a.label}</text>
            </g>
          ))}
          {steps.map((s, i) => {
            const y = 52 + i * RH + 28;
            const a = x(s.from);
            const b = x(s.to);
            const shown = i <= at;
            const now = i === at;
            const color = TONE_VAR[s.tone ?? 'active'];
            const mid = (a + b) / 2;
            return (
              <g key={i} onClick={() => { setPlaying(false); setAt(i); }} style={{ opacity: now ? 1 : shown ? 0.72 : 0.16, transition: 'opacity 300ms', cursor: 'pointer' }}>
                <rect x={0} y={y - 28} width={W} height={RH} style={{ fill: now ? 'color-mix(in oklab, var(--accent-primary) 9%, transparent)' : 'transparent' }} />
                {a === b ? (
                  <>
                    <circle cx={a} cy={y - 5} r={6} style={{ fill: color }} />
                    <text x={a + (a > W - CW ? -12 : 12)} y={y - 1} textAnchor={a > W - CW ? 'end' : 'start'} fontSize={12} fontWeight={600} style={{ fill: 'var(--ink-primary)', paintOrder: 'stroke', stroke: 'var(--surface-card)', strokeWidth: 4 }}>{s.text}</text>
                  </>
                ) : (
                  <>
                    <line x1={a} x2={b + (b > a ? -3 : 3)} y1={y} y2={y} strokeWidth={now ? 2.6 : 1.8} strokeDasharray={s.dashed || s.tone === 'bad' ? '6 4' : undefined} markerEnd="url(#seq-arrow)" style={{ stroke: color }} />
                    <text x={mid} y={y - 8} textAnchor="middle" fontSize={12} fontWeight={600} style={{ fill: 'var(--ink-primary)', paintOrder: 'stroke', stroke: 'var(--surface-card)', strokeWidth: 4 }}>{s.text}</text>
                  </>
                )}
              </g>
            );
          })}
        </svg>
      </div>
      <div className="flex items-start gap-3 border-t border-hairline px-5 py-3">
        <div className="min-h-12 flex-1" aria-live="polite">
          <p className="font-sans text-sm leading-relaxed text-ink"><Inline>{cur.note ?? cur.text}</Inline></p>
          {state && (
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {Object.entries(state).map(([k, v]) => (
                <span key={k} className="rounded-md bg-subtle px-2 py-0.5 font-mono text-xs text-ink-muted">{k} <strong className="text-ink">{String(v)}</strong></span>
              ))}
            </div>
          )}
        </div>
        <div className="flex shrink-0 gap-1">
          <button type="button" className={btn} aria-label="Previous step" disabled={at === 0} onClick={() => { setPlaying(false); setAt(at - 1); }}><ChevronLeft className="h-4 w-4" aria-hidden /></button>
          <button type="button" aria-label={playing ? 'Pause' : 'Play'} onClick={() => { if (at === steps.length - 1) setAt(0); setPlaying((p) => !p); }} className="rounded-md bg-accent p-1.5 text-canvas">{playing ? <Pause className="h-4 w-4" aria-hidden /> : <Play className="h-4 w-4" aria-hidden />}</button>
          <button type="button" className={btn} aria-label="Next step" disabled={at === steps.length - 1} onClick={() => { setPlaying(false); setAt(at + 1); }}><ChevronRight className="h-4 w-4" aria-hidden /></button>
        </div>
      </div>
    </VisualFrame>
  );
}

const StateFlowSchema = z.object({
  title: z.string().optional(),
  caption: z.string().optional(),
  start: z.string(),
  states: z.array(z.strictObject({
    id: z.string(),
    label: z.string().max(20),
    /** [column, row], columns 0–4, rows 0–3. */
    at: z.tuple([z.number().min(0).max(5), z.number().min(0).max(4)]),
    note: z.string().max(200).optional(),
    tone: z.enum(['idle', 'active', 'compare', 'done', 'bad', 'alt', 'mute']).optional(),
  })).min(2).max(12),
  moves: z.array(z.strictObject({ from: z.string(), to: z.string(), label: z.string().max(34) })).min(1).max(24),
}).superRefine((p, ctx) => {
  const ids = new Set(p.states.map((s) => s.id));
  if (!ids.has(p.start)) ctx.addIssue({ code: 'custom', message: `unknown state "${p.start}"`, path: ['start'] });
  p.moves.forEach((m, i) => { for (const k of ['from', 'to'] as const) if (!ids.has(m[k])) ctx.addIssue({ code: 'custom', message: `unknown state "${m[k]}"`, path: ['moves', i, k] }); });
});

/** A state machine the reader drives by choosing the next event. */
export function StateFlow(props: z.infer<typeof StateFlowSchema>) {
  checkProps('StateFlow', StateFlowSchema, props);
  const { title, caption, start, states, moves } = props;
  const [path, setPath] = useState([start]);
  const cur = states.find((s) => s.id === path[path.length - 1])!;
  const next = moves.filter((m) => m.from === cur.id);
  const CW = 168, RH = 92, NW = 126, NH = 42;
  const cols = Math.max(...states.map((s) => s.at[0]));
  const rows = Math.max(...states.map((s) => s.at[1]));
  const W = cols * CW + NW + 24, H = rows * RH + NH + 28;
  const p = (id: string) => { const s = states.find((q) => q.id === id)!; return { x: 12 + s.at[0] * CW + NW / 2, y: 14 + s.at[1] * RH + NH / 2 }; };
  return (
    <VisualFrame title={title} caption={caption}>
      <div className="overflow-x-auto p-3">
        <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} style={{ maxWidth: '100%', height: 'auto', minWidth: W * 0.72, display: 'block', margin: '0 auto' }} role="img" aria-label={title ?? 'State machine'}>
          <defs><marker id="sf-arrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L8 4 L0 8 Z" fill="context-stroke" /></marker></defs>
          {moves.map((m, i) => {
            const a = p(m.from), b = p(m.to);
            const open = m.from === cur.id;
            const stroke = open ? 'var(--accent-primary)' : 'var(--border-strong)';
            if (m.from === m.to) return <path key={i} d={`M${a.x - 14} ${a.y - NH / 2} C${a.x - 24} ${a.y - NH} ${a.x + 24} ${a.y - NH} ${a.x + 14} ${a.y - NH / 2 - 2}`} fill="none" strokeWidth={1.6} markerEnd="url(#sf-arrow)" style={{ stroke }} />;
            const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy);
            const twin = moves.some((o) => o.from === m.to && o.to === m.from);
            const blocked = !twin && states.some((s) => s.id !== m.from && s.id !== m.to && (() => { const q = p(s.id); const t = ((q.x - a.x) * dx + (q.y - a.y) * dy) / (len * len); return t > 0 && t < 1 && Math.hypot(q.x - a.x - t * dx, q.y - a.y - t * dy) < 24; })());
            const bend = twin ? 16 : blocked ? 58 : 0;
            const cx = (a.x + b.x) / 2 - (dy / len) * bend, cy = (a.y + b.y) / 2 + (dx / len) * bend;
            const clip = (o: { x: number; y: number }, tx: number, ty: number, pad: number) => { const ex = tx - o.x, ey = ty - o.y; const k = Math.min(ex ? (NW / 2 + pad) / Math.abs(ex) : 9, ey ? (NH / 2 + pad) / Math.abs(ey) : 9, 1); return { x: o.x + ex * k, y: o.y + ey * k }; };
            const s = clip(a, cx, cy, 0), e = clip(b, cx, cy, 4);
            return <path key={i} d={`M${s.x} ${s.y} Q${cx} ${cy} ${e.x} ${e.y}`} fill="none" strokeWidth={open ? 2.4 : 1.4} markerEnd="url(#sf-arrow)" style={{ stroke, transition: 'stroke 250ms' }} />;
          })}
          {states.map((s) => {
            const q = p(s.id), here = s.id === cur.id, tone: Tone = s.tone ?? 'active';
            return (
              <g key={s.id} transform={`translate(${q.x - NW / 2}, ${q.y - NH / 2})`}>
                <rect width={NW} height={NH} rx={21} strokeWidth={here ? 3 : 1.3} strokeDasharray={toneDash(tone)} style={{ fill: here ? toneFill(tone) : 'var(--surface-card)', stroke: here || path.includes(s.id) ? TONE_VAR[tone] : 'var(--border-strong)', transition: 'all 250ms' }} />
                <text x={NW / 2} y={NH / 2 + 4.5} textAnchor="middle" fontSize={s.label.length > 14 ? 11 : 13} fontWeight={650} style={{ fill: 'var(--ink-primary)' }}>{s.label}</text>
              </g>
            );
          })}
        </svg>
      </div>
      <div className="border-t border-hairline px-5 py-3">
        <p className="min-h-6 font-sans text-sm leading-relaxed text-ink" aria-live="polite"><strong className="font-semibold">{cur.label}.</strong> <Inline>{cur.note}</Inline></p>
        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          {next.length ? next.map((m) => (
            <button key={m.label + m.to} type="button" onClick={() => setPath((h) => [...h, m.to])} className="inline-flex items-center gap-1.5 rounded-md bg-accent px-2.5 py-1 font-sans text-xs font-semibold text-canvas">{m.label}<ArrowRight className="h-3 w-3" aria-hidden /></button>
          )) : <span className="font-sans text-xs text-ink-muted">End state.</span>}
          {path.length > 1 && <button type="button" onClick={() => setPath([start])} className="inline-flex items-center gap-1 rounded-md px-2 py-1 font-sans text-xs text-ink-muted hover:text-ink"><RotateCcw className="h-3 w-3" aria-hidden />Start over</button>}
        </div>
      </div>
    </VisualFrame>
  );
}

const DecisionSchema = z.object({
  title: z.string().optional(),
  start: z.string(),
  nodes: z.record(z.string(), z.union([
    z.strictObject({ ask: z.string().max(150), options: z.array(z.strictObject({ label: z.string().max(60), to: z.string() })).min(2).max(4) }),
    z.strictObject({ answer: z.string().max(60), why: z.string().max(300) }),
  ])),
}).superRefine((p, ctx) => {
  const need = [p.start, ...Object.values(p.nodes).flatMap((n) => ('options' in n ? n.options.map((o) => o.to) : []))];
  need.forEach((id) => { if (!p.nodes[id]) ctx.addIssue({ code: 'custom', message: `unknown node "${id}"`, path: ['nodes'] }); });
});

/** "Which one should I use?" as a couple of clicks. */
export function DecisionPath(props: z.infer<typeof DecisionSchema>) {
  checkProps('DecisionPath', DecisionSchema, props);
  const [trail, setTrail] = useState<Array<{ id: string; picked?: string }>>([{ id: props.start }]);
  const cur = props.nodes[trail[trail.length - 1].id];
  return (
    <VisualFrame title={props.title ?? 'Which one fits?'}>
      <div className="px-5 py-4" aria-live="polite">
        {trail.length > 1 && (
          <ol className="mb-3 space-y-1">
            {trail.slice(0, -1).map((t, i) => {
              const n = props.nodes[t.id];
              return 'ask' in n ? <li key={i} className="font-sans text-sm text-ink-muted"><Inline>{n.ask}</Inline> <button type="button" onClick={() => setTrail((h) => [...h.slice(0, i), { id: t.id }])} className="font-semibold text-accent underline-offset-2 hover:underline">{t.picked}</button></li> : null;
            })}
          </ol>
        )}
        {'ask' in cur ? (
          <>
            <p className="font-sans text-base font-semibold text-ink"><Inline>{cur.ask}</Inline></p>
            <div className="mt-3 flex flex-wrap gap-2">
              {cur.options.map((o) => (
                <button key={o.label} type="button" onClick={() => setTrail((h) => [...h.slice(0, -1), { id: h[h.length - 1].id, picked: o.label }, { id: o.to }])} className="rounded-lg border border-hairline bg-subtle px-3.5 py-2 text-left font-sans text-sm font-medium text-ink transition-colors hover:border-accent">{o.label}</button>
              ))}
            </div>
          </>
        ) : (
          <div className="rounded-lg bg-accent-soft px-4 py-3">
            <p className="font-sans text-base font-semibold text-ink"><Inline>{cur.answer}</Inline></p>
            <p className="mt-1 font-sans text-sm leading-relaxed text-ink-secondary"><Inline>{cur.why}</Inline></p>
            <button type="button" onClick={() => setTrail([{ id: props.start }])} className="mt-2 inline-flex items-center gap-1 font-sans text-xs font-medium text-accent"><RotateCcw className="h-3 w-3" aria-hidden />Try another path</button>
          </div>
        )}
      </div>
    </VisualFrame>
  );
}

const FlipSchema = z.object({
  title: z.string().optional(),
  cards: z.array(z.strictObject({ front: z.string().max(140), back: z.string().max(280) })).min(2).max(9),
});

/** Quick self-test cards. */
export function FlipCards(props: z.infer<typeof FlipSchema>) {
  checkProps('FlipCards', FlipSchema, props);
  const [open, setOpen] = useState<Record<number, boolean>>({});
  return (
    <div className="visual-wide my-8">
      {props.title && <p className="mb-2 font-sans text-sm font-semibold text-ink">{props.title}</p>}
      <div className="grid gap-3 grid-cols-[repeat(auto-fit,minmax(min(100%,13rem),1fr))]">
        {props.cards.map((c, i) => (
          <button key={c.front} type="button" aria-expanded={!!open[i]} onClick={() => setOpen((o) => ({ ...o, [i]: !o[i] }))} className={`min-h-28 rounded-xl border p-4 text-left transition-colors ${open[i] ? 'border-accent/50 bg-accent-soft' : 'border-hairline bg-surface hover:border-strong'}`}>
            <span className="block font-sans text-sm font-semibold leading-snug text-ink"><Inline>{c.front}</Inline></span>
            <span className={`mt-2 block font-sans text-sm leading-relaxed ${open[i] ? 'text-ink-secondary' : 'text-ink-muted'}`}><Inline>{open[i] ? c.back : 'Answer in your head, then tap.'}</Inline></span>
          </button>
        ))}
      </div>
    </div>
  );
}

/** A question the reader should attempt before opening the answer. */
export function TryFirst({ question, children }: { question: string; children?: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="my-7 max-w-measure rounded-xl border border-hairline bg-surface px-5 py-4">
      <p className="font-sans text-base font-semibold leading-snug text-ink"><Inline>{question}</Inline></p>
      {open ? (
        <div className="mt-2 font-sans text-[0.9375rem] leading-relaxed text-ink-secondary [&_p]:my-2 [&_p]:max-w-none [&_p]:font-sans [&_p]:text-[0.9375rem] [&_p]:leading-relaxed">{children}</div>
      ) : (
        <button type="button" onClick={() => setOpen(true)} className="mt-2.5 rounded-md bg-accent px-3 py-1.5 font-sans text-xs font-semibold text-canvas">Show the answer</button>
      )}
    </div>
  );
}

const ClassMapSchema = z.object({
  title: z.string().optional(),
  caption: z.string().optional(),
  classes: z.array(z.strictObject({
    id: z.string(),
    name: z.string().max(28),
    kind: z.enum(['class', 'interface', 'enum', 'abstract']).optional(),
    job: z.string().max(110),
    fields: z.array(z.string().max(48)).max(8).optional(),
    methods: z.array(z.string().max(56)).max(8).optional(),
  })).min(2).max(9),
  links: z.array(z.strictObject({ from: z.string(), to: z.string(), kind: z.enum(['owns', 'uses', 'implements', 'extends']), note: z.string().max(60).optional() })),
}).superRefine((p, ctx) => {
  const ids = new Set(p.classes.map((c) => c.id));
  p.links.forEach((l, i) => { for (const k of ['from', 'to'] as const) if (!ids.has(l[k])) ctx.addIssue({ code: 'custom', message: `unknown class "${l[k]}"`, path: ['links', i, k] }); });
});

/** Classes with their responsibilities. Selecting one highlights everything it touches. */
export function ClassMap(props: z.infer<typeof ClassMapSchema>) {
  checkProps('ClassMap', ClassMapSchema, props);
  const [sel, setSel] = useState<string | null>(null);
  const name = (id: string) => props.classes.find((c) => c.id === id)!.name;
  const near = new Set(props.links.filter((l) => l.from === sel || l.to === sel).flatMap((l) => [l.from, l.to]));
  return (
    <VisualFrame title={props.title} caption={props.caption}>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,11.5rem),1fr))] gap-3 p-4">
        {props.classes.map((c) => {
          const on = sel === c.id, rel = near.has(c.id) && !on;
          return (
            <button key={c.id} type="button" aria-pressed={on} onClick={() => setSel(on ? null : c.id)} className="flex flex-col items-stretch justify-start overflow-hidden rounded-lg border bg-surface text-left transition-all" style={{ borderColor: on ? 'var(--accent-primary)' : rel ? 'var(--viz-active)' : 'var(--border-hairline)', borderWidth: on || rel ? 2 : 1, opacity: sel && !on && !rel ? 0.45 : 1 }}>
              <span className="block border-b border-hairline bg-subtle px-3 py-2">
                {c.kind && c.kind !== 'class' && <span className="block font-sans text-[11px] text-ink-muted">{c.kind}</span>}
                <span className="block break-words font-mono text-sm font-bold text-ink">{c.name}</span>
                <span className="mt-0.5 block font-sans text-xs leading-snug text-ink-secondary"><Inline>{c.job}</Inline></span>
              </span>
              {[c.fields, c.methods].map((list, i) => list?.length ? (
                <span key={i} className={`block px-3 py-2 ${i && c.fields?.length ? 'border-t border-hairline' : ''}`}>
                  {list.map((f) => <span key={f} className={`block break-words font-mono text-xs leading-relaxed ${i ? 'text-ink' : 'text-ink-muted'}`}>{f}</span>)}
                </span>
              ) : null)}
            </button>
          );
        })}
      </div>
      <ul className="flex flex-wrap gap-x-5 gap-y-1.5 border-t border-hairline px-5 py-3">
        {props.links.map((l, i) => {
          const on = !sel || l.from === sel || l.to === sel;
          return <li key={i} className="font-sans text-xs text-ink-secondary" style={{ opacity: on ? 1 : 0.35 }}><strong className="font-semibold text-ink">{name(l.from)}</strong> {l.kind} <strong className="font-semibold text-ink">{name(l.to)}</strong>{l.note ? <> (<Inline>{l.note}</Inline>)</> : null}</li>;
        })}
      </ul>
    </VisualFrame>
  );
}

const StepsSchema = z.object({
  items: z.array(z.strictObject({ title: z.string().max(60), text: z.string().max(320), time: z.string().max(16).optional() })).min(2).max(8),
});

/** An ordered procedure with optional time boxes. */
export function Steps(props: z.infer<typeof StepsSchema>) {
  checkProps('Steps', StepsSchema, props);
  return (
    <ol className="my-7 max-w-measure">
      {props.items.map((s, i) => (
        <li key={s.title} className="relative flex gap-4 pb-5 last:pb-0">
          {i < props.items.length - 1 && <span className="absolute left-[15px] top-8 h-[calc(100%-2rem)] w-px bg-hairline" aria-hidden />}
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-accent-soft font-mono text-sm font-bold text-accent">{i + 1}</span>
          <span className="pt-1">
            <span className="font-sans text-[0.9375rem] font-semibold text-ink"><Inline>{s.title}</Inline>{s.time && <span className="ml-2 font-mono text-xs font-medium text-ink-muted">{s.time}</span>}</span>
            <span className="mt-0.5 block font-sans text-[0.9375rem] leading-relaxed text-ink-secondary"><Inline>{s.text}</Inline></span>
          </span>
        </li>
      ))}
    </ol>
  );
}

/** The same code in Python and TypeScript. */
export function CodeTabs({ python, typescript, title }: { python: string; typescript: string; title?: string }) {
  checkProps('CodeTabs', z.object({ python: z.string().min(1), typescript: z.string().min(1) }), { python, typescript });
  const [lang, setLang] = useState<'python' | 'typescript'>('python');
  return (
    <VisualFrame title={title ?? 'Code'} actions={(['python', 'typescript'] as const).map((l) => (
      <button key={l} type="button" aria-pressed={lang === l} onClick={() => setLang(l)} className={`rounded-md px-2.5 py-1 font-sans text-xs font-medium ${lang === l ? 'bg-accent text-canvas' : 'bg-subtle text-ink-secondary'}`}>{l === 'python' ? 'Python' : 'TypeScript'}</button>
    ))}>
      <pre className="overflow-x-auto px-5 py-4 font-mono text-[0.8125rem] leading-relaxed text-ink"><code>{(lang === 'python' ? python : typescript).trim()}</code></pre>
    </VisualFrame>
  );
}
