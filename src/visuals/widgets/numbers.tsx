'use client';

import { Inline } from '../Inline';
import { useMemo, useState } from 'react';
import { z } from 'zod';
import { checkProps } from '../checkProps';
import { VisualFrame } from '../VisualFrame';
import { evaluate, formatQuantity } from './formula';

const EstimatorSchema = z.object({
  title: z.string().optional(),
  caption: z.string().optional(),
  inputs: z.array(
    z.strictObject({
      id: z.string().regex(/^[a-z]\w*$/i),
      label: z.string(),
      min: z.number(),
      max: z.number(),
      value: z.number(),
      step: z.number().optional(),
      unit: z.string().optional(),
      /** Slider moves in powers of ten; min and value must be above 0. */
      log: z.boolean().optional(),
    })
  ).min(1).max(6),
  outputs: z.array(
    z.strictObject({
      id: z.string().regex(/^[a-z]\w*$/i).optional(),
      label: z.string(),
      formula: z.string(),
      unit: z.string().optional(),
      /** What the number means for the design. */
      note: z.string().optional(),
      warnAbove: z.number().optional(),
    })
  ).min(1).max(6),
}).superRefine((p, ctx) => {
  const vars: Record<string, number> = Object.fromEntries(p.inputs.map((i) => [i.id, i.value]));
  p.inputs.forEach((i, k) => {
    if (i.value < i.min || i.value > i.max) ctx.addIssue({ code: 'custom', message: 'value is outside min–max', path: ['inputs', k] });
    if (i.log && i.min <= 0) ctx.addIssue({ code: 'custom', message: 'log sliders need min > 0', path: ['inputs', k] });
  });
  p.outputs.forEach((o, k) => {
    try {
      const v = evaluate(o.formula, vars);
      if (o.id) vars[o.id] = v;
    } catch (e) {
      ctx.addIssue({ code: 'custom', message: (e as Error).message, path: ['outputs', k, 'formula'] });
    }
  });
});
type EstimatorProps = z.infer<typeof EstimatorSchema>;

const nice = (x: number) => {
  const m = 10 ** Math.floor(Math.log10(x));
  return Math.round((x / m) * 10) / 10 * m;
};

/** Back-of-the-envelope numbers the reader can push around. */
export function Estimator(props: EstimatorProps) {
  checkProps('Estimator', EstimatorSchema, props);
  const { title = 'Estimate it', caption, inputs, outputs } = props;
  const [vals, setVals] = useState<Record<string, number>>(() => Object.fromEntries(inputs.map((i) => [i.id, i.value])));
  const results = useMemo(() => {
    const vars = { ...vals };
    return outputs.map((o) => {
      const v = evaluate(o.formula, vars);
      if (o.id) vars[o.id] = v;
      return v;
    });
  }, [vals, outputs]);

  return (
    <VisualFrame title={title} caption={caption}>
      <div className="grid gap-x-8 gap-y-5 px-5 py-5 grid-cols-[repeat(auto-fit,minmax(min(100%,16rem),1fr))]">
        <div className="space-y-4">
          {inputs.map((i) => (
            <label key={i.id} className="block font-sans text-sm text-ink-secondary">
              <span className="flex justify-between gap-3">
                {i.label}
                <span className="font-mono font-semibold tabular-nums text-ink">{formatQuantity(vals[i.id], i.unit)}</span>
              </span>
              <input
                type="range"
                min={i.log ? Math.log10(i.min) : i.min}
                max={i.log ? Math.log10(i.max) : i.max}
                step={i.log ? 0.05 : (i.step ?? (i.max - i.min) / 100)}
                value={i.log ? Math.log10(vals[i.id]) : vals[i.id]}
                onChange={(e) => {
                  const x = Number(e.target.value);
                  setVals((s) => ({ ...s, [i.id]: i.log ? nice(10 ** x) : x }));
                }}
                className="mt-1.5 w-full accent-accent"
              />
            </label>
          ))}
        </div>
        <dl className="space-y-3 md:border-l md:border-hairline md:pl-8">
          {outputs.map((o, k) => {
            const hot = o.warnAbove !== undefined && results[k] > o.warnAbove;
            return (
              <div key={o.label}>
                <dt className="font-sans text-sm text-ink-secondary">{o.label}</dt>
                <dd className={`font-mono text-xl font-semibold tabular-nums ${hot ? 'text-warn' : 'text-ink'}`}>
                  {hot && <span aria-hidden>▲ </span>}
                  {formatQuantity(results[k], o.unit)}
                </dd>
                {o.note && <dd className="font-sans text-xs leading-relaxed text-ink-muted"><Inline>{o.note}</Inline></dd>}
              </div>
            );
          })}
        </dl>
      </div>
    </VisualFrame>
  );
}

const BarCompareSchema = z.object({
  title: z.string(),
  caption: z.string().optional(),
  unit: z.string().optional(),
  /** Use when values span several orders of magnitude. */
  log: z.boolean().optional(),
  items: z.array(z.strictObject({
    label: z.string(),
    value: z.number().min(0),
    note: z.string().optional(),
    tone: z.enum(['idle', 'active', 'compare', 'done', 'bad', 'alt', 'mute']).optional(),
  })).min(2).max(12),
});

/** Horizontal bars for comparing a handful of magnitudes. */
export function BarCompare(props: z.infer<typeof BarCompareSchema>) {
  checkProps('BarCompare', BarCompareSchema, props);
  const { title, caption, unit, log, items } = props;
  const max = Math.max(...items.map((i) => i.value));
  const pos = items.map((i) => i.value).filter((v) => v > 0);
  const lo = Math.log10(Math.min(...pos)) - 0.4;
  const w = (v: number) => (v <= 0 ? 0 : log ? ((Math.log10(v) - lo) / (Math.log10(max) - lo)) * 100 : (v / max) * 100);
  return (
    <VisualFrame title={title} caption={caption}>
      <ul className="space-y-2.5 px-5 py-4">
        {items.map((i) => (
          <li key={i.label} title={`${i.label}: ${formatQuantity(i.value, unit)}`} className="grid grid-cols-[minmax(7rem,12rem)_1fr] items-center gap-4">
            <span className="font-sans text-sm leading-snug text-ink">
              {i.label}
              {i.note && <span className="block text-xs text-ink-muted"><Inline>{i.note}</Inline></span>}
            </span>
            <span className="flex items-center gap-2">
              <span className="h-4 rounded-r-[4px]" style={{ width: `${Math.max(0.6, w(i.value) * 0.8)}%`, background: `var(--viz-${i.tone ?? 'active'})` }} />
              <span className="shrink-0 font-mono text-xs font-semibold tabular-nums text-ink">{formatQuantity(i.value, unit)}</span>
            </span>
          </li>
        ))}
      </ul>
      {log && <p className="px-5 pb-3 font-sans text-xs text-ink-muted">Log scale: equal steps in length are equal multiples, not equal amounts.</p>}
    </VisualFrame>
  );
}
