'use client';

import {
  Bell, Box, CalendarClock, Cpu, Cylinder, Database, Globe, HardDrive, Layers, Monitor, Network, Scale, Search, Server,
  Smartphone, Waves, Workflow, Zap, type LucideIcon,
} from 'lucide-react';
import { useEffect, useRef } from 'react';
import { KIND_COLOR, STEP_COLOR, placeEdgeLabels, type ArchEdge, type ArchNode, type ArchStep, type NodeKind } from './types';

export const KIND_ICON: Record<NodeKind, LucideIcon> = {
  client: Monitor, mobile: Smartphone, gateway: Network, lb: Scale, service: Server, worker: Cpu, db: Database,
  cache: Zap, queue: Layers, stream: Waves, blob: HardDrive, cdn: Globe, search: Search, coordinator: Workflow,
  scheduler: CalendarClock, model: Box, external: Cylinder, notify: Bell,
};

const CW = 150;
const RH = 104;
const NW = 124;
const NH = 58;

/** Flat version of the same diagram: works without WebGL, prints well and is easier on small screens. */
export function Arch2D({
  nodes,
  edges,
  bounds,
  step,
  selected,
  onSelect,
}: {
  nodes: ArchNode[];
  edges: ArchEdge[];
  bounds: { minC: number; maxC: number; minR: number; maxR: number };
  step: ArchStep | null;
  selected: string | null;
  onSelect: (id: string) => void;
}) {
  const W = (bounds.maxC - bounds.minC) * CW + NW + 24;
  const H = (bounds.maxR - bounds.minR) * RH + NH + 30;
  const at = (n: ArchNode) => ({ x: 12 + (n.at[0] - bounds.minC) * CW + NW / 2, y: 14 + (n.at[1] - bounds.minR) * RH + NH / 2 });
  const byId = new Map(nodes.map((n) => [n.id, n]));

  const spots = placeEdgeLabels(nodes, edges);

  // On a narrow screen the diagram scrolls sideways, so keep the moving request in view.
  const scroller = useRef<HTMLDivElement>(null);
  const ends = step ? [byId.get(step.from), byId.get(step.to)] : [];
  const focus = ends[0] && ends[1] ? (at(ends[0]).x + at(ends[1]).x) / 2 / W : null;
  useEffect(() => {
    const el = scroller.current;
    if (el && focus !== null && el.scrollWidth > el.clientWidth) el.scrollTo({ left: focus * el.scrollWidth - el.clientWidth / 2, behavior: 'smooth' });
  }, [focus]);

  /** Trims a segment so it stops at the box border. */
  const clip = (a: { x: number; y: number }, b: { x: number; y: number }, pad: number) => {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const k = Math.min(dx ? (NW / 2 + pad) / Math.abs(dx) : 9, dy ? (NH / 2 + pad) / Math.abs(dy) : 9, 0.48);
    return { x: a.x + dx * k, y: a.y + dy * k };
  };

  return (
    <div ref={scroller} className="overflow-x-auto bg-surface p-3">
      <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} style={{ maxWidth: '100%', height: 'auto', minWidth: Math.min(W, Math.max(560, W * 0.66)), margin: '0 auto', display: 'block' }} role="img" aria-label="Architecture diagram">
        <defs>
          <marker id="arch-arrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto">
            <path d="M0 0 L8 4 L0 8 Z" fill="context-stroke" />
          </marker>
        </defs>
        {edges.map((e) => {
          const a = byId.get(e.from);
          const b = byId.get(e.to);
          if (!a || !b) return null;
          const p = clip(at(a), at(b), 0);
          const q = clip(at(b), at(a), 4);
          return (
            <g key={`${e.from}-${e.to}`}>
              <line x1={p.x} y1={p.y} x2={q.x} y2={q.y} strokeWidth={1.5} strokeDasharray={e.dashed ? '6 5' : undefined} markerEnd="url(#arch-arrow)" style={{ stroke: 'var(--border-strong)' }} />
              {e.label && (
                <text x={at(a).x + (at(b).x - at(a).x) * (spots.get(e) ?? 0.5)} y={at(a).y + (at(b).y - at(a).y) * (spots.get(e) ?? 0.5) - 6} textAnchor="middle" fontSize={10.5} style={{ fill: 'var(--ink-muted)', paintOrder: 'stroke', stroke: 'var(--surface-card)', strokeWidth: 4 }}>
                  {e.label}
                </text>
              )}
            </g>
          );
        })}
        {nodes.map((n) => {
          const p = at(n);
          const Icon = KIND_ICON[n.kind];
          const down = step?.down?.includes(n.id);
          const on = step ? step.from === n.id || step.to === n.id : selected === n.id;
          const color = down ? 'var(--viz-bad)' : KIND_COLOR[n.kind];
          const copies = Math.min(3, n.copies ?? 1);
          return (
            <g
              key={n.id}
              transform={`translate(${p.x - NW / 2}, ${p.y - NH / 2})`}
              onClick={() => onSelect(n.id)}
              style={{ cursor: 'pointer', opacity: step && !on && !down ? 0.55 : 1, transition: 'opacity 250ms' }}
            >
              {Array.from({ length: copies }, (_, i) => copies - 1 - i).map((i) => (
                <rect key={i} x={i * 4} y={-i * 4} width={NW} height={NH} rx={10} strokeWidth={on ? 2.5 : 1.3} strokeDasharray={down ? '5 4' : undefined} style={{ fill: `color-mix(in oklab, ${color} ${on ? 24 : 10}%, var(--surface-card))`, stroke: color }} />
              ))}
              <Icon x={10} y={n.sub ? 9 : NH / 2 - 8} width={16} height={16} color={color} aria-hidden />
              <text x={32} y={n.sub ? 21 : NH / 2 + 4} fontSize={n.label.length > 13 ? 10.5 : 12.5} fontWeight={650} style={{ fill: 'var(--ink-primary)' }}>
                {n.label.length > 17 ? `${n.label.slice(0, 16)}…` : n.label}
                <title>{n.label}</title>
              </text>
              {(n.sub || down) && (
                <text x={NW / 2} y={43} textAnchor="middle" fontSize={(n.sub?.length ?? 0) > 21 ? 8.6 : 10} style={{ fill: 'var(--ink-muted)' }}>
                  {down ? 'down' : n.sub}
                </text>
              )}
            </g>
          );
        })}
        {step && byId.has(step.from) && byId.has(step.to) && step.from !== step.to && (() => {
          const a = at(byId.get(step.from)!);
          const b = at(byId.get(step.to)!);
          const p = clip(a, b, 2);
          const q = clip(b, a, 6);
          const color = STEP_COLOR[step.tone ?? 'ok'];
          const d = `M${p.x} ${p.y} L${q.x} ${q.y}`;
          return (
            <g key={`${step.from}${step.to}${step.say}`}>
              <path d={d} strokeWidth={3} markerEnd="url(#arch-arrow)" style={{ stroke: color }} />
              <circle r={6} fill={color} stroke="var(--surface-card)" strokeWidth={2}>
                <animateMotion dur={step.tone === 'slow' ? '2.8s' : '1.4s'} repeatCount="indefinite" path={d} />
              </circle>
              {step.packet && (
                <text x={(p.x + q.x) / 2} y={(p.y + q.y) / 2 - 10} textAnchor="middle" fontSize={11} fontWeight={700} style={{ fill: 'var(--ink-primary)', paintOrder: 'stroke', stroke: 'var(--surface-card)', strokeWidth: 5 }}>
                  {step.packet}
                </text>
              )}
            </g>
          );
        })()}
      </svg>
    </div>
  );
}
