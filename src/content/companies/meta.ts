import type { GuidePlaybook, LoopStage } from '../types';
import { buildCompanyGuide, type CompanyBase, type LevelDelta } from './helpers';

const META_BASE: CompanyBase = {
  company: 'Meta',
  asOf: '2026-11',
  calibrationStatus: 'verified',
  sources: [
    'https://www.hellointerview.com/guides/meta',
    'https://www.metacareers.com/swe-prep-onsite/',
  ],
  behavioralRubric: {
    framework: 'CARL / STAR mapped to Meta 6 Core Values ("Jedi" Behavioral)',
    keySignals: [
      'Move Fast: ships high-impact changes with pragmatic urgency rather than process bloat',
      'Focus on Long-Term Impact: weighs technical debt, reliability, and multi-quarter payoffs',
      'Build Awesome Things: demonstrates product craft and user empathy alongside engineering rigor',
      'Live in the Future: adopts modern tooling (including AI-assisted workflows) effectively',
      'Be Direct and Respect Your Colleagues: gives candid, constructive feedback without ego',
      'Meta, Metamates, and Me: optimizes for org/team outcomes over personal heroics',
    ],
  },
  trackVariants: [
    {
      name: 'SWE Product (Product Architecture)',
      description:
        'User-facing API contracts, relational/document data models, client-server flows, pagination, real-time updates, and product-level scaling on Excalidraw.',
    },
    {
      name: 'SWE Infrastructure (Systems Design)',
      description:
        'Distributed storage, partitioning, replication, consensus, throughput/latency budgets, backpressure, and failure-mode isolation at hyperscale.',
    },
  ],
  sharedModules: [
    {
      moduleId: 'system-design/in-a-hurry/introduction',
      tier: 'must-know',
      whyAsked: 'Anchors Meta’s 45-minute pacing across Product Architecture and Infra SD loops.',
    },
    {
      moduleId: 'system-design/in-a-hurry/delivery',
      tier: 'must-know',
      whyAsked: 'Meta graders expect candidate-driven time-boxing from requirements through deep dives.',
    },
    {
      moduleId: 'system-design/core-concepts/caching',
      tier: 'must-know',
      whyAsked: 'Feed, social graph, and live interaction loops probe read-heavy cache invalidation.',
    },
    {
      moduleId: 'system-design/core-concepts/sharding',
      tier: 'must-know',
      whyAsked: 'User/entity partitioning and hot-key mitigation appear across nearly every Meta SD prompt.',
    },
    {
      moduleId: 'code/two-pointers/overview',
      tier: 'must-know',
      whyAsked: 'High-yield O(N) array/string invariant for Meta’s 2-problems-in-45-min coding cadence.',
    },
    {
      moduleId: 'code/two-pointers/3-sum',
      tier: 'high-frequency',
      whyAsked: 'Classic Meta screen/onsite problem testing sorted invariants and duplicate skipping.',
    },
    {
      moduleId: 'code/two-pointers/trapping-rain-water',
      tier: 'high-frequency',
      whyAsked: 'Frequent Meta follow-up requiring O(1)-space invariant proof under time pressure.',
    },
    {
      moduleId: 'behavioral/course/adapting-to-big-tech-behaviorals',
      tier: 'must-know',
      whyAsked: 'Translates STAR/CARL stories directly to Meta’s 6 Core Values and Jedi rubric.',
    },
  ],
};

const CODING_45_MIN_STAGE: LoopStage = {
  name: 'Traditional Coding (2 Problems / 45m)',
  roundType: 'coding',
  durationMin: 45,
  count: '1–2 rounds (+ 45m phone screen)',
  format:
    'Two DSA problems in 45 minutes (~18–20 min each) in a plain code editor without running tests; expects dry-run tracing.',
  gradingSignals: [
    'Reaches optimal time/space complexity on both problems within 45 minutes',
    'Clean, bug-free code with manual test-case walkthroughs',
    'Proactive handling of edge cases (empty inputs, duplicates, bounds)',
  ],
  redFlags: [
    'Only finishes 1 of 2 problems or stalls on brute force',
    'Needs repeated hints to spot off-by-one or null/boundary bugs',
    'Writes uncompilable pseudocode or skips complexity analysis',
  ],
};

