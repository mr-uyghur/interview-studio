/* eslint-disable no-restricted-globals */
// Classic Web Worker for isolated JavaScript execution (post-Sucrase TS transpilation)

const MAX_STDOUT_BYTES = 65536;

class ListNode {
  constructor(val = 0, next = null) {
    this.val = val;
    this.next = next;
  }
}

class TreeNode {
  constructor(val = 0, left = null, right = null) {
    this.val = val;
    this.left = left;
    this.right = right;
  }
}

class GraphNode {
  constructor(val = 0, neighbors = []) {
    this.val = val;
    this.neighbors = neighbors;
  }
}

class MinHeap {
  constructor(compareFn = (a, b) => a - b) {
    this.data = [];
    this.compare = compareFn;
  }
  get size() {
    return this.data.length;
  }
  peek() {
    return this.data[0];
  }
  push(val) {
    this.data.push(val);
    this._siftUp(this.data.length - 1);
  }
  pop() {
    if (this.data.length === 0) return undefined;
    const top = this.data[0];
    const last = this.data.pop();
    if (this.data.length > 0 && last !== undefined) {
      this.data[0] = last;
      this._siftDown(0);
    }
    return top;
  }
  _siftUp(idx) {
    let i = idx;
    while (i > 0) {
      const parent = (i - 1) >> 1;
      if (this.compare(this.data[i], this.data[parent]) < 0) {
        [this.data[i], this.data[parent]] = [this.data[parent], this.data[i]];
        i = parent;
      } else {
        break;
      }
    }
  }
  _siftDown(idx) {
    let i = idx;
    const n = this.data.length;
    while (true) {
      let best = i;
      const left = 2 * i + 1;
      const right = 2 * i + 2;
      if (left < n && this.compare(this.data[left], this.data[best]) < 0) best = left;
      if (right < n && this.compare(this.data[right], this.data[best]) < 0) best = right;
      if (best === i) break;
      [this.data[i], this.data[best]] = [this.data[best], this.data[i]];
      i = best;
    }
  }
}

class MaxHeap extends MinHeap {
  constructor(compareFn = (a, b) => b - a) {
    super(compareFn);
  }
}

class Deque {
  constructor(initial = []) {
    this._map = new Map();
    this._head = 0;
    this._tail = 0;
    for (const item of initial) this.pushBack(item);
  }
  get size() {
    return this._tail - this._head;
  }
  isEmpty() {
    return this.size === 0;
  }
  pushBack(val) {
    this._map.set(this._tail++, val);
  }
  pushFront(val) {
    this._map.set(--this._head, val);
  }
  popBack() {
    if (this.isEmpty()) return undefined;
    const val = this._map.get(--this._tail);
    this._map.delete(this._tail);
    return val;
  }
  popFront() {
    if (this.isEmpty()) return undefined;
    const val = this._map.get(this._head);
    this._map.delete(this._head++);
    return val;
  }
  peekFront() {
    return this.isEmpty() ? undefined : this._map.get(this._head);
  }
  peekBack() {
    return this.isEmpty() ? undefined : this._map.get(this._tail - 1);
  }
  toArray() {
    const out = [];
    for (let i = this._head; i < this._tail; i++) out.push(this._map.get(i));
    return out;
  }
}

function safeFormat(value) {
  if (value === undefined) return 'undefined';
  if (typeof value === 'string') return value;
  try {
    return JSON.stringify(value);
  } catch {
    return String(value);
  }
}

function displayValue(value) {
  if (value === undefined) return 'undefined';
  try {
    return JSON.stringify(value);
  } catch {
    return String(value);
  }
}

function comparePrimitives(a, b) {
  if (typeof a === 'number' && typeof b === 'number') {
    return a - b;
  }
  const sa = String(a);
  const sb = String(b);
  return sa < sb ? -1 : sa > sb ? 1 : 0;
}

