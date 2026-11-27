'use client';

import type { StagePluginProps } from '@/content/stages/registry';
import { StageFrame } from '@/simulations/hud/StageFrame';
import type { StripTone, TelemetryMetric } from '@/simulations/hud/TelemetryStrip';
import {
  buildHashRing,
  compareRingRemapping,
} from '@/simulations/math/consistentHash';
import { computeQueueTelemetry } from '@/simulations/math/queueing';
import { ConsistentHashRing3D } from '@/simulations/three/ConsistentHashRing3D';
import { StageCanvas } from '@/simulations/three/StageCanvas';
import { Flame, ServerCrash } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

interface RingPreset {
  nodeCount: number;
  deadNodeIds: string[];
  vnodesPerNode: number;
  hotKeyFactor: number;
  hotKeySalts: number;
  arrivalQps: number;
  showVnodes: boolean;
}

const ALL_NODE_IDS = [
  'cache-1',
  'cache-2',
  'cache-3',
  'cache-4',
  'cache-5',
  'cache-6',
];

const CAMERA_DEFAULT: [number, number, number] = [0, 7.6, 10.2];
const CAMERA_TARGET: [number, number, number] = [0, 0.3, 0];

const PRESETS: Record<string, RingPreset> = {
  'naive-modulo': {
    nodeCount: 4,
    deadNodeIds: ['cache-3'],
    vnodesPerNode: 16,
    hotKeyFactor: 0,
    hotKeySalts: 1,
    arrivalQps: 14000,
    showVnodes: true,
  },
  'ring-vnodes': {
    nodeCount: 4,
    deadNodeIds: [],
    vnodesPerNode: 1,
    hotKeyFactor: 0,
    hotKeySalts: 1,
    arrivalQps: 16000,
    showVnodes: true,
  },
  'node-failure': {
    nodeCount: 5,
    deadNodeIds: ['cache-4'],
    vnodesPerNode: 64,
    hotKeyFactor: 0.1,
    hotKeySalts: 4,
    arrivalQps: 18000,
    showVnodes: true,
  },
  'hot-key': {
    nodeCount: 4,
    deadNodeIds: [],
    vnodesPerNode: 64,
    hotKeyFactor: 0.55,
    hotKeySalts: 1,
    arrivalQps: 22000,
    showVnodes: true,
  },
};

function resolvePresetKey(activePresetId?: string): keyof typeof PRESETS {
  switch (activePresetId) {
    case 'naive-modulo':
    case 'modulo':
    case 'example':
      return 'naive-modulo';
    case 'node-failure':
    case 'data-movement':
    case 'real-world':
      return 'node-failure';
    case 'hot-key':
    case 'hot-spots':
      return 'hot-key';
    case 'ring-vnodes':
    case 'vnodes':
    case 'interview':
    default:
      return 'ring-vnodes';
  }
}

