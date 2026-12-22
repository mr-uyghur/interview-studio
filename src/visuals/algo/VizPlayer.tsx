'use client';

import { Inline } from '../Inline';
import { ChevronLeft, ChevronRight, Pause, Play, RotateCcw } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { PanelView } from './Panels';
import type { Frame } from './types';

export interface VizPlayerProps {
  frames: Frame[];
  onFrame?: (frame: Frame | null) => void;
  /** Tighter spacing for the coding workspace. */
  compact?: boolean;
  /** Listen for arrow keys on the whole page, not only when focused. */
  globalKeys?: boolean;
}

const SPEEDS = [
  { label: 'Slow', ms: 2600 },
  { label: 'Normal', ms: 1500 },
  { label: 'Fast', ms: 700 },
];

function display(v: unknown): string {
  if (v === Infinity) return '∞';
  if (v === -Infinity) return '-∞';
  return v === null ? 'null' : String(v);
}

export function VizPlayer({ frames, onFrame, compact = false, globalKeys = false }: VizPlayerProps) {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const last = frames.length - 1;
  const i = Math.min(index, last);
  const frame = frames[i];
  const onFrameRef = useRef(onFrame);
  onFrameRef.current = onFrame;

  useEffect(() => {
    setIndex(0);
    setPlaying(false);
  }, [frames]);

  useEffect(() => {
    onFrameRef.current?.(frame ?? null);
  }, [frame]);

  useEffect(() => {
    if (!playing) return;
    if (i >= last) {
      setPlaying(false);
      return;
    }
    const t = setTimeout(() => setIndex(i + 1), SPEEDS[speed].ms);
    return () => clearTimeout(t);
  }, [playing, i, last, speed]);

  const go = useCallback(
    (n: number) => {
      setPlaying(false);
      setIndex(Math.max(0, Math.min(last, n)));
    },
    [last]
  );

  const toggle = useCallback(() => {
    if (i >= last) setIndex(0);
    setPlaying((p) => !p);
  }, [i, last]);

  const onKey = useCallback(
    (e: KeyboardEvent | globalThis.KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable || t.closest('.monaco-editor'))) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === 'ArrowRight') go(i + 1);
      else if (e.key === 'ArrowLeft') go(i - 1);
      else return;
      e.preventDefault();
    },
    [go, i]
  );

  useEffect(() => {
    if (!globalKeys) return;
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [globalKeys, onKey]);

  const vars = useMemo(() => Object.entries(frame?.vars ?? {}), [frame]);
  if (!frame) return null;

  const btn =
    'inline-flex h-8 w-8 items-center justify-center rounded-md border border-hairline bg-surface text-ink-secondary transition-colors hover:border-strong hover:text-ink disabled:opacity-40';

  return (
    <div
      className={`outline-none ${compact ? 'flex min-h-0 flex-1 flex-col' : ''}`}
      role="group"
      aria-label="Step-by-step animation"
      tabIndex={globalKeys ? undefined : 0}
      onKeyDown={globalKeys ? undefined : onKey}
    >
      <div className={`flex items-baseline justify-between gap-3 ${compact ? 'px-3 pt-2' : 'px-5 pt-4'}`}>
        <p className="font-sans text-sm font-semibold text-ink"><Inline>{frame.title}</Inline></p>
        <p className="shrink-0 font-mono text-xs tabular-nums text-ink-muted">
          {i + 1} / {frames.length}
        </p>
      </div>
      <p
        aria-live="polite"
        className={`font-sans text-sm leading-relaxed text-ink-secondary ${
          compact ? 'min-h-10 px-3 pt-0.5' : 'min-h-12 px-5 pt-1'
        }`}
      >
        <Inline>{frame.note}</Inline>
      </p>

      <div
        className={`flex flex-wrap items-start gap-x-8 gap-y-4 ${
          compact ? 'min-h-0 flex-1 content-start overflow-auto px-3 py-2' : 'px-5 py-4'
        }`}
      >
        {frame.panels.map((p, k) => (
          <PanelView key={`${p.kind}-${p.label ?? k}`} panel={p} />
        ))}
      </div>

      {vars.length > 0 && (
        <dl className={`flex flex-wrap gap-1.5 ${compact ? 'px-3 pb-2' : 'px-5 pb-4'}`}>
          {vars.map(([k, v]) => (
            <div key={k} className="inline-flex items-center gap-1.5 rounded-md bg-subtle px-2 py-1 font-mono text-xs">
              <dt className="text-ink-muted">{k}</dt>
              <dd className="font-semibold text-ink">{display(v)}</dd>
            </div>
          ))}
        </dl>
      )}

      <div className={`flex items-center gap-1.5 border-t border-hairline ${compact ? 'px-3 py-1.5' : 'px-5 py-3'}`}>
        <button type="button" className={btn} onClick={() => go(0)} disabled={i === 0} aria-label="Restart">
          <RotateCcw className="h-3.5 w-3.5" aria-hidden />
        </button>
        <button type="button" className={btn} onClick={() => go(i - 1)} disabled={i === 0} aria-label="Previous step">
          <ChevronLeft className="h-4 w-4" aria-hidden />
        </button>
        <button
          type="button"
          onClick={toggle}
          aria-label={playing ? 'Pause' : 'Play'}
          className="inline-flex h-8 w-10 items-center justify-center rounded-md bg-accent text-canvas transition-opacity hover:opacity-90"
        >
          {playing ? <Pause className="h-4 w-4 fill-current" aria-hidden /> : <Play className="h-4 w-4 fill-current" aria-hidden />}
        </button>
        <button type="button" className={btn} onClick={() => go(i + 1)} disabled={i === last} aria-label="Next step">
          <ChevronRight className="h-4 w-4" aria-hidden />
        </button>
        <input
          type="range"
          min={0}
          max={last}
          value={i}
          onChange={(e) => go(Number(e.target.value))}
          aria-label="Step"
          className="mx-1 min-w-0 flex-1 accent-accent"
        />
        <button
          type="button"
          onClick={() => setSpeed((s) => (s + 1) % SPEEDS.length)}
          className="rounded-md px-2 py-1 font-sans text-xs font-medium text-ink-muted hover:bg-subtle hover:text-ink"
          title="Playback speed"
        >
          {SPEEDS[speed].label}
        </button>
      </div>
    </div>
  );
}
