import type { GuidePlaybook } from '../types';
import { buildCompanyGuide, type CompanyBase, type LevelDelta } from './helpers';

const GOOGLE_BASE: CompanyBase = {
  company: 'Google',
  asOf: '2026-11',
  calibrationStatus: 'verified',
  sources: [
    'https://www.hellointerview.com/guides/google',
    'https://careers.google.com/how-we-hire/',
  ],
  behavioralRubric: {
    framework: 'Googleyness & Leadership (G&L) — Structured Behavioral & Hypothetical Probing',
    keySignals: [
      'Thriving in ambiguity: breaks open-ended problems into testable hypotheses',
      'Constructive challenge & intellectual humility: welcomes feedback and updates beliefs with data',
      'User-first engineering & ethical judgment: protects user trust and long-term reliability',
      'Force multiplier collaboration: elevates team velocity rather than hoarding scope',
    ],
  },
  trackVariants: [
    {
      name: 'Hiring Committee + Team Matching',
      description:
        'Google evaluates level independently via Hiring Committee packets before or alongside team-matching calls; cross-round packet consistency is critical.',
    },
  ],
  sharedModules: [
    {
      moduleId: 'code/two-pointers/overview',
      tier: 'must-know',
      whyAsked: 'Google coding graders reward clean invariants, edge-case rigor, and dry-run proof.',
    },
    {
      moduleId: 'code/two-pointers/trapping-rain-water',
      tier: 'high-frequency',
      whyAsked: 'Classic Google coding problem testing multiple space/time tradeoffs.',
    },
    {
      moduleId: 'system-design/in-a-hurry/core-concepts',
      tier: 'must-know',
      whyAsked: 'Core building blocks (CAP, sharding, indexing, caching) surfaced in L5+ SD and L4 follow-ups.',
    },
    {
      moduleId: 'system-design/core-concepts/db-indexing',
      tier: 'must-know',
      whyAsked: 'Query latency, composite B-Trees, and LSM write amplification appear across Google infra loops.',
    },
    {
      moduleId: 'behavioral/course/adapting-to-big-tech-behaviorals',
      tier: 'must-know',
      whyAsked: 'Prepares for Google’s mix of retrospective behavioral and hypothetical G&L questions.',
    },
  ],
};