export default function ConsistentHashingStage({
  activePresetId,
  cinemaMode = false,
  onToggleCinema,
}: StagePluginProps) {
  const presetKey = resolvePresetKey(activePresetId);
  const [state, setState] = useState<RingPreset>(() => PRESETS[presetKey]);
  const labelElementsRef = useRef<Record<string, HTMLDivElement | null>>({});

  useEffect(() => {
    setState(PRESETS[presetKey]);
  }, [presetKey]);

  const activeNodeIds = useMemo(
    () => ALL_NODE_IDS.slice(0, state.nodeCount),
    [state.nodeCount]
  );

  const baselineRing = useMemo(
    () =>
      buildHashRing({
        nodes: activeNodeIds.map((id) => ({ id, alive: true })),
        vnodesPerNode: state.vnodesPerNode,
        keyCount: 1500,
        hotKeyFactor: state.hotKeyFactor,
        hotKeySalts: state.hotKeySalts,
      }),
    [activeNodeIds, state.hotKeyFactor, state.hotKeySalts, state.vnodesPerNode]
  );

  const liveRing = useMemo(
    () =>
      buildHashRing({
        nodes: activeNodeIds.map((id) => ({
          id,
          alive: !state.deadNodeIds.includes(id),
        })),
        vnodesPerNode: state.vnodesPerNode,
        keyCount: 1500,
        hotKeyFactor: state.hotKeyFactor,
        hotKeySalts: state.hotKeySalts,
      }),
    [
      activeNodeIds,
      state.deadNodeIds,
      state.hotKeyFactor,
      state.hotKeySalts,
      state.vnodesPerNode,
    ]
  );

  const remapping = useMemo(
    () => compareRingRemapping(baselineRing, liveRing),
    [baselineRing, liveRing]
  );

  const hottestTelemetry = useMemo(() => {
    const aliveCount = liveRing.aliveNodeIds.length;
    if (aliveCount === 0) {
      return computeQueueTelemetry({
        arrivalQps: state.arrivalQps,
        instances: 1,
        capacityPerInstanceQps: 1,
        baseLatencyMs: 25,
      });
    }
    const peakArrival = state.arrivalQps * (liveRing.maxLoadPct / 100);
    return computeQueueTelemetry({
      arrivalQps: peakArrival,
      instances: 1,
      capacityPerInstanceQps: 8000,
      baseLatencyMs: 12,
    });
  }, [liveRing.aliveNodeIds.length, liveRing.maxLoadPct, state.arrivalQps]);

  const handleToggleNode = useCallback((nodeId: string) => {
    setState((prev) => {
      const isDead = prev.deadNodeIds.includes(nodeId);
      const nextDead = isDead
        ? prev.deadNodeIds.filter((id) => id !== nodeId)
        : [...prev.deadNodeIds, nodeId];
      // Prevent killing all nodes
      if (nextDead.length >= prev.nodeCount) return prev;
      return { ...prev, deadNodeIds: nextDead };
    });
  }, []);

  const handleReset = useCallback(() => {
    setState(PRESETS[presetKey]);
  }, [presetKey]);

  const hasDeadNodes = state.deadNodeIds.length > 0;
  const maxLoadTone: StripTone =
    liveRing.maxLoadPct > 45 ? 'bad' : liveRing.maxLoadPct > 32 ? 'warn' : 'ok';
  const p99Tone: StripTone =
    hottestTelemetry.p99Ms >= 300
      ? 'bad'
      : hottestTelemetry.p99Ms >= 80
        ? 'warn'
        : 'ok';

  const metrics: TelemetryMetric[] = [
    {
      label: 'Peak Node',
      value: `${liveRing.maxLoadPct.toFixed(1)}%`,
      tone: maxLoadTone,
    },
    hasDeadNodes
      ? {
          label: 'Remapped',
          value: `${remapping.consistentRemappedPct}% vs ${remapping.moduloRemappedPct}% mod`,
          tone: 'accent',
        }
      : {
          label: 'Skew Ratio',
          value: `${liveRing.maxMinSkewRatio.toFixed(1)}x`,
          tone: liveRing.maxMinSkewRatio > 2 ? 'warn' : 'ok',
        },
    {
      label: 'Hottest p99',
      value: `${Math.round(hottestTelemetry.p99Ms)}ms`,
      tone: p99Tone,
    },
  ];

  // Tier 1 guided controls: only 1-2 controls relevant to the active preset
  const toolbarControls = (() => {
    if (presetKey === 'naive-modulo') {
      const killed = state.deadNodeIds.includes('cache-3');
      return (
        <button
          type="button"
          onClick={() => handleToggleNode('cache-3')}
          className={`inline-flex h-7 items-center gap-1.5 rounded-md border px-2.5 text-xs font-medium transition-colors ${
            killed
              ? 'border-[#BE123C]/60 bg-[#BE123C]/20 text-[#FDA4AF]'
              : 'border-stage-border bg-white/5 text-stage-ink hover:bg-white/10'
          }`}
        >
          <ServerCrash className="h-3.5 w-3.5" aria-hidden />
          {killed ? 'Revive cache-3' : 'Kill cache-3'}
        </button>
      );
    }

    if (presetKey === 'node-failure') {
      const targetNode = activeNodeIds[activeNodeIds.length - 1] ?? 'cache-4';
      const killed = state.deadNodeIds.includes(targetNode);
      return (
        <>
          <button
            type="button"
            onClick={() => handleToggleNode(targetNode)}
            className={`inline-flex h-7 items-center gap-1.5 rounded-md border px-2.5 text-xs font-medium transition-colors ${
              killed
                ? 'border-[#BE123C]/60 bg-[#BE123C]/20 text-[#FDA4AF]'
                : 'border-stage-border bg-white/5 text-stage-ink hover:bg-white/10'
            }`}
          >
            <ServerCrash className="h-3.5 w-3.5" aria-hidden />
            {killed ? `Revive ${targetNode}` : `Kill ${targetNode}`}
          </button>
          <div className="inline-flex h-7 items-center rounded-md border border-stage-border bg-white/5 p-0.5 text-xs">
            {[4, 5, 6].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() =>
                  setState((prev) => ({
                    ...prev,
                    nodeCount: n,
                    deadNodeIds: prev.deadNodeIds.filter((id) =>
                      ALL_NODE_IDS.slice(0, n).includes(id)
                    ),
                  }))
                }
                className={`rounded px-2 py-0.5 font-mono transition-colors ${
                  state.nodeCount === n
                    ? 'bg-accent text-white'
                    : 'text-stage-ink/75 hover:text-stage-ink'
                }`}
              >
                {n}N
              </button>
            ))}
          </div>
        </>
      );
    }

    if (presetKey === 'hot-key') {
      return (
        <>
          <div className="inline-flex h-7 items-center gap-1 rounded-md border border-stage-border bg-white/5 px-1.5 text-xs">
            <span className="text-stage-ink/70">Salts</span>
            {[1, 4, 8].map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setState((prev) => ({ ...prev, hotKeySalts: s }))}
                className={`rounded px-1.5 py-0.5 font-mono transition-colors ${
                  state.hotKeySalts === s
                    ? 'bg-accent text-white'
                    : 'text-stage-ink/75 hover:text-stage-ink'
                }`}
              >
                {s}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() =>
              setState((prev) => ({
                ...prev,
                hotKeyFactor: prev.hotKeyFactor > 0 ? 0 : 0.55,
              }))
            }
            className={`inline-flex h-7 items-center gap-1.5 rounded-md border px-2.5 text-xs font-medium transition-colors ${
              state.hotKeyFactor > 0
                ? 'border-[#B45309]/60 bg-[#B45309]/25 text-[#FDE68A]'
                : 'border-stage-border bg-white/5 text-stage-ink hover:bg-white/10'
            }`}
          >
            <Flame className="h-3.5 w-3.5" aria-hidden />
            {state.hotKeyFactor > 0 ? 'Hot Key: 55%' : 'Hot Key: Off'}
          </button>
        </>
      );
    }

    // Default: ring-vnodes
    return (
      <div className="inline-flex h-7 items-center gap-1 rounded-md border border-stage-border bg-white/5 px-1.5 text-xs">
        <span className="text-stage-ink/70">Vnodes/node</span>
        {[1, 16, 64, 128].map((v) => (
          <button
            key={v}
            type="button"
            onClick={() => setState((prev) => ({ ...prev, vnodesPerNode: v }))}
            className={`rounded px-1.5 py-0.5 font-mono transition-colors ${
              state.vnodesPerNode === v
                ? 'bg-accent text-white'
                : 'text-stage-ink/75 hover:text-stage-ink'
            }`}
          >
            {v}
          </button>
        ))}
      </div>
    );
  })();

  const parametersContent = (
    <>
      <label className="block space-y-1">
        <div className="flex justify-between">
          <span className="text-stage-ink/80">Virtual nodes / server</span>
          <span className="font-mono font-semibold">{state.vnodesPerNode}</span>
        </div>
        <input
          type="range"
          min={1}
          max={128}
          value={state.vnodesPerNode}
          onChange={(e) =>
            setState((prev) => ({ ...prev, vnodesPerNode: Number(e.target.value) }))
          }
          className="w-full accent-accent"
        />
      </label>

      <label className="block space-y-1">
        <div className="flex justify-between">
          <span className="text-stage-ink/80">Physical nodes</span>
          <span className="font-mono font-semibold">{state.nodeCount}</span>
        </div>
        <input
          type="range"
          min={3}
          max={6}
          value={state.nodeCount}
          onChange={(e) => {
            const nextCount = Number(e.target.value);
            setState((prev) => ({
              ...prev,
              nodeCount: nextCount,
              deadNodeIds: prev.deadNodeIds.filter((id) =>
                ALL_NODE_IDS.slice(0, nextCount).includes(id)
              ),
            }));
          }}
          className="w-full accent-accent"
        />
      </label>

      <label className="block space-y-1">
        <div className="flex justify-between">
          <span className="text-stage-ink/80">Hot-key traffic share</span>
          <span className="font-mono font-semibold">
            {Math.round(state.hotKeyFactor * 100)}%
          </span>
        </div>
        <input
          type="range"
          min={0}
          max={80}
          step={5}
          value={Math.round(state.hotKeyFactor * 100)}
          onChange={(e) =>
            setState((prev) => ({
              ...prev,
              hotKeyFactor: Number(e.target.value) / 100,
            }))
          }
          className="w-full accent-accent"
        />
      </label>

      <label className="block space-y-1">
        <div className="flex justify-between">
          <span className="text-stage-ink/80">Hot-key salts (K)</span>
          <span className="font-mono font-semibold">{state.hotKeySalts}</span>
        </div>
        <input
          type="range"
          min={1}
          max={12}
          value={state.hotKeySalts}
          onChange={(e) =>
            setState((prev) => ({ ...prev, hotKeySalts: Number(e.target.value) }))
          }
          className="w-full accent-accent"
        />
      </label>

      <label className="block space-y-1">
        <div className="flex justify-between">
          <span className="text-stage-ink/80">Arrival QPS</span>
          <span className="font-mono font-semibold">
            {state.arrivalQps.toLocaleString()}
          </span>
        </div>
        <input
          type="range"
          min={2000}
          max={40000}
          step={1000}
          value={state.arrivalQps}
          onChange={(e) =>
            setState((prev) => ({ ...prev, arrivalQps: Number(e.target.value) }))
          }
          className="w-full accent-accent"
        />
      </label>

      <div className="space-y-1.5 border-t border-stage-border pt-2">
        <div className="text-stage-ink/75">Click tower or toggle node state</div>
        <div className="flex flex-wrap gap-1.5">
          {activeNodeIds.map((id) => {
            const alive = !state.deadNodeIds.includes(id);
            return (
              <button
                key={id}
                type="button"
                onClick={() => handleToggleNode(id)}
                className={`rounded border px-2 py-0.5 font-mono text-xs transition-colors ${
                  alive
                    ? 'border-stage-border bg-white/5 text-stage-ink hover:bg-white/10'
                    : 'border-[#BE123C]/60 bg-[#BE123C]/20 text-[#FDA4AF]'
                }`}
              >
                {id} {alive ? 'ON' : 'DOWN'}
              </button>
            );
          })}
        </div>
      </div>

      <label className="flex items-center justify-between border-t border-stage-border pt-2">
        <span className="text-stage-ink/80">Show virtual node markers</span>
        <input
          type="checkbox"
          checked={state.showVnodes}
          onChange={(e) =>
            setState((prev) => ({ ...prev, showVnodes: e.target.checked }))
          }
          className="accent-accent"
        />
      </label>
    </>
  );

  const maxLoadThreshold = Math.max(
    36,
    100 / Math.max(1, liveRing.aliveNodeIds.length) + 14
  );

  const labelOverlay = (
    <div className="relative h-full w-full overflow-hidden">
      {liveRing.nodeStats.map((stat) => {
        const isHot = stat.alive && stat.loadPct > maxLoadThreshold;
        return (
          <div
            key={stat.nodeId}
            ref={(el) => {
              labelElementsRef.current[stat.nodeId] = el;
            }}
            style={{ opacity: 0, willChange: 'transform' }}
            className={`absolute top-0 left-0 whitespace-nowrap rounded-md border px-2 py-0.5 font-mono text-[11px] font-semibold leading-tight shadow-sm ${
              !stat.alive
                ? 'border-[#BE123C]/60 bg-[#141923]/95 text-[#FDA4AF]'
                : isHot
                  ? 'border-[#BE123C]/70 bg-[#141923]/95 text-[#FDA4AF]'
                  : 'border-[#252E3D] bg-[#141923]/95 text-[#E6EDF3]'
            }`}
          >
            <span>{stat.label}</span>
            <span className="ml-1.5 text-[#94A3B8]">
              {stat.alive ? `${stat.loadPct.toFixed(1)}%` : 'DOWN'}
            </span>
          </div>
        );
      })}
    </div>
  );

  return (
    <StageFrame
      theme="dark"
      toolbarControls={toolbarControls}
      metrics={metrics}
      statusText="Click any tower to fail/revive · Drag to orbit"
      statusTone="neutral"
      parametersContent={parametersContent}
      onReset={handleReset}
      cinemaMode={cinemaMode}
      onToggleCinema={onToggleCinema}
    >
      <StageCanvas
        animate={false}
        cameraPosition={CAMERA_DEFAULT}
        cameraTarget={CAMERA_TARGET}
        overlay={labelOverlay}
      >
        <ConsistentHashRing3D
          ring={liveRing}
          onToggleNode={handleToggleNode}
          hotKeyFactor={state.hotKeyFactor}
          showVnodes={state.showVnodes}
          labelElementsRef={labelElementsRef}
        />
      </StageCanvas>
    </StageFrame>
  );
}
