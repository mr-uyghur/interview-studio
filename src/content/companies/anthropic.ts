import type { GuidePlaybook, LoopStage } from '../types';
import { buildCompanyGuide, type CompanyBase, type LevelDelta } from './helpers';

const ANTHROPIC_BASE: CompanyBase = {
  company: 'Anthropic',
  asOf: '2026-12',
  calibrationStatus: 'general',
  sources: ['https://www.hellointerview.com/guides/anthropic'],
  behavioralRubric: {
    framework: 'Culture interview: the company mission, AI safety and how you reason about hard choices',
    keySignals: [
      'Your own, considered view on AI safety, including what you doubt or disagree with',
      'Willingness to change your mind, with a real example',
      'Honesty about what a values-based choice cost you',
      'Working well with people who disagree with you',
    ],
  },
  trackVariants: [
    {
      name: 'AI tools are off by default',
      description:
        'Do not use AI in assessments or live interviews unless the instructions allow it. Using AI to prepare is encouraged.',
    },
    {
      name: 'Loops differ by team',
      description:
        'Infrastructure roles lean toward concurrency (many tasks running at once) and capacity. Product roles lean toward APIs, data models and user flows.',
    },
  ],
  sharedModules: [
    {
      moduleId: 'behavioral/course/answering-ai-questions',
      tier: 'must-know',
      whyAsked: 'Helps you form honest answers about AI for the Culture interview.',
    },
    {
      moduleId: 'system-design/in-a-hurry/delivery',
      tier: 'must-know',
      whyAsked: 'Design rounds expect you to set the structure, sometimes in a shared document.',
    },
  ],
};

const ASSESSMENT_STAGE: LoopStage = {
  name: 'Online assessment',
  roundType: 'coding',
  durationMin: 90,
  count: '1 when required, before or after the recruiter call',
  format:
    'A timed CodeSignal project, often in four levels that build on each other, such as an in-memory database. Tests for a level must pass before the next opens. Some versions differ.',
  gradingSignals: [
    'Get each level passing quickly',
    'Code you can extend without breaking earlier behavior',
  ],
  redFlags: ['Polishing level 1 while later levels wait'],
};

const CODING_STAGE: LoopStage = {
  name: 'Practical coding',
  roundType: 'coding',
  durationMin: 60,
  count: 'A live screen plus onsite coding',
  format:
    'Build or change a working component while running your code, for example a web crawler you then make concurrent, or a duplicate file finder.',
  gradingSignals: [
    'Working, tested code that handles new requirements',
    'Correct handling of shared data when tasks run in parallel',
  ],
  redFlags: [
    'Two workers doing the same job or corrupting shared data',
    'Running out of time with nothing that runs',
  ],
};

const DESIGN_STAGE: LoopStage = {
  name: 'System design',
  roundType: 'system-design',
  durationMin: 60,
  count: '1 round',
  format:
    'Reported prompts include chat, sending large model files to many machines and grouping model requests into batches. Some candidates review an existing design instead.',
  gradingSignals: [
    'Clear requirements, APIs and data model',
    'Explain how it handles the load and a real failure',
  ],
  redFlags: [
    'Diving into one part before the whole design exists',
    'Components you cannot explain',
  ],
};

const CULTURE_STAGE: LoopStage = {
  name: 'Culture interview',
  roundType: 'behavioral',
  durationMin: 60,
  count: '1 round, separate from the manager interview',
  format:
    'A conversation about safety, effects on society and moral trade-offs in your own work. Candidates say it rejects many technically strong people.',
  gradingSignals: [
    'You give real opinions and defend or revise them',
    'Concrete examples from your own life',
  ],
  redFlags: [
    'Saying what you think they want to hear',
    'Rehearsed lines with no personal view',
  ],
};

const MANAGER_CHAT_STAGE: LoopStage = {
  name: 'Hiring manager',
  roundType: 'behavioral',
  durationMin: 60,
  count: '1 round',
  format:
    'Past projects, disagreement, ownership, unclear work and mistakes, with technical follow-ups.',
  gradingSignals: [
    'What you decided, kept separate from what the team did',
    'What you changed after something failed',
  ],
  redFlags: ['Unable to go into detail on your own project'],
};

const PROJECT_STAGE: LoopStage = {
  name: 'Project deep dive',
  roundType: 'project-deep-dive',
  durationMin: 60,
  count: '1 round (length not confirmed; ask about slides)',
  format:
    'You present a system you built, then answer detailed questions on decisions, rollout and results.',
  gradingSignals: [
    'You know the real numbers for scale, reliability and cost',
    'You worked across teams and can say how',
  ],
  redFlags: ['Your own decisions are unclear'],
};

