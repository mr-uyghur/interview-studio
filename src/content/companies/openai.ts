import type { GuidePlaybook, LoopStage } from '../types';
import { buildCompanyGuide, type CompanyBase, type LevelDelta } from './helpers';

const OPENAI_BASE: CompanyBase = {
  company: 'OpenAI',
  asOf: '2026-12',
  calibrationStatus: 'general',
  sources: [],
  behavioralRubric: {
    framework: 'Behavioral conversations: how you work with others and why OpenAI',
    keySignals: [
      'Clear decisions when the goal or plan is unclear',
      'Handling disagreement: what each side wanted and what you did',
      'A real reason for joining, linked to what the team builds',
      'Concrete reasoning about safety trade-offs',
    ],
  },
  trackVariants: [
    {
      name: 'Live coding or take-home',
      description:
        'Depending on the team, you do live coding and design screens, or build a small service at home and then extend it with an engineer. Ask which.',
    },
    {
      name: 'Final loop',
      description:
        'About 4 to 6 hours over 1 to 2 days, usually virtual, with a San Francisco onsite option. Rounds vary by team.',
    },
  ],
  sharedModules: [
    {
      moduleId: 'ai-coding/patterns/data-structure-design',
      tier: 'must-know',
      whyAsked: 'Coding often means building a small database, credit tracker or resumable iterator.',
    },
    {
      moduleId: 'system-design/in-a-hurry/delivery',
      tier: 'must-know',
      whyAsked: 'You are expected to move the design forward yourself.',
    },
    {
      moduleId: 'behavioral/course/answering-ai-questions',
      tier: 'high-frequency',
      whyAsked: 'Questions about AI safety and model releases are reported.',
    },
  ],
};

const CODING_STAGE: LoopStage = {
  name: 'Practical coding',
  roundType: 'coding',
  durationMin: 60,
  count: 'A screen, and sometimes an onsite round',
  format:
    'Usually CoderPad, where you can run code and tests. A lot of code is needed in the hour. Some screens ask for tests first; some ask you to clean up existing code. No AI unless allowed.',
  gradingSignals: [
    'All required behavior working',
    'Readable structure and good test coverage',
    'Sensible performance',
  ],
  redFlags: [
    'Typing is still under way with nothing passing',
    'Skipping edge cases',
  ],
};

const DESIGN_STAGE: LoopStage = {
  name: 'System design',
  roundType: 'system-design',
  durationMin: 60,
  count: 'A screen and a final round (length not confirmed)',
  format:
    'Reported prompts: webhook delivery with retries, Slack-like messaging, a CI/CD (build and deploy) system, online chess, payments. Follow-ups go deep inside each part.',
  gradingSignals: [
    'Agree on scope, then trace one request end to end',
    'Explain what happens after a crash and whether a job can run twice',
    'Choose what a small team can actually ship',
  ],
  redFlags: ['Naming a technology without knowing how it behaves'],
};

const PROJECT_STAGE: LoopStage = {
  name: 'Project discussion',
  roundType: 'project-deep-dive',
  durationMin: 60,
  count: '1 round',
  format:
    'Often about a 30 minute presentation of work you built, then detailed questions. Follow the length in your invitation.',
  gradingSignals: [
    'You can draw the architecture and explain a hard decision',
    'Your part is separate from the team part',
  ],
  redFlags: ['A polished talk that fails on follow-up detail'],
};

const BEHAVIORAL_STAGE: LoopStage = {
  name: 'Behavioral',
  roundType: 'behavioral',
  durationMin: 45,
  count: '1 or more (length not confirmed)',
  format:
    'Past situations: decisions, disagreement, projects that went wrong, and why OpenAI.',
  gradingSignals: [
    'Specific actions and how others responded',
    'Honest account of a failure',
  ],
  redFlags: [
    'The same success story for every question',
    'A rehearsed speech about AGI (human-level AI)',
  ],
};