function normalizeUnordered(val, outerOnly = false) {
  if (!Array.isArray(val)) return val;
  if (val.length === 0) return [];
  const hasNestedArrays = val.some((item) => Array.isArray(item));
  if (!hasNestedArrays) {
    return [...val].sort(comparePrimitives);
  }
  const normalizedChildren = val.map((item) =>
    Array.isArray(item) && !outerOnly ? normalizeUnordered(item) : item
  );
  return normalizedChildren.sort((a, b) => {
    const ka = displayValue(a);
    const kb = displayValue(b);
    return ka < kb ? -1 : ka > kb ? 1 : 0;
  });
}

function deepEqual(a, b) {
  if (a === b) return true;
  if (typeof a === 'number' && typeof b === 'number') {
    return Number.isNaN(a) && Number.isNaN(b);
  }
  if (a === null || b === null || typeof a !== 'object' || typeof b !== 'object') {
    return false;
  }
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  if (Array.isArray(a)) {
    if (a.length !== b.length) return false;
    for (let i = 0; i < a.length; i++) {
      if (!deepEqual(a[i], b[i])) return false;
    }
    return true;
  }
  const keysA = Object.keys(a);
  const keysB = Object.keys(b);
  if (keysA.length !== keysB.length) return false;
  for (const key of keysA) {
    if (!Object.prototype.hasOwnProperty.call(b, key)) return false;
    if (!deepEqual(a[key], b[key])) return false;
  }
  return true;
}

function cloneArgs(args) {
  if (typeof structuredClone === 'function') {
    try {
      return structuredClone(args);
    } catch {
      // Fallback below
    }
  }
  return JSON.parse(JSON.stringify(args));
}

function toCamelCase(name) {
  return name.replace(/_([a-zA-Z0-9])/g, (_, ch) => ch.toUpperCase());
}

function toSnakeCase(name) {
  return name
    .replace(/([a-z0-9])([A-Z])/g, '$1_$2')
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1_$2')
    .toLowerCase();
}

function candidateEntryNames(entryFnName) {
  return Array.from(
    new Set([entryFnName, toCamelCase(entryFnName), toSnakeCase(entryFnName)])
  ).filter((n) => /^[A-Za-z_$][A-Za-z0-9_$]*$/.test(n));
}

