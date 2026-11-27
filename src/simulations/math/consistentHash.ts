export const HASH_RING_SPACE = 2 ** 32; // 4,294,967,296

export interface RingNodeInput {
  id: string;
  label?: string;
  alive?: boolean;
}

export interface RingVirtualNode {
  id: string;
  nodeId: string;
  vnodeIndex: number;
  token: number;
  angleRad: number;
}

export interface NodeLoadStat {
  nodeId: string;
  label: string;
  alive: boolean;
  vnodeCount: number;
  keyCount: number;
  trafficWeight: number;
  loadPct: number;
  primaryAngleRad: number;
}

export interface HotKeyTarget {
  saltKey: string;
  token: number;
  angleRad: number;
  nodeId: string;
  trafficPct: number;
}

export interface BuildHashRingOptions {
  nodes: Array<string | RingNodeInput>;
  vnodesPerNode: number;
  keyCount?: number;
  hotKeyFactor?: number;
  hotKeySalts?: number;
  hotKeyName?: string;
}

export interface HashRingResult {
  vnodes: RingVirtualNode[];
  nodeStats: NodeLoadStat[];
  keyAssignments: string[];
  moduloAssignments: string[];
  aliveNodeIds: string[];
  hotKeyTargets: HotKeyTarget[];
  stdDevPct: number;
  maxMinSkewRatio: number;
  maxLoadPct: number;
  minLoadPct: number;
}

export interface RingComparisonResult {
  totalKeys: number;
  consistentRemappedCount: number;
  consistentRemappedPct: number;
  moduloRemappedCount: number;
  moduloRemappedPct: number;
}

/**
 * Deterministic 32-bit FNV-1a hash over UTF-8 code units.
 */
export function fnv1a32(str: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    const code = str.charCodeAt(i);
    if (code < 0x80) {
      hash ^= code;
      hash = Math.imul(hash, 0x01000193);
    } else if (code < 0x800) {
      hash ^= 0xc0 | (code >> 6);
      hash = Math.imul(hash, 0x01000193);
      hash ^= 0x80 | (code & 0x3f);
      hash = Math.imul(hash, 0x01000193);
    } else {
      hash ^= 0xe0 | (code >> 12);
      hash = Math.imul(hash, 0x01000193);
      hash ^= 0x80 | ((code >> 6) & 0x3f);
      hash = Math.imul(hash, 0x01000193);
      hash ^= 0x80 | (code & 0x3f);
      hash = Math.imul(hash, 0x01000193);
    }
  }
  return hash >>> 0;
}

export function tokenToAngleRad(token: number): number {
  return ((token >>> 0) / HASH_RING_SPACE) * Math.PI * 2;
}

function findOwnerNode(vnodes: RingVirtualNode[], token: number): string {
  if (vnodes.length === 0) return '';
  let lo = 0;
  let hi = vnodes.length - 1;
  let ans = 0;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (vnodes[mid].token >= token) {
      ans = mid;
      hi = mid - 1;
    } else {
      lo = mid + 1;
    }
  }
  return vnodes[ans].nodeId;
}

