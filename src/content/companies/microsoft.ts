import type { GuidePlaybook } from '../types';
import { buildCompanyGuide, type CompanyBase, type LevelDelta } from './helpers';

const MICROSOFT_BASE: CompanyBase = {
  company: 'Microsoft',
  asOf: '2026-11',
  calibrationStatus: 'verified',
  sources: [
    'https://www.hellointerview.com/guides/microsoft/senior',
    'https://careers.microsoft.com/v2/global/en/hiring-tips',
  ],
  behavioralRubric: {
    framework: 'Embedded Behavioral in Every Round — Growth Mindset & Cross-Team Impact',
    keySignals: [
      'Growth Mindset: learns openly from incidents, feedback, and ambiguous failures',
      'Cross-team scope: avoids L62 down-levels by showing influence beyond an individual ticket queue',
      'Collaborative narration: treats coding and design rounds as live engineering pairing',
      'Customer obsession & operational maturity: designs for reliability, security, and maintainability',
    ],
  },
  trackVariants: [
    {
      name: 'No Standalone Behavioral Round (Embedded Across Loop)',
      description:
        'Through L64, Microsoft rarely runs a dedicated behavioral-only interview; instead, every coding and design interviewer scores Growth Mindset and leadership alongside technical execution.',
    },
  ],
  sharedModules: [
    {
      moduleId: 'system-design/in-a-hurry/introduction',
      tier: 'must-know',
      whyAsked: 'System Design is the decisive offer/leveling gate for Microsoft L63–L64.',
    },
    {
      moduleId: 'system-design/in-a-hurry/delivery',
      tier: 'must-know',
      whyAsked: 'Senior Microsoft candidates must scope ambiguous prompts independently without waiting for micro-specs.',
    },
    {
      moduleId: 'system-design/core-concepts/caching',
      tier: 'must-know',
      whyAsked: 'High-scale Azure/Teams/M365 loops test cache invalidation, CDN layers, and read scaling.',
    },
    {
      moduleId: 'system-design/problem-breakdowns/ticketmaster',
      tier: 'must-know',
      whyAsked: 'Wave 1 authored benchmark covering transactional contention, search, and high-scale HLD.',
    },
    {
      moduleId: 'code/two-pointers/overview',
      tier: 'must-know',
      whyAsked: 'Microsoft grades loud-thinking narration, modular structure, and edge-case testing as much as algorithm optimality.',
    },
  ],
};

const MICROSOFT_DELTAS: LevelDelta[] = [
  {
    slug: 'microsoft/senior',
    level: 'Senior SWE (L63–L64)',
    defaultLevelBar: 'senior',
    summary:
      'Microsoft Senior (L63–L64) embeds behavioral Growth Mindset evaluation inside every technical round; full-scale System Design and narrated clean coding determine Senior vs L62 down-level.',
    roundFocus: [
      'Full-Scale System Design (Offer & Level Gate)',
      'Narrated Coding & Maintainability (2–3 Rounds)',
      'Low-Level Design / Practical Architecture',
      'Embedded Growth Mindset Behavioral (Every Round)',
    ],
    priorityTracks: ['system-design', 'code', 'low-level-design', 'behavioral'],
    loopStages: [
      {
        name: 'System Design (Senior L63–L64 Gate)',
        roundType: 'system-design',
        durationMin: 45,
        count: '1–2 rounds',
        format:
          'Open-ended distributed architecture session (+ 10–15 min embedded behavioral probing) focused on scoping ambiguity, Azure-scale bottlenecks, and resilience.',
        gradingSignals: [
          'Independently turns vague requirements into concrete SLAs, data models, and scaling plans',
          'Articulates consistency vs availability, caching, and fault-tolerance tradeoffs clearly',
          'Behavioral examples show cross-team leadership rather than solo execution',
        ],
        redFlags: [
          'Waits passively for interviewer to dictate every requirement',
          'Weak system design sinks the loop or triggers an L62 (SDE II) down-level',
        ],
      },
      {
        name: 'Coding & Clean Engineering + Embedded Behavioral',
        roundType: 'coding',
        durationMin: 45,
        count: '2–3 rounds',
        format:
          'Medium-to-Hard algorithmic or data-structure problems evaluated on continuous narration, modular helper design, and edge-case rigor, preceded by behavioral questions.',
        gradingSignals: [
          'Treats the session like collaborative peer design; narrates tradeoffs cleanly',
          'Covers null/empty/overflow edge cases and complexity unprompted',
        ],
        redFlags: [
          'Silent coding without explaining tradeoffs (reads as L62 mid-level execution)',
        ],
      },
      {
        name: 'Low-Level Design / Practical Architecture (Org-Dependent)',
        roundType: 'low-level-design',
        durationMin: 45,
        count: '0–1 round',
        format:
          'Object-oriented design or codebase refactoring focusing on SOLID interfaces, extensibility, and thread safety.',
        gradingSignals: [
          'Clean separation of concerns and pragmatic concurrency safety',
        ],
        redFlags: [
          'Over-engineered pattern soup or ignoring thread contention',
        ],
      },
    ],
    levelModules: [
      {
        moduleId: 'system-design/core-concepts/consistent-hashing',
        tier: 'must-know',
        whyAsked: 'Core distributed partitioning & hot-key mitigation concept for L63–L64.',
      },
      {
        moduleId: 'system-design/problem-breakdowns/google-docs',
        tier: 'high-frequency',
        whyAsked: 'Collaborative real-time editing (M365/Loop analog) testing CRDT/OT & WebSockets.',
      },
      {
        moduleId: 'system-design/problem-breakdowns/whatsapp',
        tier: 'high-frequency',
        whyAsked: 'Real-time chat presence and message delivery (Microsoft Teams analog).',
      },
      {
        moduleId: 'system-design/problem-breakdowns/notification-system',
        tier: 'high-frequency',
        whyAsked: 'Tests fan-out queues, priority tiers, and at-least-once delivery guarantees.',
      },
      {
        moduleId: 'code/two-pointers/3-sum',
        tier: 'high-frequency',
        whyAsked: 'Wave 1 coding module emphasizing loud narration and duplicate edge cases.',
      },
      {
        moduleId: 'code/two-pointers/trapping-rain-water',
        tier: 'high-frequency',
        whyAsked: 'Wave 1 coding module comparing DP prefix arrays vs O(1) space invariant.',
      },
      {
        moduleId: 'low-level-design/problem-breakdowns/logging-service',
        tier: 'role-specific',
        whyAsked: 'Tests clean extensible interfaces and thread-safe buffering.',
      },
      {
        moduleId: 'behavioral/course/deliver-telling-a-good-story',
        tier: 'must-know',
        whyAsked: 'Keeps embedded 10-minute behavioral stories crisp, quantified, and Senior-scoped.',
      },
    ],
  },
];

export const MICROSOFT_GUIDES: GuidePlaybook[] = MICROSOFT_DELTAS.map((delta) =>
  buildCompanyGuide(MICROSOFT_BASE, delta)
);
