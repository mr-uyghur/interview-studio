import { describe, expect, it } from 'vitest';
import {
  buildHashRing,
  compareRingRemapping,
  fnv1a32,
} from '../math/consistentHash';
import { simulateTicketmaster } from '../math/contention';
import { computeQueueTelemetry, quorumCheck } from '../math/queueing';

describe('queueing math', () => {
  it('computes healthy utilization and low tail latency when rho < 0.7', () => {
    const res = computeQueueTelemetry({
      arrivalQps: 1200,
      instances: 4,
      capacityPerInstanceQps: 600,
      baseLatencyMs: 20,
      cacheHitRate: 0,
    });

    expect(res.utilization).toBeCloseTo(0.5, 2);
    expect(res.status).toBe('healthy');
    expect(res.errorRatePct).toBe(0);
    expect(res.p50Ms).toBeGreaterThanOrEqual(20);
    expect(res.p99Ms).toBeGreaterThan(res.p50Ms);
    expect(res.p99Ms).toBeLessThan(120);
  });

  it('shows hockey-stick latency explosion and drops when rho > 1', () => {
    const healthy = computeQueueTelemetry({
      arrivalQps: 1000,
      instances: 2,
      capacityPerInstanceQps: 1000,
      baseLatencyMs: 25,
    });
    const saturated = computeQueueTelemetry({
      arrivalQps: 3200,
      instances: 2,
      capacityPerInstanceQps: 1000,
      baseLatencyMs: 25,
    });

    expect(saturated.utilization).toBeGreaterThan(1.5);
    expect(saturated.status).toBe('saturated');
    expect(saturated.errorRatePct).toBeGreaterThan(25);
    expect(saturated.queueLag).toBeGreaterThan(0);
    expect(saturated.p99Ms).toBeGreaterThan(healthy.p99Ms * 10);
  });

  it('reduces effective origin QPS via cacheHitRate', () => {
    const cached = computeQueueTelemetry({
      arrivalQps: 10000,
      instances: 2,
      capacityPerInstanceQps: 1000,
      baseLatencyMs: 30,
      cacheHitRate: 0.9,
    });

    expect(cached.effectiveQps).toBeCloseTo(1000, 1);
    expect(cached.utilization).toBeCloseTo(0.5, 2);
    expect(cached.status).toBe('healthy');
  });

  it('evaluates quorum read/write overlap accurately', () => {
    expect(quorumCheck({ n: 3, w: 2, r: 2 })).toEqual({
      isStronglyConsistent: true,
      overlapCount: 1,
      writeQuorumValid: true,
      readQuorumValid: true,
    });

    expect(quorumCheck({ n: 3, w: 1, r: 2 })).toEqual({
      isStronglyConsistent: false,
      overlapCount: 0,
      writeQuorumValid: true,
      readQuorumValid: true,
    });

    expect(quorumCheck({ n: 5, w: 3, r: 3 }).overlapCount).toBe(1);
  });
});

