import type { SupportedLanguage, VirtualFile } from './types';

/**
 * How test-case JSON maps onto the solution's real parameters.
 *
 * - list       [1,2,3]                      ↔ ListNode chain
 * - lists      [[1,4],[2]]                  → array of ListNode chains
 * - cycleList  { values: [3,2,0], pos: 1 }  → list whose tail links back to index pos (-1 = none)
 * - tree       [3,9,20,null,null,15,7]      ↔ TreeNode, level order
 * - graph      [[2,4],[1,3],…]              ↔ GraphNode 1..N, neighbours of node i+1 at index i
 */
export type ArgKind = 'json' | 'list' | 'lists' | 'cycleList' | 'tree' | 'graph';

export interface SpecIO {
  /** One entry per parameter; missing entries mean 'json'. */
  args?: ArgKind[];
  returns?: ArgKind;
  /** For in-place solutions: serialise this argument after the call instead of the return value. */
  resultFromArg?: number;
  /**
   * Design problems: tests pass [ops, argLists], e.g.
   * [["Trie","insert","search"], [[],["a"],["a"]]] → [null, null, true].
   * The first op constructs the class.
   */
  className?: string;
}

const HARNESS_ENTRY = '__studioEntry';

const JS_CONVERTERS = `
const __toList = (a) => { let h = null; for (let i = (a || []).length - 1; i >= 0; i--) h = new ListNode(a[i], h); return h; };
const __toCycle = (o) => { const n = o.values.map((v) => new ListNode(v)); n.forEach((x, i) => { x.next = n[i + 1] || null; }); if (o.pos >= 0 && n.length) n[n.length - 1].next = n[o.pos]; return n[0] || null; };
const __fromList = (h) => { const out = []; while (h && out.length < 10000) { out.push(h.val); h = h.next; } return out; };
const __toTree = (a) => { if (!a || !a.length || a[0] === null) return null; const r = new TreeNode(a[0]); const q = [r]; let i = 1; while (q.length && i < a.length) { const c = q.shift(); if (i < a.length && a[i] !== null) { c.left = new TreeNode(a[i]); q.push(c.left); } i++; if (i < a.length && a[i] !== null) { c.right = new TreeNode(a[i]); q.push(c.right); } i++; } return r; };
const __fromTree = (r) => { const out = []; const q = [r]; while (q.length) { const c = q.shift(); if (!c) { out.push(null); continue; } out.push(c.val); q.push(c.left, c.right); } while (out.length && out[out.length - 1] === null) out.pop(); return out; };
const __toGraph = (adj) => { const n = adj.map((_, i) => new GraphNode(i + 1)); adj.forEach((ns, i) => { n[i].neighbors = ns.map((v) => n[v - 1]); }); return n[0] || null; };
const __fromGraph = (s) => { if (!s) return []; const seen = new Map([[s.val, s]]); const q = [s]; while (q.length) { for (const m of q.shift().neighbors) if (!seen.has(m.val)) { seen.set(m.val, m); q.push(m); } } return [...seen.keys()].sort((a, b) => a - b).map((k) => seen.get(k).neighbors.map((m) => m.val)); };
const __reach = (s) => { const seen = new Set(s ? [s] : []); for (const n of seen) for (const m of n.neighbors) seen.add(m); return seen; };
const __mustCopy = (from, to) => { const old = __reach(from); for (const n of __reach(to)) if (old.has(n)) throw new Error('The result still contains original node ' + n.val + '. Every node must be a copy.'); };
const __IN = { json: (x) => x, list: __toList, lists: (a) => a.map(__toList), cycleList: __toCycle, tree: __toTree, graph: __toGraph };
const __OUT = { json: (x) => (x === undefined ? null : x), list: __fromList, lists: (a) => a.map(__fromList), cycleList: (h) => (h ? h.val : null), tree: __fromTree, graph: __fromGraph };
`;

