'use client';

import type { StagePluginProps } from '@/content/stages/registry';
import type { DeepDiveTier } from '@/content/types';
import { TicketmasterContention2D } from '@/simulations/flow/TicketmasterContention2D';
import {
  TicketmasterFlow2D,
  type TicketmasterFlowStep,
} from '@/simulations/flow/TicketmasterFlow2D';
import { StageFrame } from '@/simulations/hud/StageFrame';
import type { StripTone, TelemetryMetric } from '@/simulations/hud/TelemetryStrip';
import {
  simulateTicketmaster,
  type TicketmasterDeepDive,
  type TicketmasterTiers,
} from '@/simulations/math/contention';
import { Flame, ServerCrash } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';

type TicketmasterTab = 'flow' | 'contention';

interface TicketmasterPreset {
  totalQps: number;
  deepDiveFocus: TicketmasterDeepDive;
  activeStep: TicketmasterFlowStep;
  tiers: TicketmasterTiers;
  cacheCrashed: boolean;
  flashSaleSpike: boolean;
  defaultTab: TicketmasterTab;
}

const PRESETS: Record<string, TicketmasterPreset> = {
  requirements: {
    totalQps: 6000,
    deepDiveFocus: 'seat-lock',
    activeStep: 'all',
    tiers: {
      'seat-lock': 'bad',
      'view-scaling': 'bad',
      'waiting-queue': 'bad',
      search: 'bad',
    },
    cacheCrashed: false,
    flashSaleSpike: false,
    defaultTab: 'flow',
  },
  setup: {
    totalQps: 6000,
    deepDiveFocus: 'seat-lock',
    activeStep: 'all',
    tiers: {
      'seat-lock': 'good',
      'view-scaling': 'good',
      'waiting-queue': 'good',
      search: 'good',
    },
    cacheCrashed: false,
    flashSaleSpike: false,
    defaultTab: 'flow',
  },
  hld: {
    totalQps: 9000,
    deepDiveFocus: 'view-scaling',
    activeStep: 'all',
    tiers: {
      'seat-lock': 'good',
      'view-scaling': 'good',
      'waiting-queue': 'good',
      search: 'good',
    },
    cacheCrashed: false,
    flashSaleSpike: false,
    defaultTab: 'flow',
  },
  'dd-seat-lock': {
    totalQps: 18000,
    deepDiveFocus: 'seat-lock',
    activeStep: 'book',
    tiers: {
      'seat-lock': 'bad',
      'view-scaling': 'great',
      'waiting-queue': 'good',
      search: 'great',
    },
    cacheCrashed: false,
    flashSaleSpike: true,
    defaultTab: 'contention',
  },
  'dd-view-scaling': {
    totalQps: 24000,
    deepDiveFocus: 'view-scaling',
    activeStep: 'view',
    tiers: {
      'seat-lock': 'great',
      'view-scaling': 'bad',
      'waiting-queue': 'good',
      search: 'great',
    },
    cacheCrashed: false,
    flashSaleSpike: true,
    defaultTab: 'flow',
  },
  'dd-waiting-queue': {
    totalQps: 38000,
    deepDiveFocus: 'waiting-queue',
    activeStep: 'book',
    tiers: {
      'seat-lock': 'great',
      'view-scaling': 'great',
      'waiting-queue': 'bad',
      search: 'great',
    },
    cacheCrashed: false,
    flashSaleSpike: true,
    defaultTab: 'flow',
  },
  'dd-search': {
    totalQps: 15000,
    deepDiveFocus: 'search',
    activeStep: 'search',
    tiers: {
      'seat-lock': 'great',
      'view-scaling': 'great',
      'waiting-queue': 'great',
      search: 'bad',
    },
    cacheCrashed: false,
    flashSaleSpike: false,
    defaultTab: 'flow',
  },
  'dd-caching': {
    totalQps: 32000,
    deepDiveFocus: 'view-scaling',
    activeStep: 'view',
    tiers: {
      'seat-lock': 'great',
      'view-scaling': 'great',
      'waiting-queue': 'great',
      search: 'great',
    },
    cacheCrashed: true,
    flashSaleSpike: true,
    defaultTab: 'flow',
  },
  'final-design': {
    totalQps: 45000,
    deepDiveFocus: 'seat-lock',
    activeStep: 'all',
    tiers: {
      'seat-lock': 'great',
      'view-scaling': 'great',
      'waiting-queue': 'great',
      search: 'great',
    },
    cacheCrashed: false,
    flashSaleSpike: true,
    defaultTab: 'contention',
  },
};

function resolvePresetKey(activePresetId?: string): keyof typeof PRESETS {
  if (activePresetId && activePresetId in PRESETS) {
    return activePresetId;
  }
  return 'hld';
}

function formatQps(qps: number): string {
  return qps >= 1000 ? `${(qps / 1000).toFixed(1)}k` : `${Math.round(qps)}`;
}

function formatMs(ms: number): string {
  return ms >= 1000 ? `${(ms / 1000).toFixed(2)}s` : `${Math.round(ms)}ms`;
}

