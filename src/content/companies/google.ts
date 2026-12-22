import type { GuidePlaybook, LoopStage } from '../types';
import { buildCompanyGuide, type CompanyBase, type LevelDelta } from './helpers';

const GOOGLE_BASE: CompanyBase = {
  company: 'Google',
  asOf: '2026-12',
  calibrationStatus: 'verified',
  sources: [],
  behavioralRubric: {
    framework: 'Googleyness and leadership: past examples plus "what would you do" scenarios',
    keySignals: [
      'Coping well with ambiguity',
      'Welcoming feedback and admitting when you are wrong',
      'Challenging the way things are done, constructively',
      'Putting the user first',
      'Doing the right thing',
      'Caring about your team',
    ],
  },
  trackVariants: [
    {
      name: 'Hiring committee, then team matching',
      description:
        'A committee that did not interview you decides from the written feedback. You also need a team to take you. The order varies, especially in Europe.',
    },
    {
      name: 'Google Hiring Assessment (GHA)',
      description:
        'An online questionnaire on work style, usually 30 to 45 minutes, with no coding. Answer honestly: failing it can block you for 6 months.',
    },
  ],
  sharedModules: [
    {
      moduleId: 'behavioral/course/adapting-to-big-tech-behaviorals',
      tier: 'must-know',
      whyAsked: 'Helps you prepare both past examples and hypothetical questions.',
    },
    {
      moduleId: 'behavioral/course/deliver-telling-a-good-story',
      tier: 'high-frequency',
      whyAsked: 'Stories where something went wrong need a clear, honest structure.',
    },
  ],
};

const BEHAVIORAL_STAGE: LoopStage = {
  name: 'Googleyness and leadership',
  roundType: 'behavioral',
  durationMin: 45,
  count: '1 round',
  format:
    '"Googleyness" is Google\'s word for culture fit. Questions cover past situations and hypothetical ones.',
  gradingSignals: [
    'Ownership beyond your assigned tasks',
    'Stories where something went wrong and you learned from it',
    'Decisions tied to what users needed',
  ],
  redFlags: [
    'Speaking badly of former colleagues',
    'Stories where you were the lone hero',
  ],
};

