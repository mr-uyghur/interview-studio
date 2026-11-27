'use client';

import type { DeepDiveTier } from '@/content/types';
import type { TicketmasterSimOutput } from '@/simulations/math/contention';
import { computeQueueTelemetry } from '@/simulations/math/queueing';
import { Play, RotateCcw } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';

export interface TicketmasterContention2DProps {
  simulation: TicketmasterSimOutput;
  seatLockTier: DeepDiveTier;
  onChangeSeatLockTier: (tier: DeepDiveTier) => void;
  cacheCrashed: boolean;
}

interface RaceScenario {
  label: string;
  lockMechanism: string;
  userA: string[];
  userB: string[];
  dbOutcome: string;
}

const RACE_SCENARIOS: Record<DeepDiveTier, RaceScenario> = {
  bad: {
    label: 'Bad: DB Row Lock (FOR UPDATE)',
    lockMechanism: 'Postgres row lock held open across 10m payment entry',
    userA: [
      'BEGIN; SELECT * FROM seats WHERE id = A12 FOR UPDATE',
      'Holds row lock + DB conn while typing credit card...',
      '200-conn pool exhausted; other fans pile up in wait queue',
      'Slow COMMIT / timeout triggers retry storm & oversell risk',
    ],
    userB: [
      'BEGIN; SELECT * FROM seats WHERE id = A12 FOR UPDATE',
      'BLOCKED waiting on User A row lock (connection pinned)',
      'Statement timeout after 5,000ms -> HTTP 503',
      'Client auto-retries -> doubles DB pool pressure',
    ],
    dbOutcome: 'Throughput collapses to pool_size / hold_time (< 1/s)',
  },
  good: {
    label: 'Good: Status=RESERVED + TTL Cron',
    lockMechanism: 'Short DB transaction sets reserved_until = now() + 10m',
    userA: [
      'UPDATE seats SET status=RESERVED WHERE id=A12 AND status=FREE',
      'COMMIT in 12ms — DB connection immediately freed',
      'Enters payment form; hold expires at T+10m if abandoned',
      'Confirmed via idempotent payment webhook',
    ],
    userB: [
      'UPDATE seats SET status=RESERVED WHERE id=A12 AND status=FREE',
      '0 rows affected -> immediate 409 Conflict in 10ms',
      'Connection released; user picks Seat A14 instead',
      'Abandoned holds wait up to ~60s for cron reaper sweep',
    ],
    dbOutcome: 'Short txns scale ~4k QPS, minor stale-window lag on expiry',
  },
  great: {
    label: 'Great: Redis NX EX 600 + SKIP LOCKED',
    lockMechanism: 'In-memory atomic hold + durable Postgres fallback',
    userA: [
      'Redis: SET seat:A12 userA NX EX 600 -> OK (1.4ms)',
      'Postgres txn marks RESERVED using SKIP LOCKED',
      'Zero DB connection held during user payment entry',
      'TTL auto-expires cleanly in Redis with zero cron lag',
    ],
    userB: [
      'Redis: SET seat:A12 userB NX EX 600 -> nil (1.2ms)',
      'Rejected at cache tier — zero Postgres query executed!',
      'SSE stream pushes live Seat A12 lock diff to browsers',
      'Falls back to Postgres partial unique index if Redis fails',
    ],
    dbOutcome: 'Zero oversell, <2ms contention rejection, DB stays cool',
  },
};

const TIER_PILL: Record<DeepDiveTier, { bg: string; text: string; bar: string }> = {
  bad: { bg: 'bg-bad/10 border-bad/30', text: 'text-bad', bar: 'bg-bad' },
  good: { bg: 'bg-lens-soft border-warn/35', text: 'text-warn', bar: 'bg-warn' },
  great: { bg: 'bg-accent-soft border-accent/35', text: 'text-accent', bar: 'bg-ok' },
};

const PHASE_LABELS = ['T0 Request', 'T1 Lock', 'T2 Contend', 'T3 Commit'];

