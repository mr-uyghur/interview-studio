export interface QuickReferenceRow {
  label: string;
  value: string;
  detail: string;
}

export interface QuickReferenceCard {
  id: string;
  title: string;
  category: string;
  summary: string;
  rows: QuickReferenceRow[];
  callout?: string;
}

export const QUICK_REFERENCES: QuickReferenceCard[] = [
  {
    id: 'latency-throughput-numbers',
    title: 'Latency & Throughput Numbers Every Engineer Should Know',
    category: 'Numbers to Know',
    summary:
      'Anchor back-of-the-envelope estimates and bottleneck detection with real-world memory, SSD, network, and datastore envelopes.',
    rows: [
      {
        label: 'L1 / L2 Cache Reference',
        value: '1 ns / 4 ns',
        detail: 'Register & CPU cache speeds; ~100x faster than main RAM.',
      },
      {
        label: 'RAM Sequential Read (1 MB)',
        value: '~100 ns / 250 us',
        detail: 'In-memory Redis/hash lookups sit in the sub-millisecond tier.',
      },
      {
        label: 'NVMe SSD Random Read (4 KB)',
        value: '~100 us',
        detail: '1,000x slower than RAM; ~10x faster than spinning disk seeks.',
      },
      {
        label: 'Same-AZ Network Round Trip',
        value: '~0.5 ms',
        detail: 'RPC hop inside a datacenter; cross-AZ is ~1-2 ms.',
      },
      {
        label: 'Cross-Region US RTT (CA <-> NY)',
        value: '~40-80 ms',
        detail: 'Speed-of-light floor; justifies CDNs, edge caches, and read replicas.',
      },
      {
        label: 'Single Postgres Node Capacity',
        value: '~10K writes / ~50K reads QPS',
        detail: 'Indexed point queries; shard or cache once hot-key QPS exceeds ~20K.',
      },
      {
        label: 'Single Redis Node Capacity',
        value: '~100K+ ops/sec',
        detail: 'Single-threaded event loop; shard by key hash or replicate reads.',
      },
      {
        label: 'Kafka Partition Throughput',
        value: '~10-50 MB/s per partition',
        detail: 'Parallelize consumers by scaling partition count >= consumer instances.',
      },
    ],
    callout:
      'Rule of thumb: 1M requests/day ~ 12 QPS average (~36 QPS peak). 100M DAU x 10 actions/day ~ 11.5K avg QPS, ~35K peak QPS.',
  },
  {
    id: 'capacity-estimation-formulas',
    title: 'Back-of-the-Envelope Capacity Estimation Formulas',
    category: 'Capacity Math',
    summary:
      'Keep estimation crisp (< 3 minutes): only compute numbers that actually constrain your architecture (QPS, storage, bandwidth, or RAM).',
    rows: [
      {
        label: 'Seconds per Day',
        value: '86,400 ~ 10^5 sec',
        detail: 'Divide daily events by 10^5 for fast mental average QPS.',
      },
      {
        label: 'Peak-to-Average Multiplier',
        value: '3x - 5x (10x for drops)',
        detail: 'Ticket drops & flash sales spike 10x-50x; size queues/rate limiters for peak.',
      },
      {
        label: 'Storage Growth Formula',
        value: 'DAU x items/day x bytes x 365 x years',
        detail: '1 KB record x 100M/day = 100 GB/day = 36.5 TB/year (~180 TB over 5 yrs).',
      },
      {
        label: '80/20 Cache Sizing',
        value: '20% of daily active read volume',
        detail: 'Hot working set RAM = daily read bytes x 0.20 (or hot keys x record size).',
      },
      {
        label: 'Bandwidth Formula',
        value: 'Peak QPS x avg payload bytes x 8 bits',
        detail: '10K QPS x 100 KB = 1 GB/s = 8 Gbps egress -> offload media to CDN/S3.',
      },
      {
        label: 'Power-of-Two Bytes',
        value: '10^3 KB | 10^6 MB | 10^9 GB | 10^12 TB',
        detail: '1 char = 1-2B, UUID = 16B (36B str), timestamp/int64 = 8B, tweet ~ 500B.',
      },
    ],
    callout:
      'Always state units explicitly and tie the result directly to a design decision (e.g., "36 TB/yr fits on a single sharded cluster; 2 PB/yr requires S3 + metadata index").',
  },
  {
    id: 'hello-interview-5-step-cadence',
    title: 'Hello Interview 5-Step System Design & LLD Delivery Cadence',
    category: 'Delivery Framework',
    summary:
      'Time-boxed 45-minute structure calibrated for Senior/Staff signal: spend half the interview on Deep Dives, not boilerplate boxes.',
    rows: [
      {
        label: '1. Requirements & Scope (0-5 min)',
        value: '3-4 Functional + 3 Non-Functional',
        detail: 'Lock down scale, latency SLA, consistency vs availability, and explicit out-of-scope cuts.',
      },
      {
        label: '2. Core Entities & API (5-12 min)',
        value: 'Nouns + REST/gRPC/WS Contracts',
        detail: 'Define primary keys, pagination cursors, idempotency keys, and auth context.',
      },
      {
        label: '3. High-Level Design (12-22 min)',
        value: 'End-to-End Working Path',
        detail: 'Trace write path and read path through gateway, services, DB, cache, and async workers.',
      },
      {
        label: '4. Deep Dives (22-40 min)',
        value: '2-3 Bottlenecks & Tradeoffs',
        detail: 'Drive Bad -> Good -> Great fixes: concurrency races, hot keys, fan-out, fault tolerance.',
      },
      {
        label: '5. Wrap-Up & Edge Cases (40-45 min)',
        value: 'Observability, Backpressure, Failure Modes',
        detail: 'Summarize bottlenecks mitigated, dead-letter handling, and multi-region failover.',
      },
    ],
    callout:
      'Staff signal: proactively surface failure modes and quantitative tradeoffs before the interviewer asks.',
  },
  {
    id: 'five-bucket-tech-matrix',
    title: '5-Bucket Key Technologies Tradeoff Matrix',
    category: 'Architecture Matrix',
    summary:
      'Map every storage, caching, streaming, search, and blob requirement to its canonical production bucket and scaling lever.',
    rows: [
      {
        label: 'Bucket 1: Relational & NoSQL (Postgres vs DynamoDB)',
        value: 'ACID + Joins vs Single-Digit ms Partition Scale',
        detail: 'Postgres for relational integrity, transactions, & complex queries; DynamoDB/Cassandra for predictable key-value/wide-column writes at massive QPS.',
      },
      {
        label: 'Bucket 2: In-Memory Cache & Locks (Redis)',
        value: 'Sub-ms Reads, Sorted Sets, Rate Limits, Locks',
        detail: 'Use ZSETs for leaderboards/sliding windows, TTLs + Lua/SET NX for leases; guard against cache stampedes & hot keys.',
      },
      {
        label: 'Bucket 3: Event Streams & Queues (Kafka vs SQS)',
        value: 'Ordered Replay Log vs Work Queue',
        detail: 'Kafka for high-throughput ordered pub/sub & multi-consumer replay; SQS for decoupled task queues with per-message visibility timeouts & DLQs.',
      },
      {
        label: 'Bucket 4: Search & Indexing (Elasticsearch)',
        value: 'Inverted Index + Fuzzy / Geo / Faceted Queries',
        detail: 'Never use as primary system of record; sync asynchronously via CDC (Debezium) or outbox events.',
      },
      {
        label: 'Bucket 5: Object & Blob Storage (S3 + CDN)',
        value: '11-Nines Durability + Presigned Direct Uploads',
        detail: 'Keep binaries off app servers using presigned PUT URLs and serve globally via CloudFront/CDN.',
      },
    ],
    callout:
      'Never introduce a technology without stating what breaks without it and what operational complexity it adds.',
  },
  {
    id: '16-coding-pattern-triggers',
    title: '16 Coding Pattern Recognition Triggers',
    category: 'Coding Patterns',
    summary:
      'Fast pattern-matching cues across all 16 coding clusters so you choose the optimal invariant within the first 90 seconds.',
    rows: [
      {
        label: 'Two Pointers / Sliding Window',
        value: 'Sorted array, pair/triplet sum, contiguous subarray window',
        detail: 'Shrink or advance monotonic boundaries in O(n) without nested loops.',
      },
      {
        label: 'Intervals / Sweep Line',
        value: 'Overlapping ranges, meeting rooms, merge/insert slots',
        detail: 'Sort by start time (or event timestamps) and track active end boundary.',
      },
      {
        label: 'Stack / Monotonic Stack',
        value: 'Next greater element, histograms, nested parsing',
        detail: 'Maintain strictly increasing/decreasing candidates; pop when invariant breaks.',
      },
      {
        label: 'Linked List / Fast-Slow Pointers',
        value: 'Cycle detection, midpoint, in-place pointer reversal',
        detail: 'Use dummy head nodes to eliminate head-mutation edge cases.',
      },
      {
        label: 'Binary Search (Index & Answer Space)',
        value: 'Sorted array OR monotonic feasibility predicate f(x)',
        detail: 'Binary search over capacity/speed/time whenever check(mid) is monotonic.',
      },
      {
        label: 'Heap / Top-K / Two Heaps',
        value: 'Kth largest, merge K sorted lists, streaming median',
        detail: 'Maintain min-heap of size K for top-K largest; max+min heaps for median.',
      },
      {
        label: 'DFS / BFS (Trees & Grids)',
        value: 'Path properties, level order, shortest unweighted grid path',
        detail: 'DFS for subtree aggregation/recursion; BFS for minimum hops/distance.',
      },
      {
        label: 'Backtracking',
        value: 'All combinations, permutations, constraint satisfaction',
        detail: 'Choose -> recurse -> unchoose with early pruning on invalid states.',
      },
      {
        label: 'Graphs (Topo Sort, Dijkstra, Union-Find)',
        value: 'Dependencies, weighted shortest path, dynamic connectivity',
        detail: 'Kahn BFS for DAG ordering; Dijkstra for non-negative weights; DSU for components.',
      },
      {
        label: 'Dynamic Programming (1D / 2D / Knapsack)',
        value: 'Optimal substructure + overlapping subproblems (count/min/max)',
        detail: 'Define state transition clearly, verify base cases, then compress space.',
      },
      {
        label: 'Greedy',
        value: 'Locally optimal choice never invalidates global optimum',
        detail: 'Prove exchange argument (e.g., sort by earliest finish time).',
      },
      {
        label: 'Trie / Prefix Sum / Matrices',
        value: 'Prefix matching, O(1) subarray sum, 2D rotation/spiral',
        detail: 'Combine prefix sums with HashMap for target-sum subarray counts; track matrix bounds.',
      },
    ],
  },
  {
    id: 'company-loop-calibration-matrix',
    title: 'Company Loop & Behavioral Calibration Matrix (7 Playbooks)',
    category: 'Company Calibration',
    summary:
      'High-signal structural differences across Meta, Google, Amazon, Anthropic, OpenAI, Airbnb, and Microsoft loops.',
    rows: [
      {
        label: 'Meta (E3–E6 / M1)',
        value: '2 DSA / 45m + AI-Coding + Product vs Infra SD',
        detail: 'E5+ SD and 6-Core-Values Jedi behavioral act as the down-level gate; E6 adds 2x SD & retrospective.',
      },
      {
        label: 'Google (L4–L6 / EM)',
        value: 'No L4 SD; L5+ SD/RRK; EM Code Review',
        detail: 'Hiring Committee + Team Match; Googleyness & Leadership blends past behavior with hypotheticals.',
      },
      {
        label: 'Amazon (L4–L6 / SDM)',
        value: '16 LPs in EVERY round + Bar Raiser Veto',
        detail: 'L4/L5 test OOD/LLD; L6/SDM add pre-onsite written narrative & deep dive; SDM usually omits DSA.',
      },
      {
        label: 'Anthropic (SWE–Staff / EM)',
        value: 'Non-LeetCode Practical + Concurrency + Culture',
        detail: 'Multi-part progressive tasks (KV store, crawler, async) & doc-style SD; AI Safety/RSP Culture is the top filter.',
      },
      {
        label: 'OpenAI (L4–L5)',
        value: 'Heavy Practical Coding + Project Deep Dive + AI SD',
        detail: 'Expect serializable KV stores/iterators, GPU/KV-cache/streaming SD, and authentic AGI mission reasoning.',
      },
      {
        label: 'Airbnb (G8–G9)',
        value: 'Runnable CoderPad + Code Review + Core Values',
        detail: 'Code Review replaces 2nd coding round; G9 adds Technical Experience Deep Dive; Core Values can veto tech.',
      },
      {
        label: 'Microsoft (Senior L63–64)',
        value: 'Embedded Behavioral + Full-Scale SD Gate',
        detail: 'No standalone behavioral round up to L64; Growth Mindset & narration are scored inside every tech round.',
      },
    ],
    callout:
      'Use /guides to activate any company/level lens and filter modules by direct curated match + default level bar.',
  },
];
