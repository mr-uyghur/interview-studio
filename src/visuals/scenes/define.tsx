'use client';

import { Pause, Play, RotateCcw } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { useReducedMotion, Viewport3D, type Vec3 } from '../kit3d';

export type ControlDef =
  | { id: string; label: string; type: 'range'; min: number; max: number; step?: number; value: number; format?: (v: number) => string }
  | { id: string; label: string; type: 'choice'; options: Array<{ value: string; label: string }>; value: string }
  | { id: string; label: string; type: 'toggle'; value: boolean };

export type Values = Record<string, number | string | boolean>;

export interface Readout {
  label: string;
  value: string;
  tone?: 'ok' | 'warn' | 'bad';
}

export interface SceneDef {
  controls: ControlDef[];
  /** When set, the scene has a clock the reader can play, pause and reset. */
  clock?: { ms: number; max?: number; autoplay?: boolean };
  camera?: Vec3;
  target?: Vec3;
  height?: number;
  body: (v: Values, tick: number) => ReactNode;
  readouts: (v: Values, tick: number) => Readout[];
  /** One sentence interpreting what is on screen right now. */
  say: (v: Values, tick: number) => string;
}

export const num = (v: Values, id: string) => Number(v[id]);
export const str = (v: Values, id: string) => String(v[id]);
export const on = (v: Values, id: string) => v[id] === true;

/** Deterministic pseudo-random in [0, 1), so every reader sees the same picture. */
export function rand(seed: number): number {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

export function compact(n: number): string {
  const abs = Math.abs(n);
  if (abs >= 1e12) return `${+(n / 1e12).toFixed(1)}T`;
  if (abs >= 1e9) return `${+(n / 1e9).toFixed(1)}B`;
  if (abs >= 1e6) return `${+(n / 1e6).toFixed(1)}M`;
  if (abs >= 1e4) return `${+(n / 1e3).toFixed(0)}K`;
  if (abs >= 1e3) return `${+(n / 1e3).toFixed(1)}K`;
  return `${+n.toFixed(2)}`;
}

export function SceneRunner({ def, set, height }: { def: SceneDef; set?: Values; height?: number }) {
  const initial = (): Values => ({ ...Object.fromEntries(def.controls.map((c) => [c.id, c.value])), ...set });
  const [values, setValues] = useState<Values>(initial);
  const [tick, setTick] = useState(0);
  const reduced = useReducedMotion();
  const [playing, setPlaying] = useState(false);
  const max = def.clock?.max ?? Infinity;

  useEffect(() => {
    if (def.clock?.autoplay && !reduced) setPlaying(true);
  }, [def, reduced]);

  useEffect(() => {
    if (!playing || !def.clock) return;
    const t = setInterval(() => {
      setTick((n) => {
        if (n + 1 >= max) setPlaying(false);
        return Math.min(max, n + 1);
      });
    }, def.clock.ms);
    return () => clearInterval(t);
  }, [playing, def.clock, max]);

  const update = (id: string, v: number | string | boolean) => setValues((s) => ({ ...s, [id]: v }));
  const tones = { ok: 'text-ok', warn: 'text-warn', bad: 'text-bad' };

  return (
    <>
      <Viewport3D height={height ?? def.height ?? 380} camera={def.camera} target={def.target}>
        {def.body(values, tick)}
      </Viewport3D>
      <div className="space-y-3 border-t border-hairline px-5 py-3.5">
        <div className="flex flex-wrap items-end gap-x-6 gap-y-3">
          {def.controls.map((c) => {
            if (c.type === 'range') {
              const v = Number(values[c.id]);
              return (
                <label key={c.id} className="min-w-40 flex-1 font-sans text-xs text-ink-secondary">
                  <span className="flex justify-between gap-2">
                    {c.label}
                    <span className="font-mono font-semibold tabular-nums text-ink">{c.format ? c.format(v) : v}</span>
                  </span>
                  <input type="range" min={c.min} max={c.max} step={c.step ?? 1} value={v} onChange={(e) => update(c.id, Number(e.target.value))} className="mt-1 w-full accent-accent" />
                </label>
              );
            }
            if (c.type === 'choice') {
              return (
                <div key={c.id} className="font-sans text-xs text-ink-secondary">
                  <p className="mb-1">{c.label}</p>
                  <div className="inline-flex flex-wrap gap-1" role="group" aria-label={c.label}>
                    {c.options.map((o) => (
                      <button key={o.value} type="button" aria-pressed={values[c.id] === o.value} onClick={() => update(c.id, o.value)} className={`rounded-md px-2.5 py-1 font-medium transition-colors ${values[c.id] === o.value ? 'bg-accent text-canvas' : 'bg-subtle text-ink-secondary hover:text-ink'}`}>
                        {o.label}
                      </button>
                    ))}
                  </div>
                </div>
              );
            }
            return (
              <button key={c.id} type="button" aria-pressed={values[c.id] === true} onClick={() => update(c.id, !values[c.id])} className={`rounded-md px-2.5 py-1 font-sans text-xs font-medium transition-colors ${values[c.id] ? 'bg-accent text-canvas' : 'bg-subtle text-ink-secondary hover:text-ink'}`}>
                {c.label}
              </button>
            );
          })}
          {def.clock && (
            <div className="flex gap-1">
              <button type="button" aria-label={playing ? 'Pause' : 'Play'} onClick={() => { if (tick >= max) setTick(0); setPlaying((p) => !p); }} className="rounded-md bg-accent p-1.5 text-canvas">
                {playing ? <Pause className="h-4 w-4" aria-hidden /> : <Play className="h-4 w-4" aria-hidden />}
              </button>
              <button type="button" aria-label="Start over" onClick={() => { setTick(0); setValues(initial()); }} className="rounded-md bg-subtle p-1.5 text-ink-secondary hover:text-ink">
                <RotateCcw className="h-4 w-4" aria-hidden />
              </button>
            </div>
          )}
        </div>
        <dl className="flex flex-wrap gap-x-6 gap-y-1.5">
          {def.readouts(values, tick).map((r) => (
            <div key={r.label} className="font-sans text-xs text-ink-muted">
              <dt className="inline">{r.label} </dt>
              <dd className={`inline font-mono text-sm font-semibold tabular-nums ${r.tone ? tones[r.tone] : 'text-ink'}`}>{r.value}</dd>
            </div>
          ))}
        </dl>
        <p className="min-h-10 font-sans text-sm leading-relaxed text-ink-secondary" aria-live="polite">
          {def.say(values, tick)}
        </p>
      </div>
    </>
  );
}
