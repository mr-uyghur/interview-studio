import type { GuidePlaybook, LoopStage } from '../types';
import { buildCompanyGuide, type CompanyBase, type LevelDelta } from './helpers';

const AMAZON_BASE: CompanyBase = {
  company: 'Amazon',
  asOf: '2026-12',
  calibrationStatus: 'verified',
  sources: [],
  behavioralRubric: {
    framework: "Amazon's 16 Leadership Principles (its stated values), asked about in most rounds",
    keySignals: [
      'Customer Obsession: you start from what the customer needs',
      'Ownership: you act on problems outside your own patch',
      'Dive Deep: you know the numbers and root causes behind your claims',
      'Have Backbone; Disagree and Commit: you argue with evidence, then support the decision',
      'Bias for Action and Deliver Results: you ship despite constraints',
      'Earn Trust: you admit mistakes openly',
    ],
  },
  trackVariants: [
    {
      name: 'Bar Raiser',
      description:
        'One interviewer is a specially trained Bar Raiser from outside the hiring team. They judge whether you raise the hiring standard and can veto an offer.',
    },
  ],
  sharedModules: [
    {
      moduleId: 'behavioral/course/adapting-to-big-tech-behaviorals',
      tier: 'must-know',
      whyAsked: 'Leadership Principle questions take a large share of many rounds.',
    },
    {
      moduleId: 'behavioral/workspace/story-builder',
      tier: 'must-know',
      whyAsked: 'You need many distinct stories so you do not repeat one across rounds.',
    },
    {
      moduleId: 'behavioral/course/deliver-telling-a-good-story',
      tier: 'high-frequency',
      whyAsked: 'Follow-ups dig into your own actions, so structure each story with STAR (Situation, Task, Action, Result).',
    },
  ],
};

const BAR_RAISER_STAGE: LoopStage = {
  name: 'Bar Raiser',
  roundType: 'behavioral',
  durationMin: 60,
  count: '1 round',
  format:
    'Mostly or entirely Leadership Principle questions, with long follow-ups on a few stories. A technical question can appear.',
  gradingSignals: [
    'Detailed, honest stories with numbers',
    'You can say what you would do differently',
  ],
  redFlags: [
    'Stories that change under follow-up',
    'Taking credit for work others did',
  ],
};

const OOD_STAGE: LoopStage = {
  name: 'Object-oriented design',
  roundType: 'low-level-design',
  durationMin: 60,
  count: '1 round',
  format:
    'Leadership questions, then you design classes for something like a parking lot or locker system. You sketch structure and key methods, usually without writing full code.',
  gradingSignals: [
    'Clarify requirements first',
    'Each class has one clear job',
    'The design absorbs a new requirement without a rewrite',
  ],
  redFlags: [
    'One giant class that does everything',
    'Naming design patterns that do not fit the problem',
  ],
};