self.onmessage = function onMessage(event) {
  const payload = event.data || {};
  if (payload.type === 'warmup') {
    self.postMessage({ type: 'ready' });
    return;
  }

  if (payload.type !== 'run') return;

  const { runId, code, entryFnName, testCases = [] } = payload;
  let stdout = '';
  let stdoutTruncated = false;

  const appendStdout = (...args) => {
    if (stdoutTruncated) return;
    const line = args.map(safeFormat).join(' ') + '\n';
    if (stdout.length + line.length > MAX_STDOUT_BYTES) {
      const remaining = Math.max(0, MAX_STDOUT_BYTES - stdout.length);
      stdout += line.slice(0, remaining) + '\n[stdout truncated at 64 KB]\n';
      stdoutTruncated = true;
      return;
    }
    stdout += line;
  };

  const sandboxConsole = {
    log: appendStdout,
    info: appendStdout,
    warn: appendStdout,
    error: appendStdout,
    debug: appendStdout,
  };

  if (typeof entryFnName !== 'string' || !/^[A-Za-z_$][A-Za-z0-9_$]*$/.test(entryFnName)) {
    self.postMessage({
      type: 'result',
      runId,
      result: {
        language: 'typescript',
        passedCount: 0,
        totalCount: testCases.length,
        results: [],
        stdout: '',
        totalDurationMs: 0,
        runtimeError: `Invalid entry function name: ${String(entryFnName)}`,
      },
    });
    return;
  }

  const totalStart = performance.now();
  const candidates = candidateEntryNames(entryFnName);
  const directChecks = candidates
    .map((n) => `if (typeof ${n} === "function") return ${n};`)
    .join('\n');
  const solutionChecks = candidates
    .map((n) => `if (typeof __sol.${n} === "function") return __sol.${n}.bind(__sol);`)
    .join('\n');

  let targetFn = null;

  try {
    const factory = new Function(
      'ListNode',
      'TreeNode',
      'GraphNode',
      'MinHeap',
      'MaxHeap',
      'Deque',
      'console',
      `"use strict";\n${code}\n;${directChecks}\nif (typeof Solution === "function") {\n  const __sol = new Solution();\n  ${solutionChecks}\n}\nreturn null;`
    );
    targetFn = factory(
      ListNode,
      TreeNode,
      GraphNode,
      MinHeap,
      MaxHeap,
      Deque,
      sandboxConsole
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    self.postMessage({
      type: 'result',
      runId,
      result: {
        language: 'typescript',
        passedCount: 0,
        totalCount: testCases.length,
        results: testCases.map((tc) => ({
          id: tc.id,
          name: tc.name,
          passed: false,
          inputDisplay: tc.inputDisplay,
          expectedDisplay: displayValue(tc.expected),
          actualDisplay: 'Compile/Runtime Error',
          durationMs: 0,
          error: message,
        })),
        stdout,
        totalDurationMs: Math.round((performance.now() - totalStart) * 100) / 100,
        runtimeError: message,
      },
    });
    return;
  }

  if (typeof targetFn !== 'function') {
    const message = `Entry function "${entryFnName}" was not defined.`;
    self.postMessage({
      type: 'result',
      runId,
      result: {
        language: 'typescript',
        passedCount: 0,
        totalCount: testCases.length,
        results: testCases.map((tc) => ({
          id: tc.id,
          name: tc.name,
          passed: false,
          inputDisplay: tc.inputDisplay,
          expectedDisplay: displayValue(tc.expected),
          actualDisplay: 'undefined',
          durationMs: 0,
          error: message,
        })),
        stdout,
        totalDurationMs: Math.round((performance.now() - totalStart) * 100) / 100,
        runtimeError: message,
      },
    });
    return;
  }

  const results = [];
  let passedCount = 0;

  for (const tc of testCases) {
    const t0 = performance.now();
    try {
      const clonedArgs = cloneArgs(Array.isArray(tc.args) ? tc.args : []);
      const rawReturn = targetFn(...clonedArgs);
      const inPlaceIdx =
        typeof tc.inPlaceArgIndex === 'number'
          ? tc.inPlaceArgIndex
          : rawReturn === undefined && Array.isArray(tc.expected) && clonedArgs.length > 0
            ? 0
            : null;
      const actual =
        rawReturn === undefined && inPlaceIdx !== null && inPlaceIdx < clonedArgs.length
          ? clonedArgs[inPlaceIdx]
          : rawReturn;
      const durationMs = Math.round((performance.now() - t0) * 100) / 100;

      const left = tc.unorderedArray ? normalizeUnordered(actual, tc.unorderedArray === 'outer') : actual;
      const right = tc.unorderedArray ? normalizeUnordered(tc.expected, tc.unorderedArray === 'outer') : tc.expected;
      const passed = deepEqual(left, right);
      if (passed) passedCount++;

      results.push({
        id: tc.id,
        name: tc.name,
        passed,
        inputDisplay: tc.inputDisplay,
        expectedDisplay: displayValue(tc.expected),
        actualDisplay: displayValue(actual),
        durationMs,
      });
    } catch (err) {
      const durationMs = Math.round((performance.now() - t0) * 100) / 100;
      const message = err instanceof Error ? err.message : String(err);
      results.push({
        id: tc.id,
        name: tc.name,
        passed: false,
        inputDisplay: tc.inputDisplay,
        expectedDisplay: displayValue(tc.expected),
        actualDisplay: 'Error',
        durationMs,
        error: message,
      });
    }
  }

  const totalDurationMs = Math.round((performance.now() - totalStart) * 100) / 100;

  self.postMessage({
    type: 'result',
    runId,
    result: {
      language: 'typescript',
      passedCount,
      totalCount: testCases.length,
      results,
      stdout,
      totalDurationMs,
    },
  });
};
