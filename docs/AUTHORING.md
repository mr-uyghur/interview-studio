# Writing a lesson

The goal: a reader understands the topic faster here than from a long article. Show it, let them poke it, say little.

Copy the shape of these two finished lessons before writing your own:

- System design: `src/content/lessons/system-design/problem-breakdowns/bitly.mdx`
- DSA: `src/content/lessons/code/two-pointers/container-with-most-water.mdx` and its spec
  `src/content/specs/code/two-pointers/container-with-most-water.ts`

`/dev/visuals` on a dev server shows every component.

## 1. Content rules

**Original work.** Hello Interview is a checklist of topics and a fact check, nothing more. Write from engineering
knowledge with your own structure, headings, examples, numbers, names and diagrams. Never paste, translate, closely
paraphrase or lightly reword its text, and do not mirror its section order or its diagrams. State DSA problems in your
own words with your own examples. Do not copy other sites either.

**Honest labels.** Every lesson has `provenance` in its frontmatter:

| status | when |
| --- | --- |
| `confirmed` | You read the public source page and it covers the same topics |
| `partial` | The page is paywalled part way, so some topics could not be compared |
| `unconfirmed` | The page could not be read |

List in `unconfirmed` what a reader should not take as checked: "Deep dives beyond the free preview are our own", "Peak
rates are our own estimate". `partial` and `unconfirmed` need at least one entry. Never bypass a paywall. For a single
doubtful sentence in the body use `<Unconfirmed>…</Unconfirmed>`. Facts about real companies and products need care:
if you are not sure, leave it out or label it.

**Plain words.** Short sentences. Explain a term the first time. No hype, no filler ("it's worth noting"), no em
dashes, no "not just X but Y". Say what breaks, why, and what to do. Prefer concrete numbers to adjectives.

**Short.** Limits for running text (component props not counted): 520 words for `coding` lessons, 750 for `coding`
lessons in low-level-design and ai-coding, 1050 for problem breakdowns, 900 for the rest. Aim well below. No paragraph
over 95 words. Articles (`articles/…`) stay under 650. Do not hide an essay in component props either: props are for labels and one or two sentences.

**Correct.** A wrong simplification is worse than none. Check complexity claims, isolation levels, delivery guarantees
and arithmetic. Keep numbers consistent between text, `Estimator` and diagrams.

## 2. Files

You create or replace only:

- `src/content/lessons/<module id>.mdx`
- `src/content/specs/<module id>.ts` (runnable code: all `code/` problems; low-level-design and ai-coding where useful)

Everything else is generated or shared. Module ids are listed in `scripts/generate-curriculum.mjs`. If a shared component
cannot do what you need, use another one and mention it in your report.

### Frontmatter

```yaml
---
id: "system-design/deep-dives/kafka"      # equals the path
subtitle: "One plain sentence, at most 32 words."
readingMinutes: 8
layout: "editorial"                       # or "coding": prose beside the animation and editor
tier: 1                                   # 1 must know, 2 should know, 3 nice to know
codingSpecId: "code/heap/overview"        # coding layout only; equals the module id
provenance:
  status: "confirmed"
  checkedOn: "2026-12-22"
  unconfirmed: []
sections:                                 # 3 to 6, ids match the <Section> tags in order
  - id: "idea"
    title: "The idea"
    eyebrow: "01 · Understand"
    checkpoint:                           # at least two sections have one
      prompt: "A question that needs understanding, not recall"
      options: ["Plausible wrong answer", "Right answer", "Another plausible one", "And another"]
      correctIndex: 1
      explanation: "Why, in one to three sentences."
levelExpectations:                        # original, 2 to 4 short bullets each
  mid: ["…"]
  senior: ["…"]
  staff: ["…"]
---
```

Vary `correctIndex`, and do not make the right answer the longest. Quote YAML strings that contain `:` or `#`.

### Body

Wrap everything in `<Section id="…" title="…" eyebrow="…">`. Leave a blank line between a tag and markdown. MDX
treats `<` and `{` as code: write `&lt;` or use backticks. Component props are plain data (strings, numbers, arrays,
objects), never functions. Text props accept `code`, **bold** and [links](/learn/…), but no links in FlipCards. No imports. Never draw diagrams in text.

## 3. Components

Hard limits below are enforced by the check, with a message that names the field.

### System design and distributed systems

`<ArchFlow>` is the main diagram: a 3D architecture the reader grows by stage and sends requests through.

```mdx
<ArchFlow
  title="Photo upload"
  stages={["It works", "Survives load"]}
  nodes={[
    { id: "app", kind: "mobile", label: "Phone", at: [0, 1] },
    { id: "api", kind: "service", label: "Upload service", sub: "signs URLs", at: [1.5, 1], copies: 3, why: "Never touches the bytes." },
    { id: "s3", kind: "blob", label: "Object storage", at: [3, 0], since: 1 }
  ]}
  edges={[{ from: "app", to: "api" }, { from: "app", to: "s3", label: "bytes", since: 1 }]}
  flows={[{ id: "up", label: "Upload a photo", steps: [
    { from: "app", to: "api", packet: "POST /photos", say: "The phone asks where to put the file." },
    { from: "app", to: "s3", packet: "PUT 4 MB", tone: "slow", say: "The bytes skip our servers." }
  ] }]}
/>
```

