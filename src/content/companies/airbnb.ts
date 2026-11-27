import type { GuidePlaybook } from '../types';
import { buildCompanyGuide, type CompanyBase, type LevelDelta } from './helpers';

const AIRBNB_BASE: CompanyBase = {
  company: 'Airbnb',
  asOf: '2026-11',
  calibrationStatus: 'verified',
  sources: [
    'https://www.hellointerview.com/guides/airbnb',
    'https://careers.airbnb.com/',
  ],
  behavioralRubric: {
    framework: 'Airbnb 4 Core Values Gatekeeper (Non-Negotiable Cross-Functional Bar)',
    keySignals: [
      'Champion the Mission: genuine passion for belonging, trust, and host/guest marketplace empathy',
      'Be a Host: collaborative warmth, hospitality, and psychological safety in pair/review settings',
      'Embrace the Adventure: curiosity and resilience through ambiguous product/org shifts',
      'Be a Cereal Entrepreneur: scrappy resourcefulness and creative problem solving under constraints',
    ],
  },
  trackVariants: [
    {
      name: 'Signature Code Review + Core Values Gate',
      description:
        'Airbnb replaces a second algorithmic round with an authentic Code Review interview and gates every offer on dedicated Core Values interviewers—strong tech cannot override a Core Values miss.',
    },
  ],
  sharedModules: [
    {
      moduleId: 'system-design/problem-breakdowns/ticketmaster',
      tier: 'must-know',
      whyAsked: 'Mirrors Airbnb double-booking prevention, seat/listing inventory locks, and search.',
    },
    {
      moduleId: 'system-design/in-a-hurry/introduction',
      tier: 'must-know',
      whyAsked: 'Structures both the pre-onsite Architecture Screen and full onsite System Design.',
    },
    {
      moduleId: 'system-design/deep-dives/proximity-search',
      tier: 'high-frequency',
      whyAsked: 'Geohash/quadtree map search and availability filtering are signature Airbnb domains.',
    },
    {
      moduleId: 'code/two-pointers/overview',
      tier: 'must-know',
      whyAsked: 'Supports clean, runnable CoderPad execution with iterative follow-up tests.',
    },
    {
      moduleId: 'behavioral/course/adapting-to-big-tech-behaviorals',
      tier: 'must-know',
      whyAsked: 'Calibrates stories for Airbnb’s strict Core Values gatekeeper rounds.',
    },
  ],
};

