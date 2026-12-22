import type { CellValue, ListPanel, Tone, TreePanel } from './types';

/** Small pure helpers for writing traces. */

/** toneMap([1, 2], 'done', [4], 'active') → { 1: 'done', 2: 'done', 4: 'active' }. Later wins. */
export function toneMap(...pairs: Array<Iterable<number | string> | Tone>): Record<string, Tone> {
  const out: Record<string, Tone> = {};
  for (let i = 0; i < pairs.length; i += 2) {
    for (const k of pairs[i] as Iterable<number | string>) out[String(k)] = pairs[i + 1] as Tone;
  }
  return out;
}

/** Inclusive integer range. range(2, 4) → [2, 3, 4]; empty when to < from. */
export function range(from: number, to: number): number[] {
  const out: number[] = [];
  for (let i = from; i <= to; i++) out.push(i);
  return out;
}

export interface TreeShape {
  id: string;
  value: CellValue;
  left: string | null;
  right: string | null;
}

/** Level-order array (null = missing child, LeetCode style) → nodes with ids "n0", "n1"… in array order. */
export function treeFromLevels(levels: CellValue[]): { nodes: TreeShape[]; root: string | null } {
  if (levels.length === 0 || levels[0] === null) return { nodes: [], root: null };
  const nodes: TreeShape[] = [{ id: 'n0', value: levels[0], left: null, right: null }];
  const queue = [nodes[0]];
  let i = 1;
  while (queue.length > 0 && i < levels.length) {
    const cur = queue.shift()!;
    for (const side of ['left', 'right'] as const) {
      if (i < levels.length && levels[i] !== null) {
        const child: TreeShape = { id: `n${i}`, value: levels[i], left: null, right: null };
        cur[side] = child.id;
        nodes.push(child);
        queue.push(child);
      }
      i++;
    }
  }
  return { nodes, root: 'n0' };
}

/** Tree panel from a shape plus per-node tones and badges. */
export function treePanel(
  tree: { nodes: TreeShape[]; root: string | null },
  opts: {
    label?: string;
    tones?: Record<string, Tone>;
    badges?: Record<string, string>;
    pointers?: TreePanel['pointers'];
  } = {}
): TreePanel {
  return {
    kind: 'tree',
    label: opts.label,
    root: tree.root,
    nodes: tree.nodes.map((n) => ({ ...n, tone: opts.tones?.[n.id], badge: opts.badges?.[n.id] })),
    pointers: opts.pointers,
  };
}

/** Array-backed heap drawn as a tree. Node ids are "h0", "h1"… by array index. */
export function heapPanel(
  heap: CellValue[],
  opts: { label?: string; tones?: Record<number, Tone> } = {}
): TreePanel {
  return {
    kind: 'tree',
    label: opts.label,
    root: heap.length ? 'h0' : null,
    nodes: heap.map((value, i) => ({
      id: `h${i}`,
      value,
      left: 2 * i + 1 < heap.length ? `h${2 * i + 1}` : null,
      right: 2 * i + 2 < heap.length ? `h${2 * i + 2}` : null,
      tone: opts.tones?.[i],
    })),
  };
}

/** Simple singly linked list panel from values. Ids are "0", "1"…; override links with `next`. */
export function listPanel(
  values: CellValue[],
  opts: {
    label?: string;
    next?: Record<string, string | null>;
    tones?: Record<string, Tone>;
    pointers?: ListPanel['pointers'];
  } = {}
): ListPanel {
  return {
    kind: 'list',
    label: opts.label,
    nodes: values.map((value, i) => ({
      id: String(i),
      value,
      next:
        opts.next && String(i) in opts.next
          ? opts.next[String(i)]
          : i + 1 < values.length
            ? String(i + 1)
            : null,
      tone: opts.tones?.[String(i)],
    })),
    pointers: opts.pointers,
  };
}
