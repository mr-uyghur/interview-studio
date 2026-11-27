import type { GuidePlaybook } from '../types';
import { buildCompanyGuide, type CompanyBase, type LevelDelta } from './helpers';

const AMAZON_BASE: CompanyBase = {
  company: 'Amazon',
  asOf: '2026-11',
  calibrationStatus: 'verified',
  sources: [
    'https://www.hellointerview.com/guides/amazon',
    'https://www.amazon.jobs/en/principles',
  ],
  behavioralRubric: {
    framework: 'STAR mapped to Amazon’s 16 Leadership Principles (embedded in EVERY round + Bar Raiser)',
    keySignals: [
      'Customer Obsession & Ownership: starts from user pain and owns outcomes past team borders',
      'Dive Deep: backs every claim with concrete metrics, telemetry, and root-cause detail',
      'Have Backbone; Disagree and Commit: challenges peers/leaders with data, then aligns fully',
      'Bias for Action & Deliver Results: ships under constraints with calculated risk management',
      'Earn Trust & Hire and Develop the Best: admits mistakes candidly and multiplies others',
    ],
  },
  trackVariants: [
    {
      name: 'Bar Raiser Veto & Independent Debrief',
      description:
        'Every Amazon loop includes a trained Bar Raiser from an outside org who checks whether the candidate raises the 50th-percentile bar; interviewers write feedback independently before debrief.',
    },
  ],
  sharedModules: [
    {
      moduleId: 'behavioral/course/adapting-to-big-tech-behaviorals',
      tier: 'must-know',
      whyAsked: 'Every single Amazon round allocates 15–25 min to Leadership Principles probing.',
    },
    {
      moduleId: 'behavioral/workspace/story-builder',
      tier: 'must-know',
      whyAsked: 'Helps map 6–8 quantified STAR stories cleanly across Amazon’s 16 LPs without repetition.',
    },
    {
      moduleId: 'low-level-design/in-a-hurry/oop-concepts',
      tier: 'must-know',
      whyAsked: 'Amazon routinely tests clean SOLID class modeling and extensible interfaces.',
    },
    {
      moduleId: 'low-level-design/problem-breakdowns/amazon-locker',
      tier: 'high-frequency',
      whyAsked: 'Signature Amazon OOD/LLD prompt testing package-size matching and state transitions.',
    },
    {
      moduleId: 'code/two-pointers/overview',
      tier: 'must-know',
      whyAsked: 'High-yield algorithmic pattern for Amazon OA and onsite coding rounds.',
    },
  ],
};

