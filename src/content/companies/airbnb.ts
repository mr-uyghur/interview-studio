import type { GuidePlaybook, LoopStage } from '../types';
import { buildCompanyGuide, type CompanyBase, type LevelDelta } from './helpers';

const AIRBNB_BASE: CompanyBase = {
  company: 'Airbnb',
  asOf: '2026-12',
  calibrationStatus: 'verified',
  sources: [],
  behavioralRubric: {
    framework: "Core Values interview: a required pass, whatever your technical scores",
    keySignals: [
      'Champion the Mission: you care about hosts, guests and belonging',
      'Be a Host: you make others feel welcome and supported',
      'Embrace the Adventure: you stay curious and steady through change',
      'Be a Cereal Entrepreneur: you find creative ways around limits',
      "The four value names are Airbnb's own; the source guide does not list them",
    ],
  },
  trackVariants: [
    {
      name: 'Code review round',
      description:
        'Since 2024 the onsite has a code review in place of a second coding round. You read existing code and give feedback.',
    },
  ],
  sharedModules: [
    {
      moduleId: 'behavioral/course/adapting-to-big-tech-behaviorals',
      tier: 'must-know',
      whyAsked: 'The Core Values interview can fail an otherwise strong loop.',
    },
    {
      moduleId: 'system-design/in-a-hurry/delivery',
      tier: 'must-know',
      whyAsked: 'You design twice, in a screen and again onsite.',
    },
  ],
};

const CODING_STAGE: LoopStage = {
  name: 'Coding',
  roundType: 'coding',
  durationMin: 60,
  count: '1 screen and 1 onsite round',
  format:
    'Code that must run, often in CoderPad. Practical tasks such as a parser, a cache or a key-value store with expiry, extended by follow-ups.',
  gradingSignals: [
    'Working code, traced or tested',
    'Clear names and error handling',
    'Calm handling of new requirements',
  ],
  redFlags: [
    'Code that does not run',
    'Polishing speed while the code is hard to read',
  ],
};

const REVIEW_STAGE: LoopStage = {
  name: 'Code review',
  roundType: 'code-review',
  durationMin: 60,
  count: '1 round',
  format:
    'You review existing code, typically a few pull requests (proposed changes), and give feedback as you would to a teammate.',
  gradingSignals: [
    'Find real bugs and missing edge cases before style points',
    'Explain why and suggest a fix',
  ],
  redFlags: ['Only commenting on style', 'Harsh or vague feedback'],
};

const DESIGN_STAGE: LoopStage = {
  name: 'System design',
  roundType: 'system-design',
  durationMin: 60,
  count: '1 screen and 1 onsite round',
  format:
    'Reported prompts include reservations, notifications, chat and job scheduling, on a shared whiteboard.',
  gradingSignals: [
    'Requirements first, then the big picture, then depth',
    'A sound database schema and trade-offs you can defend',
    'Monitoring, rollout and failure handling',
  ],
  redFlags: ['Two guests able to book the same dates', 'Drawing before asking'],
};

const VALUES_STAGE: LoopStage = {
  name: 'Core Values',
  roundType: 'behavioral',
  durationMin: 30,
  count: '1 round',
  format:
    'A trained interviewer, usually from another team, asks about your past actions. STAR (Situation, Task, Action, Result) helps.',
  gradingSignals: [
    'Honest stories showing care for others and resourcefulness',
  ],
  redFlags: ['Treating this round as a formality'],
};