const GOOGLE_DELTAS: LevelDelta[] = [
  {
    slug: 'google/l4',
    level: 'L4 (SWE III / Mid-Level)',
    defaultLevelBar: 'mid',
    summary:
      'Google L4 focuses heavily on algorithmic coding (2–3 rounds) and Googleyness & Leadership without a standalone System Design round.',
    roundFocus: [
      'Coding & Algorithms (2–3 Rounds)',
      'Googleyness & Leadership (1 Round)',
      'Google Hiring Assessment (Pre-Screen)',
    ],
    priorityTracks: ['code', 'behavioral', 'system-design'],
    loopStages: [
      {
        name: 'Coding & Data Structures (2–3 Rounds)',
        roundType: 'coding',
        durationMin: 45,
        count: '2–3 onsite rounds (+ phone screen)',
        format:
          'Single open-ended DSA problem per 45-minute Google Docs/coder environment with progressive follow-up constraints; no standalone SD round at L4.',
        gradingSignals: [
          'Clarifies constraints before coding and compares brute-force vs optimal tradeoffs',
          'Writes clean, idiomatic code with complete dry-run verification',
          'Adapts cleanly when the interviewer layers scale or streaming follow-ups',
        ],
        redFlags: [
          'Jumps into code silently without validating edge cases or time/space bounds',
          'Cannot pivot when follow-up constraints invalidate initial data structures',
        ],
      },
      {
        name: 'Googleyness & Leadership (G&L)',
        roundType: 'behavioral',
        durationMin: 45,
        count: '1 round',
        format:
          'Blends past behavioral stories with hypothetical "what would you do if..." collaboration and ambiguity scenarios.',
        gradingSignals: [
          'Demonstrates psychological safety, humility, and user-centric reasoning',
          'Handles conflicting priorities without escalating prematurely',
        ],
        redFlags: [
          'Rigid or ego-driven responses to hypothetical team disagreements',
        ],
      },
    ],
    levelModules: [
      {
        moduleId: 'code/two-pointers/3-sum',
        tier: 'must-know',
        whyAsked: 'Baseline L4 sorted-array invariant + deduplication precision check.',
      },
      {
        moduleId: 'code/graphs/course-schedule-ii',
        tier: 'high-frequency',
        whyAsked: 'Google heavily tests graph traversal, topological ordering, and cycle detection.',
      },
      {
        moduleId: 'code/dynamic-programming/word-break',
        tier: 'high-frequency',
        whyAsked: 'Representative Google L4 DP/memoization problem with string prefix follow-ups.',
      },
      {
        moduleId: 'code/binary-search/split-array-largest-sum',
        tier: 'high-frequency',
        whyAsked: 'Classic Google "binary search on the answer space" pattern.',
      },
      {
        moduleId: 'system-design/in-a-hurry/introduction',
        tier: 'role-specific',
        whyAsked: 'Covers implicit system-design follow-ups occasionally appended to L4 coding rounds.',
      },
    ],
  },
  {
    slug: 'google/l5',
    level: 'L5 (Senior SWE)',
    defaultLevelBar: 'senior',
    summary:
      'Google L5 introduces dedicated System Design / Role-Related Knowledge (RRK) alongside advanced coding and G&L autonomy evaluation.',
    roundFocus: [
      'System Design / Role-Related Knowledge (1–2 Rounds)',
      'Coding & Algorithms (1–2 Rounds)',
      'Googleyness & Leadership (Senior Scope)',
    ],
    priorityTracks: ['system-design', 'code', 'behavioral'],
    loopStages: [
      {
        name: 'System Design / Role-Related Knowledge (RRK)',
        roundType: 'system-design',
        durationMin: 45,
        count: '1–2 rounds',
        format:
          'Open-ended large-scale distributed design or domain-specific RRK deep dive (backend, ML, mobile, or infra) testing architectural maturity.',
        gradingSignals: [
          'Structures ambiguous problem space independently with quantitative estimates',
          'Evaluates storage/consistency/replication tradeoffs with Google-scale awareness',
          'Demonstrates real-world operational judgment (monitoring, backpressure, migrations)',
        ],
        redFlags: [
          'Over-relies on memorized blueprints without adapting to domain constraints',
          'Misses consistency, tail-latency, or single-point-of-failure hazards',
        ],
      },
      {
        name: 'Coding & Algorithms',
        roundType: 'coding',
        durationMin: 45,
        count: '1–2 rounds',
        format:
          '45-minute algorithmic problem solving with multi-part follow-ups probing amortized complexity, concurrency, or memory constraints.',
        gradingSignals: [
          'Production-clean abstractions, modular helpers, and crisp complexity proofs',
        ],
        redFlags: [
          'Brittle hacks or poor edge-case coverage (triggers L4 down-level)',
        ],
      },
      {
        name: 'Googleyness & Leadership (Senior)',
        roundType: 'behavioral',
        durationMin: 45,
        count: '1 round',
        format:
          'Probes cross-team technical leadership, resolving architectural disagreement without authority, and mentoring.',
        gradingSignals: [
          'Drives consensus across senior stakeholders using principled tradeoffs',
        ],
        redFlags: [
          'Limited scope restricted to assigned Jira/bug tickets',
        ],
      },
    ],
    levelModules: [
      {
        moduleId: 'system-design/core-concepts/consistent-hashing',
        tier: 'must-know',
        whyAsked: 'Core Google distributed-storage partitioning and load-balancing building block.',
      },
      {
        moduleId: 'system-design/core-concepts/cap-theorem',
        tier: 'must-know',
        whyAsked: 'Spanner/Bigtable-inspired consistency vs availability tradeoffs probed at L5.',
      },
      {
        moduleId: 'system-design/problem-breakdowns/youtube',
        tier: 'must-know',
        whyAsked: 'Flagship Google L5 prompt testing chunked uploads, transcoding DAGs, and CDN delivery.',
      },
      {
        moduleId: 'system-design/problem-breakdowns/google-docs',
        tier: 'high-frequency',
        whyAsked: 'Tests CRDT/OT collaborative concurrency, WebSockets, and snapshot compaction.',
      },
      {
        moduleId: 'system-design/problem-breakdowns/ticketmaster',
        tier: 'high-frequency',
        whyAsked: 'Wave 1 authored benchmark for transactional contention & search indexing.',
      },
      {
        moduleId: 'system-design/problem-breakdowns/web-crawler',
        tier: 'high-frequency',
        whyAsked: 'Classic Google politeness, URL frontier, and deduplication architecture.',
      },
    ],
  },
  {
    slug: 'google/l6',
    level: 'L6 (Staff SWE)',
    defaultLevelBar: 'staff',
    summary:
      'Google L6 flips the weighting to architectural leadership: 2 System Design / RRK rounds, Staff-bar G&L, and rigorous coding/technical judgment.',
    roundFocus: [
      '2x System Design & RRK Deep Dives',
      'Staff Leadership & Googleyness',
      'Coding / Technical Judgment',
    ],
    priorityTracks: ['system-design', 'code', 'behavioral'],
    loopStages: [
      {
        name: 'System Design & Domain RRK (2 Rounds)',
        roundType: 'system-design',
        durationMin: 45,
        count: '2 rounds',
        format:
          'Two deep architectural rounds covering multi-region distributed systems, organizational scalability, failure containment, and domain mastery.',
        gradingSignals: [
          'Defines crisp system invariants across multi-datacenter topologies',
          'Identifies non-obvious operational failure modes, cost curves, and rollout sequencing',
          'Connects architecture to org boundaries and developer productivity',
        ],
        redFlags: [
          'L5-style component assembly lacking cross-DC consistency, quotas, or migration strategy',
        ],
      },
      {
        name: 'Coding & Technical Judgment',
        roundType: 'coding',
        durationMin: 45,
        count: '1–2 rounds',
        format:
          'High-bar coding or system-adjacent algorithmic design demanding clean modularity and edge-case mastery.',
        gradingSignals: [
          'Effortless fluency translating invariants into idiomatic, extensible code',
        ],
        redFlags: [
          'Struggles with implementation mechanics or complexity reasoning',
        ],
      },
      {
        name: 'Googleyness & Staff Leadership',
        roundType: 'behavioral',
        durationMin: 45,
        count: '1 round',
        format:
          'Evaluates org-wide strategy, resolving VP/Principal-level ambiguity, and multiplying multiple teams.',
        gradingSignals: [
          'Evidence of setting multi-quarter technical vision adopted across teams',
        ],
        redFlags: [
          'Single-team scope or reactive decision making (down-levels to L5)',
        ],
      },
    ],
    levelModules: [
      {
        moduleId: 'system-design/core-concepts/consistent-hashing',
        tier: 'must-know',
        whyAsked: 'Staff discussions extend into bounded-load consistent hashing and hot-shard splitting.',
      },
      {
        moduleId: 'system-design/problem-breakdowns/distributed-cache',
        tier: 'must-know',
        whyAsked: 'Probes multi-region invalidation, lease protocols, and tail-latency SLAs.',
      },
      {
        moduleId: 'system-design/problem-breakdowns/metrics-monitoring',
        tier: 'high-frequency',
        whyAsked: 'Google Borgmon/Monarch-style time-series ingestion, downsampling, and alerting.',
      },
      {
        moduleId: 'system-design/problem-breakdowns/google-docs',
        tier: 'high-frequency',
        whyAsked: 'Staff-level concurrency, conflict resolution, and operational durability.',
      },
      {
        moduleId: 'system-design/problem-breakdowns/top-k',
        tier: 'high-frequency',
        whyAsked: 'Count-Min Sketch, heavy-hitter streaming approximations, and multi-tier aggregation.',
      },
    ],
  },
  {
    slug: 'google/manager',
    level: 'Engineering Manager (L6+)',
    defaultLevelBar: 'staff',
    summary:
      'Google EM loops replace traditional algorithmic coding with a Code Review / Technical Judgment round alongside 2 System Design/RRK rounds and People Management + G&L.',
    roundFocus: [
      '2x System Design & RRK',
      'Code Review / Technical Judgment (Replaces DSA Coding)',
      'People Management & Org Leadership',
      'Googleyness & Leadership',
    ],
    priorityTracks: ['system-design', 'behavioral'],
    loopStages: [
      {
        name: 'System Design & Architecture (2 Rounds)',
        roundType: 'system-design',
        durationMin: 45,
        count: '2 rounds',
        format:
          'Evaluates large-scale architectural judgment, reliability engineering, and domain RRK depth.',
        gradingSignals: [
          'Guides architecture cleanly from user requirements to bottleneck mitigation',
          'Evaluates operational readiness, SLOs, and team ownership boundaries',
        ],
        redFlags: [
          'Dated technical intuition or inability to challenge flawed scaling assumptions',
        ],
      },
      {
        name: 'Code Review / Technical Judgment',
        roundType: 'code-review',
        durationMin: 45,
        count: '1 round',
        format:
          'Reviews existing code/PR snippets to catch subtle bugs, concurrency hazards, maintainability issues, and API flaws instead of live LeetCode.',
        gradingSignals: [
          'Spots correctness bugs, error-handling gaps, and testability flaws quickly',
          'Frames review feedback constructively like a seasoned tech lead/EM',
        ],
        redFlags: [
          'Nitpicks formatting while missing race conditions or data-loss bugs',
        ],
      },
      {
        name: 'People Management & Leadership',
        roundType: 'behavioral',
        durationMin: 45,
        count: '1–2 rounds (incl. G&L)',
        format:
          'Assesses hiring, coaching senior ICs, resolving underperformance, and cross-org roadmap alignment.',
        gradingSignals: [
          'Balances psychological safety with high performance accountability',
        ],
        redFlags: [
          'Avoids hard performance feedback or micromanages technical execution',
        ],
      },
    ],
    levelModules: [
      {
        moduleId: 'system-design/in-a-hurry/delivery',
        tier: 'must-know',
        whyAsked: 'Structures Google EM system-design interviews cleanly under 45-min constraints.',
      },
      {
        moduleId: 'system-design/problem-breakdowns/youtube',
        tier: 'high-frequency',
        whyAsked: 'Tests end-to-end architecture trade-offs and multi-team system boundaries.',
      },
      {
        moduleId: 'system-design/problem-breakdowns/ticketmaster',
        tier: 'high-frequency',
        whyAsked: 'Exercises concurrency, contention, and operational failure-mode reasoning.',
      },
      {
        moduleId: 'behavioral/course/special-interview-types',
        tier: 'must-know',
        whyAsked: 'Covers Google EM people-management and hypothetical leadership prompts.',
      },
    ],
  },
];

export const GOOGLE_GUIDES: GuidePlaybook[] = GOOGLE_DELTAS.map((delta) =>
  buildCompanyGuide(GOOGLE_BASE, delta)
);