function roundTo(value: number, decimals: number): number {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

/**
 * Builds a consistent hashing ring over [0, 2^32 - 1] with virtual nodes,
 * hot-key traffic concentration, and optional key salting (#0..#K-1).
 */
export function buildHashRing(options: BuildHashRingOptions): HashRingResult {
  const normalizedNodes: Array<{ id: string; label: string; alive: boolean }> =
    options.nodes.map((n) =>
      typeof n === 'string'
        ? { id: n, label: n, alive: true }
        : { id: n.id, label: n.label ?? n.id, alive: n.alive ?? true }
    );

  const vnodesPerNode = Math.max(1, Math.floor(options.vnodesPerNode));
  const keyCount = Math.max(1, Math.floor(options.keyCount ?? 1000));
  const hotKeyFactor = Math.min(0.95, Math.max(0, options.hotKeyFactor ?? 0));
  const hotKeySalts = Math.max(1, Math.floor(options.hotKeySalts ?? 1));
  const hotKeyName = options.hotKeyName ?? 'celebrity:taylor_swift';

  const aliveNodes = normalizedNodes.filter((n) => n.alive);
  const aliveNodeIds = aliveNodes.map((n) => n.id);

  const vnodes: RingVirtualNode[] = [];
  const primaryAngleByNode = new Map<string, number>();

  for (const node of normalizedNodes) {
    const baseToken = fnv1a32(`vnode-0::${node.id}::ring-partition`);
    primaryAngleByNode.set(node.id, tokenToAngleRad(baseToken));
    if (!node.alive) continue;

    for (let v = 0; v < vnodesPerNode; v++) {
      const token = fnv1a32(`vnode-${v}::${node.id}::ring-partition`);
      vnodes.push({
        id: `${node.id}#${v}`,
        nodeId: node.id,
        vnodeIndex: v,
        token,
        angleRad: tokenToAngleRad(token),
      });
    }
  }

  vnodes.sort((a, b) =>
    a.token !== b.token ? a.token - b.token : a.nodeId.localeCompare(b.nodeId)
  );

  const keyCountsByNode = new Map<string, number>();
  const trafficByNode = new Map<string, number>();
  for (const node of normalizedNodes) {
    keyCountsByNode.set(node.id, 0);
    trafficByNode.set(node.id, 0);
  }

  const keyAssignments: string[] = new Array(keyCount);
  const moduloAssignments: string[] = new Array(keyCount);

  const uniformTrafficTotal = 1 - hotKeyFactor;
  const perKeyUniformWeight = uniformTrafficTotal / keyCount;

  for (let i = 0; i < keyCount; i++) {
    const key = `key-${i}::tenant-request-payload`;
    const token = fnv1a32(key);

    if (aliveNodeIds.length === 0) {
      keyAssignments[i] = '';
      moduloAssignments[i] = '';
      continue;
    }

    const ringOwner = findOwnerNode(vnodes, token);
    const modOwner = aliveNodeIds[token % aliveNodeIds.length];

    keyAssignments[i] = ringOwner;
    moduloAssignments[i] = modOwner;

    keyCountsByNode.set(ringOwner, (keyCountsByNode.get(ringOwner) ?? 0) + 1);
    trafficByNode.set(
      ringOwner,
      (trafficByNode.get(ringOwner) ?? 0) + perKeyUniformWeight
    );
  }

  const hotKeyTargets: HotKeyTarget[] = [];
  if (hotKeyFactor > 0 && aliveNodeIds.length > 0) {
    const perSaltWeight = hotKeyFactor / hotKeySalts;
    for (let s = 0; s < hotKeySalts; s++) {
      const saltKey = hotKeySalts === 1 ? hotKeyName : `${s}#${hotKeyName}::salt`;
      const token = fnv1a32(saltKey);
      const owner = findOwnerNode(vnodes, token);
      trafficByNode.set(owner, (trafficByNode.get(owner) ?? 0) + perSaltWeight);
      hotKeyTargets.push({
        saltKey,
        token,
        angleRad: tokenToAngleRad(token),
        nodeId: owner,
        trafficPct: roundTo(perSaltWeight * 100, 1),
      });
    }
  }

  const nodeStats: NodeLoadStat[] = normalizedNodes.map((node) => {
    const trafficWeight = trafficByNode.get(node.id) ?? 0;
    return {
      nodeId: node.id,
      label: node.label,
      alive: node.alive,
      vnodeCount: node.alive ? vnodesPerNode : 0,
      keyCount: keyCountsByNode.get(node.id) ?? 0,
      trafficWeight: roundTo(trafficWeight, 4),
      loadPct: roundTo(trafficWeight * 100, 2),
      primaryAngleRad: primaryAngleByNode.get(node.id) ?? 0,
    };
  });

  const aliveLoads = nodeStats.filter((s) => s.alive).map((s) => s.loadPct);
  let stdDevPct = 0;
  let maxMinSkewRatio = 1;
  let maxLoadPct = 0;
  let minLoadPct = 0;

  if (aliveLoads.length > 0) {
    const mean =
      aliveLoads.reduce((sum, val) => sum + val, 0) / aliveLoads.length;
    const variance =
      aliveLoads.reduce((sum, val) => sum + (val - mean) ** 2, 0) /
      aliveLoads.length;
    stdDevPct = Math.sqrt(variance);
    maxLoadPct = Math.max(...aliveLoads);
    minLoadPct = Math.min(...aliveLoads);
    maxMinSkewRatio =
      minLoadPct > 0.05 ? maxLoadPct / minLoadPct : maxLoadPct > 0 ? 99.9 : 1;
  }

  return {
    vnodes,
    nodeStats,
    keyAssignments,
    moduloAssignments,
    aliveNodeIds,
    hotKeyTargets,
    stdDevPct: roundTo(stdDevPct, 2),
    maxMinSkewRatio: roundTo(maxMinSkewRatio, 2),
    maxLoadPct: roundTo(maxLoadPct, 2),
    minLoadPct: roundTo(minLoadPct, 2),
  };
}

/**
 * Compares key placement between two ring states (e.g., before and after a node
 * failure or scale-out) for both Consistent Hashing and Modulo Hashing.
 */
export function compareRingRemapping(
  before: HashRingResult,
  after: HashRingResult
): RingComparisonResult {
  const totalKeys = Math.min(
    before.keyAssignments.length,
    after.keyAssignments.length
  );
  if (totalKeys === 0) {
    return {
      totalKeys: 0,
      consistentRemappedCount: 0,
      consistentRemappedPct: 0,
      moduloRemappedCount: 0,
      moduloRemappedPct: 0,
    };
  }

  let consistentRemappedCount = 0;
  let moduloRemappedCount = 0;

  for (let i = 0; i < totalKeys; i++) {
    if (before.keyAssignments[i] !== after.keyAssignments[i]) {
      consistentRemappedCount++;
    }
    if (before.moduloAssignments[i] !== after.moduloAssignments[i]) {
      moduloRemappedCount++;
    }
  }

  return {
    totalKeys,
    consistentRemappedCount,
    consistentRemappedPct: roundTo((consistentRemappedCount / totalKeys) * 100, 1),
    moduloRemappedCount,
    moduloRemappedPct: roundTo((moduloRemappedCount / totalKeys) * 100, 1),
  };
}