const AMAZON_DELTAS: LevelDelta[] = [
  {
    slug: 'amazon/l4',
    level: 'L4 (SDE I)',
    defaultLevelBar: 'mid',
    summary:
      'L4 starts with an online assessment and a phone screen, then four one-hour rounds: two coding, one object-oriented design and one Bar Raiser. There is no large-scale system design.',
    roundFocus: [
      'Online assessment',
      'Coding (2 rounds)',
      'Object-oriented design',
      'Leadership Principles',
    ],
    priorityTracks: ['code', 'low-level-design', 'behavioral'],
    loopStages: [
      {
        name: 'Online assessment',
        roundType: 'coding',
        durationMin: 105,
        count: '1, proctored',
        format:
          'Two coding problems (70 min), seven small debugging snippets (20 min) and a work style questionnaire (15 min). An AI-assisted coding version is being rolled out.',
        gradingSignals: [
          'Solve at least one problem fully and most debugging items',
        ],
        redFlags: ['Spending too long on one problem', 'Opening sites that are not allowed'],
      },
      {
        name: 'Coding',
        roundType: 'coding',
        durationMin: 60,
        count: '2 onsite rounds, plus a 45 to 60 minute phone screen',
        format:
          'Shared editor without running code. A medium problem, sometimes a harder second one, plus about 10 to 15 minutes of leadership questions.',
        gradingSignals: [
          'Correct, readable code with edge cases handled',
          'State assumptions and explain choices',
          'Ask for a hint rather than stall',
        ],
        redFlags: [
          'Coding before understanding the problem',
          'Treating the leadership questions as small talk',
        ],
      },
      OOD_STAGE,
      BAR_RAISER_STAGE,
    ],
    levelModules: [
      {
        moduleId: 'low-level-design/problem-breakdowns/parking-lot',
        tier: 'must-know',
        whyAsked: 'A commonly reported Amazon design question for this level.',
      },
      {
        moduleId: 'low-level-design/problem-breakdowns/file-system',
        tier: 'high-frequency',
        whyAsked: 'Practices the reported "Linux find command" style of design.',
      },
      {
        moduleId: 'low-level-design/problem-breakdowns/amazon-locker',
        tier: 'high-frequency',
        whyAsked: 'Practices matching package sizes to lockers and tracking their state.',
      },
      {
        moduleId: 'low-level-design/in-a-hurry/oop-concepts',
        tier: 'must-know',
        whyAsked: 'The design round grades basics such as hiding details behind clear classes.',
      },
      {
        moduleId: 'code/breadth-first-search/rotting-oranges',
        tier: 'high-frequency',
        whyAsked: 'Covers spreading through a grid, a common graph shape.',
      },
      {
        moduleId: 'code/intervals/merge-intervals',
        tier: 'high-frequency',
        whyAsked: 'A commonly reported phone screen question.',
      },
      {
        moduleId: 'code/heap/k-closest-points-to-origin',
        tier: 'high-frequency',
        whyAsked: 'Practices picking the best k items with a heap.',
      },
      {
        moduleId: 'code/graphs/course-schedule',
        tier: 'high-frequency',
        whyAsked: 'Tests dependency graphs and cycle detection.',
      },
      {
        moduleId: 'behavioral/course/preparing-for-the-big-three-questions',
        tier: 'must-know',
        whyAsked: 'Failure, conflict and project questions are reported for new engineers.',
      },
    ],
  },
  {
    slug: 'amazon/l5',
    level: 'L5 (SDE II)',
    defaultLevelBar: 'mid',
    summary:
      'L5 usually has two coding rounds, one system design round, one low-level design or extra coding round, and a Bar Raiser. Leadership questions often take 20 to 30 minutes of each round.',
    roundFocus: [
      'Coding (2 rounds)',
      'System design',
      'Low-level design or extra coding',
      'Leadership Principles',
    ],
    priorityTracks: ['code', 'system-design', 'low-level-design', 'behavioral'],
    loopStages: [
      {
        name: 'Online assessment or phone screen',
        roundType: 'coding',
        durationMin: 45,
        count: '1, sometimes both',
        format:
          'The assessment has two coding problems and work-style scenarios, about 2 hours. The 45 minute phone screen has one or two medium problems.',
        gradingSignals: ['Working code that handles edge cases'],
        redFlags: ['Leaving the second problem untouched'],
      },
      {
        name: 'Coding',
        roundType: 'coding',
        durationMin: 60,
        count: '2 rounds',
        format:
          '20 to 30 minutes of leadership questions, then medium to hard problems in a basic editor, often with follow-ups.',
        gradingSignals: [
          'Efficient, complete code traced against test cases',
          'You use hints well',
        ],
        redFlags: ['Pseudocode instead of working code'],
      },
      {
        name: 'System design',
        roundType: 'system-design',
        durationMin: 60,
        count: '1 round, often with the hiring manager',
        format:
          'After leadership questions you may have only about 30 minutes to design something like a URL shortener or notification service.',
        gradingSignals: [
          'Cover the whole system before going deep',
          'Define APIs and data model',
          'Handle load and failures',
        ],
        redFlags: ['Stuck in one component with no end-to-end design'],
      },
      { ...OOD_STAGE, count: '1 round, or an extra coding round' },
      BAR_RAISER_STAGE,
    ],
    levelModules: [
      {
        moduleId: 'system-design/in-a-hurry/delivery',
        tier: 'must-know',
        whyAsked: 'Design time is short, so you need a fixed order of steps.',
      },
      {
        moduleId: 'system-design/problem-breakdowns/notification-system',
        tier: 'must-know',
        whyAsked: 'A reported prompt that tests queues and retries.',
      },
      {
        moduleId: 'system-design/problem-breakdowns/bitly',
        tier: 'high-frequency',
        whyAsked: 'A URL shortener is given as a typical prompt.',
      },
      {
        moduleId: 'system-design/problem-breakdowns/uber',
        tier: 'high-frequency',
        whyAsked: 'A reported prompt about matching and live location.',
      },
      {
        moduleId: 'system-design/deep-dives/dynamodb',
        tier: 'high-frequency',
        whyAsked: "Amazon's own key-value database, useful when you discuss partition keys.",
      },
      {
        moduleId: 'low-level-design/problem-breakdowns/amazon-locker',
        tier: 'high-frequency',
        whyAsked: 'Locker design is reported for this level.',
      },
      {
        moduleId: 'low-level-design/problem-breakdowns/parking-lot',
        tier: 'high-frequency',
        whyAsked: 'Parking lot design is one of the most reported prompts.',
      },
      {
        moduleId: 'code/graphs/course-schedule',
        tier: 'high-frequency',
        whyAsked: 'A reported question about ordering with dependencies.',
      },
      {
        moduleId: 'code/intervals/merge-intervals',
        tier: 'high-frequency',
        whyAsked: 'Interval merging is reported in the online assessment.',
      },
      {
        moduleId: 'code/graphs/topological-sort',
        tier: 'high-frequency',
        whyAsked: 'Graph traversal is a repeated theme in assessments and onsite rounds.',
      },
    ],
  },
  {
    slug: 'amazon/l6',
    level: 'L6 (Senior SDE / SDE III)',
    defaultLevelBar: 'senior',
    summary:
      'L6 has a phone screen, then five rounds: two coding, one system design, one object-oriented design or project deep dive, and a Bar Raiser. Senior scope matters in every round.',
    roundFocus: [
      'System design',
      'Project deep dive or object-oriented design',
      'Coding (2 rounds)',
      'Bar Raiser',
    ],
    priorityTracks: ['system-design', 'behavioral', 'code', 'low-level-design'],
    loopStages: [
      {
        name: 'Technical phone screen',
        roundType: 'coding',
        durationMin: 45,
        count: '1, before the onsite',
        format:
          'One medium algorithm problem in a shared editor without running code, sometimes with a few leadership questions.',
        gradingSignals: ['Clear code and reasoning'],
        redFlags: ['Coding before agreeing on the problem'],
      },
      {
        name: 'Coding',
        roundType: 'coding',
        durationMin: 55,
        count: '2 rounds',
        format:
          '35 to 40 minutes of medium to hard problems and 15 to 20 minutes on Leadership Principles.',
        gradingSignals: [
          'Correct, maintainable code',
          'Examples of leading and mentoring',
        ],
        redFlags: ['Behavioral answers with no senior scope'],
      },
      {
        name: 'System design',
        roundType: 'system-design',
        durationMin: 55,
        count: '1 round',
        format:
          'A broad, realistic problem, often close to what the team builds. Expect drills on traffic spikes, failures and the inner workings of anything you name.',
        gradingSignals: [
          'Practical design a real team could run',
          'Failure handling, monitoring and cost',
        ],
        redFlags: ['Over-engineering', 'No plan for when a part goes down'],
      },
      {
        name: 'Project deep dive or object-oriented design',
        roundType: 'project-deep-dive',
        durationMin: 55,
        count: '1 round; the team picks which',
        format:
          'Either a detailed talk about one project you built, or a class design exercise. Leadership questions are mixed in.',
        gradingSignals: [
          'You explain the hardest problems and your part in solving them',
        ],
        redFlags: ['Only a surface view of a system you claim to have led'],
      },
      { ...BAR_RAISER_STAGE, durationMin: 55 },
    ],
    levelModules: [
      {
        moduleId: 'system-design/problem-breakdowns/google-docs',
        tier: 'high-frequency',
        whyAsked: 'A reported prompt about many people editing one document.',
      },
      {
        moduleId: 'system-design/problem-breakdowns/bitly',
        tier: 'high-frequency',
        whyAsked: 'A reported prompt, so expect depth beyond the basics.',
      },
      {
        moduleId: 'system-design/problem-breakdowns/ad-click-aggregator',
        tier: 'high-frequency',
        whyAsked: 'Practices the reported ad server space and high-volume event counting.',
      },
      {
        moduleId: 'system-design/problem-breakdowns/flash-sale',
        tier: 'high-frequency',
        whyAsked: 'Practices the sudden traffic spikes interviewers like to ask about.',
      },
      {
        moduleId: 'system-design/problem-breakdowns/payment-system',
        tier: 'must-know',
        whyAsked: 'Forces you to show that retries never charge twice.',
      },
      {
        moduleId: 'system-design/core-concepts/sharding',
        tier: 'must-know',
        whyAsked: 'Deep dives ask how data is split and what happens to busy partitions.',
      },
      {
        moduleId: 'low-level-design/problem-breakdowns/parking-lot',
        tier: 'high-frequency',
        whyAsked: 'A reported design question if you get the object-oriented round.',
      },
      {
        moduleId: 'code/linked-list/overview',
        tier: 'high-frequency',
        whyAsked: 'Needed for the reported LRU cache question.',
      },
      {
        moduleId: 'code/binary-search/minimum-shipping-capacity',
        tier: 'high-frequency',
        whyAsked: 'Searching for the smallest value that works appears in reported questions.',
      },
      {
        moduleId: 'code/graphs/course-schedule',
        tier: 'high-frequency',
        whyAsked: 'A reported phone screen question on dependencies.',
      },
      {
        moduleId: 'behavioral/course/special-interview-types',
        tier: 'must-know',
        whyAsked: 'Covers the project deep dive format.',
      },
    ],
  },
  {
    slug: 'amazon/manager',
    level: 'SDM (Software Development Manager)',
    defaultLevelBar: 'staff',
    summary:
      'L6 manager loops usually have one or two phone screens, a written exercise and about five onsite rounds. Some include coding and many do not, so ask. Leadership questions carry the most weight.',
    roundFocus: [
      'Leadership Principles and people management',
      'System design',
      'Written exercise',
      'Coding (some teams)',
    ],
    priorityTracks: ['system-design', 'behavioral'],
    loopStages: [
      {
        name: 'Written exercise',
        roundType: 'behavioral',
        durationMin: 60,
        count: '1, before the onsite (time limit not confirmed)',
        format:
          'A 1 to 2 page essay about a past project or achievement. Interviewers read it and ask about it.',
        gradingSignals: [
          'Your own decisions, with measurable outcomes',
        ],
        redFlags: ['A generic project summary with no leadership in it'],
      },
      {
        name: 'Coding',
        roundType: 'coding',
        durationMin: 60,
        count: 'Depends on the team; may be absent',
        format:
          'CoderPad, one or two practical problems such as a cache, at a senior engineer level. Leadership questions are added onsite.',
        gradingSignals: ['Clean code you would merge, plus how you would test it'],
        redFlags: ['Basic mistakes that undermine technical credibility'],
      },
      {
        name: 'System design',
        roundType: 'system-design',
        durationMin: 60,
        count: 'A screen and an onsite round',
        format:
          'Onsite, about half the hour is design and half leadership questions. Cover monitoring, rollout and recovery.',
        gradingSignals: [
          'Sound architecture with operational thinking',
        ],
        redFlags: ['No view on how your team would run the system'],
      },
      {
        name: 'Hiring manager, Bar Raiser and one more',
        roundType: 'behavioral',
        durationMin: 60,
        count: '3 rounds',
        format:
          'Management scenarios: underperformance, conflict, hiring, coaching and delivery. The extra round varies by team.',
        gradingSignals: [
          'Results achieved through your team',
          'People you helped grow',
          'Decisions made with incomplete information',
        ],
        redFlags: ['Stories about your own coding instead of leading'],
      },
    ],
    levelModules: [
      {
        moduleId: 'behavioral/course/special-interview-types',
        tier: 'must-know',
        whyAsked: 'Covers manager and Bar Raiser style interviews.',
      },
      {
        moduleId: 'system-design/problem-breakdowns/google-docs',
        tier: 'high-frequency',
        whyAsked: 'A reported manager design prompt.',
      },
      {
        moduleId: 'system-design/problem-breakdowns/fb-news-feed',
        tier: 'high-frequency',
        whyAsked: 'Practices the reported "design Twitter" style of feed.',
      },
      {
        moduleId: 'system-design/problem-breakdowns/whatsapp',
        tier: 'high-frequency',
        whyAsked: 'Chat systems are a reported manager prompt.',
      },
      {
        moduleId: 'system-design/problem-breakdowns/uber',
        tier: 'high-frequency',
        whyAsked: 'A reported prompt with live location data.',
      },
      {
        moduleId: 'system-design/in-a-hurry/delivery',
        tier: 'must-know',
        whyAsked: 'You have about 30 minutes for design, so order matters.',
      },
      {
        moduleId: 'system-design/in-a-hurry/key-technologies',
        tier: 'high-frequency',
        whyAsked: 'Refreshes databases, queues and load balancers.',
      },
      {
        moduleId: 'code/linked-list/overview',
        tier: 'role-specific',
        whyAsked: 'Only if your loop has coding: it underpins the common cache question.',
      },
    ],
  },
];

export const AMAZON_GUIDES: GuidePlaybook[] = AMAZON_DELTAS.map((delta) => {
  const guide = buildCompanyGuide(AMAZON_BASE, delta);
  // Manager loops differ a lot between teams, so do not label this one as checked.
  return delta.slug === 'amazon/manager' ? { ...guide, calibrationStatus: 'general' } : guide;
});
