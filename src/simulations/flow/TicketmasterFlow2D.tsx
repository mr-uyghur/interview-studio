'use client';

import type {
  TicketmasterDeepDive,
  TicketmasterSimOutput,
} from '@/simulations/math/contention';
import {
  Background,
  Controls,
  Handle,
  MarkerType,
  Position,
  ReactFlow,
  useReactFlow,
  type Edge,
  type Node,
  type NodeProps,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { useEffect, useMemo, useRef } from 'react';

export type TicketmasterFlowStep = 'all' | 'view' | 'search' | 'book';

interface TelemetryNodeData extends Record<string, unknown> {
  title: string;
  subtitle: string;
  rps: number;
  p99Ms?: number;
  utilization?: number;
  tone: 'ok' | 'warn' | 'bad' | 'accent' | 'offline';
  dimmed: boolean;
  focusTarget?: TicketmasterDeepDive;
}

const ACCENT_BAR: Record<TelemetryNodeData['tone'], string> = {
  accent: 'border-l-accent',
  ok: 'border-l-ok',
  warn: 'border-l-warn',
  bad: 'border-l-bad',
  offline: 'border-l-bad',
};

const DOT_COLOR: Record<TelemetryNodeData['tone'], string> = {
  accent: 'bg-accent',
  ok: 'bg-ok',
  warn: 'bg-warn',
  bad: 'bg-bad',
  offline: 'bg-bad',
};

function TelemetryNode({ data }: NodeProps<Node<TelemetryNodeData>>) {
  return (
    <div
      className={`w-[164px] rounded-lg border border-hairline border-l-[3px] bg-surface px-2.5 py-2 shadow-xs transition-opacity ${
        ACCENT_BAR[data.tone]
      } ${data.dimmed ? 'opacity-40' : 'opacity-100'}`}
    >
      <Handle
        type="target"
        position={Position.Left}
        className="!h-2 !w-2 !border-surface !bg-accent"
      />
      <div className="flex items-center justify-between gap-1.5">
        <div className="flex min-w-0 items-center gap-1.5">
          <span
            className={`h-2 w-2 shrink-0 rounded-full ${DOT_COLOR[data.tone]}`}
          />
          <span className="truncate text-xs font-semibold text-ink">
            {data.title}
          </span>
        </div>
        {data.utilization !== undefined ? (
          <span className="shrink-0 font-mono text-xs tabular-nums text-ink-muted">
            {Math.round(data.utilization * 100)}%
          </span>
        ) : null}
      </div>

      <div className="mt-0.5 truncate text-xs text-ink-muted">
        {data.subtitle}
      </div>

      <div className="mt-1.5 flex items-center justify-between gap-1.5 border-t border-hairline pt-1 font-mono text-xs tabular-nums">
        <span className="text-accent">
          {data.rps >= 1000
            ? `${(data.rps / 1000).toFixed(1)}k`
            : Math.round(data.rps)}{' '}
          RPS
        </span>
        {data.p99Ms !== undefined ? (
          <span
            className={
              data.p99Ms > 800
                ? 'text-bad'
                : data.p99Ms > 180
                  ? 'text-warn'
                  : 'text-ok'
            }
          >
            {data.p99Ms >= 1000
              ? `${(data.p99Ms / 1000).toFixed(1)}s`
              : `${Math.round(data.p99Ms)}ms`}
          </span>
        ) : null}
      </div>

      <Handle
        type="source"
        position={Position.Right}
        className="!h-2 !w-2 !border-surface !bg-accent"
      />
    </div>
  );
}

const nodeTypes = { telemetry: TelemetryNode };

function statusToTone(
  status: 'healthy' | 'degraded' | 'saturated'
): TelemetryNodeData['tone'] {
  if (status === 'saturated') return 'bad';
  if (status === 'degraded') return 'warn';
  return 'ok';
}

function FlowResizeFit({ containerRef }: { containerRef: React.RefObject<HTMLDivElement | null> }) {
  const { fitView } = useReactFlow();

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    let raf = 0;
    const observer = new ResizeObserver(() => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        void fitView({ padding: 0.22, duration: 0 });
      });
    });
    observer.observe(el);
    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
    };
  }, [containerRef, fitView]);

  return null;
}

export interface TicketmasterFlow2DProps {
  simulation: TicketmasterSimOutput;
  activeStep: TicketmasterFlowStep;
  cacheCrashed: boolean;
  onSelectDeepDive?: (focus: TicketmasterDeepDive) => void;
}