const AIRBNB_DELTAS: LevelDelta[] = [
  {
    slug: 'airbnb/g8',
    level: 'G8 (Mid-Level)',
    defaultLevelBar: 'mid',
    summary:
      'Airbnb G8 features Coding + System Design screens followed by an onsite pairing practical Coding, a signature Code Review round, System Design, and Core Values.',
    roundFocus: [
      'Practical Runnable Coding (Screen + Onsite)',
      'Code Review Round (Bugs, Style & Maintainability)',
      'System Design / Marketplace Architecture (Screen + Onsite)',
      'Core Values Gatekeeper (Behavioral)',
    ],
    priorityTracks: ['code', 'system-design', 'low-level-design', 'behavioral'],
    loopStages: [
      {
        name: 'Runnable Coding (CoderPad)',
        roundType: 'coding',
        durationMin: 60,
        count: '1 onsite round (+ 60m coding screen)',
        format:
          'Interactive CoderPad session where code must compile and pass test cases, often featuring stateful classes or iterative requirement follow-ups.',
        gradingSignals: [
          'Produces working, well-tested code cleanly with collaborative pair demeanor',
          'Handles stateful invariants and edge cases thoughtfully',
        ],
        redFlags: [
          'Code fails to run or breaks existing behavior on follow-up requirements',
        ],
      },
      {
        name: 'Code Review Round',
        roundType: 'code-review',
        durationMin: 45,
        count: '1 round',
        format:
          'Reviews a multi-file pull request / code sample to diagnose correctness bugs, concurrency issues, security flaws, and maintainability smells.',
        gradingSignals: [
          'Prioritizes high-impact logic/concurrency/edge-case bugs over trivial style nits',
          'Delivers feedback constructively with concrete refactored alternatives',
        ],
        redFlags: [
          'Only comments on naming/formatting while missing real runtime or data-integrity bugs',
        ],
      },
      {
        name: 'System Design',
        roundType: 'system-design',
        durationMin: 60,
        count: '1 onsite round (+ 60m SD screen)',
        format:
          'Marketplace or product-centric architecture probing schema modeling, geo/search indexing, and consistency.',
        gradingSignals: [
          'Designs clean APIs, relational/search storage, and realistic scaling bottlenecks',
        ],
        redFlags: [
          'Ignores transactional booking correctness or search/index freshness tradeoffs',
        ],
      },
      {
        name: 'Core Values Behavioral',
        roundType: 'behavioral',
        durationMin: 45,
        count: '1–2 rounds',
        format:
          'Dedicated values interviewers evaluate collaboration, mission resonance, and integrity.',
        gradingSignals: [
          'Authentic stories showing empathy, resourcefulness, and ego-free teamwork',
        ],
        redFlags: [
          'Transactional attitude toward product/users or dismissive demeanor',
        ],
      },
    ],
    levelModules: [
      {
        moduleId: 'code/two-pointers/3-sum',
        tier: 'high-frequency',
        whyAsked: 'Exercises clean executable CoderPad testing and edge-case discipline.',
      },
      {
        moduleId: 'code/intervals/merge-intervals',
        tier: 'high-frequency',
        whyAsked: 'Directly models calendar/booking availability range merging.',
      },
      {
        moduleId: 'low-level-design/problem-breakdowns/bookmyshow',
        tier: 'high-frequency',
        whyAsked: 'Clean booking/reservation class modeling + concurrency locks.',
      },
      {
        moduleId: 'system-design/core-concepts/data-modeling',
        tier: 'must-know',
        whyAsked: 'Airbnb marketplace interviews scrutinize booking/availability SQL modeling.',
      },
    ],
  },
  {
    slug: 'airbnb/g9',
    level: 'G9 (Senior)',
    defaultLevelBar: 'senior',
    summary:
      'Airbnb G9 adds the pivotal Technical Experience Deep Dive alongside Senior System Design, Code Review, Runnable Coding, and Core Values—acting as the G8/G9 leveling gate.',
    roundFocus: [
      'Technical Experience Deep Dive (G9 Level Gate)',
      'Senior System Design (Screen + Onsite)',
      'Code Review Round (Senior Mentorship Signal)',
      'Runnable Coding + Core Values',
    ],
    priorityTracks: ['system-design', 'code', 'low-level-design', 'behavioral'],
    loopStages: [
      {
        name: 'Technical Experience Deep Dive',
        roundType: 'project-deep-dive',
        durationMin: 60,
        count: '1 round (primary G9 level gate)',
        format:
          'Rigorous end-to-end retrospective of a complex production project you led, testing autonomous scope, cross-functional leadership, and technical depth.',
        gradingSignals: [
          'Proves end-to-end architectural ownership and measurable business impact',
          'Defends subtle system tradeoffs, operational metrics, and cross-org alignment',
        ],
        redFlags: [
          'Owned only a narrow slice of a team project (commonly triggers G8 down-level)',
        ],
      },
      {
        name: 'System Design (Senior Bar)',
        roundType: 'system-design',
        durationMin: 60,
        count: '1 onsite round (+ 60m SD screen)',
        format:
          'Deep distributed systems architecture focusing on consistency models, partitioning, failure recovery, and operational observability.',
        gradingSignals: [
          'Proactively handles dual-write consistency, geo-sharding, and payment/booking idempotency',
        ],
        redFlags: [
          'Misses race conditions, cache invalidation, or failure recovery paths',
        ],
      },
      {
        name: 'Code Review Round',
        roundType: 'code-review',
        durationMin: 45,
        count: '1 round',
        format:
          'Senior PR review evaluating architectural maintainability, subtle concurrency/security flaws, and constructive mentorship.',
        gradingSignals: [
          'Identifies systemic edge cases and guides author clearly like a Senior tech lead',
        ],
        redFlags: [
          'Misses subtle concurrency/security bugs or gives harsh, unconstructive feedback',
        ],
      },
      {
        name: 'Runnable Coding & Core Values',
        roundType: 'coding',
        durationMin: 60,
        count: '1 coding onsite (+ screen) & 1–2 Core Values rounds',
        format:
          'Clean executable CoderPad problem solving paired with dedicated Core Values gatekeeper interviews.',
        gradingSignals: [
          'Production-clean executable code + deep alignment with Airbnb’s 4 Core Values',
        ],
        redFlags: [
          'Failing Core Values vetoes the entire loop regardless of technical scores',
        ],
      },
    ],
    levelModules: [
      {
        moduleId: 'system-design/core-concepts/consistent-hashing',
        tier: 'must-know',
        whyAsked: 'Supports geo/sharding deep dives in G9 System Design screens.',
      },
      {
        moduleId: 'system-design/problem-breakdowns/payment-system',
        tier: 'must-know',
        whyAsked: 'Marketplace payouts, idempotency, and double-entry ledger integrity.',
      },
      {
        moduleId: 'system-design/in-the-wild/shopify-inventory-reservations',
        tier: 'high-frequency',
        whyAsked: 'High-contention reservation architecture closely mirroring Airbnb booking.',
      },
      {
        moduleId: 'system-design/problem-breakdowns/yelp',
        tier: 'high-frequency',
        whyAsked: 'Proximity search, ranking, and review-aggregation architecture.',
      },
      {
        moduleId: 'code/two-pointers/trapping-rain-water',
        tier: 'high-frequency',
        whyAsked: 'Wave 1 coding module checking clean executable CoderPad rigor.',
      },
    ],
  },
];

export const AIRBNB_GUIDES: GuidePlaybook[] = AIRBNB_DELTAS.map((delta) =>
  buildCompanyGuide(AIRBNB_BASE, delta)
);
