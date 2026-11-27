export interface QueueTelemetryInput {
  arrivalQps: number;
  instances: number;
  capacityPerInstanceQps: number;
  baseLatencyMs: number;
  cacheHitRate?: number;
}

export type QueueHealthStatus = 'healthy' | 'degraded' | 'saturated';

export interface QueueTelemetryOutput {
  arrivalQps: number;
  effectiveQps: number;
  totalCapacityQps: number;
  utilization: number;
  p50Ms: number;
  p99Ms: number;
  errorRatePct: number;
  queueLag: number;
  estimatedCostPerHr: number;
  queueProbability: number;
  status: QueueHealthStatus;
}

export interface QuorumInput {
  n: number;
  w: number;
  r: number;
}

export interface QuorumResult {
  isStronglyConsistent: boolean;
  overlapCount: number;
  writeQuorumValid: boolean;
  readQuorumValid: boolean;
}

/**
 * Computes Erlang-C queueing probability P(wait > 0) in an M/M/c system
 * using an iterative recurrence that stays numerically stable for any c >= 1.
 */
function erlangCProbability(servers: number, offeredLoad: number): number {
  const c = Math.max(1, Math.floor(servers));
  const rho = offeredLoad / c;
  if (offeredLoad <= 0) return 0;
  if (rho >= 1) return 1;

  // Iterative Erlang-B: B(k, a) = (a * B(k-1, a)) / (k + a * B(k-1, a))
  let erlangB = 1;
  for (let k = 1; k <= c; k++) {
    erlangB = (offeredLoad * erlangB) / (k + offeredLoad * erlangB);
  }

  // Convert Erlang-B to Erlang-C: C(c, a) = B / (1 - rho * (1 - B))
  const denom = 1 - rho * (1 - erlangB);
  if (denom <= 0) return 1;
  return Math.min(1, Math.max(0, erlangB / denom));
}

