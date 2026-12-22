'use client';

import { Inline } from '../Inline';
import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { checkProps } from '../checkProps';
import { useReducedMotion } from '../kit3d';
import { VisualFrame } from '../VisualFrame';
import { Arch2D, KIND_ICON } from './Arch2D';
import { Arch3D } from './Arch3D';
import { ArchFlowSchema, STEP_COLOR, type ArchFlowProps } from './types';

/**
 * Architecture diagram the reader can walk through: grow it stage by stage,
 * send requests along named flows, click a component to learn its job, and
 * switch between 3D and flat views.
 */
export function ArchFlow(props: ArchFlowProps) {
  checkProps('ArchFlow', ArchFlowSchema, props);
  const { title, caption, nodes, edges, stages, flows, height = 430 } = props;
  const lastStage = (stages?.length ?? 1) - 1;
  const [stage, setStage] = useState(stages && stages.length > 1 ? 0 : lastStage);
  const [flowId, setFlowId] = useState<string | null>(null);
  const [stepIdx, setStepIdx] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [flat, setFlat] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    if (window.innerWidth < 640) setFlat(true);
  }, []);

  const live = <T extends { since?: number; until?: number }>(x: T) =>
    (x.since ?? 0) <= stage && stage <= (x.until ?? lastStage);
  const shownNodes = nodes.filter(live);
  const ids = new Set(shownNodes.map((n) => n.id));
  const shownEdges = edges.filter((e) => live(e) && ids.has(e.from) && ids.has(e.to));
  const bounds = useMemo(
    () => ({
      minC: Math.min(...nodes.map((n) => n.at[0])),
      maxC: Math.max(...nodes.map((n) => n.at[0])),
      minR: Math.min(...nodes.map((n) => n.at[1])),
      maxR: Math.max(...nodes.map((n) => n.at[1])),
    }),
    [nodes]
  );

  const flow = flows?.find((f) => f.id === flowId) ?? null;
  const step = flow?.steps[stepIdx] ?? null;

  useEffect(() => {
    if (!playing || !flow) return;
    if (stepIdx >= flow.steps.length - 1) {
      const t = setTimeout(() => setPlaying(false), 2400);
      return () => clearTimeout(t);
    }
    const ms = 1700 + flow.steps[stepIdx].say.length * 26;
    const t = setTimeout(() => setStepIdx((i) => i + 1), ms);
    return () => clearTimeout(t);
  }, [playing, flow, stepIdx]);

  const pickFlow = (id: string) => {
    const f = flows!.find((x) => x.id === id)!;
    if (flowId === id) {
      setFlowId(null);
      setPlaying(false);
      return;
    }
    setStage(f.stage ?? lastStage);
    setFlowId(id);
    setStepIdx(0);
    setSelected(null);
    setPlaying(!reduced);
  };

  const pickStage = (i: number) => {
    setStage(i);
    setFlowId(null);
    setPlaying(false);
    setSelected(null);
  };

  const select = (id: string) => {
    setFlowId(null);
    setPlaying(false);
    setSelected((s) => (s === id ? null : id));
  };

  const info = nodes.find((n) => n.id === selected && ids.has(n.id));
  const added = stages ? shownNodes.filter((n) => stage > 0 && (n.since ?? 0) === stage) : [];
  const chip = (on: boolean) =>
    `rounded-md px-2.5 py-1 font-sans text-xs font-medium transition-colors ${
      on ? 'bg-accent text-canvas' : 'bg-subtle text-ink-secondary hover:text-ink'
    }`;
  const view = { nodes: shownNodes, edges: shownEdges, bounds, step, selected, onSelect: select };

  return (
    <VisualFrame
      title={title}
      caption={caption}
      stage={!flat}
      actions={
        <button type="button" onClick={() => setFlat((f) => !f)} className={chip(false)}>
          {flat ? 'View in 3D' : 'View flat'}
        </button>
      }
    >
      {stages && stages.length > 1 && (
        <div className="flex flex-wrap items-center gap-1.5 border-b border-hairline px-5 py-2.5">
          <span className="mr-1 font-sans text-xs text-ink-muted">Build it up</span>
          {stages.map((s, i) => (
            <button key={s} type="button" aria-pressed={stage === i} onClick={() => pickStage(i)} className={chip(stage === i)}>
              {i + 1}. {s}
            </button>
          ))}
        </div>
      )}

      {flat ? <Arch2D {...view} /> : <Arch3D {...view} height={height} still={reduced} />}

      <div className="border-t border-hairline px-5 py-3">
        {flows && flows.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 font-sans text-xs text-ink-muted">Send a request</span>
            {flows.map((f) => (
              <button key={f.id} type="button" aria-pressed={flowId === f.id} onClick={() => pickFlow(f.id)} className={chip(flowId === f.id)}>
                {f.label}
              </button>
            ))}
          </div>
        )}
        <div className="mt-2 min-h-14" aria-live="polite">
          {flow && step ? (
            <div className="flex items-start gap-3">
              <span
                className="mt-0.5 inline-flex h-6 min-w-6 items-center justify-center rounded-full px-1.5 font-mono text-xs font-bold text-[#0E121A]"
                style={{ background: STEP_COLOR[step.tone ?? 'ok'] }}
              >
                {stepIdx + 1}
              </span>
              <p className="flex-1 font-sans text-sm leading-relaxed text-ink"><Inline>{step.say}</Inline></p>
              <div className="flex shrink-0 items-center gap-1">
                <button type="button" aria-label="Previous step" disabled={stepIdx === 0} onClick={() => { setPlaying(false); setStepIdx((i) => i - 1); }} className="rounded-md border border-hairline p-1.5 text-ink-secondary hover:text-ink disabled:opacity-40">
                  <ChevronLeft className="h-4 w-4" aria-hidden />
                </button>
                <button type="button" aria-label={playing ? 'Pause' : 'Play'} onClick={() => { if (!playing && stepIdx === flow.steps.length - 1) setStepIdx(0); setPlaying((p) => !p); }} className="rounded-md bg-accent p-1.5 text-canvas">
                  {playing ? <Pause className="h-4 w-4" aria-hidden /> : <Play className="h-4 w-4" aria-hidden />}
                </button>
                <button type="button" aria-label="Next step" disabled={stepIdx === flow.steps.length - 1} onClick={() => { setPlaying(false); setStepIdx((i) => i + 1); }} className="rounded-md border border-hairline p-1.5 text-ink-secondary hover:text-ink disabled:opacity-40">
                  <ChevronRight className="h-4 w-4" aria-hidden />
                </button>
              </div>
            </div>
          ) : info ? (
            <p className="flex items-start gap-2 font-sans text-sm leading-relaxed text-ink-secondary">
              {(() => {
                const Icon = KIND_ICON[info.kind];
                return <Icon className="mt-1 h-4 w-4 shrink-0 text-accent" aria-hidden />;
              })()}
              <span>
                <strong className="font-semibold text-ink">{info.label}.</strong> <Inline>{info.why ?? info.sub}</Inline>
              </span>
            </p>
          ) : added.length > 0 ? (
            <p className="font-sans text-sm leading-relaxed text-ink-secondary">
              <strong className="font-semibold text-ink">New here:</strong>{' '}
              {added.map((n) => (n.why ? `${n.label} (${n.why.replace(/\.$/, '')})` : n.label)).join('; ')}.
            </p>
          ) : (
            <p className="font-sans text-sm text-ink-muted">
              {flows?.length ? 'Pick a request to watch it travel, or select a component to see its job.' : 'Select a component to see its job.'}
              {!flat && ' Drag to look around.'}
            </p>
          )}
        </div>
      </div>
    </VisualFrame>
  );
}
