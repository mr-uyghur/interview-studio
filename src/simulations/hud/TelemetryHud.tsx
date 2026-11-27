'use client';

import { TelemetryStrip, type StripTone, type TelemetryMetric } from './TelemetryStrip';

export type TelemetryTone = 'neutral' | 'cyan' | 'emerald' | 'amber' | 'rose';

export interface TelemetryExtraBadge {
  label: string;
  value: string;
  tone?: TelemetryTone;
}

export interface TelemetryHudProps {
  qps: number | string;
  qpsLabel?: string;
  p50Ms: number;
  p99Ms: number;
  errorRatePct: number;
  utilization: number;
  extraBadges?: TelemetryExtraBadge[];
  bottleneck?: string;
  compact?: boolean;
}

function mapTone(tone?: TelemetryTone): StripTone {
  if (tone === 'emerald') return 'ok';
  if (tone === 'amber') return 'warn';
  if (tone === 'rose') return 'bad';
  if (tone === 'cyan') return 'accent';
  return 'neutral';
}

function formatLatency(ms: number): string {
  if (ms >= 1000) return `${(ms / 1000).toFixed(2)}s`;
  return `${Math.round(ms)}ms`;
}

function formatQps(qps: number | string): string {
  if (typeof qps === 'string') return qps;
  if (qps >= 1000) return `${(qps / 1000).toFixed(1)}k`;
  return `${Math.round(qps)}`;
}

/**
 * Legacy wrapper around the compact single-row TelemetryStrip (max 3 metrics).
 */
export function TelemetryHud({
  qps,
  qpsLabel = 'QPS',
  p99Ms,
  errorRatePct,
  utilization,
  extraBadges,
  bottleneck,
  compact = false,
}: TelemetryHudProps) {
  const p99Tone: StripTone =
    p99Ms >= 800 ? 'bad' : p99Ms >= 180 ? 'warn' : 'ok';
  const rhoTone: StripTone =
    utilization >= 0.95 ? 'bad' : utilization >= 0.72 ? 'warn' : 'ok';

  const metrics: TelemetryMetric[] = [
    { label: qpsLabel, value: formatQps(qps), tone: 'accent' },
    { label: 'p99', value: formatLatency(p99Ms), tone: p99Tone },
    extraBadges?.[0]
      ? {
          label: extraBadges[0].label,
          value: extraBadges[0].value,
          tone: mapTone(extraBadges[0].tone),
        }
      : {
          label: 'Util ρ',
          value: `${Math.round(utilization * 100)}%`,
          tone: rhoTone,
        },
  ];

  const statusTone: StripTone =
    utilization >= 0.9 || errorRatePct >= 2
      ? 'bad'
      : utilization >= 0.72
        ? 'warn'
        : 'ok';

  return (
    <div className="overflow-hidden rounded-xl border border-hairline bg-surface">
      <TelemetryStrip
        metrics={metrics}
        theme="paper"
        statusText={!compact ? bottleneck : undefined}
        statusTone={statusTone}
      />
    </div>
  );
}
