import type { GuidePlaybook } from '../types';
import { buildCompanyGuide, type CompanyBase, type LevelDelta } from './helpers';

const ANTHROPIC_BASE: CompanyBase = {
  company: 'Anthropic',
  asOf: '2026-11',
  calibrationStatus: 'verified',
  sources: [
    'https://www.hellointerview.com/guides/anthropic',
    'https://www.anthropic.com/careers',
    'https://www.anthropic.com/responsible-scaling-policy',
  ],
  behavioralRubric: {
    framework: 'Mission, AI Safety & Culture Evaluation (Highest Signal Filter)',
    keySignals: [
      'Authentic, nuanced reasoning on AI safety, Responsible Scaling Policy (RSP), and transformative AI risks',
      'Intellectual honesty: readily updates beliefs when presented with new evidence or counterarguments',
      'Collaborative low-ego rigor: debates hard ethical/technical tradeoffs respectfully without posturing',
      'High agency & craftsmanship: cares deeply about correctness, observability, and safe deployment',
    ],
  },
  trackVariants: [
    {
      name: 'Non-LeetCode Practical & Concurrency Coding',
      description:
        'Anthropic deliberately replaces trick algorithmic puzzles with multi-part, production-style coding (in-memory DBs, web crawlers, data pipelines, thread-safe concurrency) and select Claude Code / AI-assisted sessions.',
    },
    {
      name: 'Aggressive Leveling Calibration (~L+1 vs FAANG)',
      description:
        'Anthropic levels run roughly one band higher in scope expectations than traditional Big Tech; Senior/Staff loops demand genuine architectural ownership.',
    },
  ],
  sharedModules: [
    {
      moduleId: 'ai-coding/overview/introduction',
      tier: 'must-know',
      whyAsked: 'Explains non-LeetCode practical multi-file and AI-assisted coding expectations.',
    },
    {
      moduleId: 'ai-coding/fundamentals/verification-and-testing',
      tier: 'must-know',
      whyAsked: 'Anthropic coding rounds grade passing real test suites and edge-case rigor.',
    },
    {
      moduleId: 'low-level-design/concurrency/correctness',
      tier: 'must-know',
      whyAsked: 'Concurrency, race conditions, and async task coordination are central Anthropic coding filters.',
    },
    {
      moduleId: 'system-design/in-a-hurry/delivery',
      tier: 'must-know',
      whyAsked: 'Anthropic SD rounds often run in shared docs requiring candidate-driven structure.',
    },
    {
      moduleId: 'behavioral/course/answering-ai-questions',
      tier: 'must-know',
      whyAsked: 'Directly prepares for Anthropic’s Culture & AI Safety alignment evaluation.',
    },
  ],
};

