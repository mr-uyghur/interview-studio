import type { DeepDiveTier } from '@/content/types';
import { computeQueueTelemetry, type QueueHealthStatus } from './queueing';

export type TicketmasterDeepDive =
  | 'seat-lock'
  | 'view-scaling'
  | 'waiting-queue'
  | 'search';

export type TicketmasterTiers = Record<TicketmasterDeepDive, DeepDiveTier>;

export interface TicketmasterSimInput {
  totalQps: number;
  deepDiveFocus: TicketmasterDeepDive;
  tiers: Partial<TicketmasterTiers>;
  cacheCrashed?: boolean;
  flashSaleSpike?: boolean;
}

export interface StageTelemetry {
  stage: TicketmasterDeepDive;
  tier: DeepDiveTier;
  qps: number;
  capacityQps: number;
  utilization: number;
  p50Ms: number;
  p99Ms: number;
  errorRatePct: number;
  status: QueueHealthStatus;
}

export interface TicketmasterSimOutput {
  overall: {
    totalQps: number;
    effectiveOriginQps: number;
    throughputQps: number;
    p50Ms: number;
    p99Ms: number;
    errorRatePct: number;
    utilization: number;
    queueDepth: number;
    dbConnectionsUsed: number;
    dbConnectionsMax: number;
    dbLockContentionPct: number;
    oversellRiskPct: number;
    status: QueueHealthStatus;
  };
  stages: {
    view: StageTelemetry;
    search: StageTelemetry;
    book: StageTelemetry;
    queue: StageTelemetry;
  };
  focusedStage: StageTelemetry;
  bottleneckLabel: string;
}

const DEFAULT_TIERS: TicketmasterTiers = {
  'seat-lock': 'bad',
  'view-scaling': 'bad',
  'waiting-queue': 'bad',
  search: 'bad',
};