const PY_CONVERTERS = `
def __to_list(a):
    h = None
    for v in reversed(a or []):
        h = ListNode(v, h)
    return h

def __to_cycle(o):
    n = [ListNode(v) for v in o["values"]]
    for i in range(len(n) - 1):
        n[i].next = n[i + 1]
    if o["pos"] >= 0 and n:
        n[-1].next = n[o["pos"]]
    return n[0] if n else None

def __from_list(h):
    out = []
    while h and len(out) < 10000:
        out.append(h.val)
        h = h.next
    return out

def __to_tree(a):
    if not a or a[0] is None:
        return None
    r = TreeNode(a[0])
    q = [r]
    i = 1
    while q and i < len(a):
        c = q.pop(0)
        if i < len(a) and a[i] is not None:
            c.left = TreeNode(a[i])
            q.append(c.left)
        i += 1
        if i < len(a) and a[i] is not None:
            c.right = TreeNode(a[i])
            q.append(c.right)
        i += 1
    return r

def __from_tree(r):
    out = []
    q = [r]
    while q:
        c = q.pop(0)
        if c is None:
            out.append(None)
            continue
        out.append(c.val)
        q.append(c.left)
        q.append(c.right)
    while out and out[-1] is None:
        out.pop()
    return out

def __to_graph(adj):
    n = [GraphNode(i + 1) for i in range(len(adj))]
    for i, ns in enumerate(adj):
        n[i].neighbors = [n[v - 1] for v in ns]
    return n[0] if n else None

def __from_graph(s):
    if s is None:
        return []
    seen = {s.val: s}
    q = [s]
    while q:
        for m in q.pop(0).neighbors:
            if m.val not in seen:
                seen[m.val] = m
                q.append(m)
    return [[m.val for m in seen[k].neighbors] for k in sorted(seen)]

def __reach(s):
    seen = {id(s): s} if s else {}
    q = list(seen.values())
    while q:
        for m in q.pop().neighbors:
            if id(m) not in seen:
                seen[id(m)] = m
                q.append(m)
    return seen

def __must_copy(old, new):
    kept = __reach(old)
    for key, node in __reach(new).items():
        if key in kept:
            raise ValueError("The result still contains original node " + str(node.val) + ". Every node must be a copy.")

__IN = {"json": lambda x: x, "list": __to_list, "lists": lambda a: [__to_list(x) for x in a], "cycleList": __to_cycle, "tree": __to_tree, "graph": __to_graph}
__OUT = {"json": lambda x: x, "list": __from_list, "lists": lambda a: [__from_list(x) for x in a], "cycleList": lambda h: h.val if h else None, "tree": __from_tree, "graph": __from_graph}
`;

export function toSnakeCase(name: string): string {
  return name
    .replace(/([a-z0-9])([A-Z])/g, '$1_$2')
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1_$2')
    .toLowerCase();
}

/**
 * Adds a hidden helper file that converts arguments and results, and returns
 * the entry function to call. Specs without `io` run unchanged.
 */
export function withHarness(
  language: SupportedLanguage,
  files: VirtualFile[],
  entryFnName: string,
  io?: SpecIO
): { files: VirtualFile[]; entryFnName: string } {
  if (!io) return { files, entryFnName };
  const args = JSON.stringify(io.args ?? []);
  const ret = JSON.stringify(io.returns ?? 'json');

  if (language === 'typescript') {
    const body = io.className
      ? `function ${HARNESS_ENTRY}(ops, argLists) {
  let obj = null;
  return ops.map((op, i) => {
    if (i === 0) { obj = new ${io.className}(...argLists[0]); return null; }
    if (typeof obj[op] !== 'function') throw new Error('Missing method: ' + op);
    const r = obj[op](...argLists[i]);
    return r === undefined ? null : r;
  });
}`
      : `function ${HARNESS_ENTRY}(...raw) {
  const kinds = ${args};
  const args = raw.map((a, i) => __IN[kinds[i] || 'json'](a));
  const out = ${entryFnName}(...args);
  if (kinds[0] === 'graph' && ${ret} === 'graph') __mustCopy(args[0], out);
  return __OUT[${ret}](${io.resultFromArg === undefined ? 'out' : `args[${io.resultFromArg}]`});
}`;
    return {
      files: [...files, { path: '__studio.ts', content: `${JS_CONVERTERS}\n${body}`, readOnly: true }],
      entryFnName: HARNESS_ENTRY,
    };
  }

  const snake = toSnakeCase(entryFnName);
  const body = io.className
    ? `
def __snake(name):
    out = ""
    for ch in name:
        out += "_" + ch.lower() if ch.isupper() else ch
    return out

def ${HARNESS_ENTRY}(ops, arg_lists):
    obj = ${io.className}(*arg_lists[0])
    results = [None]
    for op, args in zip(ops[1:], arg_lists[1:]):
        method = getattr(obj, op, None) or getattr(obj, __snake(op), None)
        if method is None:
            raise AttributeError("Missing method: " + op)
        results.append(method(*args))
    return results
`
    : `
def ${HARNESS_ENTRY}(*raw):
    kinds = ${args}
    args = [__IN[kinds[i] if i < len(kinds) else "json"](a) for i, a in enumerate(raw)]
    fn = globals().get("${snake}") or globals()["${entryFnName}"]
    out = fn(*args)
    if kinds and kinds[0] == "graph" and ${ret} == "graph":
        __must_copy(args[0], out)
    return __OUT[${ret}](${io.resultFromArg === undefined ? 'out' : `args[${io.resultFromArg}]`})
`;
  return {
    files: [...files, { path: '__studio.py', content: `${PY_CONVERTERS}\n${body}`, readOnly: true }],
    entryFnName: HARNESS_ENTRY,
  };
}