const GOOGLE_DELTAS: LevelDelta[] = [
  {
    slug: 'google/l4',
    level: 'L4 (SWE III / Mid-Level)',
    defaultLevelBar: 'mid',
    summary:
      'L4 is mostly coding: a phone screen, then two or three onsite coding rounds and one behavioral round. There is no separate system design round.',
    roundFocus: [
      'Coding and algorithms',
      'Googleyness and leadership',
      'Hiring assessment before interviews',
    ],
    priorityTracks: ['code', 'behavioral'],
    loopStages: [
      {
        name: 'Technical phone screen',
        roundType: 'coding',
        durationMin: 45,
        count: '1, sometimes a second',
        format:
          '45 to 60 minutes in a shared editor with syntax coloring. You cannot run code and AI tools are banned. Usually one or two medium problems.',
        gradingSignals: [
          'Ask about inputs and edge cases before coding',
          'Explain the approach, then write clean code',
        ],
        redFlags: ['Coding without saying what you are doing'],
      },
      {
        name: 'Onsite coding',
        roundType: 'coding',
        durationMin: 45,
        count: '2 to 3 rounds',
        format:
          'Usually one harder problem per round, with follow-ups that add constraints. At least one in-person round is often required now.',
        gradingSignals: [
          'Compare a simple solution with a better one and state the cost of each',
          'Correct, readable code checked by hand',
          'Adapt when a follow-up changes the rules',
        ],
        redFlags: [
          'Unable to change approach when the first data structure stops fitting',
        ],
      },
      BEHAVIORAL_STAGE,
    ],
    levelModules: [
      {
        moduleId: 'code/depth-first-search/number-of-islands',
        tier: 'must-know',
        whyAsked: 'Grid search questions, including island counting, are often reported.',
      },
      {
        moduleId: 'code/intervals/merge-intervals',
        tier: 'must-know',
        whyAsked: 'A commonly reported question about combining overlapping ranges.',
      },
      {
        moduleId: 'code/graphs/course-schedule-ii',
        tier: 'high-frequency',
        whyAsked: 'Tests ordering tasks with dependencies and detecting cycles.',
      },
      {
        moduleId: 'code/binary-search/overview',
        tier: 'must-know',
        whyAsked: 'Covers searching sorted data and searching for the best possible value.',
      },
      {
        moduleId: 'code/dynamic-programming/solving-a-question-with-dp',
        tier: 'high-frequency',
        whyAsked: 'Gives a method for problems built from smaller repeated subproblems.',
      },
      {
        moduleId: 'code/dynamic-programming/word-break',
        tier: 'high-frequency',
        whyAsked: 'A good test of memoization, which means saving answers you already computed.',
      },
      {
        moduleId: 'code/sliding-window/variable-length',
        tier: 'high-frequency',
        whyAsked: 'A common pattern for longest or shortest stretch questions.',
      },
      {
        moduleId: 'code/heap/overview',
        tier: 'high-frequency',
        whyAsked: 'Heaps answer "top k" and "next smallest" questions quickly.',
      },
      {
        moduleId: 'code/trie/implement-trie',
        tier: 'role-specific',
        whyAsked: 'Tries help with prefix matching, such as routing web paths.',
      },
    ],
  },
  {
    slug: 'google/l5',
    level: 'L5 (Senior SWE)',
    defaultLevelBar: 'senior',
    summary:
      'L5 adds system design. Expect two coding screens (one is sometimes swapped for behavioral), then two coding rounds, one design round, one domain or extra coding round, and one behavioral round.',
    roundFocus: [
      'Coding and algorithms',
      'System design',
      'Domain knowledge or extra coding',
      'Googleyness and leadership',
    ],
    priorityTracks: ['code', 'system-design', 'behavioral'],
    loopStages: [
      {
        name: 'System design',
        roundType: 'system-design',
        durationMin: 45,
        count: '1 round',
        format:
          'A deliberately vague prompt for a large system. Interviewers often want to hear how a database or queue works inside, not just a product name. Depth varies a lot.',
        gradingSignals: [
          'Clarify requirements first',
          'Cover the whole design early, then go deep where asked',
          'Explain what each choice costs',
        ],
        redFlags: [
          'Reciting a memorized design that ignores the constraints',
          'Missing single points of failure',
        ],
      },
      {
        name: 'Coding and algorithms',
        roundType: 'coding',
        durationMin: 45,
        count: '2 screens and 2 onsite rounds',
        format:
          'Shared editor or whiteboard without running code. Onsite problems are harder and code quality counts more. Ask whether your onsite is in person.',
        gradingSignals: [
          'Code another engineer could maintain',
          'Solve the problem fully, with at most a hint or two',
        ],
        redFlags: ['Long silences, or missed edge cases'],
      },
      {
        name: 'Role-related knowledge (RRK) or extra coding',
        roundType: 'project-deep-dive',
        durationMin: 45,
        count: '1 round',
        format:
          'RRK is a discussion of your specialty (backend, mobile, ML, infrastructure) based on your own projects. Without that track you get another coding round.',
        gradingSignals: ['Deep knowledge backed by things you built'],
        redFlags: ['Bluffing about tools you have only read about'],
      },
      {
        ...BEHAVIORAL_STAGE,
        format:
          'Past and hypothetical situations, with more weight on leading without authority. The source guide calls it central to setting your level.',
        gradingSignals: [
          'You led work that spanned teams',
          'You mentored others',
          'You learned from a real failure',
        ],
        redFlags: ['Scope limited to tasks handed to you'],
      },
    ],
    levelModules: [
      {
        moduleId: 'system-design/in-a-hurry/delivery',
        tier: 'must-know',
        whyAsked: 'Gives you a plan for turning a vague prompt into a design in 45 minutes.',
      },
      {
        moduleId: 'system-design/problem-breakdowns/distributed-cache',
        tier: 'must-know',
        whyAsked: 'A reported Google prompt, and it needs you to explain internals.',
      },
      {
        moduleId: 'system-design/problem-breakdowns/metrics-monitoring',
        tier: 'must-know',
        whyAsked: 'Monitoring a large fleet of machines is a reported prompt.',
      },
      {
        moduleId: 'system-design/problem-breakdowns/top-k',
        tier: 'high-frequency',
        whyAsked: 'Trending hashtags is a reported question that needs streaming counts.',
      },
      {
        moduleId: 'system-design/problem-breakdowns/distributed-rate-limiter',
        tier: 'high-frequency',
        whyAsked: 'Practices shared state across many servers, as in a blocklist service.',
      },
      {
        moduleId: 'system-design/core-concepts/consistent-hashing',
        tier: 'must-know',
        whyAsked: 'Explains how to spread data across servers that come and go.',
      },
      {
        moduleId: 'system-design/core-concepts/db-indexing',
        tier: 'high-frequency',
        whyAsked: 'Prepares you to explain storage from first principles.',
      },
      {
        moduleId: 'system-design/core-concepts/cap-theorem',
        tier: 'high-frequency',
        whyAsked: 'Covers the choice between consistency and availability when the network fails.',
      },
      {
        moduleId: 'code/intervals/merge-intervals',
        tier: 'high-frequency',
        whyAsked: 'A commonly reported screening question.',
      },
      {
        moduleId: 'code/depth-first-search/number-of-islands',
        tier: 'high-frequency',
        whyAsked: 'Island-style grid searches are reported at this level.',
      },
      {
        moduleId: 'code/graphs/topological-sort',
        tier: 'high-frequency',
        whyAsked: 'Dependency ordering and cycle detection appear in reported questions.',
      },
    ],
  },
  {
    slug: 'google/l6',
    level: 'L6 (Staff SWE)',
    defaultLevelBar: 'staff',
    summary:
      'L6 usually has two coding screens, then coding, two system design rounds, a domain round and a behavioral round. Design and leadership weigh most. Loops vary a lot.',
    roundFocus: [
      'Two system design rounds',
      'Role-related knowledge',
      'Leadership and Googleyness',
      'Coding',
    ],
    priorityTracks: ['system-design', 'behavioral', 'code'],
    loopStages: [
      {
        name: 'System design',
        roundType: 'system-design',
        durationMin: 60,
        count: '2 rounds (some loops have 3)',
        format:
          'Large systems such as global chat or storage across regions. You are expected to raise scale, availability, latency and future change yourself.',
        gradingSignals: [
          'Multi-region design with clear consistency rules',
          'Failure modes, security and cost raised without prompting',
          'A plan for how the system will grow',
        ],
        redFlags: [
          'A senior-level design that never leaves one data center',
        ],
      },
      {
        name: 'Coding and algorithms',
        roundType: 'coding',
        durationMin: 45,
        count: '2 screens and 1 to 2 onsite rounds',
        format:
          'Plain shared editor without running code. The problems are similar to lower levels, but polish and clarity are judged harder.',
        gradingSignals: ['Clean, correct code with the trade-offs explained'],
        redFlags: ['Rusty implementation or unsure complexity analysis'],
      },
      {
        name: 'Role-related knowledge (RRK)',
        roundType: 'project-deep-dive',
        durationMin: 45,
        count: '1 round, 45 to 60 minutes',
        format:
          'A senior engineer in your area probes past decisions and new scenarios.',
        gradingSignals: [
          'You explain why you chose a design and how you checked it',
        ],
        redFlags: ['Surface answers that break under follow-ups'],
      },
      {
        ...BEHAVIORAL_STAGE,
        format:
          'Often the deciding round. It centers on influence across teams, mentoring and Googleyness.',
        gradingSignals: [
          'You led work across several teams',
          'You built agreement among senior people',
        ],
        redFlags: ['Impact that stays inside one team, which points to L5'],
      },
    ],
    levelModules: [
      {
        moduleId: 'system-design/problem-breakdowns/metrics-monitoring',
        tier: 'must-know',
        whyAsked: 'Server health monitoring is a reported Staff prompt.',
      },
      {
        moduleId: 'system-design/problem-breakdowns/top-k',
        tier: 'must-know',
        whyAsked: 'Trending hashtags is a reported prompt with hard scaling trade-offs.',
      },
      {
        moduleId: 'system-design/problem-breakdowns/whatsapp',
        tier: 'high-frequency',
        whyAsked: 'Global chat tests delivery and ordering across regions.',
      },
      {
        moduleId: 'system-design/problem-breakdowns/distributed-cache',
        tier: 'high-frequency',
        whyAsked: 'Probes replication, invalidation and what happens when a node dies.',
      },
      {
        moduleId: 'system-design/core-concepts/consistent-hashing',
        tier: 'must-know',
        whyAsked: 'Staff deep dives ask how to rebalance data and split busy partitions.',
      },
      {
        moduleId: 'system-design/core-concepts/cap-theorem',
        tier: 'must-know',
        whyAsked: 'Designs across regions force you to choose what stays consistent.',
      },
      {
        moduleId: 'system-design/deep-dives/zookeeper',
        tier: 'role-specific',
        whyAsked: 'Explains how servers agree on a leader and share configuration.',
      },
      {
        moduleId: 'code/graphs/topological-sort',
        tier: 'high-frequency',
        whyAsked: 'Ordering dependencies is behind a reported Staff coding question.',
      },
      {
        moduleId: 'code/depth-first-search/number-of-islands',
        tier: 'high-frequency',
        whyAsked: 'Grid search is a reported question you should write quickly.',
      },
      {
        moduleId: 'behavioral/course/special-interview-types',
        tier: 'high-frequency',
        whyAsked: 'Helps you present past projects in depth for the domain round.',
      },
    ],
  },
  {
    slug: 'google/manager',
    level: 'Engineering Manager (L6)',
    defaultLevelBar: 'staff',
    summary:
      'Manager loops center on design and leadership. A code review round usually replaces coding. A typical onsite has two design, one code review and two leadership rounds; ask which rounds you will get.',
    roundFocus: [
      'Two system design rounds',
      'Code review',
      'People management',
      'Behavioral and Googleyness',
    ],
    priorityTracks: ['system-design', 'behavioral'],
    loopStages: [
      {
        name: 'Coding phone screen',
        roundType: 'coding',
        durationMin: 45,
        count: '0 to 1; often skipped now',
        format: '45 to 60 minutes, one or two algorithm problems of about medium difficulty.',
        gradingSignals: ['Clean, testable code and clear reasoning'],
        redFlags: ['Jumping into code without a plan'],
      },
      {
        name: 'System design',
        roundType: 'system-design',
        durationMin: 60,
        count: 'Usually 2 rounds',
        format:
          'Large systems, with extra attention to monitoring, rollout and which team owns each part.',
        gradingSignals: [
          'You lead from requirements to detail',
          'You consider how teams will build and run it',
        ],
        redFlags: ['No plan for failures or operations'],
      },
      {
        name: 'Code review',
        roundType: 'code-review',
        durationMin: 45,
        count: '1 round (some teams offer coding instead)',
        format:
          'You are told what a system does and how it is called, then read its code and find bugs, improvements and scaling risks.',
        gradingSignals: [
          'Real bugs first, style later',
          'Comments tied to how the system is used',
        ],
        redFlags: ['Only nitpicking names and formatting'],
      },
      {
        ...BEHAVIORAL_STAGE,
        name: 'People management and behavioral',
        count: '2 rounds',
        format:
          'Coaching, hard feedback, conflict, incidents and one project in depth. One source report puts the behavioral slot at 30 minutes.',
        gradingSignals: [
          'You developed people and handled underperformance',
          'You credit the team while owning your decisions',
        ],
        redFlags: ['Avoiding hard feedback'],
      },
    ],
    levelModules: [
      {
        moduleId: 'behavioral/course/special-interview-types',
        tier: 'must-know',
        whyAsked: 'Covers leadership interviews and project deep dives.',
      },
      {
        moduleId: 'system-design/in-a-hurry/delivery',
        tier: 'must-know',
        whyAsked: 'Keeps you in control of a 60 minute design discussion.',
      },
      {
        moduleId: 'system-design/problem-breakdowns/metrics-monitoring',
        tier: 'must-know',
        whyAsked: 'Server health monitoring is a reported manager prompt.',
      },
      {
        moduleId: 'system-design/problem-breakdowns/top-k',
        tier: 'high-frequency',
        whyAsked: 'Leaderboards are reported and test fast ranking of changing scores.',
      },
      {
        moduleId: 'system-design/in-a-hurry/core-concepts',
        tier: 'high-frequency',
        whyAsked: 'A refresher on the building blocks before two design rounds.',
      },
      {
        moduleId: 'system-design/patterns/scaling-reads',
        tier: 'high-frequency',
        whyAsked: 'Most large prompts need copies, caches or a content delivery network.',
      },
      {
        moduleId: 'system-design/patterns/multi-step-processes',
        tier: 'high-frequency',
        whyAsked: 'Helps you reason about partial failures and recovery.',
      },
      {
        moduleId: 'low-level-design/concurrency/correctness',
        tier: 'role-specific',
        whyAsked: 'Race conditions are a serious bug to catch in code review.',
      },
    ],
  },
];

export const GOOGLE_GUIDES: GuidePlaybook[] = GOOGLE_DELTAS.map((delta) =>
  buildCompanyGuide(GOOGLE_BASE, delta)
);