const AIRBNB_DELTAS: LevelDelta[] = [
  {
    slug: 'airbnb/g8',
    level: 'G8 (Mid-Level)',
    defaultLevelBar: 'mid',
    summary:
      'G8 has a coding screen and a design screen, then four onsite rounds: coding, code review, system design and Core Values. It usually takes 3 to 5 weeks.',
    roundFocus: [
      'Coding that runs',
      'Code review',
      'System design',
      'Core Values',
    ],
    priorityTracks: ['code', 'system-design', 'low-level-design', 'behavioral'],
    loopStages: [CODING_STAGE, REVIEW_STAGE, DESIGN_STAGE, VALUES_STAGE],
    levelModules: [
      {
        moduleId: 'system-design/problem-breakdowns/ticketmaster',
        tier: 'must-know',
        whyAsked: 'Holding a seat works much like holding dates for a reservation.',
      },
      {
        moduleId: 'system-design/problem-breakdowns/job-scheduler',
        tier: 'must-know',
        whyAsked: 'A reported design prompt for this level.',
      },
      {
        moduleId: 'system-design/problem-breakdowns/notification-system',
        tier: 'must-know',
        whyAsked: 'A reported design screen prompt.',
      },
      {
        moduleId: 'system-design/core-concepts/data-modeling',
        tier: 'high-frequency',
        whyAsked: 'Booking designs depend on a sensible schema.',
      },
      {
        moduleId: 'ai-coding/patterns/data-structure-design',
        tier: 'must-know',
        whyAsked: 'Practices the reported key-value store with expiry.',
      },
      {
        moduleId: 'low-level-design/problem-breakdowns/rate-limiter',
        tier: 'high-frequency',
        whyAsked: 'A rate limiter is a typical practical coding task.',
      },
      {
        moduleId: 'code/depth-first-search/graphs-overview',
        tier: 'high-frequency',
        whyAsked: 'Merging linked accounts, a reported question, is a graph problem.',
      },
      {
        moduleId: 'low-level-design/in-a-hurry/design-principles',
        tier: 'high-frequency',
        whyAsked: 'Gives you words for maintainability problems in code review.',
      },
      {
        moduleId: 'code/intervals/merge-intervals',
        tier: 'high-frequency',
        whyAsked: 'Practices combining date ranges, as in a booking calendar.',
      },
    ],
  },
  {
    slug: 'airbnb/g9',
    level: 'G9 (Senior)',
    defaultLevelBar: 'senior',
    summary:
      'G9 has two screens (coding and design), then five onsite rounds: coding, code review, system design, a technical experience deep dive and behavioral. The deep dive matters a lot for your level.',
    roundFocus: [
      'Technical experience deep dive',
      'System design',
      'Code review',
      'Coding and Core Values',
    ],
    priorityTracks: ['system-design', 'code', 'behavioral', 'low-level-design'],
    loopStages: [
      {
        ...CODING_STAGE,
        format:
          'Code that must run, onsite often on a laptop with an editor. One candidate reports one hard problem per round, where getting close can be enough.',
      },
      {
        ...DESIGN_STAGE,
        gradingSignals: [
          'Consistency, data partitioning and failure recovery',
          'Schema detail, down to data types',
          'How you would operate and change the system safely',
        ],
      },
      REVIEW_STAGE,
      {
        name: 'Technical experience deep dive',
        roundType: 'project-deep-dive',
        durationMin: 60,
        count: '1 round (length not confirmed)',
        format:
          'One project you led, end to end. A prep guide may list the qualities being judged; prepare an example for each.',
        gradingSignals: [
          'Wide scope with work across teams',
          'Your own role and measured impact',
          'Options you rejected and what you would change',
        ],
        redFlags: ['A small solo feature, or an unclear personal role'],
      },
      {
        ...VALUES_STAGE,
        name: 'Behavioral and Core Values',
        format:
          'Leadership, work with product and design partners, handling ambiguity and feedback.',
      },
    ],
    levelModules: [
      {
        moduleId: 'system-design/problem-breakdowns/ticketmaster',
        tier: 'must-know',
        whyAsked: 'The closest practice for preventing double bookings.',
      },
      {
        moduleId: 'system-design/problem-breakdowns/notification-system',
        tier: 'must-know',
        whyAsked: 'A reported Senior prompt.',
      },
      {
        moduleId: 'system-design/problem-breakdowns/job-scheduler',
        tier: 'high-frequency',
        whyAsked: 'A reported prompt for both design rounds.',
      },
      {
        moduleId: 'system-design/problem-breakdowns/whatsapp',
        tier: 'high-frequency',
        whyAsked: 'Chat design is reported, like host and guest messaging.',
      },
      {
        moduleId: 'system-design/problem-breakdowns/payment-system',
        tier: 'high-frequency',
        whyAsked: 'A payment management task appears in reported questions.',
      },
      {
        moduleId: 'system-design/patterns/dealing-with-contention',
        tier: 'must-know',
        whyAsked: 'Explains locks and reservations when many users want one item.',
      },
      {
        moduleId: 'code/dynamic-programming/maximum-profit-in-job-scheduling',
        tier: 'high-frequency',
        whyAsked: 'Listed among reported Senior coding questions.',
      },
      {
        moduleId: 'code/breadth-first-search/fundamentals',
        tier: 'high-frequency',
        whyAsked: 'A reported question about opening nested boxes is a breadth-first search.',
      },
      {
        moduleId: 'low-level-design/in-a-hurry/design-principles',
        tier: 'high-frequency',
        whyAsked: 'Helps you explain design problems during code review.',
      },
      {
        moduleId: 'behavioral/course/special-interview-types',
        tier: 'must-know',
        whyAsked: 'Covers the project deep dive.',
      },
    ],
  },
];

export const AIRBNB_GUIDES: GuidePlaybook[] = AIRBNB_DELTAS.map((delta) =>
  buildCompanyGuide(AIRBNB_BASE, delta)
);