function roundTo(value: number, decimals: number): number {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

/**
 * Analytical M/M/c utilization, tail latency (p50/p99), saturation error rate,
 * queue lag, and hourly compute cost.
 */
export function computeQueueTelemetry(
  input: QueueTelemetryInput
): QueueTelemetryOutput {
  const arrivalQps = Math.max(0, input.arrivalQps);
  const instances = Math.max(1, Math.floor(input.instances));
  const capacityPerInstanceQps = Math.max(1, input.capacityPerInstanceQps);
  const baseLatencyMs = Math.max(1, input.baseLatencyMs);
  const cacheHitRate = Math.min(0.995, Math.max(0, input.cacheHitRate ?? 0));

  const effectiveQps = arrivalQps * (1 - cacheHitRate);
  const totalCapacityQps = instances * capacityPerInstanceQps;
  const utilization = effectiveQps / totalCapacityQps;

  // Cap effective utilization in the steady-state M/M/c wait equation so
  // p50/p99 exhibit a smooth hockey-stick and transition into bounded timeout saturation.
  const rhoCapped = Math.min(utilization, 0.985);
  const offeredLoad = rhoCapped * instances;
  const queueProbability =
    utilization >= 1 ? 1 : erlangCProbability(instances, offeredLoad);

  const totalServiceRatePerSec = totalCapacityQps;
  const meanQueueWaitMs =
    effectiveQps <= 0
      ? 0
      : (queueProbability /
          Math.max(0.05, totalServiceRatePerSec * (1 - rhoCapped))) *
        1000;

  // Cache hits serve quickly (~2ms), misses experience origin service + queueing delay.
  const cacheLatencyMs = 2;
  const originFactor = 1 - cacheHitRate;

  // M/M/c conditional waiting time is exponential with rate c*mu*(1-rho).
  const conditionalTailRate = Math.max(
    0.05,
    totalServiceRatePerSec * (1 - rhoCapped)
  );
  const p99QueueWaitMs =
    queueProbability > 0.01
      ? (Math.log(100 * queueProbability) / conditionalTailRate) * 1000
      : meanQueueWaitMs * 2.5;

  let originP50Ms =
    baseLatencyMs * (1 + 0.35 * rhoCapped) + meanQueueWaitMs * 0.7;
  let originP99Ms =
    baseLatencyMs * (1.85 + 1.15 * rhoCapped) +
    Math.max(meanQueueWaitMs * 2.2, p99QueueWaitMs);

  let errorRatePct = 0;
  let queueLag = 0;

  if (utilization > 1) {
    const excessRatio = utilization - 1;
    // Overload adds timeout/queue-drop latency smoothly up to a 15s request timeout ceiling.
    const overloadLatencyPenaltyMs = Math.min(
      14000,
      excessRatio * 3200 + Math.sqrt(excessRatio) * 1800
    );
    originP50Ms += overloadLatencyPenaltyMs * 0.55;
    originP99Ms += overloadLatencyPenaltyMs;

    // Requests exceeding capacity drop or time out; asymptotically approaches 99.5%.
    const dropFraction = (effectiveQps - totalCapacityQps) / effectiveQps;
    errorRatePct = Math.min(99.5, dropFraction * 100 + Math.min(12, excessRatio * 8));

    // Excess requests accumulating over a 10-second burst window.
    queueLag = Math.round((effectiveQps - totalCapacityQps) * 10);
  } else if (utilization > 0.88) {
    // Near saturation: tail timeouts & retry amplification begin creeping in.
    const pressure = (utilization - 0.88) / 0.12;
    errorRatePct = Math.pow(pressure, 2) * 2.5;
    queueLag = Math.round(meanQueueWaitMs * 0.015 * effectiveQps);
  }

  const p50Ms =
    cacheHitRate > 0
      ? cacheLatencyMs * cacheHitRate + originP50Ms * originFactor
      : originP50Ms;
  const p99Ms =
    cacheHitRate > 0.92 && utilization < 0.75
      ? Math.max(cacheLatencyMs * 2, originP99Ms * 0.45 + cacheLatencyMs * 0.55)
      : originP99Ms;

  // Approximate c6i.xlarge instance + Redis cache tier hourly cost.
  const cacheCostPerHr = cacheHitRate > 0 ? 0.35 + cacheHitRate * 0.4 : 0;
  const estimatedCostPerHr = instances * 0.17 + cacheCostPerHr;

  let status: QueueHealthStatus = 'healthy';
  if (utilization >= 1 || errorRatePct >= 5) {
    status = 'saturated';
  } else if (utilization >= 0.75 || errorRatePct >= 0.5) {
    status = 'degraded';
  }

  return {
    arrivalQps: roundTo(arrivalQps, 1),
    effectiveQps: roundTo(effectiveQps, 1),
    totalCapacityQps: roundTo(totalCapacityQps, 1),
    utilization: roundTo(utilization, 4),
    p50Ms: roundTo(p50Ms, 1),
    p99Ms: roundTo(Math.max(p50Ms, p99Ms), 1),
    errorRatePct: roundTo(errorRatePct, 2),
    queueLag: Math.max(0, queueLag),
    estimatedCostPerHr: roundTo(estimatedCostPerHr, 2),
    queueProbability: roundTo(queueProbability, 4),
    status,
  };
}

/**
 * Evaluates Dynamo-style quorum read/write consistency (W + R > N).
 */
export function quorumCheck({ n, w, r }: QuorumInput): QuorumResult {
  const safeN = Math.max(1, Math.floor(n));
  const safeW = Math.max(0, Math.floor(w));
  const safeR = Math.max(0, Math.floor(r));

  const writeQuorumValid = safeW >= 1 && safeW <= safeN;
  const readQuorumValid = safeR >= 1 && safeR <= safeN;
  const overlapCount = Math.max(0, safeW + safeR - safeN);

  return {
    isStronglyConsistent:
      writeQuorumValid && readQuorumValid && safeW + safeR > safeN,
    overlapCount,
    writeQuorumValid,
    readQuorumValid,
  };
}