export function TicketmasterContention2D({
  simulation,
  seatLockTier,
  onChangeSeatLockTier,
  cacheCrashed,
}: TicketmasterContention2DProps) {
  const [raceStep, setRaceStep] = useState(1);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    if (!playing) return;
    const timer = setInterval(() => {
      setRaceStep((prev) => {
        if (prev >= 3) {
          setPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, 950);
    return () => clearInterval(timer);
  }, [playing]);

  const scenario = RACE_SCENARIOS[seatLockTier];
  const { dbConnectionsUsed, dbConnectionsMax, dbLockContentionPct, oversellRiskPct } =
    simulation.overall;
  const poolPct = Math.min(
    100,
    Math.round((dbConnectionsUsed / Math.max(1, dbConnectionsMax)) * 100)
  );
  const poolBarColor =
    poolPct >= 85 ? 'bg-bad' : poolPct >= 60 ? 'bg-warn' : 'bg-ok';

  // Build live M/M/c hockey-stick curve (Util ρ vs p99) from queueing math
  const curveData = useMemo(() => {
    const params =
      seatLockTier === 'bad'
        ? { instances: 1, cap: 260, baseMs: 180, hit: 0 }
        : seatLockTier === 'good'
          ? { instances: 4, cap: 1200, baseMs: 34, hit: 0 }
          : cacheCrashed
            ? { instances: 4, cap: 1400, baseMs: 42, hit: 0 }
            : { instances: 6, cap: 3200, baseMs: 16, hit: 0.45 };

    const totalCap = params.instances * params.cap;
    const points: Array<{ rho: number; p99Ms: number }> = [];
    for (let i = 1; i <= 26; i++) {
      const rho = i * 0.05; // 0.05 .. 1.30
      const arrivalQps = (rho * totalCap) / Math.max(0.05, 1 - params.hit);
      const tel = computeQueueTelemetry({
        arrivalQps,
        instances: params.instances,
        capacityPerInstanceQps: params.cap,
        baseLatencyMs: params.baseMs,
        cacheHitRate: params.hit,
      });
      points.push({ rho, p99Ms: tel.p99Ms });
    }
    return points;
  }, [seatLockTier, cacheCrashed]);

  const svgWidth = 340;
  const svgHeight = 165;
  const padL = 38;
  const padR = 14;
  const padT = 14;
  const padB = 26;
  const plotW = svgWidth - padL - padR;
  const plotH = svgHeight - padT - padB;
  const maxRho = 1.3;
  const maxP99 = 5000;

  const toX = (rho: number) =>
    padL + (Math.min(maxRho, Math.max(0, rho)) / maxRho) * plotW;
  const toY = (p99: number) =>
    padT + (1 - Math.min(maxP99, Math.max(0, p99)) / maxP99) * plotH;

  const pathD = curveData
    .map(
      (pt, idx) =>
        `${idx === 0 ? 'M' : 'L'} ${toX(pt.rho).toFixed(1)} ${toY(pt.p99Ms).toFixed(1)}`
    )
    .join(' ');

  const liveRho = simulation.stages.book.utilization;
  const liveP99 = simulation.stages.book.p99Ms;
  const livePointColor =
    liveRho >= 1
      ? 'var(--status-bad)'
      : liveRho >= 0.75
        ? 'var(--status-warn)'
        : 'var(--accent-primary)';

  return (
    <div className="flex h-full flex-col gap-3 overflow-y-auto bg-canvas p-3 text-ink">
      {/* Tier Selector Row + Race Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-hairline bg-surface px-3 py-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {(['bad', 'good', 'great'] as DeepDiveTier[]).map((tier) => {
            const active = seatLockTier === tier;
            const label =
              tier === 'bad'
                ? 'Bad (DB Row Lock)'
                : tier === 'good'
                  ? 'Good (RESERVED + Cron)'
                  : 'Great (Redis NX + SKIP LOCKED)';
            return (
              <button
                key={tier}
                type="button"
                onClick={() => onChangeSeatLockTier(tier)}
                className={`rounded-md border px-2.5 py-1 text-xs font-medium transition-colors ${
                  active
                    ? `${TIER_PILL[tier].bg} ${TIER_PILL[tier].text}`
                    : 'border-hairline bg-canvas text-ink-secondary hover:border-strong hover:text-ink'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              if (raceStep >= 3) setRaceStep(0);
              setPlaying((p) => !p);
            }}
            className="inline-flex items-center gap-1 rounded-md border border-accent/40 bg-accent-soft px-2.5 py-1 text-xs font-medium text-accent hover:bg-accent/15"
          >
            <Play className="h-3 w-3 fill-current" aria-hidden />
            {playing ? 'Playing...' : 'Replay Seat A12 Race'}
          </button>
          <button
            type="button"
            onClick={() => {
              setPlaying(false);
              setRaceStep(0);
            }}
            aria-label="Reset seat race step"
            className="rounded-md border border-hairline bg-canvas p-1 text-ink-muted hover:text-ink"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden />
          </button>
        </div>
      </div>

      {/* Main 2-Column Interactive Grid */}
      <div className="grid min-h-0 flex-1 grid-cols-1 gap-3 lg:grid-cols-[1.25fr_1fr]">
        {/* Left: Seat A12 Race Timeline + 200-Conn DB Pool Saturation */}
        <div className="flex flex-col justify-between gap-3 rounded-xl border border-hairline bg-surface p-3">
          <div>
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-xs font-semibold text-ink">
                  Seat A12 Contention Race — {scenario.label}
                </div>
                <div className="text-xs text-ink-muted">
                  {scenario.lockMechanism}
                </div>
              </div>
              <div className="flex items-center gap-1">
                {PHASE_LABELS.map((lbl, idx) => (
                  <button
                    key={lbl}
                    type="button"
                    onClick={() => {
                      setPlaying(false);
                      setRaceStep(idx);
                    }}
                    className={`rounded px-2 py-0.5 font-mono text-xs transition-colors ${
                      raceStep === idx
                        ? 'bg-ink text-surface'
                        : 'bg-subtle text-ink-muted hover:text-ink'
                    }`}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
            </div>

            {/* User A vs User B Contention Lanes */}
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <div className="rounded-lg border border-hairline bg-canvas p-2.5">
                <div className="mb-1.5 flex items-center justify-between text-xs">
                  <span className="font-semibold text-accent">
                    Fan A (First Arrival)
                  </span>
                  <span className="font-mono text-ink-muted">Seat A12</span>
                </div>
                <ol className="space-y-1 text-xs">
                  {scenario.userA.map((line, i) => (
                    <li
                      key={line}
                      className={`rounded px-2 py-1 transition-colors ${
                        i === raceStep
                          ? 'bg-accent-soft font-medium text-ink'
                          : i < raceStep
                            ? 'text-ink-secondary'
                            : 'text-ink-muted/60'
                      }`}
                    >
                      <span className="mr-1.5 font-mono text-ink-muted">
                        T{i}
                      </span>
                      {line}
                    </li>
                  ))}
                </ol>
              </div>

              <div className="rounded-lg border border-hairline bg-canvas p-2.5">
                <div className="mb-1.5 flex items-center justify-between text-xs">
                  <span className="font-semibold text-lens">
                    Fan B (+2ms Contender)
                  </span>
                  <span className="font-mono text-ink-muted">Seat A12</span>
                </div>
                <ol className="space-y-1 text-xs">
                  {scenario.userB.map((line, i) => (
                    <li
                      key={line}
                      className={`rounded px-2 py-1 transition-colors ${
                        i === raceStep
                          ? seatLockTier === 'bad'
                            ? 'bg-bad/10 font-medium text-bad'
                            : 'bg-lens-soft font-medium text-ink'
                          : i < raceStep
                            ? 'text-ink-secondary'
                            : 'text-ink-muted/60'
                      }`}
                    >
                      <span className="mr-1.5 font-mono text-ink-muted">
                        T{i}
                      </span>
                      {line}
                    </li>
                  ))}
                </ol>
              </div>
            </div>
          </div>

          {/* 200-Connection DB Pool Saturation Bar */}
          <div className="rounded-lg border border-hairline bg-canvas p-2.5">
            <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-ink">
                Postgres Connection Pool Saturation
              </span>
              <span className="font-mono font-semibold tabular-nums text-ink">
                {dbConnectionsUsed} / {dbConnectionsMax} conns ({poolPct}%)
              </span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-subtle">
              <div
                className={`h-full rounded-full transition-all duration-300 ${poolBarColor}`}
                style={{ width: `${poolPct}%` }}
              />
            </div>
            <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-xs text-ink-muted">
              <span>
                Lock contention:{' '}
                <strong className="font-mono text-ink">
                  {dbLockContentionPct.toFixed(0)}%
                </strong>
              </span>
              <span>
                Oversell risk:{' '}
                <strong
                  className={`font-mono ${
                    oversellRiskPct > 0 ? 'text-bad' : 'text-ok'
                  }`}
                >
                  {oversellRiskPct.toFixed(1)}%
                </strong>
              </span>
              <span className="truncate">{scenario.dbOutcome}</span>
            </div>
          </div>
        </div>

        {/* Right: Crisp Live SVG M/M/c Hockey-Stick Curve */}
        <div className="flex flex-col justify-between rounded-xl border border-hairline bg-surface p-3">
          <div className="mb-1 flex items-center justify-between gap-2">
            <div>
              <div className="text-xs font-semibold text-ink">
                M/M/c Hockey-Stick (Util ρ vs p99)
              </div>
              <div className="text-xs text-ink-muted">
                Tail latency explodes as ρ → 1.0
              </div>
            </div>
            <div className="text-right font-mono text-xs">
              <div className="font-semibold" style={{ color: livePointColor }}>
                ρ = {Math.round(liveRho * 100)}%
              </div>
              <div className="text-ink-muted">
                p99 ={' '}
                {liveP99 >= 1000
                  ? `${(liveP99 / 1000).toFixed(2)}s`
                  : `${Math.round(liveP99)}ms`}
              </div>
            </div>
          </div>

          <svg
            viewBox={`0 0 ${svgWidth} ${svgHeight}`}
            className="w-full overflow-visible"
            role="img"
            aria-label="M/M/c utilization versus p99 latency curve"
          >
            {/* Horizontal grid lines */}
            {[0, 1000, 2500, 5000].map((ms) => {
              const y = toY(ms);
              return (
                <g key={ms}>
                  <line
                    x1={padL}
                    y1={y}
                    x2={svgWidth - padR}
                    y2={y}
                    stroke="var(--border-hairline)"
                    strokeWidth="1"
                  />
                  <text
                    x={padL - 5}
                    y={y + 3}
                    textAnchor="end"
                    className="fill-ink-muted font-mono text-[10px]"
                  >
                    {ms >= 1000 ? `${ms / 1000}s` : '0'}
                  </text>
                </g>
              );
            })}

            {/* Vertical saturation threshold at rho = 1.0 */}
            <line
              x1={toX(1.0)}
              y1={padT}
              x2={toX(1.0)}
              y2={svgHeight - padB}
              stroke="var(--status-bad)"
              strokeDasharray="4 3"
              strokeWidth="1.2"
            />
            <text
              x={toX(1.0) - 3}
              y={padT + 10}
              textAnchor="end"
              className="fill-bad font-mono text-[10px]"
            >
              ρ=1.0 cliff
            </text>

            {/* X-axis labels */}
            {[0, 0.5, 0.75, 1.0, 1.25].map((rho) => (
              <text
                key={rho}
                x={toX(rho)}
                y={svgHeight - 8}
                textAnchor="middle"
                className="fill-ink-muted font-mono text-[10px]"
              >
                {Math.round(rho * 100)}%
              </text>
            ))}

            {/* Hockey-stick curve */}
            <path
              d={pathD}
              fill="none"
              stroke="var(--accent-primary)"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {/* Live operating point */}
            <circle
              cx={toX(liveRho)}
              cy={toY(liveP99)}
              r="5"
              fill={livePointColor}
              stroke="var(--surface-card)"
              strokeWidth="2"
            />
          </svg>

          <div className="mt-1 flex items-center justify-between border-t border-hairline pt-2 text-xs text-ink-muted">
            <span>
              Capacity:{' '}
              <strong className="font-mono text-ink">
                {simulation.stages.book.capacityQps.toLocaleString()} QPS
              </strong>
            </span>
            <span>
              Admitted:{' '}
              <strong className="font-mono text-ink">
                {simulation.stages.book.qps.toLocaleString()} QPS
              </strong>
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