const OPENAI_DELTAS: LevelDelta[] = [
  {
    slug: 'openai/l4',
    level: 'L4 (Senior-level scope)',
    defaultLevelBar: 'mid',
    summary:
      "OpenAI L4 is roughly senior scope, comparable to Google L5. Expect coding, system design, a project discussion and behavioral. Candidates often get a lower level than before, so discuss level early.",
    roundFocus: [
      'Practical coding or take-home',
      'System design',
      'Project discussion',
      'Behavioral',
    ],
    priorityTracks: ['ai-coding', 'system-design', 'code', 'behavioral'],
    loopStages: [
      {
        name: 'Take-home project (some teams)',
        roundType: 'ai-coding',
        durationMin: 360,
        count: '0 or 1; one report: 48 hour window, about 6 hours of work',
        format:
          'Build a working service, such as webhook delivery, then explain and change it live. AI tools at home only if the instructions allow.',
        gradingSignals: [
          'Clean, tested code over every feature',
          'You understand every line you submit',
        ],
        redFlags: ['Code you cannot explain or modify'],
      },
      CODING_STAGE,
      DESIGN_STAGE,
      PROJECT_STAGE,
      BEHAVIORAL_STAGE,
    ],
    levelModules: [
      {
        moduleId: 'system-design/problem-breakdowns/payment-system',
        tier: 'must-know',
        whyAsked: 'A reported prompt where a retry must not charge twice.',
      },
      {
        moduleId: 'system-design/problem-breakdowns/online-chess',
        tier: 'must-know',
        whyAsked: 'A reported prompt about live two-way play and game state.',
      },
      {
        moduleId: 'system-design/problem-breakdowns/chatgpt',
        tier: 'must-know',
        whyAsked: 'A reported prompt: where messages are saved and how replies stream back.',
      },
      {
        moduleId: 'system-design/problem-breakdowns/whatsapp',
        tier: 'high-frequency',
        whyAsked: 'Practices the reported Slack-like messaging prompt.',
      },
      {
        moduleId: 'system-design/problem-breakdowns/job-scheduler',
        tier: 'high-frequency',
        whyAsked: 'Practices retries and workers, as in webhook and CI/CD prompts.',
      },
      {
        moduleId: 'system-design/patterns/multi-step-processes',
        tier: 'high-frequency',
        whyAsked: 'Explains how to finish work safely when a step or worker fails.',
      },
      {
        moduleId: 'ai-coding/fundamentals/verification-and-testing',
        tier: 'must-know',
        whyAsked: 'Test coverage is one of the stated coding criteria.',
      },
      {
        moduleId: 'code/heap/overview',
        tier: 'high-frequency',
        whyAsked: 'Heaps are useful inside the implementation tasks.',
      },
      {
        moduleId: 'code/breadth-first-search/rotting-oranges',
        tier: 'high-frequency',
        whyAsked: 'Practices spreading through a grid, like a reported disease spread question.',
      },
    ],
  },
  {
    slug: 'openai/l5',
    level: 'L5 (Staff-level scope)',
    defaultLevelBar: 'senior',
    summary:
      'OpenAI L5 is often compared to Staff at Google. The rounds match L4, but design depth, project ownership and leading others count for more.',
    roundFocus: [
      'System design in depth',
      'Project discussion',
      'Leadership and collaboration',
      'Practical coding',
    ],
    priorityTracks: ['system-design', 'behavioral', 'ai-coding', 'code'],
    loopStages: [
      CODING_STAGE,
      {
        ...DESIGN_STAGE,
        gradingSignals: [
          'You drive the discussion without waiting',
          'You walk one example through the whole design',
          'You defend internals, delivery scope and operations',
        ],
      },
      {
        ...PROJECT_STAGE,
        gradingSignals: [
          'You helped define and lead the work',
          'Alternatives, impact and what other teams had to change',
        ],
        redFlags: ['A famous system where you owned only a small piece'],
      },
      {
        ...BEHAVIORAL_STAGE,
        name: 'Leadership and collaboration',
        gradingSignals: [
          'Influence across teams',
          'Helping other engineers take on more',
        ],
      },
    ],
    levelModules: [
      {
        moduleId: 'system-design/problem-breakdowns/job-scheduler',
        tier: 'must-know',
        whyAsked: 'The source guide suggests it for distributed systems depth.',
      },
      {
        moduleId: 'system-design/problem-breakdowns/whatsapp',
        tier: 'must-know',
        whyAsked: 'Suggested practice for messaging prompts.',
      },
      {
        moduleId: 'system-design/problem-breakdowns/payment-system',
        tier: 'high-frequency',
        whyAsked: 'A reported Staff prompt about exactness and retries.',
      },
      {
        moduleId: 'system-design/problem-breakdowns/online-chess',
        tier: 'high-frequency',
        whyAsked: 'A reported Staff prompt about live connections.',
      },
      {
        moduleId: 'system-design/problem-breakdowns/chatgpt',
        tier: 'high-frequency',
        whyAsked: 'A reported prompt close to the product.',
      },
      {
        moduleId: 'system-design/core-concepts/consistent-hashing',
        tier: 'must-know',
        whyAsked: 'A candidate reports follow-ups on spreading load and failover with it.',
      },
      {
        moduleId: 'system-design/patterns/realtime-updates',
        tier: 'high-frequency',
        whyAsked: 'Deep dives can reach how many open connections one server holds.',
      },
      {
        moduleId: 'system-design/deep-dives/kafka',
        tier: 'high-frequency',
        whyAsked: 'Helps you compare buffering traffic in memory with a durable log.',
      },
      {
        moduleId: 'behavioral/course/special-interview-types',
        tier: 'must-know',
        whyAsked: 'Covers how to present a project you led.',
      },
    ],
  },
];

export const OPENAI_GUIDES: GuidePlaybook[] = OPENAI_DELTAS.map((delta) =>
  buildCompanyGuide(OPENAI_BASE, delta)
);
