/* eslint-disable no-restricted-globals */
// ES Module Web Worker for isolated Python 3.12 execution via Pyodide WASM

const LOCAL_PYODIDE_URL = '/pyodide/pyodide.mjs';
const LOCAL_INDEX_URL = '/pyodide/';
const CDN_PYODIDE_URL = 'https://cdn.jsdelivr.net/pyodide/v0.27.8/full/pyodide.mjs';
const CDN_INDEX_URL = 'https://cdn.jsdelivr.net/pyodide/v0.27.8/full/';

let pyodidePromise = null;

async function getPyodide() {
  if (!pyodidePromise) {
    pyodidePromise = (async () => {
      try {
        const mod = await import(/* webpackIgnore: true */ LOCAL_PYODIDE_URL);
        const indexURL = new URL(LOCAL_INDEX_URL, self.location.origin).href;
        return await mod.loadPyodide({ indexURL });
      } catch (localErr) {
        console.warn('[py-worker] Local Pyodide load failed, falling back to jsDelivr:', localErr);
        const mod = await import(/* webpackIgnore: true */ CDN_PYODIDE_URL);
        return await mod.loadPyodide({ indexURL: CDN_INDEX_URL });
      }
    })();
  }
  return pyodidePromise;
}

const PRELUDE_PY = `
from typing import *
import collections
from collections import defaultdict, Counter, deque, OrderedDict
import heapq
import bisect
import math
import sys
import io
import json
import copy
import time

class ListNode:
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next

class TreeNode:
    def __init__(self, val=0, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right

class GraphNode:
    def __init__(self, val=0, neighbors=None):
        self.val = val
        self.neighbors = neighbors if neighbors is not None else []
`;

const HARNESS_PY = `
class _BoundedStringIO(io.StringIO):
    def __init__(self, max_chars=65536):
        super().__init__()
        self._max_chars = max_chars
        self._count = 0
        self._truncated = False

    def write(self, s):
        if not isinstance(s, str):
            s = str(s)
        if self._truncated:
            return len(s)
        remaining = self._max_chars - self._count
        if len(s) > remaining:
            super().write(s[:max(0, remaining)])
            super().write("\\n[stdout truncated at 64 KB]\\n")
            self._count = self._max_chars
            self._truncated = True
            return len(s)
        self._count += len(s)
        return super().write(s)

def _to_json_compatible(val):
    if isinstance(val, tuple):
        return [_to_json_compatible(x) for x in val]
    if isinstance(val, list):
        return [_to_json_compatible(x) for x in val]
    if isinstance(val, dict):
        return {str(k): _to_json_compatible(v) for k, v in val.items()}
    return val

def _normalize_unordered(val, outer_only=False):
    val = _to_json_compatible(val)
    if not isinstance(val, list):
        return val
    if len(val) == 0:
        return []
    has_nested = any(isinstance(item, list) for item in val)
    if not has_nested:
        try:
            return sorted(val)
        except TypeError:
            return sorted(val, key=lambda x: json.dumps(x, sort_keys=True))
    norm_children = [_normalize_unordered(item) if isinstance(item, list) and not outer_only else item for item in val]
    return sorted(norm_children, key=lambda x: json.dumps(x, sort_keys=True))

def _to_snake_case(name):
    import re
    s1 = re.sub(r'([a-z0-9])([A-Z])', r'\\1_\\2', name)
    return re.sub(r'([A-Z]+)([A-Z][a-z])', r'\\1_\\2', s1).lower()

def _to_camel_case(name):
    parts = name.split('_')
    return parts[0] + ''.join(p[:1].upper() + p[1:] for p in parts[1:] if p)

def _resolve_target_fn(ns, entry_fn_name):
    candidates = [entry_fn_name, _to_snake_case(entry_fn_name), _to_camel_case(entry_fn_name)]
    for cand in candidates:
        fn = ns.get(cand)
        if callable(fn):
            return fn
    if "Solution" in ns and isinstance(ns["Solution"], type):
        sol_instance = ns["Solution"]()
        for cand in candidates:
            fn = getattr(sol_instance, cand, None)
            if callable(fn):
                return fn
    return None

def _run_interview_suite(user_code, entry_fn_name, test_cases_json):
    test_cases = json.loads(test_cases_json)
    stdout_buf = _BoundedStringIO(65536)
    old_stdout = sys.stdout
    old_stderr = sys.stderr
    sys.stdout = stdout_buf
    sys.stderr = stdout_buf

    ns = {}
    t_total_0 = time.perf_counter()
    results = []
    passed_count = 0

    try:
        exec(_PRELUDE_CODE, ns)
        exec(user_code, ns)
    except Exception as exc:
        sys.stdout = old_stdout
        sys.stderr = old_stderr
        err_msg = f"{type(exc).__name__}: {exc}"
        for tc in test_cases:
            results.append({
                "id": tc["id"],
                "name": tc["name"],
                "passed": False,
                "inputDisplay": tc["inputDisplay"],
                "expectedDisplay": json.dumps(tc.get("expected")),
                "actualDisplay": "Compile/Runtime Error",
                "durationMs": 0,
                "error": err_msg,
            })
        return json.dumps({
            "language": "python",
            "passedCount": 0,
            "totalCount": len(test_cases),
            "results": results,
            "stdout": stdout_buf.getvalue(),
            "totalDurationMs": round((time.perf_counter() - t_total_0) * 1000, 2),
            "runtimeError": err_msg,
        })

    target_fn = _resolve_target_fn(ns, entry_fn_name)

    if not callable(target_fn):
        sys.stdout = old_stdout
        sys.stderr = old_stderr
        err_msg = f'Entry function "{entry_fn_name}" was not defined.'
        for tc in test_cases:
            results.append({
                "id": tc["id"],
                "name": tc["name"],
                "passed": False,
                "inputDisplay": tc["inputDisplay"],
                "expectedDisplay": json.dumps(tc.get("expected")),
                "actualDisplay": "None",
                "durationMs": 0,
                "error": err_msg,
            })
        return json.dumps({
            "language": "python",
            "passedCount": 0,
            "totalCount": len(test_cases),
            "results": results,
            "stdout": stdout_buf.getvalue(),
            "totalDurationMs": round((time.perf_counter() - t_total_0) * 1000, 2),
            "runtimeError": err_msg,
        })

    try:
        for tc in test_cases:
            t0 = time.perf_counter()
            expected_val = tc.get("expected")
            unordered = tc.get("unorderedArray", False)
            try:
                args = copy.deepcopy(tc.get("args", []))
                raw_return = target_fn(*args)
                in_place_idx = tc.get("inPlaceArgIndex")
                if in_place_idx is None and raw_return is None and isinstance(expected_val, list) and len(args) > 0:
                    in_place_idx = 0
                if isinstance(in_place_idx, int) and raw_return is None and 0 <= in_place_idx < len(args):
                    actual = args[in_place_idx]
                else:
                    actual = raw_return
                dur_ms = round((time.perf_counter() - t0) * 1000, 2)
                actual_json = _to_json_compatible(actual)
                if unordered:
                    passed = _normalize_unordered(actual_json, unordered == "outer") == _normalize_unordered(expected_val, unordered == "outer")
                else:
                    passed = actual_json == expected_val
                if passed:
                    passed_count += 1
                results.append({
                    "id": tc["id"],
                    "name": tc["name"],
                    "passed": passed,
                    "inputDisplay": tc["inputDisplay"],
                    "expectedDisplay": json.dumps(expected_val),
                    "actualDisplay": json.dumps(actual_json),
                    "durationMs": dur_ms,
                })
            except Exception as exc:
                dur_ms = round((time.perf_counter() - t0) * 1000, 2)
                results.append({
                    "id": tc["id"],
                    "name": tc["name"],
                    "passed": False,
                    "inputDisplay": tc["inputDisplay"],
                    "expectedDisplay": json.dumps(expected_val),
                    "actualDisplay": "Error",
                    "durationMs": dur_ms,
                    "error": f"{type(exc).__name__}: {exc}",
                })
    finally:
        sys.stdout = old_stdout
        sys.stderr = old_stderr

    return json.dumps({
        "language": "python",
        "passedCount": passed_count,
        "totalCount": len(test_cases),
        "results": results,
        "stdout": stdout_buf.getvalue(),
        "totalDurationMs": round((time.perf_counter() - t_total_0) * 1000, 2),
    })
`;