const AI_CODING_STAGE: LoopStage = {
  name: 'AI-Enabled Coding (Multi-File CoderPad)',
  roundType: 'ai-coding',
  durationMin: 45,
  count: '1 round (select loops)',
  format:
    'Multi-panel CoderPad workspace with a multi-file repository and an AI chat assistant that cannot edit files directly; candidate reads, prompts, adapts, and tests.',
  gradingSignals: [
    'Rapidly orients in an unfamiliar multi-file codebase before prompting',
    'Delegates focused subtasks to AI while retaining architectural control',
    'Critically verifies AI output against edge cases and runs tests iteratively',
  ],
  redFlags: [
    'Blindly copy-pastes AI code without reading or testing',
    'Spends excessive time writing boilerplate manually or fighting prompts',
    'Misses subtle bugs or complexity regressions introduced by the assistant',
  ],
};

const META_DELTAS: LevelDelta[] = [
  {
    slug: 'meta/e3',
    level: 'E3 (Entry / New Grad)',
    defaultLevelBar: 'mid',
    summary:
      'Meta E3 evaluates CS fundamentals, fast 2-problem coding execution, and growth-oriented Core Values collaboration—with no standalone System Design round.',
    roundFocus: [
      '45m 2-Problem Coding Cadence',
      'AI-Enabled Coding (Select Loops)',
      'Core Values Behavioral (Jedi)',
    ],
    priorityTracks: ['code', 'ai-coding', 'behavioral'],
    trackVariants: undefined,
    loopStages: [
      {
        ...CODING_45_MIN_STAGE,
        count: '2 rounds (+ 45m technical screen)',
        gradingSignals: [
          'Solves both Medium-tier problems cleanly with optimal Big-O',
          'Communicates approach clearly before typing and dry-runs inputs',
        ],
      },
      {
        ...AI_CODING_STAGE,
        count: '0–1 round (replaces 1 traditional coding round when assigned)',
      },
      {
        name: 'Core Values Behavioral (Jedi)',
        roundType: 'behavioral',
        durationMin: 45,
        count: '1 round',
        format:
          'Structured behavioral conversation probing teamwork, mentorship receptivity, ambiguity, and conflict resolution across internships or projects.',
        gradingSignals: [
          'Takes clear personal ownership of mistakes and feedback',
          'Demonstrates bias for action and collaborative problem solving',
        ],
        redFlags: [
          'Blames teammates or mentors for project failures',
          'Vague "we did X" answers lacking personal technical contribution',
        ],
      },
    ],
    levelModules: [
      {
        moduleId: 'code/two-pointers/two-sum',
        tier: 'must-know',
        whyAsked: 'Core warm-up problem archetype for Meta’s 18-minute-per-problem cadence.',
      },
      {
        moduleId: 'code/two-pointers/move-zeroes',
        tier: 'high-frequency',
        whyAsked: 'Classic Meta E3 in-place array partitioning question testing clean pointer invariants.',
      },
      {
        moduleId: 'code/sliding-window/longest-substring-without-repeating-characters',
        tier: 'high-frequency',
        whyAsked: 'Frequently paired as problem #1 or #2 in Meta coding screens.',
      },
      {
        moduleId: 'code/depth-first-search/diameter-of-a-binary-tree',
        tier: 'high-frequency',
        whyAsked: 'Staple Meta tree DFS problem requiring bottom-up return value + global max.',
      },
      {
        moduleId: 'ai-coding/overview/interview-formats',
        tier: 'role-specific',
        whyAsked: 'Prepares for Meta’s multi-panel CoderPad AI-enabled coding variant.',
      },
      {
        moduleId: 'behavioral/course/preparing-for-the-big-three-questions',
        tier: 'must-know',
        whyAsked: 'Covers conflict, failure, and ownership prompts central to E3 Jedi screens.',
      },
    ],
  },
  {
    slug: 'meta/e4',
    level: 'E4 (Mid-Level)',
    defaultLevelBar: 'mid',
    summary:
      'Meta E4 tests independent execution across 2-problem coding, AI-enabled multi-file engineering, one Product Architecture or Infra System Design round, and Core Values.',
    roundFocus: [
      '45m 2-Problem Coding',
      'AI-Enabled Coding',
      'Product Architecture / Infra System Design',
      'Core Values Behavioral (Jedi)',
    ],
    priorityTracks: ['code', 'system-design', 'ai-coding', 'behavioral'],
    loopStages: [
      CODING_45_MIN_STAGE,
      AI_CODING_STAGE,
      {
        name: 'Product Architecture or System Design',
        roundType: 'system-design',
        durationMin: 45,
        count: '1 round',
        format:
          'Track-dependent 45-minute Excalidraw design session: Product Architecture (APIs, schema, product flows) or Infra SD (distributed storage, scaling).',
        gradingSignals: [
          'Establishes clear functional/non-functional requirements and working end-to-end design',
          'Models core entities, APIs, and caching/sharding tradeoffs accurately',
          'Identifies primary bottlenecks and scales the design cleanly',
        ],
        redFlags: [
          'Needs heavy prompting to move from requirements to high-level architecture',
          'Misses obvious read/write fan-out or data model mismatches',
        ],
      },
      {
        name: 'Core Values Behavioral (Jedi)',
        roundType: 'behavioral',
        durationMin: 45,
        count: '1 round',
        format:
          'Evaluates independent project delivery, cross-team communication, and handling constructive disagreement.',
        gradingSignals: [
          'Owns end-to-end feature execution with minimal supervision',
          'Resolves technical disagreements using data and user impact',
        ],
        redFlags: [
          'Requires constant manager hand-holding on ambiguous tasks',
          'Defensive when discussing code review or design feedback',
        ],
      },
    ],
    levelModules: [
      {
        moduleId: 'system-design/problem-breakdowns/ticketmaster',
        tier: 'must-know',
        whyAsked: 'Models seat locking, contention, and high-traffic read/write separation at Meta scale.',
        levelBarNote: 'E4 expects clean booking lock correctness + read-heavy event caching.',
      },
      {
        moduleId: 'system-design/problem-breakdowns/fb-news-feed',
        tier: 'must-know',
        whyAsked: 'Canonical Meta Product Architecture / SD prompt covering fan-out-on-write vs read.',
      },
      {
        moduleId: 'system-design/problem-breakdowns/fb-live-comments',
        tier: 'high-frequency',
        whyAsked: 'Tests SSE/real-time delivery and hot-post fan-out under burst load.',
      },
      {
        moduleId: 'system-design/core-concepts/api-design',
        tier: 'must-know',
        whyAsked: 'Essential for SWE Product Architecture API/pagination evaluation.',
      },
      {
        moduleId: 'ai-coding/fundamentals/codebase-orientation',
        tier: 'role-specific',
        whyAsked: 'Directly maps to the first 5 minutes of Meta’s multi-file AI coding round.',
      },
    ],
  },
  {
    slug: 'meta/e5',
    level: 'E5 (Senior)',
    defaultLevelBar: 'senior',
    summary:
      'Meta E5 is the canonical senior bar: System Design / Product Architecture and Jedi behavioral leadership act as the primary down-level gate alongside fast coding.',
    roundFocus: [
      'System Design / Product Architecture (Down-Level Gate)',
      '45m 2-Problem Coding',
      'AI-Enabled Coding',
      'Senior Leadership Behavioral (Jedi)',
    ],
    priorityTracks: ['system-design', 'code', 'ai-coding', 'behavioral'],
    loopStages: [
      {
        name: 'System Design or Product Architecture',
        roundType: 'system-design',
        durationMin: 45,
        count: '1 round (primary level gate)',
        format:
          'Candidate-driven 45-minute Excalidraw architecture round (Product or Infra track); interviewer probes deep dives on contention, hot keys, and failure modes.',
        gradingSignals: [
          'Drives scope, math, and end-to-end architecture within ~20 minutes leaving 20+ min for deep dives',
          'Proactively spots hot keys, fan-out amplification, consistency races, and tail latency',
          'Justifies concrete storage/cache/queue choices with quantitative tradeoffs',
        ],
        redFlags: [
          'Generic textbook boxes without data schemas, sizing, or failure-mode recovery',
          'Down-levels to E4 when interviewer has to pull every bottleneck out of the candidate',
        ],
      },
      CODING_45_MIN_STAGE,
      AI_CODING_STAGE,
      {
        name: 'Senior Behavioral (Jedi)',
        roundType: 'behavioral',
        durationMin: 45,
        count: '1 round (primary level gate)',
        format:
          'Deep probing on multi-quarter ambiguity, cross-functional influence, mentoring, and resolving high-stakes engineering conflicts.',
        gradingSignals: [
          'Demonstrates independent scoping across ambiguous multi-team problems',
          'Influences product/partner decisions and elevates junior engineers',
        ],
        redFlags: [
          'Task-taker stories scoped only to single-engineer tickets (triggers E4 down-level)',
          'Avoids ownership when describing missed deadlines or incidents',
        ],
      },
    ],
    levelModules: [
      {
        moduleId: 'system-design/core-concepts/consistent-hashing',
        tier: 'must-know',
        whyAsked: 'Core stateful partitioning & hot-key salting primitive probed in Meta Infra/Product deep dives.',
      },
      {
        moduleId: 'system-design/problem-breakdowns/ticketmaster',
        tier: 'must-know',
        whyAsked: 'Deep-dive benchmark for Bad -> Good -> Great contention handling and SSE waiting queues.',
        levelBarNote: 'E5 must proactively design distributed locks/leases, virtual queue SSE, and ES sync.',
      },
      {
        moduleId: 'system-design/problem-breakdowns/fb-news-feed',
        tier: 'must-know',
        whyAsked: 'Flagship Meta E5 Product/Infra problem testing hybrid fan-out and feed ranking hydration.',
      },
      {
        moduleId: 'system-design/problem-breakdowns/fb-post-search',
        tier: 'high-frequency',
        whyAsked: 'Tests inverted index sharding, fresh indexing latency, and privacy filtering.',
      },
      {
        moduleId: 'system-design/in-the-wild/meta-zgateway-zippydb',
        tier: 'role-specific',
        whyAsked: 'Real Meta production architecture for tiered gateway routing and distributed KV storage.',
      },
      {
        moduleId: 'ai-coding/fundamentals/verification-and-testing',
        tier: 'high-frequency',
        whyAsked: 'High-signal differentiator in Meta’s AI-enabled coding round.',
      },
    ],
  },
  {
    slug: 'meta/e6',
    level: 'E6 (Staff)',
    defaultLevelBar: 'staff',
    summary:
      'Meta E6 shifts heavily toward multi-team technical direction: 2 System Design / Product Architecture rounds, Staff leadership behavioral, optional project retrospective, and crisp coding.',
    roundFocus: [
      '2x System Design / Product Architecture (Staff Depth)',
      'Project Retrospective / Technical Leadership',
      '45m Coding + AI-Enabled Coding',
      'Staff Behavioral (Jedi)',
    ],
    priorityTracks: ['system-design', 'behavioral', 'code', 'ai-coding'],
    loopStages: [
      {
        name: 'System Design / Product Architecture (2 Rounds)',
        roundType: 'system-design',
        durationMin: 45,
        count: '2 rounds',
        format:
          'Two separate 45-minute architecture rounds evaluating end-to-end distributed systems depth, cross-org trade-offs, operational observability, and cost/reliability math.',
        gradingSignals: [
          'Frames ambiguous product/infra goals into crisp invariants and phased rollouts',
          'Handles multi-region replication, backpressure, SLA math, and migration safety unprompted',
          'Compares build-vs-buy and organizational maintenance tradeoffs clearly',
        ],
        redFlags: [
          'Treats Staff SD as E5 component checklists without operational or migration depth',
          'Hand-waves multi-region consistency or blast-radius containment',
        ],
      },
      {
        name: 'Project Retrospective / Architecture Deep Dive',
        roundType: 'project-deep-dive',
        durationMin: 45,
        count: '0–1 round (track-dependent)',
        format:
          'Deep technical dissection of a multi-team initiative you architected, probing technical risk, consensus building, and post-launch lessons.',
        gradingSignals: [
          'Proves direct technical authorship of org-level architecture',
          'Articulates rejected alternatives and measurable production outcomes',
        ],
        redFlags: [
          'Superficial "I managed the project" answers without code/system internals',
        ],
      },
      {
        ...CODING_45_MIN_STAGE,
        count: '1–2 rounds (traditional +/or AI-enabled)',
      },
      {
        name: 'Staff Behavioral (Jedi)',
        roundType: 'behavioral',
        durationMin: 45,
        count: '1 round',
        format:
          'Evaluates org-wide alignment without formal authority, resolving director/cross-org conflicts, and setting engineering culture.',
        gradingSignals: [
          'Aligns competing orgs around long-term architectural strategy',
          'Turns ambiguous business pivots into durable technical roadmaps',
        ],
        redFlags: [
          'Impact confined to a single 5-person squad (E5 down-level signal)',
        ],
      },
    ],
    levelModules: [
      {
        moduleId: 'system-design/core-concepts/consistent-hashing',
        tier: 'must-know',
        whyAsked: 'Staff-level discussions drill into virtual-node skew, rebalancing blast radius, and key salting.',
      },
      {
        moduleId: 'system-design/problem-breakdowns/distributed-cache',
        tier: 'must-know',
        whyAsked: 'Meta E6 Infra staple testing lease-based thundering-herd protection and multi-region invalidation.',
      },
      {
        moduleId: 'system-design/problem-breakdowns/ad-click-aggregator',
        tier: 'high-frequency',
        whyAsked: 'Tests high-throughput stream windowing, late-arriving events, and exact-once reconciliation.',
      },
      {
        moduleId: 'system-design/in-the-wild/meta-zgateway-zippydb',
        tier: 'must-know',
        whyAsked: 'Internalizes Meta’s real-world gateway, Paxos/Raft shard placement, and tail-latency defenses.',
      },
      {
        moduleId: 'system-design/problem-breakdowns/ticketmaster',
        tier: 'high-frequency',
        whyAsked: 'Reference benchmark for Staff-level multi-region inventory and SSE load-shedding tradeoffs.',
      },
    ],
  },
  {
    slug: 'meta/m1',
    level: 'M1 (Engineering Manager)',
    defaultLevelBar: 'staff',
    summary:
      'Meta M1 evaluates people management, Project Retrospective execution, Jedi culture alignment, and E5-calibrated System Design / Product Architecture—plus a pragmatic coding check.',
    roundFocus: [
      'People Management & Coaching',
      'Project Retrospective',
      'System Design / Product Architecture (E5 Bar)',
      'AI-Enabled / Pragmatic Coding',
      'Core Values Behavioral (Jedi)',
    ],
    priorityTracks: ['system-design', 'behavioral', 'ai-coding'],
    loopStages: [
      {
        name: 'People Management',
        roundType: 'behavioral',
        durationMin: 45,
        count: '1 round',
        format:
          'Assesses hiring, coaching, performance management (underperformers/PIPs), career growth, and building inclusive team health.',
        gradingSignals: [
          'Specific examples of turning around or managing out underperformers fairly',
          'Delegates ownership while maintaining high engineering standards',
        ],
        redFlags: [
          'Hero-ic IC mindset ("I just wrote the code myself to hit the deadline")',
          'Avoids difficult performance conversations or lacks clear rubric criteria',
        ],
      },
      {
        name: 'Project Retrospective',
        roundType: 'project-deep-dive',
        durationMin: 45,
        count: '1 round',
        format:
          'End-to-end review of a major cross-functional program delivered by your team, probing technical risks, stakeholder alignment, and operational rigor.',
        gradingSignals: [
          'Balances architectural credibility with roadmap sequencing and risk mitigation',
          'Candidly dissects what went wrong and systemic process fixes',
        ],
        redFlags: [
          'Detached from technical trade-offs or unable to explain key system bottlenecks',
        ],
      },
      {
        name: 'System Design / Product Architecture',
        roundType: 'system-design',
        durationMin: 45,
        count: '1 round (+ pre-onsite design screen)',
        format:
          'Calibrated roughly to the E5 SWE bar to prove technical credibility to guide senior engineers.',
        gradingSignals: [
          'Drives clean HLD and spots core bottlenecks without needing IC-level syntax coaching',
        ],
        redFlags: [
          'Hand-waves databases, scaling math, or API contracts',
        ],
      },
      {
        name: 'Pragmatic / AI-Enabled Coding',
        roundType: 'ai-coding',
        durationMin: 45,
        count: '1 round',
        format:
          'Practical coding or AI-assisted multi-file exercise with calibrated allowance for management distance from daily commits.',
        gradingSignals: [
          'Decomposes logic cleanly, reads unfamiliar code fluently, and verifies edge cases',
        ],
        redFlags: [
          'Unable to write or debug basic working logic or blindly trusts AI output',
        ],
      },
      {
        name: 'Core Values Behavioral (Jedi)',
        roundType: 'behavioral',
        durationMin: 45,
        count: '1 round (+ behavioral screen)',
        format:
          'Tests alignment with Meta’s 6 Core Values, org-level conflict, and upward/cross-functional partnership.',
        gradingSignals: [
          'Models directness with empathy and long-term org prioritization',
        ],
        redFlags: [
          'Defensiveness or misaligned incentives ("team metrics over company impact")',
        ],
      },
    ],
    levelModules: [
      {
        moduleId: 'system-design/in-a-hurry/patterns',
        tier: 'must-know',
        whyAsked: 'Gives managers fast pattern fluency for E5-calibrated architecture reviews.',
      },
      {
        moduleId: 'system-design/problem-breakdowns/fb-news-feed',
        tier: 'high-frequency',
        whyAsked: 'Classic Meta M1 architecture screen covering product & infra tradeoffs.',
      },
      {
        moduleId: 'system-design/problem-breakdowns/notification-system',
        tier: 'high-frequency',
        whyAsked: 'Tests fan-out prioritization, retries, and operational SLA design.',
      },
      {
        moduleId: 'behavioral/course/special-interview-types',
        tier: 'must-know',
        whyAsked: 'Covers people-management and project-retrospective framing patterns.',
      },
      {
        moduleId: 'ai-coding/fundamentals/driving-the-ai',
        tier: 'role-specific',
        whyAsked: 'Supports Meta’s AI-enabled coding check for modern engineering managers.',
      },
    ],
  },
];

export const META_GUIDES: GuidePlaybook[] = META_DELTAS.map((delta) =>
  buildCompanyGuide(META_BASE, delta)
);