export function TicketmasterFlow2D({
  simulation,
  activeStep,
  cacheCrashed,
  onSelectDeepDive,
}: TicketmasterFlow2DProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const { view, search, book, queue } = simulation.stages;

  const nodes = useMemo<Array<Node<TelemetryNodeData>>>(() => {
    const isStep = (step: TicketmasterFlowStep) =>
      activeStep === 'all' || activeStep === step;

    const redisSubtitle = cacheCrashed
      ? 'OFFLINE — Stampede!'
      : book.tier === 'great'
        ? 'Seat Locks + Event Cache'
        : view.tier === 'great'
          ? 'Seat-Map Read Cache'
          : 'Unused / Bypassed';

    const dbSubtitle =
      book.tier === 'bad'
        ? 'Long FOR UPDATE Locks'
        : book.tier === 'good'
          ? 'RESERVED + Expiry Cron'
          : 'SKIP LOCKED + Ledger';

    // Tightened node X-span (0..615) so fitView stays legible without clipping
    return [
      {
        id: 'clients',
        type: 'telemetry',
        position: { x: 0, y: 120 },
        data: {
          title: 'Clients / Fans',
          subtitle:
            queue.tier === 'bad' ? '1s Polling Storm' : 'HTTPS + SSE Stream',
          rps: simulation.overall.totalQps,
          tone: 'accent',
          dimmed: false,
        },
      },
      {
        id: 'cdn-edge',
        type: 'telemetry',
        position: { x: 205, y: 0 },
        data: {
          title: 'CDN & Edge Cache',
          subtitle:
            view.tier === 'great'
              ? cacheCrashed
                ? 'Bypassed (Origin Fallback)'
                : 'Static Event + Seat Cache'
              : 'Static Assets Only',
          rps: view.qps,
          p99Ms: view.p99Ms,
          utilization: view.utilization,
          tone: cacheCrashed ? 'warn' : statusToTone(view.status),
          dimmed: !isStep('view'),
          focusTarget: 'view-scaling',
        },
      },
      {
        id: 'waiting-room',
        type: 'telemetry',
        position: { x: 205, y: 120 },
        data: {
          title:
            queue.tier === 'great' ? 'Virtual Waiting Room' : 'API Gateway',
          subtitle:
            queue.tier === 'great'
              ? `Token Gate (${simulation.overall.queueDepth.toLocaleString()} queued)`
              : queue.tier === 'good'
                ? 'Unthrottled + SSE Push'
                : 'Unbounded Ingress',
          rps: queue.qps,
          p99Ms: queue.p99Ms,
          utilization: queue.utilization,
          tone: statusToTone(queue.status),
          dimmed: activeStep === 'search',
          focusTarget: 'waiting-queue',
        },
      },
      {
        id: 'api-service',
        type: 'telemetry',
        position: { x: 410, y: 120 },
        data: {
          title: 'Ticket & Event API',
          subtitle: 'Stateless App Tier',
          rps: view.qps * 0.2 + search.qps + book.qps,
          p99Ms: simulation.overall.p99Ms,
          utilization: simulation.overall.utilization,
          tone: statusToTone(simulation.overall.status),
          dimmed: false,
          focusTarget: 'seat-lock',
        },
      },
      {
        id: 'sse-push',
        type: 'telemetry',
        position: { x: 410, y: 245 },
        data: {
          title: queue.tier === 'bad' ? 'Polling Loop' : 'SSE Live Seat Stream',
          subtitle:
            queue.tier === 'bad'
              ? 'Thundering Herd Polling'
              : 'Push Seat Availability',
          rps: view.qps,
          tone: queue.tier === 'bad' ? 'bad' : 'ok',
          dimmed: !isStep('view') && !isStep('book'),
          focusTarget: 'waiting-queue',
        },
      },
      {
        id: 'search-engine',
        type: 'telemetry',
        position: { x: 615, y: 0 },
        data: {
          title:
            search.tier === 'great' ? 'Elasticsearch' : 'SQL Search',
          subtitle:
            search.tier === 'great'
              ? 'CDC/Outbox + Cache'
              : search.tier === 'good'
                ? 'Postgres GIN Index'
                : "LIKE '%query%' Scan",
          rps: search.qps,
          p99Ms: search.p99Ms,
          utilization: search.utilization,
          tone: statusToTone(search.status),
          dimmed: !isStep('search'),
          focusTarget: 'search',
        },
      },
      {
        id: 'redis-cache',
        type: 'telemetry',
        position: { x: 615, y: 120 },
        data: {
          title: 'Redis Cluster',
          subtitle: redisSubtitle,
          rps: cacheCrashed ? 0 : view.qps * 0.6 + book.qps,
          tone: cacheCrashed
            ? 'offline'
            : book.tier === 'great' || view.tier === 'great'
              ? 'ok'
              : 'warn',
          dimmed: activeStep === 'search',
          focusTarget: 'seat-lock',
        },
      },
      {
        id: 'postgres-db',
        type: 'telemetry',
        position: { x: 615, y: 245 },
        data: {
          title: 'Postgres Primary',
          subtitle: dbSubtitle,
          rps: book.qps + (view.tier === 'bad' || cacheCrashed ? view.qps : 0),
          p99Ms: book.p99Ms,
          utilization: book.utilization,
          tone: statusToTone(book.status),
          dimmed: activeStep === 'search' && search.tier === 'great',
          focusTarget: 'seat-lock',
        },
      },
    ];
  }, [activeStep, book, cacheCrashed, queue, search, simulation, view]);

  const edges = useMemo<Edge[]>(() => {
    const stepOn = (step: TicketmasterFlowStep) =>
      activeStep === 'all' || activeStep === step;

    const edgeColor = (
      status: 'healthy' | 'degraded' | 'saturated',
      active: boolean
    ) => {
      if (!active) return 'var(--border-strong)';
      if (status === 'saturated') return 'var(--status-bad)';
      if (status === 'degraded') return 'var(--status-warn)';
      return 'var(--accent-primary)';
    };

    return [
      {
        id: 'e-clients-cdn',
        source: 'clients',
        target: 'cdn-edge',
        animated: stepOn('view'),
        style: {
          stroke: edgeColor(view.status, stepOn('view')),
          strokeWidth: stepOn('view') ? 2 : 1,
          opacity: stepOn('view') ? 0.9 : 0.35,
        },
        markerEnd: { type: MarkerType.ArrowClosed, color: 'var(--accent-primary)' },
      },
      {
        id: 'e-clients-wait',
        source: 'clients',
        target: 'waiting-room',
        animated: true,
        style: {
          stroke: edgeColor(queue.status, true),
          strokeWidth: 2,
        },
        markerEnd: { type: MarkerType.ArrowClosed, color: 'var(--accent-primary)' },
      },
      {
        id: 'e-wait-api',
        source: 'waiting-room',
        target: 'api-service',
        animated: true,
        style: {
          stroke: edgeColor(book.status, true),
          strokeWidth: 2,
        },
        markerEnd: { type: MarkerType.ArrowClosed, color: 'var(--accent-primary)' },
      },
      {
        id: 'e-api-search',
        source: 'api-service',
        target: 'search-engine',
        animated: stepOn('search'),
        style: {
          stroke: edgeColor(search.status, stepOn('search')),
          strokeWidth: stepOn('search') ? 2 : 1,
          opacity: stepOn('search') ? 0.9 : 0.35,
        },
        markerEnd: { type: MarkerType.ArrowClosed, color: 'var(--accent-primary)' },
      },
      {
        id: 'e-api-redis',
        source: 'api-service',
        target: 'redis-cache',
        animated: !cacheCrashed && (stepOn('book') || stepOn('view')),
        style: {
          stroke: cacheCrashed
            ? 'var(--status-bad)'
            : edgeColor('healthy', stepOn('book') || stepOn('view')),
          strokeDasharray: cacheCrashed ? '5 5' : undefined,
          strokeWidth: 2,
          opacity: stepOn('book') || stepOn('view') ? 0.9 : 0.35,
        },
      },
      {
        id: 'e-api-pg',
        source: 'api-service',
        target: 'postgres-db',
        animated: stepOn('book') || cacheCrashed,
        style: {
          stroke: edgeColor(book.status, stepOn('book') || cacheCrashed),
          strokeWidth: 2.2,
          opacity: stepOn('book') || cacheCrashed ? 0.95 : 0.4,
        },
        markerEnd: { type: MarkerType.ArrowClosed, color: 'var(--status-warn)' },
      },
      {
        id: 'e-api-sse',
        source: 'api-service',
        target: 'sse-push',
        animated: stepOn('view') || stepOn('book'),
        style: {
          stroke: queue.tier === 'bad' ? 'var(--status-bad)' : 'var(--status-ok)',
          strokeWidth: 1.8,
          opacity: stepOn('view') || stepOn('book') ? 0.9 : 0.35,
        },
      },
    ];
  }, [activeStep, book.status, cacheCrashed, queue.status, queue.tier, search.status, view.status]);

  return (
    <div ref={containerRef} className="h-full w-full overflow-hidden bg-canvas">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        fitView
        fitViewOptions={{ padding: 0.22 }}
        proOptions={{ hideAttribution: true }}
        onNodeClick={(_, node) => {
          const target = (node.data as TelemetryNodeData).focusTarget;
          if (target) onSelectDeepDive?.(target);
        }}
        nodesDraggable={false}
        nodesConnectable={false}
        elementsSelectable={true}
      >
        <FlowResizeFit containerRef={containerRef} />
        <Background color="var(--border-hairline)" gap={20} size={1} />
        <Controls
          showInteractive={false}
          className="!border-hairline !bg-surface !text-ink"
        />
      </ReactFlow>
    </div>
  );
}