let harnessInitialized = false;

async function ensureHarness() {
  const pyodide = await getPyodide();
  if (!harnessInitialized) {
    pyodide.globals.set('_PRELUDE_CODE', PRELUDE_PY);
    await pyodide.runPythonAsync(PRELUDE_PY + '\n' + HARNESS_PY);
    harnessInitialized = true;
  }
  return pyodide;
}

self.onmessage = async function onMessage(event) {
  const payload = event.data || {};
  if (payload.type === 'warmup') {
    try {
      await ensureHarness();
      self.postMessage({ type: 'ready' });
    } catch (err) {
      self.postMessage({
        type: 'warmup-error',
        error: err instanceof Error ? err.message : String(err),
      });
    }
    return;
  }

  if (payload.type !== 'run') return;

  const { runId, code, entryFnName, testCases = [] } = payload;

  try {
    const pyodide = await ensureHarness();
    const runFn = pyodide.globals.get('_run_interview_suite');
    const jsonResult = runFn(code, entryFnName, JSON.stringify(testCases));
    const parsed = JSON.parse(jsonResult);
    self.postMessage({
      type: 'result',
      runId,
      result: parsed,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    self.postMessage({
      type: 'result',
      runId,
      result: {
        language: 'python',
        passedCount: 0,
        totalCount: testCases.length,
        results: testCases.map((tc) => ({
          id: tc.id,
          name: tc.name,
          passed: false,
          inputDisplay: tc.inputDisplay,
          expectedDisplay: JSON.stringify(tc.expected),
          actualDisplay: 'Worker Error',
          durationMs: 0,
          error: message,
        })),
        stdout: '',
        totalDurationMs: 0,
        runtimeError: message,
      },
    });
  }
};