- `kind`: client mobile gateway lb service worker db cache queue stream blob cdn search coordinator scheduler model
  external notify.
- `at` is [column 0–7, row 0–5]. Keep nodes at least 1 column or 0.8 rows apart; 1.3 columns reads best. Use two or
  three rows, not one long line, and at most 6 columns.
- `since` / `until` are stage indexes for nodes and edges. A flow plays on the last stage unless it sets `stage`; every
  node it visits must be on screen there.
- Limits: 18 nodes, 6 stages, 6 flows, 12 steps; label 26 characters, sub 34, packet 22, flow label 32, edge label 28,
  why 260, say 220. Step `tone`: ok slow fail async. `down: ["db"]` tips nodes over during a step: show a failure.
- Every hop in a flow needs an edge between the two nodes that is visible at that stage.
- Give most nodes a `why`. Two to four flows are ideal: the write, the read, and a failure.

`<Concept3D scene="…" set={{…}} title="…" caption="…" />` is a ready-made 3D experiment. `set` changes its starting
values. Tell the reader what to try.

| scene | shows | `set` keys |
| --- | --- | --- |
| `btree` | index lookup against full scan | rows (3–10, powers of ten), fanout, mode: index scan |
| `lsm` | memtable, sorted files, compaction, Bloom filters | bloom, compact |
| `cache` | eviction and hit rate under skew | policy: lru lfu fifo, capacity 2–12, skew 0–2 |
| `latency` | memory to another continent | scale: log linear |
| `sketch` | Bloom filter and count-min sketch | kind: bloom cms, items, width |
| `vectors` | HNSW against brute force | mode: hnsw brute, step, scale |
| `log` | partitions, offsets, consumer groups | partitions 1–6, consumers 1–8, hot |
| `quorum` | N, W, R overlap | n 3 5 7, w, r, down |
| `replication` | lag, stale reads, lost writes | mode: async sync, lag, crash |
| `shards` | shard keys and hot shards | by: hash range country, n 2–8, celebrity |
| `fanout` | push, pull and hybrid feeds | followers (powers of ten), mode: push pull hybrid |
| `limiter` | token bucket, fixed and sliding windows | algo: bucket fixed sliding, limit, burst |
| `backpressure` | queue growth against worker count | rate, workers, cap |
| `geo` | grid and quadtree search | index: none geohash quad, radius, where: city rural |
| `windows` | event time, watermarks, late data | kind: tumbling sliding, wait |

`<InlineStageSlot stagePluginId="consistent-hashing" presetId="…" />` is the hash ring, for the consistent hashing lesson.

### Any lesson

| Component | Use it for | Props |
| --- | --- | --- |
| `KeyIdeas` | the 2–4 things to remember | `items: {icon, title ≤48, text ≤170}`; icons: alert branch chat check clock database eye gauge idea key layers lock money refresh scale search server shield target trend users zap |
| `Approaches` | comparing solutions, weakest first | `title, items: {name ≤44, verdict: breaks works scales, how ≤520, good[], bad[] ≤130 each, pick? ≤180}` |
| `SequencePlayer` | messages between parties, races, failures | `actors: {id, label ≤22}` (2–6), `steps: {from, to, text ≤46, note? ≤240, tone?, dashed?, state?}` (2+); `state` is a small record of live values, repeat all keys each time |
| `StateFlow` | lifecycles the reader clicks through | `start, states: {id, label ≤20, at: [0–5, 0–4], note?, tone?}, moves: {from, to, label ≤34}` |
| `DecisionPath` | "which one should I use?" | `start, nodes: {id: {ask, options: [{label, to}]} or {answer ≤60, why ≤300}}` |
| `Estimator` | sizing with sliders | `inputs: {id, label, min, max, value, step?, unit?, log?}`, `outputs: {id?, label, formula, unit?, note?, warnAbove?}`; formulas use input ids, earlier output ids, `+ - * / ^`, `min max ceil floor round sqrt log2 log10`; units `bytes`, `bytes/s`, `seconds`, `$` format themselves |
| `BarCompare` | comparing a few numbers | `title, unit?, log?, items: {label, value, note?, tone?}` |
| `BackOfEnvelope` | a fixed calculation | `items: {label, formula?, result, note?}` |
| `TradeoffTable` | a small comparison grid | `headers[], rows[][]` |
| `Steps` | an ordered procedure, with timings | `items: {title ≤60, text ≤320, time? ≤16}` (2–8) |
| `FlipCards` | recall: question front, answer back | `items` is called `cards: {front ≤140, back ≤280}` (2–9) |
| `TryFirst` | make the reader think before an answer | `question`, children |
| `FollowUps` | interviewer follow-ups | `items: {question, signal, redFlag?}` |
| `ClassMap` | classes and their relationships | `classes: {id, name ≤28, kind?: class interface enum abstract, job ≤110, fields?[], methods?[]}`, `links: {from, to, kind: owns uses implements extends, note?}` |
| `CodeTabs` | a short snippet in both languages | `python, typescript, title?` as template strings |
| `Callout` | one warning or tip | `tone: note insight warn danger interview`, `title` |
| `StepPlayer` | a small hand-written animation | `title?, caption?, frames`: 2–30 of `{title, note, panels, vars?}`, same format as traces below |
| `AlgoTrace` | another spec's animation | `spec: "code/…"`, `preset?`, `title?` |