describe('consistent hashing ring', () => {
  it('produces deterministic 32-bit FNV-1a hashes', () => {
    const a = fnv1a32('node-1#vnode-0');
    const b = fnv1a32('node-1#vnode-0');
    const c = fnv1a32('node-2#vnode-0');

    expect(a).toBe(b);
    expect(a).not.toBe(c);
    expect(a).toBeGreaterThanOrEqual(0);
    expect(a).toBeLessThan(2 ** 32);
  });

  it('reduces load skew dramatically when increasing vnodes from 1 to 64', () => {
    const nodes = ['node-a', 'node-b', 'node-c', 'node-d'];
    const singleVnode = buildHashRing({
      nodes,
      vnodesPerNode: 1,
      keyCount: 2000,
    });
    const manyVnodes = buildHashRing({
      nodes,
      vnodesPerNode: 64,
      keyCount: 2000,
    });

    expect(manyVnodes.stdDevPct).toBeLessThan(singleVnode.stdDevPct);
    expect(manyVnodes.maxMinSkewRatio).toBeLessThan(
      singleVnode.maxMinSkewRatio
    );
    expect(manyVnodes.stdDevPct).toBeLessThan(5);
  });

  it('remaps ~1/N keys on node kill vs ~75%+ under modulo hashing', () => {
    const before = buildHashRing({
      nodes: [
        { id: 'node-1', alive: true },
        { id: 'node-2', alive: true },
        { id: 'node-3', alive: true },
        { id: 'node-4', alive: true },
      ],
      vnodesPerNode: 64,
      keyCount: 2000,
    });

    const after = buildHashRing({
      nodes: [
        { id: 'node-1', alive: true },
        { id: 'node-2', alive: true },
        { id: 'node-3', alive: false },
        { id: 'node-4', alive: true },
      ],
      vnodesPerNode: 64,
      keyCount: 2000,
    });

    const diff = compareRingRemapping(before, after);
    expect(diff.consistentRemappedPct).toBeGreaterThan(15);
    expect(diff.consistentRemappedPct).toBeLessThan(35);
    expect(diff.moduloRemappedPct).toBeGreaterThan(60);
  });

  it('mitigates hot-key concentration when salting is applied', () => {
    const nodes = ['node-1', 'node-2', 'node-3', 'node-4'];
    const unsalted = buildHashRing({
      nodes,
      vnodesPerNode: 64,
      keyCount: 1500,
      hotKeyFactor: 0.55,
      hotKeySalts: 1,
    });
    const salted = buildHashRing({
      nodes,
      vnodesPerNode: 64,
      keyCount: 1500,
      hotKeyFactor: 0.55,
      hotKeySalts: 8,
    });

    expect(unsalted.maxLoadPct).toBeGreaterThan(55);
    expect(salted.maxLoadPct).toBeLessThan(unsalted.maxLoadPct);
    expect(salted.stdDevPct).toBeLessThan(unsalted.stdDevPct);
    expect(salted.hotKeyTargets).toHaveLength(8);
  });
});

describe('ticketmaster contention simulation', () => {
  it('shows bad DB locks collapsing under flash-sale load vs great Redis+VirtualQueue thriving', () => {
    const badResult = simulateTicketmaster({
      totalQps: 18000,
      deepDiveFocus: 'seat-lock',
      tiers: {
        'seat-lock': 'bad',
        'view-scaling': 'bad',
        'waiting-queue': 'bad',
        search: 'bad',
      },
      flashSaleSpike: true,
      cacheCrashed: false,
    });

    const greatResult = simulateTicketmaster({
      totalQps: 18000,
      deepDiveFocus: 'seat-lock',
      tiers: {
        'seat-lock': 'great',
        'view-scaling': 'great',
        'waiting-queue': 'great',
        search: 'great',
      },
      flashSaleSpike: true,
      cacheCrashed: false,
    });

    expect(badResult.overall.status).toBe('saturated');
    expect(badResult.overall.errorRatePct).toBeGreaterThan(30);
    expect(badResult.overall.p99Ms).toBeGreaterThan(1000);
    expect(badResult.overall.dbLockContentionPct).toBeGreaterThan(70);

    expect(greatResult.overall.p99Ms).toBeLessThan(badResult.overall.p99Ms * 0.15);
    expect(greatResult.overall.errorRatePct).toBeLessThan(5);
    expect(greatResult.overall.oversellRiskPct).toBe(0);
    expect(greatResult.overall.dbLockContentionPct).toBeLessThan(
      badResult.overall.dbLockContentionPct
    );
  });

  it('degrades noticeably when Redis/edge cache crashes under high traffic', () => {
    const healthy = simulateTicketmaster({
      totalQps: 25000,
      deepDiveFocus: 'view-scaling',
      tiers: {
        'seat-lock': 'great',
        'view-scaling': 'great',
        'waiting-queue': 'great',
        search: 'great',
      },
      cacheCrashed: false,
    });

    const crashed = simulateTicketmaster({
      totalQps: 25000,
      deepDiveFocus: 'view-scaling',
      tiers: {
        'seat-lock': 'great',
        'view-scaling': 'great',
        'waiting-queue': 'great',
        search: 'great',
      },
      cacheCrashed: true,
    });

    expect(crashed.overall.effectiveOriginQps).toBeGreaterThan(
      healthy.overall.effectiveOriginQps
    );
    expect(crashed.overall.p99Ms).toBeGreaterThan(healthy.overall.p99Ms);
  });
});