const AMAZON_DELTAS: LevelDelta[] = [
  {
    slug: 'amazon/l4',
    level: 'L4 (SDE I)',
    defaultLevelBar: 'mid',
    summary:
      'Amazon L4 pairs an Online Assessment with a 4-round loop emphasizing DSA coding, Object-Oriented / Low-Level Design, and Leadership Principles in every round.',
    roundFocus: [
      'Coding & Problem Solving (2 Rounds)',
      'Low-Level / Object-Oriented Design (1 Round)',
      '16 Leadership Principles & Bar Raiser (Every Round)',
    ],
    priorityTracks: ['code', 'low-level-design', 'behavioral'],
    loopStages: [
      {
        name: 'Coding + LP Behavioral (2 Rounds)',
        roundType: 'coding',
        durationMin: 60,
        count: '2 onsite rounds (+ OA / phone screen)',
        format:
          '20–25 min of LP STAR questions followed by 35 min of clean algorithmic coding in LiveCode.',
        gradingSignals: [
          'Writes maintainable, modular code with clear variable names and edge-case checks',
          'Answers LP follow-ups ("what did YOU do?") with honest reflection',
        ],
        redFlags: [
          'Treats LP segment as small talk and lacks concrete STAR outcomes',
          'Brute-force coding without optimizing time/space complexity',
        ],
      },
      {
        name: 'Low-Level / Object-Oriented Design',
        roundType: 'low-level-design',
        durationMin: 60,
        count: '1 round',
        format:
          'LP warm-up followed by OOD class modeling (e.g., Parking Lot, Locker, Elevator) focusing on SOLID extensibility.',
        gradingSignals: [
          'Models clean entities, interfaces, and extensible patterns without over-engineering',
        ],
        redFlags: [
          'Dumps everything into one god-class or jumps into DB tables instead of OOP interfaces',
        ],
      },
      {
        name: 'Bar Raiser (LP Deep Dive + Technical Check)',
        roundType: 'behavioral',
        durationMin: 60,
        count: '1 round',
        format:
          'Independent outside-org Bar Raiser probes 2–3 LPs deeply (Ownership, Learn & Be Curious, Bias for Action) plus coding/design.',
        gradingSignals: [
          'Consistent, metric-backed STAR stories across follow-up "why" drills',
        ],
        redFlags: [
          'Contradictions across rounds or inability to name what you would do differently',
        ],
      },
    ],
    levelModules: [
      {
        moduleId: 'low-level-design/problem-breakdowns/parking-lot',
        tier: 'must-know',
        whyAsked: 'Canonical Amazon L4 OOD question testing class composition and pricing strategies.',
      },
      {
        moduleId: 'code/two-pointers/3-sum',
        tier: 'high-frequency',
        whyAsked: 'Frequent Amazon OA/onsite problem checking clean sorting + pointer bounds.',
      },
      {
        moduleId: 'code/breadth-first-search/rotting-oranges',
        tier: 'high-frequency',
        whyAsked: 'Classic Amazon grid multi-source BFS problem.',
      },
      {
        moduleId: 'code/heap/k-closest-points-to-origin',
        tier: 'high-frequency',
        whyAsked: 'High-frequency Amazon coding question testing min/max heap selection.',
      },
    ],
  },
  {
    slug: 'amazon/l5',
    level: 'L5 (SDE II)',
    defaultLevelBar: 'mid',
    summary:
      'Amazon L5 balances Coding, Low-Level Design (LLD/OOD), High-Level System Design, and Bar-Raiser Leadership Principles probing autonomous ownership.',
    roundFocus: [
      'System Design (HLD) + LP',
      'Low-Level Design (LLD / OOD) + LP',
      'Coding & Logical/Maintainable Code (2 Rounds)',
      'Bar Raiser (16 Leadership Principles)',
    ],
    priorityTracks: ['system-design', 'low-level-design', 'code', 'behavioral'],
    loopStages: [
      {
        name: 'System Design (HLD) + LP',
        roundType: 'system-design',
        durationMin: 60,
        count: '1 round',
        format:
          '20 min LP probing + 40 min distributed architecture design (e.g., E-commerce inventory, Notification, Ticketmaster).',
        gradingSignals: [
          'Designs scalable APIs, DynamoDB/Postgres partitioning, and async SQS/SNS decoupling',
          'Addresses failure modes, idempotency, and contention cleanly',
        ],
        redFlags: [
          'Vague architecture without persistence, scaling math, or retry/DLQ handling',
        ],
      },
      {
        name: 'Low-Level Design (LLD / OOD) + LP',
        roundType: 'low-level-design',
        durationMin: 60,
        count: '1 round',
        format:
          'Extensible object-oriented design with Design Patterns (Strategy, Factory, State) and thread-safety follow-ups.',
        gradingSignals: [
          'Separates responsibilities cleanly and handles requirement extensions smoothly',
        ],
        redFlags: [
          'Tightly coupled concrete classes or ignoring concurrent state mutations',
        ],
      },
      {
        name: 'Coding (Maintainable & Logical) + LP',
        roundType: 'coding',
        durationMin: 60,
        count: '2 rounds (incl. Bar Raiser)',
        format:
          'LP deep dive + DSA or data-structure coding judged heavily on readability, modularity, and test coverage.',
        gradingSignals: [
          'Production-quality code organization alongside optimal Big-O',
        ],
        redFlags: [
          'Cryptic one-letter variables or failing to test edge cases',
        ],
      },
    ],
    levelModules: [
      {
        moduleId: 'system-design/core-concepts/consistent-hashing',
        tier: 'must-know',
        whyAsked: 'Dynamo-inspired partitioning & virtual node concepts probed at Amazon L5.',
      },
      {
        moduleId: 'system-design/problem-breakdowns/ticketmaster',
        tier: 'must-know',
        whyAsked: 'Wave 1 authored module covering reservation locks, contention, and scale.',
      },
      {
        moduleId: 'system-design/deep-dives/dynamodb',
        tier: 'must-know',
        whyAsked: 'Partition-key / sort-key modeling and GSIs are staple Amazon L5 SD expectations.',
      },
      {
        moduleId: 'system-design/in-the-wild/shopify-inventory-reservations',
        tier: 'high-frequency',
        whyAsked: 'Directly parallels Amazon checkout/cart reservation concurrency.',
      },
      {
        moduleId: 'low-level-design/problem-breakdowns/rate-limiter',
        tier: 'high-frequency',
        whyAsked: 'Tests Strategy pattern + thread-safe token bucket/sliding window LLD.',
      },
      {
        moduleId: 'code/two-pointers/trapping-rain-water',
        tier: 'high-frequency',
        whyAsked: 'High-frequency Amazon SDE II coding screen.',
      },
    ],
  },
  {
    slug: 'amazon/l6',
    level: 'L6 (Senior SDE / SDE III)',
    defaultLevelBar: 'senior',
    summary:
      'Amazon L6 is the Principal-track Senior bar: emphasizes deep distributed System Design, a technical Project Deep Dive or LLD, pre-onsite written narrative, and Bar Raiser LPs.',
    roundFocus: [
      'Distributed System Design (High-Scale Tradeoffs)',
      'Project Deep Dive / LLD Architecture',
      'Bar Raiser & 16 LPs (Cross-Team Scope)',
      'Pre-Onsite Written Narrative + Coding',
    ],
    priorityTracks: ['system-design', 'low-level-design', 'behavioral', 'code'],
    loopStages: [
      {
        name: 'Pre-Onsite Written Narrative',
        roundType: 'behavioral',
        durationMin: 45,
        count: '1 pre-loop exercise',
        format:
          'Amazon written-culture exercise where L6+ candidates draft structured LP narratives or architectural trade-off memos ahead of the loop.',
        gradingSignals: [
          'Crisp, metric-anchored prose without fluff; clear ownership and lessons learned',
        ],
        redFlags: [
          'Weasel words ("significantly improved") without baseline/target metrics',
        ],
      },
      {
        name: 'System Design (L6 Senior Scale)',
        roundType: 'system-design',
        durationMin: 60,
        count: '1–2 rounds',
        format:
          'Deep distributed systems architecture probing multi-region availability, cell-based isolation, cost-vs-latency tradeoffs, and operational alarms.',
        gradingSignals: [
          'Proactively addresses blast-radius isolation, backpressure, and reconciliation',
          'Defends financial and operational cost of chosen architectures',
        ],
        redFlags: [
          'L5-level single-region designs without cell architecture or operational mechanisms',
        ],
      },
      {
        name: 'Project Deep Dive / LLD',
        roundType: 'project-deep-dive',
        durationMin: 60,
        count: '1 round',
        format:
          'Exhaustive grilling on an end-to-end production system you architected—or deep LLD with concurrency guarantees.',
        gradingSignals: [
          'Can peel back every layer down to database locks, network timeouts, and incident postmortems',
        ],
        redFlags: [
          'Surface-level familiarity with systems supposedly owned at Senior level',
        ],
      },
      {
        name: 'Bar Raiser & Coding + LPs',
        roundType: 'coding',
        durationMin: 60,
        count: '2 rounds',
        format:
          'Each round spends ~25 min probing L6-scope LPs (Dive Deep, Disagree & Commit, Insist on Highest Standards) plus clean coding.',
        gradingSignals: [
          'Demonstrates multi-team influence, mentoring L4/L5s, and raising operational bar',
        ],
        redFlags: [
          'Stories scoped only to single-feature execution (triggers L5 down-level)',
        ],
      },
    ],
    levelModules: [
      {
        moduleId: 'system-design/core-concepts/sharding',
        tier: 'must-know',
        whyAsked: 'Cell-based partitioning and hot-tenant isolation are core L6 Dive Deep tests.',
      },
      {
        moduleId: 'system-design/problem-breakdowns/payment-system',
        tier: 'must-know',
        whyAsked: 'Idempotency, double-entry ledgers, and distributed saga reconciliation at L6.',
      },
      {
        moduleId: 'system-design/problem-breakdowns/distributed-cache',
        tier: 'high-frequency',
        whyAsked: 'Tests hot-key mitigation, consistency SLAs, and operational failover.',
      },
      {
        moduleId: 'system-design/problem-breakdowns/flash-sale',
        tier: 'high-frequency',
        whyAsked: 'Directly models Prime Day / high-contention checkout queues and load shedding.',
      },
      {
        moduleId: 'low-level-design/concurrency/scarcity',
        tier: 'high-frequency',
        whyAsked: 'Bridges LLD concurrency patterns to distributed inventory scarcity.',
      },
    ],
  },
  {
    slug: 'amazon/manager',
    level: 'SDM (Software Development Manager)',
    defaultLevelBar: 'staff',
    summary:
      'Amazon SDM loops typically drop algorithmic LeetCode coding in favor of a pre-onsite written exercise, System Design / Architecture judgment, Operational Excellence, and intense Bar Raiser LP probing.',
    roundFocus: [
      '16 Leadership Principles & Bar Raiser (People + Org Scope)',
      'System Design & Operational Mechanisms',
      'Pre-Onsite Written Narrative',
      'Hiring, Coaching & Delivery Execution',
    ],
    priorityTracks: ['system-design', 'behavioral'],
    loopStages: [
      {
        name: 'Pre-Onsite Written Assessment',
        roundType: 'behavioral',
        durationMin: 45,
        count: '1 pre-loop exercise',
        format:
          'Written narrative evaluating decision-making, tradeoffs, and people/delivery leadership.',
        gradingSignals: [
          'Data-driven, customer-obsessed executive clarity',
        ],
        redFlags: [
          'Generic management platitudes lacking concrete mechanisms',
        ],
      },
      {
        name: 'System Design & Architecture Review',
        roundType: 'system-design',
        durationMin: 60,
        count: '1–2 rounds',
        format:
          'Evaluates architectural judgment, operational readiness (Sev-1/Sev-2 mechanisms, COE culture), and multi-team interfaces; DSA coding is usually omitted.',
        gradingSignals: [
          'Identifies systemic failure modes, SLA bottlenecks, and team boundary contracts',
        ],
        redFlags: [
          'Hand-waves operational durability or cannot critique team technical tradeoffs',
        ],
      },
      {
        name: 'People Management & Bar Raiser Loop',
        roundType: 'behavioral',
        durationMin: 60,
        count: '3 rounds (HM, Peers, Bar Raiser)',
        format:
          'Deep STAR interrogation across Hire & Develop the Best, Deliver Results, Ownership, and Dive Deep.',
        gradingSignals: [
          'Concrete mechanisms for coaching, underperformance, bar raising in hiring, and roadmap trade-offs',
        ],
        redFlags: [
          'Takes credit for team wins without explaining leadership mechanisms created',
        ],
      },
    ],
    levelModules: [
      {
        moduleId: 'system-design/in-a-hurry/key-technologies',
        tier: 'must-know',
        whyAsked: 'Sharpens storage, queue, and cache tradeoff vocabulary for SDM architecture rounds.',
      },
      {
        moduleId: 'system-design/problem-breakdowns/notification-system',
        tier: 'high-frequency',
        whyAsked: 'Exercises reliability, DLQs, prioritization, and operational alerting mechanisms.',
      },
      {
        moduleId: 'system-design/problem-breakdowns/job-scheduler',
        tier: 'high-frequency',
        whyAsked: 'Classic SDM/L6 operational reliability and SLA scheduling design.',
      },
      {
        moduleId: 'behavioral/course/special-interview-types',
        tier: 'must-know',
        whyAsked: 'Prepares for Bar Raiser and people-management operational deep dives.',
      },
    ],
  },
];

export const AMAZON_GUIDES: GuidePlaybook[] = AMAZON_DELTAS.map((delta) =>
  buildCompanyGuide(AMAZON_BASE, delta)
);