function roundTo(value: number, decimals: number): number {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

/**
 * Simulates Ticketmaster end-to-end throughput, lock contention, p99 latency,
 * error rates, and virtual queue depth under flash-sale load and Redis failure.
 */
export function simulateTicketmaster(
  input: TicketmasterSimInput
): TicketmasterSimOutput {
  const totalQps = Math.max(100, input.totalQps);
  const cacheCrashed = Boolean(input.cacheCrashed);
  const flashSaleSpike = Boolean(input.flashSaleSpike);

  const tiers: TicketmasterTiers = {
    ...DEFAULT_TIERS,
    ...input.tiers,
  };

  // Flash-sale celebrity drop concentrates demand on hot booking + seat-map polling.
  const spikeFactor = flashSaleSpike ? 1.85 : 1.0;
  const bookShare = flashSaleSpike ? 0.22 : 0.1;
  const searchShare = flashSaleSpike ? 0.1 : 0.15;
  const viewShare = 1 - bookShare - searchShare;

  // Polling amplification when waiting-queue is 'bad' (clients poll seat map every 1s).
  const pollingAmplifier =
    tiers['waiting-queue'] === 'bad' ? (flashSaleSpike ? 3.2 : 2.1) : 1.0;

  const rawViewQps = totalQps * viewShare * spikeFactor * pollingAmplifier;
  const rawSearchQps = totalQps * searchShare * (flashSaleSpike ? 1.25 : 1.0);
  const rawBookQps = totalQps * bookShare * spikeFactor;

  // 1. View Scaling stage
  const viewTier = tiers['view-scaling'];
  let viewInstances = 2;
  let viewCapPerInst = 1200;
  let viewBaseMs = 35;
  let viewCacheHit = 0;

  if (viewTier === 'good') {
    viewInstances = 4;
    viewCapPerInst = 3000;
    viewBaseMs = 22;
    viewCacheHit = cacheCrashed ? 0 : 0.35;
  } else if (viewTier === 'great') {
    viewInstances = 6;
    viewCapPerInst = 5000;
    viewBaseMs = 14;
    // CDN + Redis seat-map cache handles 94% unless Redis/edge cache crashes.
    viewCacheHit = cacheCrashed ? 0.15 : 0.94;
  }

  const viewTelemetry = computeQueueTelemetry({
    arrivalQps: rawViewQps,
    instances: viewInstances,
    capacityPerInstanceQps: viewCapPerInst,
    baseLatencyMs: viewBaseMs,
    cacheHitRate: viewCacheHit,
  });

  // 2. Search stage
  const searchTier = tiers.search;
  let searchInstances = 1;
  let searchCapPerInst = 450;
  let searchBaseMs = 135;
  let searchCacheHit = 0;

  if (searchTier === 'good') {
    searchInstances = 2;
    searchCapPerInst = 2000;
    searchBaseMs = 28;
    searchCacheHit = cacheCrashed ? 0 : 0.2;
  } else if (searchTier === 'great') {
    searchInstances = 4;
    searchCapPerInst = 6500;
    searchBaseMs = 12;
    searchCacheHit = cacheCrashed ? 0 : 0.68;
  }

  const searchTelemetry = computeQueueTelemetry({
    arrivalQps: rawSearchQps,
    instances: searchInstances,
    capacityPerInstanceQps: searchCapPerInst,
    baseLatencyMs: searchBaseMs,
    cacheHitRate: searchCacheHit,
  });

  // 3. Waiting Queue stage (Admission control + SSE)
  const queueTier = tiers['waiting-queue'];
  const bookAdmissionCeiling =
    tiers['seat-lock'] === 'great' && !cacheCrashed
      ? 14000
      : tiers['seat-lock'] === 'good'
        ? 4200
        : 320;

  let admittedBookQps = rawBookQps;
  let queueDepth = 0;
  let queueInstances = 2;
  let queueCapPerInst = 2500;
  let queueBaseMs = 40;

  if (queueTier === 'good') {
    queueInstances = 4;
    queueCapPerInst = 4500;
    queueBaseMs = 18;
  } else if (queueTier === 'great') {
    queueInstances = 6;
    queueCapPerInst = 12000;
    queueBaseMs = 10;
    // Virtual Waiting Room smoothly caps checkout bursts to downstream booking capacity.
    const safeAdmissionRate = bookAdmissionCeiling * 0.85;
    if (rawBookQps > safeAdmissionRate) {
      admittedBookQps = safeAdmissionRate;
      queueDepth = Math.round((rawBookQps - safeAdmissionRate) * 18);
    }
  }

  const queueTelemetry = computeQueueTelemetry({
    arrivalQps: rawBookQps + (queueTier === 'bad' ? rawViewQps * 0.25 : 0),
    instances: queueInstances,
    capacityPerInstanceQps: queueCapPerInst,
    baseLatencyMs: queueBaseMs,
    cacheHitRate: queueTier === 'great' && !cacheCrashed ? 0.55 : 0,
  });

  // 4. Seat Lock / Booking stage
  const lockTier = tiers['seat-lock'];
  let lockInstances = 1;
  let lockCapPerInst = 260; // Long-held DB row locks exhaust connection pool ~260 QPS
  let lockBaseMs = 180;
  let lockCacheHit = 0;
  let dbConnectionsMax = 200;

  if (lockTier === 'good') {
    // Status=RESERVED + expiry timestamp + cron reaper: short DB transaction
    lockInstances = 4;
    lockCapPerInst = 1200;
    lockBaseMs = 34;
    dbConnectionsMax = 300;
  } else if (lockTier === 'great') {
    if (cacheCrashed) {
      // Redis lock cluster crashed -> degrades to Postgres SKIP LOCKED fallback
      lockInstances = 4;
      lockCapPerInst = 1400;
      lockBaseMs = 42;
      lockCacheHit = 0;
      dbConnectionsMax = 350;
    } else {
      // Redis distributed lock w/ TTL + Postgres RESERVED + SKIP LOCKED
      lockInstances = 6;
      lockCapPerInst = 3200;
      lockBaseMs = 16;
      lockCacheHit = 0.45;
      dbConnectionsMax = 400;
    }
  }

  const lockTelemetry = computeQueueTelemetry({
    arrivalQps: admittedBookQps,
    instances: lockInstances,
    capacityPerInstanceQps: lockCapPerInst,
    baseLatencyMs: lockBaseMs,
    cacheHitRate: lockCacheHit,
  });

  const viewStage: StageTelemetry = {
    stage: 'view-scaling',
    tier: viewTier,
    qps: roundTo(rawViewQps, 0),
    capacityQps: viewTelemetry.totalCapacityQps,
    utilization: viewTelemetry.utilization,
    p50Ms: viewTelemetry.p50Ms,
    p99Ms: viewTelemetry.p99Ms,
    errorRatePct: viewTelemetry.errorRatePct,
    status: viewTelemetry.status,
  };

  const searchStage: StageTelemetry = {
    stage: 'search',
    tier: searchTier,
    qps: roundTo(rawSearchQps, 0),
    capacityQps: searchTelemetry.totalCapacityQps,
    utilization: searchTelemetry.utilization,
    p50Ms: searchTelemetry.p50Ms,
    p99Ms: searchTelemetry.p99Ms,
    errorRatePct: searchTelemetry.errorRatePct,
    status: searchTelemetry.status,
  };

  const bookStage: StageTelemetry = {
    stage: 'seat-lock',
    tier: lockTier,
    qps: roundTo(admittedBookQps, 0),
    capacityQps: lockTelemetry.totalCapacityQps,
    utilization: lockTelemetry.utilization,
    p50Ms: lockTelemetry.p50Ms,
    p99Ms: lockTelemetry.p99Ms,
    errorRatePct: lockTelemetry.errorRatePct,
    status: lockTelemetry.status,
  };

  const queueStage: StageTelemetry = {
    stage: 'waiting-queue',
    tier: queueTier,
    qps: roundTo(rawBookQps, 0),
    capacityQps: queueTelemetry.totalCapacityQps,
    utilization: queueTelemetry.utilization,
    p50Ms: queueTelemetry.p50Ms,
    p99Ms: queueTelemetry.p99Ms,
    errorRatePct: queueTelemetry.errorRatePct,
    status: queueTelemetry.status,
  };

  const stageList = [viewStage, searchStage, bookStage, queueStage];
  const worstStage = stageList.reduce((worst, cur) =>
    cur.utilization > worst.utilization ? cur : worst
  );

  // Weighted overall latency + worst-bottleneck tail impact.
  const totalWeightedQps = rawViewQps + rawSearchQps + admittedBookQps;
  const overallP50 =
    (viewStage.p50Ms * rawViewQps +
      searchStage.p50Ms * rawSearchQps +
      bookStage.p50Ms * admittedBookQps) /
    Math.max(1, totalWeightedQps);

  const overallP99 = Math.max(
    worstStage.p99Ms,
    (viewStage.p99Ms * 0.45 +
      searchStage.p99Ms * 0.2 +
      bookStage.p99Ms * 0.35)
  );

  const overallErrorRatePct = Math.min(
    99.5,
    (viewStage.errorRatePct * rawViewQps +
      searchStage.errorRatePct * rawSearchQps +
      bookStage.errorRatePct * admittedBookQps) /
      Math.max(1, totalWeightedQps) +
      (worstStage.errorRatePct > 15 ? worstStage.errorRatePct * 0.2 : 0)
  );

  const dbLockContentionPct = Math.min(
    100,
    lockTier === 'bad'
      ? Math.min(100, bookStage.utilization * 72 + (flashSaleSpike ? 18 : 0))
      : lockTier === 'good'
        ? Math.min(95, bookStage.utilization * 38)
        : Math.min(60, bookStage.utilization * (cacheCrashed ? 35 : 12))
  );

  const dbConnectionsUsed = Math.min(
    dbConnectionsMax,
    Math.round(
      dbConnectionsMax *
        Math.min(
          1,
          bookStage.utilization * (lockTier === 'bad' ? 0.95 : 0.45) +
            (viewTier === 'bad' ? viewStage.utilization * 0.35 : 0)
        )
    )
  );

  const oversellRiskPct =
    lockTier === 'bad' && bookStage.utilization > 0.8
      ? roundTo(Math.min(18, (bookStage.utilization - 0.8) * 12), 1)
      : lockTier === 'good' && bookStage.utilization > 1.1
        ? roundTo(Math.min(3.5, (bookStage.utilization - 1.1) * 2), 1)
        : 0;

  const overallStatus: QueueHealthStatus =
    worstStage.utilization >= 1 || overallErrorRatePct >= 5
      ? 'saturated'
      : worstStage.utilization >= 0.75 || overallErrorRatePct >= 0.5
        ? 'degraded'
        : 'healthy';

  const throughputQps = Math.round(
    totalQps * spikeFactor * (1 - overallErrorRatePct / 100)
  );

  let bottleneckLabel = 'All stages healthy within headroom';
  if (cacheCrashed && overallStatus !== 'healthy') {
    bottleneckLabel =
      'Redis & edge cache offline — origin DB absorbing thundering herd';
  } else if (worstStage.utilization >= 0.85) {
    if (worstStage.stage === 'seat-lock') {
      bottleneckLabel =
        lockTier === 'bad'
          ? 'DB row locks exhausting Postgres connection pool during checkout'
          : 'Booking lock contention saturating checkout DB capacity';
    } else if (worstStage.stage === 'view-scaling') {
      bottleneckLabel =
        tiers['waiting-queue'] === 'bad'
          ? '1s seat-map polling thundering herd saturating event read path'
          : 'High-traffic event reads overwhelming origin database';
    } else if (worstStage.stage === 'search') {
      bottleneckLabel =
        searchTier === 'bad'
          ? "SQL LIKE '%query%' full table scan saturating DB CPU"
          : 'Search query volume exceeding index capacity';
    } else {
      bottleneckLabel = 'Ingress admission queue nearing saturation';
    }
  }

  const focusedStage =
    stageList.find((s) => s.stage === input.deepDiveFocus) ?? bookStage;

  return {
    overall: {
      totalQps: roundTo(totalQps * spikeFactor, 0),
      effectiveOriginQps: roundTo(
        viewTelemetry.effectiveQps +
          searchTelemetry.effectiveQps +
          lockTelemetry.effectiveQps,
        0
      ),
      throughputQps,
      p50Ms: roundTo(overallP50, 1),
      p99Ms: roundTo(overallP99, 1),
      errorRatePct: roundTo(overallErrorRatePct, 2),
      utilization: roundTo(worstStage.utilization, 3),
      queueDepth,
      dbConnectionsUsed,
      dbConnectionsMax,
      dbLockContentionPct: roundTo(dbLockContentionPct, 1),
      oversellRiskPct,
      status: overallStatus,
    },
    stages: {
      view: viewStage,
      search: searchStage,
      book: bookStage,
      queue: queueStage,
    },
    focusedStage,
    bottleneckLabel,
  };
}