const ANTHROPIC_DELTAS: LevelDelta[] = [
  {
    slug: 'anthropic',
    level: 'Overview & Hiring Philosophy',
    defaultLevelBar: 'senior',
    summary:
      'Engineers typically face practical coding, system design, a hiring manager conversation and a separate Culture interview about the mission. Details differ by role and team. No internships.',
    roundFocus: [
      'Practical coding',
      'System design',
      'Culture interview',
      'Past project discussion',
    ],
    priorityTracks: ['code', 'system-design', 'low-level-design', 'behavioral'],
    loopStages: [
      ASSESSMENT_STAGE,
      CODING_STAGE,
      DESIGN_STAGE,
      MANAGER_CHAT_STAGE,
      CULTURE_STAGE,
    ],
    levelModules: [
      {
        moduleId: 'low-level-design/concurrency/intro',
        tier: 'must-know',
        whyAsked: 'Coding rounds often turn a simple solution into a concurrent one.',
      },
      {
        moduleId: 'system-design/problem-breakdowns/web-crawler',
        tier: 'must-know',
        whyAsked: 'A crawler is a commonly reported coding task.',
      },
      {
        moduleId: 'system-design/problem-breakdowns/chatgpt',
        tier: 'high-frequency',
        whyAsked: 'Shows how an AI chat product streams replies and shares limited compute.',
      },
      {
        moduleId: 'system-design/problem-breakdowns/whatsapp',
        tier: 'high-frequency',
        whyAsked: 'Chat design is a reported prompt.',
      },
      {
        moduleId: 'system-design/problem-breakdowns/job-scheduler',
        tier: 'high-frequency',
        whyAsked: 'Practices queuing and grouping work, as in batched model runs.',
      },
      {
        moduleId: 'ai-coding/patterns/data-structure-design',
        tier: 'must-know',
        whyAsked: 'The assessment asks you to build a small data store and keep extending it.',
      },
      {
        moduleId: 'behavioral/course/preparing-for-the-big-three-questions',
        tier: 'high-frequency',
        whyAsked: 'The manager conversation asks about projects, conflict and mistakes.',
      },
      {
        moduleId: 'ai-coding/fundamentals/verification-and-testing',
        tier: 'high-frequency',
        whyAsked: 'Coding work is checked by running tests, so practice writing and reading them.',
      },
    ],
  },
  {
    slug: 'anthropic/swe',
    level: 'Software Engineer',
    defaultLevelBar: 'mid',
    summary:
      'Expect a recruiter call, often a 90 minute coding assessment and a live coding screen, then an onsite with coding, system design, a hiring manager conversation and the Culture interview.',
    roundFocus: [
      'Online assessment',
      'Practical and concurrent coding',
      'System design',
      'Culture interview',
    ],
    priorityTracks: ['code', 'low-level-design', 'system-design', 'behavioral'],
    loopStages: [
      ASSESSMENT_STAGE,
      CODING_STAGE,
      DESIGN_STAGE,
      {
        ...MANAGER_CHAT_STAGE,
        format:
          'A feature you owned or a production problem you fixed is enough; you need not show company-wide strategy.',
      },
      CULTURE_STAGE,
    ],
    levelModules: [
      {
        moduleId: 'ai-coding/patterns/data-structure-design',
        tier: 'must-know',
        whyAsked: 'The assessment builds a data store level by level.',
      },
      {
        moduleId: 'low-level-design/concurrency/coordination',
        tier: 'must-know',
        whyAsked: 'Concurrent crawlers need workers that share a queue safely.',
      },
      {
        moduleId: 'low-level-design/concurrency/correctness',
        tier: 'must-know',
        whyAsked: 'Teaches how to stop two workers from handling the same item.',
      },
      {
        moduleId: 'code/breadth-first-search/graphs-overview',
        tier: 'high-frequency',
        whyAsked: 'Crawling pages is a breadth-first search over links.',
      },
      {
        moduleId: 'system-design/problem-breakdowns/web-crawler',
        tier: 'high-frequency',
        whyAsked: 'Gives the bigger picture behind the crawler coding task.',
      },
      {
        moduleId: 'system-design/problem-breakdowns/whatsapp',
        tier: 'high-frequency',
        whyAsked: 'A chat system is the reported design prompt for this level.',
      },
      {
        moduleId: 'system-design/problem-breakdowns/chatgpt',
        tier: 'high-frequency',
        whyAsked: 'Practices the design of an AI chat product.',
      },
      {
        moduleId: 'ai-coding/fundamentals/verification-and-testing',
        tier: 'high-frequency',
        whyAsked: 'You run and debug your own code under time pressure.',
      },
    ],
  },
  {
    slug: 'anthropic/senior',
    level: 'Senior SWE',
    defaultLevelBar: 'senior',
    summary:
      'Senior loops use the same stages: assessment when required, a coding screen, then coding, system design, hiring manager and Culture. Some design rounds are reviews of an existing design.',
    roundFocus: [
      'Practical and concurrent coding',
      'System design or design review',
      'Ownership in the manager interview',
      'Culture interview',
    ],
    priorityTracks: ['system-design', 'code', 'low-level-design', 'behavioral'],
    loopStages: [
      ASSESSMENT_STAGE,
      {
        ...CODING_STAGE,
        gradingSignals: [
          'Real test cases passing on multi-part problems within the hour',
          'Safe, correct concurrency',
        ],
      },
      DESIGN_STAGE,
      {
        ...MANAGER_CHAT_STAGE,
        format:
          'Have one large project ready even if no separate deep dive is scheduled: your decisions, the alternatives and how you judged success.',
      },
      CULTURE_STAGE,
    ],
    levelModules: [
      {
        moduleId: 'low-level-design/concurrency/correctness',
        tier: 'must-know',
        whyAsked: 'Infrastructure coding rounds test safe access to shared state.',
      },
      {
        moduleId: 'low-level-design/concurrency/coordination',
        tier: 'must-know',
        whyAsked: 'Covers worker pools and queues for concurrent crawling.',
      },
      {
        moduleId: 'ai-coding/patterns/data-structure-design',
        tier: 'must-know',
        whyAsked: 'Practices the multi-part data store style of task.',
      },
      {
        moduleId: 'system-design/problem-breakdowns/chatgpt',
        tier: 'must-know',
        whyAsked: 'Covers prompts, streaming replies and limited model capacity.',
      },
      {
        moduleId: 'system-design/problem-breakdowns/whatsapp',
        tier: 'high-frequency',
        whyAsked: 'Chat design is reported and tests delivery guarantees.',
      },
      {
        moduleId: 'system-design/patterns/large-blobs',
        tier: 'high-frequency',
        whyAsked: 'Sending very large model files is a reported prompt.',
      },
      {
        moduleId: 'system-design/problem-breakdowns/job-scheduler',
        tier: 'high-frequency',
        whyAsked: 'Practices batching and handing out work.',
      },
      {
        moduleId: 'ai-coding/problem-breakdowns/task-scheduler',
        tier: 'role-specific',
        whyAsked: 'A larger coding exercise where requirements keep growing.',
      },
    ],
  },
  {
    slug: 'anthropic/staff',
    level: 'Staff SWE',
    defaultLevelBar: 'staff',
    summary:
      'Staff candidates still code. Expect a screen (coding or design), then coding, system design, a project deep dive, a hiring manager conversation and Culture, sometimes split in two groups.',
    roundFocus: [
      'Hands-on coding',
      'System design',
      'Project deep dive across teams',
      'Culture interview',
    ],
    priorityTracks: ['system-design', 'code', 'low-level-design', 'behavioral'],
    loopStages: [
      ASSESSMENT_STAGE,
      {
        ...CODING_STAGE,
        format:
          'Practical tasks such as processing profiler data or building a crawler. Follow-ups get harder. You write and debug it yourself.',
      },
      {
        ...DESIGN_STAGE,
        count: '1 or more design-related sessions',
        gradingSignals: [
          'What breaks under a given failure and what gets expensive with growth',
          'Capacity and scheduling reasoning with numbers',
        ],
      },
      PROJECT_STAGE,
      MANAGER_CHAT_STAGE,
      CULTURE_STAGE,
    ],
    levelModules: [
      {
        moduleId: 'system-design/problem-breakdowns/chatgpt',
        tier: 'must-know',
        whyAsked: 'Covers serving an AI model to many users.',
      },
      {
        moduleId: 'system-design/problem-breakdowns/job-scheduler',
        tier: 'must-know',
        whyAsked: 'The source guide suggests it for work distribution and batching.',
      },
      {
        moduleId: 'system-design/problem-breakdowns/whatsapp',
        tier: 'high-frequency',
        whyAsked: 'Messaging is a reported prompt.',
      },
      {
        moduleId: 'system-design/problem-breakdowns/fb-live-comments',
        tier: 'high-frequency',
        whyAsked: 'Practices the reported livestream chat prompt.',
      },
      {
        moduleId: 'system-design/patterns/large-blobs',
        tier: 'high-frequency',
        whyAsked: 'Large model file distribution is a reported prompt.',
      },
      {
        moduleId: 'low-level-design/concurrency/correctness',
        tier: 'must-know',
        whyAsked: 'Your concurrent code must hold up even at Staff level.',
      },
      {
        moduleId: 'low-level-design/concurrency/scarcity',
        tier: 'high-frequency',
        whyAsked: 'Covers sharing a limited number of resources, such as workers or connections.',
      },
      {
        moduleId: 'ai-coding/patterns/data-structure-design',
        tier: 'high-frequency',
        whyAsked: 'Timed implementation practice if your recent work was mostly design.',
      },
      {
        moduleId: 'behavioral/course/special-interview-types',
        tier: 'must-know',
        whyAsked: 'Covers how to run a project deep dive.',
      },
    ],
  },
  {
    slug: 'anthropic/manager',
    level: 'Engineering Manager',
    defaultLevelBar: 'staff',
    summary:
      'Manager loops are mostly conversation: two hiring manager talks, people leadership, a design review, a project presentation, Culture and a short leadership chat. A weak first round can end the process.',
    roundFocus: [
      'People leadership',
      'Design review',
      'Strategy and project presentation',
      'Culture interview',
    ],
    priorityTracks: ['system-design', 'behavioral'],
    loopStages: [
      {
        name: 'Hiring manager screen',
        roundType: 'behavioral',
        durationMin: 30,
        count: '1, after the recruiter call',
        format: 'What you have led, team size, and why this company.',
        gradingSignals: ['A specific reason for wanting to work on safe AI'],
        redFlags: ['General excitement about AI and nothing more'],
      },
      {
        name: 'People and team leadership',
        roundType: 'behavioral',
        durationMin: 60,
        count: '1 round (length not confirmed)',
        format:
          'Questions tied to one team you managed: mentoring, disagreement, ambiguity, poor performance and hard feedback. Choose the team closest to this role.',
        gradingSignals: ['Detail on your own actions and what you rejected'],
        redFlags: ['Vague "we" answers'],
      },
      {
        name: 'Design review',
        roundType: 'system-design',
        durationMin: 60,
        count: '1 round (length not confirmed)',
        format:
          'You critique an existing design, for example a service that batches model requests, and suggest fixes. It is usually not designed from scratch.',
        gradingSignals: [
          'State load assumptions, do the arithmetic, then pick the simplest design that works',
          'Spot what happens when requests arrive faster than they can be served',
        ],
        redFlags: ['An elaborate design you cannot explain'],
      },
      {
        name: 'Strategy and execution',
        roundType: 'behavioral',
        durationMin: 60,
        count: '1 round with the hiring manager (length not confirmed)',
        format:
          'Priorities between research and product, sequencing a large project, a plan that was wrong.',
        gradingSignals: ['You know what projects cost and returned'],
        redFlags: ['No view on whether an investment was worth it'],
      },
      {
        ...PROJECT_STAGE,
        name: 'Technical project discussion',
        format:
          'About 20 minutes presenting one initiative you led, then questions from a small panel.',
      },
      { ...CULTURE_STAGE, count: '1 round' },
    ],
    levelModules: [
      {
        moduleId: 'behavioral/course/special-interview-types',
        tier: 'must-know',
        whyAsked: 'Covers leadership interviews and project presentations.',
      },
      {
        moduleId: 'behavioral/course/deliver-telling-a-good-story',
        tier: 'high-frequency',
        whyAsked: 'Interviewers follow up several layers deep, so stories need real detail.',
      },
      {
        moduleId: 'system-design/problem-breakdowns/chatgpt',
        tier: 'must-know',
        whyAsked: 'Practices request handling and streaming for an AI product.',
      },
      {
        moduleId: 'system-design/problem-breakdowns/job-scheduler',
        tier: 'must-know',
        whyAsked: 'Batching and queuing work is the most reported review topic.',
      },
      {
        moduleId: 'system-design/core-concepts/numbers-to-know',
        tier: 'must-know',
        whyAsked: 'The design review expects capacity arithmetic said aloud.',
      },
      {
        moduleId: 'system-design/patterns/long-running-tasks',
        tier: 'high-frequency',
        whyAsked: 'Explains queues and workers when requests take a long time.',
      },
      {
        moduleId: 'system-design/in-a-hurry/core-concepts',
        tier: 'high-frequency',
        whyAsked: 'A quick refresher if you have not designed systems recently.',
      },
      {
        moduleId: 'low-level-design/concurrency/intro',
        tier: 'role-specific',
        whyAsked: 'Crawler and concurrency topics have appeared in manager reports.',
      },
    ],
  },
];

export const ANTHROPIC_GUIDES: GuidePlaybook[] = ANTHROPIC_DELTAS.map((delta) =>
  buildCompanyGuide(ANTHROPIC_BASE, delta)
);