Backticks in any text prop or checkpoint render as inline code. `DecisionPath` questions take 2 to 4 options.

Tones (every component except `ArchFlow` steps, which use ok slow fail async): `idle active compare done bad alt mute`. active = current, compare = candidate, done = settled,
bad = rejected, alt = a second group, mute = out of play.

**Required.** Editorial lessons: at least 3 different components and 4 in total. System design lessons: at least one of
`ArchFlow`, `Concept3D`, `InlineStageSlot`. Pick what explains the idea best rather than the same set each time, and do
not repeat a fact in two components.

## 4. Coding specs

The spec holds the working solution in Python and TypeScript, the tests, and `trace`, the step-by-step animation. The
check runs both solutions against every test, runs the animation for every preset, compares its final `result` with the
real solution, and looks up every highlighted code line.

- Entry function: camelCase `entryFnName`; Python defines the snake_case version. Same algorithm in both languages, so
  one trace can point at both. Use the optimal approach an interviewer expects. Readable names, few comments.
- 5 to 8 tests: normal, smallest input, duplicates or ties, and the edge case people miss. `inPlaceArgIndex` for
  functions that mutate an argument, `unorderedArray: true` on a test when order does not matter at any depth, or `'outer'` when only the top level may be reordered (pairs, rows, paths).
- `complexity: { bruteForce, optimal }`, each like `"O(n log n) time, O(1) space"`.
- Already in scope in both languages: `ListNode(val, next)`, `TreeNode(val, left, right)`, `GraphNode(val, neighbors)`.
  Python also has `collections`, `heapq`, `bisect`, `math` and `typing` names; TypeScript has `MinHeap`, `MaxHeap`,
  `Deque`. Look in `public/workers/` for their methods. Do not redefine or import them.
- `io` converts JSON test data: `io: { args: ['tree', 'json'], returns: 'tree' }`. Kinds: `list`, `lists`, `cycleList`
  (`{ values, pos }`), `tree` (level order with nulls), `graph` (adjacency list), `json`. `resultFromArg: 0` checks an
  argument after the call.
- Class design: `io: { className: 'MedianFinder' }`, tests use `args: [[ops], [argLists]]`, the first op constructs, and
  `expected` lists each return value with `null` for void.
- The blank exercise is produced from the solution automatically. Set `stub` only if the check says it failed.

### Writing the trace

`frames(input)` is a pure function that re-runs the algorithm and pushes a frame at each step worth seeing.

```ts
frames.push({
  title: 'Shrink the window',                        // ≤ 90 characters: what happened
  note: 'The sum is 9, over the limit of 8, so drop the leftmost value.',   // ≤ 320: why
  panels: [{ kind: 'array', label: 'nums', values: nums, tones: toneMap([left], 'bad'), pointers: [{ name: 'left', index: left }], windows: [{ from: left, to: right }] }],
  vars: { sum, best },
  code: { ts: 'sum -= nums[left];', py: 'total -= nums[left]' },   // exact line text; add @@2 for the 2nd identical line
});
```

- Panels (1–4 per frame; keep the same panels in the same order in every frame so things glide): `array`, `list`,
  `tree`, `graph`, `grid`, `stack`, `queue`, `map`, `intervals`, `text`. Exact fields: `src/visuals/algo/types.ts`.
  Helpers: `toneMap`, `range`, `treeFromLevels`, `treePanel`, `heapPanel`, `listPanel` in `src/visuals/algo/build.ts`.
- `values` must be copied when the array changes (`values: [...nums]`). Give moving items stable `ids` so swaps slide.
- `items` of a stack or queue are objects: `{ value, tone? }`.
- Name the decision, not the syntax: "7 beats the best so far", not "update best".
- 8 to 25 frames for the first preset; at least 3, at most 90. Two or three presets, one of them an edge case. Small inputs.
- The last frame has `result`, equal to what the solution returns (for in-place problems, the final array).
- `validate(input)` returns a friendly message for bad custom input (wrong type, too long to draw), else `null`.
- Recursion: show the call stack as a `stack` panel or badges on the tree. DP: show the table filling, with `arrows`
  from the cells it uses. Graphs: show the queue and the visited set.

DSA pages: `coding` layout, three short sections (the problem, the idea, traps and variations). Prove why the key step is
safe, in plain words. Section overviews may be `coding` with a small template problem of their own, or `editorial` built
from `AlgoTrace`, `StepPlayer` and `DecisionPath` ("which pattern is this?").

## 5. Check

```
pnpm check:lesson <module id or section prefix>
pnpm generate:curriculum && pnpm shoot <module id> --out <temp dir>    # needs a dev server; look at the images
```

Then reread as a tired reader: is the first screen interesting, is anything said twice, is every claim true?