const ANTHROPIC_DELTAS: LevelDelta[] = [
  {
    slug: 'anthropic',
    level: 'Overview & Hiring Philosophy',
    defaultLevelBar: 'senior',
    summary:
      'Anthropic’s engineering loop centers on practical production coding, concurrency, collaborative document-style System Design, and a make-or-break Culture & AI Safety interview.',
    roundFocus: [
      'Practical Multi-Part & Concurrency Coding (No Trick LeetCode)',
      'Collaborative System Design / Design Doc Critique',
      'AI Safety & Culture Interview (Top Filter)',
      'Project Deep Dive (Senior+)',
    ],
    priorityTracks: ['ai-coding', 'system-design', 'low-level-design', 'behavioral'],
    loopStages: [
      {
        name: 'CodeSignal / Practical Coding Screen',
        roundType: 'ai-coding',
        durationMin: 60,
        count: '1–2 pre-onsite stages',
        format:
          'Multi-part progressive implementation (e.g., in-memory KV/DB with TTLs, file/stream processing, or concurrent web crawler) running real unit tests.',
        gradingSignals: [
          'Clean modular abstractions that extend gracefully across Parts 1 -> 4',
          'Defensive edge-case handling and passing test suites under time pressure',
        ],
        redFlags: [
          'Brittle monolithic functions that collapse when Part 3 adds TTLs or transactions',
        ],
      },
      {
        name: 'Concurrency & Production Coding Onsite',
        roundType: 'coding',
        durationMin: 60,
        count: '1–2 rounds',
        format:
          'Hands-on coding testing multi-threading/async locks, throughput bottlenecks, or AI-assisted repo debugging.',
        gradingSignals: [
          'Reasons accurately about race conditions, deadlocks, and lock granularity',
        ],
        redFlags: [
          'Coarse global locks killing concurrency or subtle async race bugs',
        ],
      },
      {
        name: 'System Design (Doc-Style / Product & Infra)',
        roundType: 'system-design',
        durationMin: 60,
        count: '1 round',
        format:
          'Often conducted in a shared Google Doc or collaborative canvas covering data pipelines, LLM/chat streaming, or web crawlers.',
        gradingSignals: [
          'Drives clear data models, backpressure, and failure recovery without textbook fluff',
        ],
        redFlags: [
          'Name-dropping distributed components without tracing actual bottlenecks',
        ],
      },
      {
        name: 'Culture & AI Safety Interview',
        roundType: 'behavioral',
        durationMin: 45,
        count: '1 round (make-or-break)',
        format:
          'Deep conversation exploring safety mindset, ethical tradeoffs, belief updating, and mission alignment.',
        gradingSignals: [
          'Nuanced, independent engagement with RSP / AI safety tradeoffs',
          'Intellectual honesty and non-defensive self-reflection',
        ],
        redFlags: [
          'Rehearsed PR talking points or indifference to safety/catastrophic risk tradeoffs',
        ],
      },
    ],
    levelModules: [
      {
        moduleId: 'system-design/problem-breakdowns/chatgpt',
        tier: 'must-know',
        whyAsked: 'Models token streaming, GPU affinity, rate limiting, and safety guardrails.',
      },
      {
        moduleId: 'system-design/problem-breakdowns/web-crawler',
        tier: 'high-frequency',
        whyAsked: 'Mirrors Anthropic’s classic async/concurrent crawler coding & SD prompts.',
      },
      {
        moduleId: 'system-design/problem-breakdowns/distributed-rate-limiter',
        tier: 'high-frequency',
        whyAsked: 'Token-bucket quotas & distributed coordination are core LLM API primitives.',
      },
      {
        moduleId: 'code/two-pointers/overview',
        tier: 'high-frequency',
        whyAsked: 'Fast invariant sharpening for parsing/windowing subproblems.',
      },
    ],
  },
  {
    slug: 'anthropic/swe',
    level: 'Software Engineer',
    defaultLevelBar: 'mid',
    summary:
      'Anthropic SWE evaluates production coding fluency across progressive multi-part tasks, concurrency fundamentals, pragmatic System Design, and Culture/Safety alignment.',
    roundFocus: [
      'Multi-Part Practical Coding (CodeSignal / Pair IDE)',
      'Concurrency & Debugging Coding',
      'System Design (Product / API / Pipeline)',
      'Culture & AI Safety Round',
    ],
    priorityTracks: ['ai-coding', 'low-level-design', 'system-design', 'behavioral'],
    loopStages: [
      {
        name: 'Practical Multi-Part Coding',
        roundType: 'ai-coding',
        durationMin: 60,
        count: '2 rounds (+ CodeSignal OA / screen)',
        format:
          'Progressive 3–4 level implementation task (stateful store, parser, or task scheduler) in a real test-running environment.',
        gradingSignals: [
          'Refactorable data structures and clean incremental test verification',
        ],
        redFlags: [
          'Over-engineering Part 1 or failing to finish Part 3–4 cleanly',
        ],
      },
      {
        name: 'Concurrency / Async Execution Coding',
        roundType: 'coding',
        durationMin: 60,
        count: '1 round',
        format:
          'Implementing thread-safe or asyncio-safe pipelines, rate limiters, or concurrent crawlers.',
        gradingSignals: [
          'Prevents race conditions, starvation, and unbounded memory queues',
        ],
        redFlags: [
          'Spawning unbounded threads/tasks or missing synchronization primitives',
        ],
      },
      {
        name: 'System Design',
        roundType: 'system-design',
        durationMin: 60,
        count: '1 round',
        format:
          'Collaborative architecture design for user-facing or data-processing systems.',
        gradingSignals: [
          'Clean API/data schemas, scaling math, and pragmatic bottleneck fixes',
        ],
        redFlags: [
          'Ignoring latency/throughput math or failure recovery',
        ],
      },
      {
        name: 'Culture & Values',
        roundType: 'behavioral',
        durationMin: 45,
        count: '1 round',
        format:
          'Evaluates mission alignment, safety reasoning, and collaborative humility.',
        gradingSignals: [
          'Candid reflection on mistakes and grounded perspective on AI safety',
        ],
        redFlags: [
          'Performative answers or rigid dogmatism',
        ],
      },
    ],
    levelModules: [
      {
        moduleId: 'low-level-design/concurrency/coordination',
        tier: 'must-know',
        whyAsked: 'Producer-consumer coordination and bounded queues appear directly in Anthropic coding.',
      },
      {
        moduleId: 'ai-coding/problem-breakdowns/task-scheduler',
        tier: 'high-frequency',
        whyAsked: 'Models multi-part stateful scheduling & priority updates.',
      },
      {
        moduleId: 'system-design/problem-breakdowns/distributed-rate-limiter',
        tier: 'must-know',
        whyAsked: 'Core API gateway / token quota problem.',
      },
      {
        moduleId: 'system-design/problem-breakdowns/ticketmaster',
        tier: 'high-frequency',
        whyAsked: 'Wave 1 authored module practicing contention locks & SSE queues.',
      },
      {
        moduleId: 'code/two-pointers/3-sum',
        tier: 'high-frequency',
        whyAsked: 'Wave 1 coding module for clean invariant & edge-case testing.',
      },
    ],
  },
  {
    slug: 'anthropic/senior',
    level: 'Senior SWE',
    defaultLevelBar: 'senior',
    summary:
      'Anthropic Senior SWE pairs high-bar concurrency and practical coding with deep System Design, a rigorous Technical Project Deep Dive, and the Culture filter.',
    roundFocus: [
      'Practical & Concurrency Coding (High Throughput)',
      'System Design (Distributed / LLM Systems)',
      'Technical Project Deep Dive',
      'Culture & AI Safety Interview',
    ],
    priorityTracks: ['system-design', 'ai-coding', 'low-level-design', 'behavioral'],
    loopStages: [
      {
        name: 'Practical & Concurrency Coding',
        roundType: 'ai-coding',
        durationMin: 60,
        count: '2 rounds',
        format:
          'High-volume implementation, concurrency synchronization, or Claude Code / multi-file repo debugging.',
        gradingSignals: [
          'Writes production-grade concurrent code quickly and validates failure edge cases',
        ],
        redFlags: [
          'Subtle race conditions or slow, unmodular implementation',
        ],
      },
      {
        name: 'System Design (Senior Bar)',
        roundType: 'system-design',
        durationMin: 60,
        count: '1 round',
        format:
          'Deep architectural design in a shared doc/canvas covering data pipelines, LLM inference/streaming, or realtime messaging.',
        gradingSignals: [
          'Proactively uncovers scaling walls, backpressure, and operational safety guards',
        ],
        redFlags: [
          'Superficial textbook boxes without deep data-flow and failure math',
        ],
      },
      {
        name: 'Technical Project Deep Dive',
        roundType: 'project-deep-dive',
        durationMin: 60,
        count: '1 round',
        format:
          'Grills a major system you architected end-to-end: design choices, incidents, and cross-team execution.',
        gradingSignals: [
          'Deep mastery of internals and honest dissection of mistakes',
        ],
        redFlags: [
          'Cannot explain lower-level implementation or trade-offs you supposedly owned',
        ],
      },
      {
        name: 'Culture & Hiring Manager',
        roundType: 'behavioral',
        durationMin: 45,
        count: '1–2 rounds',
        format:
          'Evaluates safety mission fit, handling high ambiguity, and principled disagreement.',
        gradingSignals: [
          'Thoughtful views on Responsible Scaling and intellectual honesty',
        ],
        redFlags: [
          'Dismissive attitude toward safety processes or slow-down tradeoffs',
        ],
      },
    ],
    levelModules: [
      {
        moduleId: 'system-design/core-concepts/consistent-hashing',
        tier: 'must-know',
        whyAsked: 'Foundational for stateful worker routing and KV-cache affinity.',
      },
      {
        moduleId: 'system-design/problem-breakdowns/chatgpt',
        tier: 'must-know',
        whyAsked: 'Covers SSE token streaming, KV-cache routing, and GPU fair queuing.',
      },
      {
        moduleId: 'system-design/problem-breakdowns/google-docs',
        tier: 'high-frequency',
        whyAsked: 'Frequently reported Anthropic collaborative doc / realtime state SD problem.',
      },
      {
        moduleId: 'system-design/problem-breakdowns/whatsapp',
        tier: 'high-frequency',
        whyAsked: 'Tests real-time messaging durability and connection gateway scaling.',
      },
      {
        moduleId: 'low-level-design/concurrency/scarcity',
        tier: 'must-know',
        whyAsked: 'Models resource pools, semaphores, and contention-safe allocation.',
      },
    ],
  },
  {
    slug: 'anthropic/staff',
    level: 'Staff SWE',
    defaultLevelBar: 'staff',
    summary:
      'Anthropic Staff SWE demands hands-on coding/concurrency mastery alongside multi-team System Design, a bulletproof Project Retrospective, and deep AI Safety leadership.',
    roundFocus: [
      'Hands-On Concurrency & Systems Coding',
      'Multi-Team System Design / Design Critique',
      'Staff Project Retrospective',
      'Culture & AI Safety Alignment',
    ],
    priorityTracks: ['system-design', 'ai-coding', 'low-level-design', 'behavioral'],
    loopStages: [
      {
        name: 'Hands-On Systems & Concurrency Coding',
        roundType: 'ai-coding',
        durationMin: 60,
        count: '1–2 rounds',
        format:
          'Staff engineers still write real code—testing multi-file architecture, concurrency, and performance optimization.',
        gradingSignals: [
          'Zero rustiness; crisp abstractions and rock-solid concurrency invariants',
        ],
        redFlags: [
          'Over-abstracts without producing working, tested code',
        ],
      },
      {
        name: 'Staff System Design / Design Critique',
        roundType: 'system-design',
        durationMin: 60,
        count: '1–2 rounds',
        format:
          'Evaluates large-scale distributed infrastructure or critiquing an existing flawed architecture doc.',
        gradingSignals: [
          'Identifies non-obvious tail-latency, consensus, and safety/auditability bottlenecks',
        ],
        redFlags: [
          'Misses organizational rollout risks or quantitative capacity constraints',
        ],
      },
      {
        name: 'Staff Project Deep Dive',
        roundType: 'project-deep-dive',
        durationMin: 60,
        count: '1 round',
        format:
          'Deep technical & leadership examination of an org-critical architecture you drove.',
        gradingSignals: [
          'Proves direct authorship of high-stakes technical pivots and measurable outcomes',
        ],
        redFlags: [
          'Scope limited to single-team execution',
        ],
      },
      {
        name: 'Culture & Leadership',
        roundType: 'behavioral',
        durationMin: 45,
        count: '1–2 rounds',
        format:
          'Probes AI safety judgment, setting engineering standards, and navigating existential/policy ambiguity.',
        gradingSignals: [
          'Demonstrates principled technical leadership aligned with safety-first scaling',
        ],
        redFlags: [
          'Superficial engagement with AI safety or rigid ego',
        ],
      },
    ],
    levelModules: [
      {
        moduleId: 'system-design/core-concepts/sharding',
        tier: 'must-know',
        whyAsked: 'Staff infra rounds test shard rebalancing, hot partitions, and tail-latency math.',
      },
      {
        moduleId: 'system-design/problem-breakdowns/chatgpt',
        tier: 'must-know',
        whyAsked: 'Staff-level inference serving, batching, and KV-cache locality.',
      },
      {
        moduleId: 'system-design/problem-breakdowns/distributed-cache',
        tier: 'high-frequency',
        whyAsked: 'Exercises Staff-level consistency, invalidation storms, and failover.',
      },
      {
        moduleId: 'system-design/problem-breakdowns/metrics-monitoring',
        tier: 'high-frequency',
        whyAsked: 'Observability and telemetry pipelines for large training/inference clusters.',
      },
      {
        moduleId: 'low-level-design/concurrency/correctness',
        tier: 'must-know',
        whyAsked: 'Ensures hands-on lock/async correctness under Staff scrutiny.',
      },
    ],
  },
  {
    slug: 'anthropic/manager',
    level: 'Engineering Manager',
    defaultLevelBar: 'staff',
    summary:
      'Anthropic EM loops replace live DSA coding with an Architecture / Existing-System Critique round, People & Execution Strategy, and the mandatory Culture & AI Safety filter.',
    roundFocus: [
      'Existing-Architecture / System Design Critique',
      'People Leadership & Team Scaling',
      'Execution Strategy & Hiring Manager Alignment',
      'Culture & AI Safety Interview',
    ],
    priorityTracks: ['system-design', 'behavioral'],
    loopStages: [
      {
        name: 'Architecture Critique & System Design',
        roundType: 'system-design',
        durationMin: 60,
        count: '1 round',
        format:
          'Evaluates an existing system architecture or guides a greenfield design to test technical credibility with Staff+ ICs.',
        gradingSignals: [
          'Diagnoses real scaling/reliability flaws and guides pragmatic architectural simplification',
        ],
        redFlags: [
          'Disconnected from modern distributed/AI infrastructure constraints',
        ],
      },
      {
        name: 'People Management & Coaching',
        roundType: 'behavioral',
        durationMin: 60,
        count: '1–2 rounds',
        format:
          'Probes managing senior researchers/engineers, hiring bar calibration, and navigating rapid hypergrowth.',
        gradingSignals: [
          'High-trust coaching without stifling elite IC autonomy',
        ],
        redFlags: [
          'Process-heavy bureaucracy or avoidance of hard performance feedback',
        ],
      },
      {
        name: 'Execution Strategy',
        roundType: 'project-deep-dive',
        durationMin: 60,
        count: '1 round',
        format:
          'Reviews how you sequence technical roadmaps under rapidly shifting AI research/product priorities.',
        gradingSignals: [
          'Balances shipping velocity with reliability and safety guardrails',
        ],
        redFlags: [
          'Rigid waterfall planning ill-suited to frontier AI iteration',
        ],
      },
      {
        name: 'Culture & AI Safety Interview',
        roundType: 'behavioral',
        durationMin: 45,
        count: '1 round (make-or-break)',
        format:
          'Assesses deep personal alignment with Anthropic’s mission and safety culture.',
        gradingSignals: [
          'Models safety-first judgment when velocity conflicts with safety checks',
        ],
        redFlags: [
          'Treats safety reviews as external compliance hurdles',
        ],
      },
    ],
    levelModules: [
      {
        moduleId: 'system-design/in-a-hurry/patterns',
        tier: 'must-know',
        whyAsked: 'Equips EMs for rapid bottleneck diagnosis in architecture critique rounds.',
      },
      {
        moduleId: 'system-design/problem-breakdowns/chatgpt',
        tier: 'high-frequency',
        whyAsked: 'Core AI product/inference architecture context for Anthropic EMs.',
      },
      {
        moduleId: 'system-design/problem-breakdowns/job-scheduler',
        tier: 'high-frequency',
        whyAsked: 'Models cluster scheduling, GPU job queues, and priority preemption.',
      },
      {
        moduleId: 'behavioral/course/special-interview-types',
        tier: 'must-know',
        whyAsked: 'Covers EM strategy & management retrospective formats.',
      },
    ],
  },
];

export const ANTHROPIC_GUIDES: GuidePlaybook[] = ANTHROPIC_DELTAS.map((delta) =>
  buildCompanyGuide(ANTHROPIC_BASE, delta)
);