export default function TicketmasterStage({
  activePresetId,
  cinemaMode = false,
  onToggleCinema,
}: StagePluginProps) {
  const presetKey = resolvePresetKey(activePresetId);
  const [state, setState] = useState<TicketmasterPreset>(() => PRESETS[presetKey]);
  const [activeTab, setActiveTab] = useState<TicketmasterTab>(
    () => PRESETS[presetKey].defaultTab
  );

  useEffect(() => {
    const next = PRESETS[presetKey];
    setState(next);
    setActiveTab(next.defaultTab);
  }, [presetKey]);

  const simulation = useMemo(
    () =>
      simulateTicketmaster({
        totalQps: state.totalQps,
        deepDiveFocus: state.deepDiveFocus,
        tiers: state.tiers,
        cacheCrashed: state.cacheCrashed,
        flashSaleSpike: state.flashSaleSpike,
      }),
    [state]
  );

  const handleReset = useCallback(() => {
    const base = PRESETS[presetKey];
    setState(base);
    setActiveTab(base.defaultTab);
  }, [presetKey]);

  const setSubsystemTier = useCallback(
    (subsystem: TicketmasterDeepDive, tier: DeepDiveTier) => {
      setState((prev) => ({
        ...prev,
        tiers: { ...prev.tiers, [subsystem]: tier },
      }));
    },
    []
  );

  const p99Tone: StripTone =
    simulation.overall.p99Ms >= 800
      ? 'bad'
      : simulation.overall.p99Ms >= 180
        ? 'warn'
        : 'ok';
  const errTone: StripTone =
    simulation.overall.errorRatePct >= 5
      ? 'bad'
      : simulation.overall.errorRatePct >= 0.5
        ? 'warn'
        : 'ok';
  const statusTone: StripTone =
    simulation.overall.status === 'saturated'
      ? 'bad'
      : simulation.overall.status === 'degraded'
        ? 'warn'
        : 'ok';

  const metrics: TelemetryMetric[] = [
    {
      label: 'Throughput',
      value: `${formatQps(simulation.overall.throughputQps)} QPS`,
      tone: 'accent',
    },
    {
      label: 'p99',
      value: formatMs(simulation.overall.p99Ms),
      tone: p99Tone,
    },
    {
      label: 'Error %',
      value: `${simulation.overall.errorRatePct.toFixed(1)}%`,
      tone: errTone,
    },
  ];

  // Tier 1 toolbar: Tab switcher + 1 contextual control for the active preset
  const contextualControl = (() => {
    if (presetKey === 'dd-caching') {
      return (
        <button
          type="button"
          onClick={() =>
            setState((prev) => ({ ...prev, cacheCrashed: !prev.cacheCrashed }))
          }
          className={`inline-flex h-7 items-center gap-1.5 rounded-md border px-2.5 text-xs font-medium transition-colors ${
            state.cacheCrashed
              ? 'border-bad/40 bg-[#FFF1F2] text-bad'
              : 'border-hairline bg-subtle text-ink-secondary hover:text-ink'
          }`}
        >
          <ServerCrash className="h-3.5 w-3.5" aria-hidden />
          {state.cacheCrashed ? 'Redis: Offline' : 'Crash Redis'}
        </button>
      );
    }

    if (
      presetKey === 'dd-seat-lock' ||
      presetKey === 'dd-waiting-queue' ||
      presetKey === 'dd-view-scaling' ||
      presetKey === 'dd-search'
    ) {
      const targetSubsystem = state.deepDiveFocus;
      const currentTier = state.tiers[targetSubsystem];
      return (
        <div className="inline-flex h-7 items-center rounded-md border border-hairline bg-subtle p-0.5 text-xs">
          {(['bad', 'good', 'great'] as DeepDiveTier[]).map((tier) => (
            <button
              key={tier}
              type="button"
              onClick={() => setSubsystemTier(targetSubsystem, tier)}
              className={`rounded px-2 py-0.5 font-medium capitalize transition-colors ${
                currentTier === tier
                  ? 'bg-surface text-ink shadow-2xs'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              {tier}
            </button>
          ))}
        </div>
      );
    }

    return (
      <button
        type="button"
        onClick={() =>
          setState((prev) => ({ ...prev, flashSaleSpike: !prev.flashSaleSpike }))
        }
        className={`inline-flex h-7 items-center gap-1.5 rounded-md border px-2.5 text-xs font-medium transition-colors ${
          state.flashSaleSpike
            ? 'border-lens/40 bg-lens-soft text-lens'
            : 'border-hairline bg-subtle text-ink-secondary hover:text-ink'
        }`}
      >
        <Flame className="h-3.5 w-3.5" aria-hidden />
        {state.flashSaleSpike ? 'Flash Sale: ON' : 'Flash Sale: Off'}
      </button>
    );
  })();

  const toolbarControls = (
    <>
      <div
        role="tablist"
        aria-label="Ticketmaster stage view"
        className="inline-flex h-7 items-center rounded-md border border-hairline bg-subtle p-0.5 text-xs"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'flow'}
          onClick={() => setActiveTab('flow')}
          className={`rounded px-2.5 py-0.5 font-medium transition-colors ${
            activeTab === 'flow'
              ? 'bg-surface text-ink shadow-2xs'
              : 'text-ink-muted hover:text-ink'
          }`}
        >
          Architecture Flow
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'contention'}
          onClick={() => setActiveTab('contention')}
          className={`rounded px-2.5 py-0.5 font-medium transition-colors ${
            activeTab === 'contention'
              ? 'bg-surface text-ink shadow-2xs'
              : 'text-ink-muted hover:text-ink'
          }`}
        >
          Seat Contention &amp; M/M/c
        </button>
      </div>
      {contextualControl}
    </>
  );

  const parametersContent = (
    <>
      <label className="block space-y-1">
        <div className="flex justify-between">
          <span className="text-ink-secondary">Ingress QPS</span>
          <span className="font-mono font-semibold">
            {state.totalQps.toLocaleString()}
          </span>
        </div>
        <input
          type="range"
          min={2000}
          max={60000}
          step={1000}
          value={state.totalQps}
          onChange={(e) =>
            setState((prev) => ({ ...prev, totalQps: Number(e.target.value) }))
          }
          className="w-full accent-accent"
        />
      </label>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() =>
            setState((prev) => ({ ...prev, flashSaleSpike: !prev.flashSaleSpike }))
          }
          className={`flex-1 rounded-md border px-2.5 py-1.5 text-xs font-medium ${
            state.flashSaleSpike
              ? 'border-lens/40 bg-lens-soft text-lens'
              : 'border-hairline bg-subtle text-ink-secondary'
          }`}
        >
          Flash Spike: {state.flashSaleSpike ? 'ON' : 'OFF'}
        </button>
        <button
          type="button"
          onClick={() =>
            setState((prev) => ({ ...prev, cacheCrashed: !prev.cacheCrashed }))
          }
          className={`flex-1 rounded-md border px-2.5 py-1.5 text-xs font-medium ${
            state.cacheCrashed
              ? 'border-bad/40 bg-[#FFF1F2] text-bad'
              : 'border-hairline bg-subtle text-ink-secondary'
          }`}
        >
          Redis: {state.cacheCrashed ? 'OFFLINE' : 'UP'}
        </button>
      </div>

      <div className="space-y-2 border-t border-hairline pt-2">
        <div className="font-semibold text-ink">Subsystem Tiers</div>
        {(
          [
            ['seat-lock', 'Seat Locking'],
            ['view-scaling', 'Event / Seat Views'],
            ['waiting-queue', 'Waiting Queue'],
            ['search', 'Event Search'],
          ] as Array<[TicketmasterDeepDive, string]>
        ).map(([key, label]) => (
          <div key={key} className="flex items-center justify-between gap-2">
            <span className="text-ink-secondary">{label}</span>
            <div className="inline-flex rounded border border-hairline bg-subtle p-0.5">
              {(['bad', 'good', 'great'] as DeepDiveTier[]).map((tier) => (
                <button
                  key={tier}
                  type="button"
                  onClick={() => setSubsystemTier(key, tier)}
                  className={`rounded px-1.5 py-0.5 text-xs capitalize ${
                    state.tiers[key] === tier
                      ? 'bg-surface font-semibold text-ink'
                      : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  {tier}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="space-y-1 border-t border-hairline pt-2">
        <div className="font-semibold text-ink">Flow Step Filter</div>
        <div className="grid grid-cols-4 gap-1">
          {(['all', 'view', 'search', 'book'] as TicketmasterFlowStep[]).map(
            (step) => (
              <button
                key={step}
                type="button"
                onClick={() => setState((prev) => ({ ...prev, activeStep: step }))}
                className={`rounded border py-1 text-xs capitalize ${
                  state.activeStep === step
                    ? 'border-accent/40 bg-accent-soft font-semibold text-accent'
                    : 'border-hairline bg-subtle text-ink-muted hover:text-ink'
                }`}
              >
                {step}
              </button>
            )
          )}
        </div>
      </div>
    </>
  );

  return (
    <StageFrame
      theme="paper"
      toolbarControls={toolbarControls}
      metrics={metrics}
      statusText={simulation.bottleneckLabel}
      statusTone={statusTone}
      parametersContent={parametersContent}
      onReset={handleReset}
      cinemaMode={cinemaMode}
      onToggleCinema={onToggleCinema}
    >
      {activeTab === 'flow' ? (
        <TicketmasterFlow2D
          simulation={simulation}
          activeStep={state.activeStep}
          cacheCrashed={state.cacheCrashed}
          onSelectDeepDive={(focus) =>
            setState((prev) => ({ ...prev, deepDiveFocus: focus }))
          }
        />
      ) : (
        <TicketmasterContention2D
          simulation={simulation}
          seatLockTier={state.tiers['seat-lock']}
          onChangeSeatLockTier={(tier) => setSubsystemTier('seat-lock', tier)}
          cacheCrashed={state.cacheCrashed}
        />
      )}
    </StageFrame>
  );
}
