'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import type { AlgoTrace, Frame } from './types';
import { VizPlayer } from './VizPlayer';

export interface TracePlayerProps {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  trace: AlgoTrace<any>;
  /** Preset label or index to open with. */
  preset?: string | number;
  compact?: boolean;
  globalKeys?: boolean;
  onFrame?: (frame: Frame | null) => void;
}

/** Runs a trace over a preset or the learner's own input. */
export function TracePlayer({ trace, preset = 0, compact, globalKeys, onFrame }: TracePlayerProps) {
  const start = Math.max(
    0,
    typeof preset === 'number' ? preset : trace.presets.findIndex((p) => p.label === preset)
  );
  const [choice, setChoice] = useState(start);
  const [input, setInput] = useState(() => trace.presets[start].input);
  const [draft, setDraft] = useState(() => JSON.stringify(trace.presets[start].input));
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);

  useEffect(() => {
    setChoice(start);
    setInput(trace.presets[start].input);
    setDraft(JSON.stringify(trace.presets[start].input));
    setError(null);
  }, [trace, start]);

  const frames = useMemo<Frame[]>(() => trace.frames(structuredClone(input)), [trace, input]);

  const apply = useCallback(() => {
    try {
      const next = JSON.parse(draft);
      const shape = Object.keys(trace.presets[0].input).sort().join();
      if (typeof next !== 'object' || next === null || Object.keys(next).sort().join() !== shape) {
        return setError(`Use the keys ${shape.replace(/,/g, ', ')}.`);
      }
      const problem = trace.validate?.(next) ?? null;
      if (problem) return setError(problem);
      const made = trace.frames(structuredClone(next));
      if (made.length === 0 || made.length > 400) return setError('That input makes too many steps. Try a smaller one.');
      setError(null);
      setChoice(-1);
      setInput(next);
    } catch (e) {
      setError(e instanceof SyntaxError ? 'That is not valid JSON.' : 'The animation cannot run on that input.');
    }
  }, [draft, trace]);

  return (
    <div className={compact ? 'flex min-h-0 flex-1 flex-col' : ''}>
      <div className={`flex flex-wrap items-center gap-1.5 border-b border-hairline ${compact ? 'px-3 py-1.5' : 'px-5 py-2.5'}`}>
        <span className="mr-1 font-sans text-xs text-ink-muted">Input</span>
        {trace.presets.map((p, i) => (
          <button
            key={p.label}
            type="button"
            aria-pressed={choice === i}
            onClick={() => {
              setChoice(i);
              setInput(p.input);
              setDraft(JSON.stringify(p.input));
              setError(null);
            }}
            className={`max-w-56 truncate rounded-md px-2 py-1 font-sans text-xs transition-colors ${
              choice === i ? 'bg-accent-soft font-semibold text-accent' : 'text-ink-secondary hover:bg-subtle'
            }`}
          >
            {p.label}
          </button>
        ))}
        <button
          type="button"
          aria-expanded={editing}
          onClick={() => setEditing((e) => !e)}
          className={`rounded-md px-2 py-1 font-sans text-xs transition-colors ${
            choice === -1 ? 'bg-accent-soft font-semibold text-accent' : 'text-ink-secondary hover:bg-subtle'
          }`}
        >
          Your own…
        </button>
      </div>
      {editing && (
        <form
          className={`flex flex-wrap items-center gap-2 border-b border-hairline ${compact ? 'px-3 py-1.5' : 'px-5 py-2.5'}`}
          onSubmit={(e) => {
            e.preventDefault();
            apply();
          }}
        >
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            aria-label="Custom input as JSON"
            spellCheck={false}
            className="min-w-0 flex-1 rounded-md border border-hairline bg-canvas px-2 py-1 font-mono text-xs text-ink"
          />
          <button type="submit" className="rounded-md bg-accent px-3 py-1 font-sans text-xs font-semibold text-canvas">
            Animate
          </button>
          {error && (
            <p role="alert" className="w-full font-sans text-xs text-bad">
              {error}
            </p>
          )}
        </form>
      )}
      <VizPlayer frames={frames} compact={compact} globalKeys={globalKeys} onFrame={onFrame} />
    </div>
  );
}
