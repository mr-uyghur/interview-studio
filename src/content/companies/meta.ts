import type { GuidePlaybook, LoopStage } from '../types';
import { buildCompanyGuide, type CompanyBase, type LevelDelta } from './helpers';

const META_BASE: CompanyBase = {
  company: 'Meta',
  asOf: '2026-12',
  calibrationStatus: 'verified',
  sources: [],
  behavioralRubric: {
    framework: "Behavioral round, scored against Meta's company values",
    keySignals: [
      'Resolving conflict: you face disagreements directly and try to understand the other side',
      'Driving results: you push important work forward despite obstacles',
      'Handling ambiguity: you make sound decisions without all the facts',
      'Growing: you learn from failure and feedback, and keep up with new tools, including AI',
      'Communicating: you are clear, concise and adjust to your audience',
      'The published values are Move Fast; Build Awesome Things; Live in the Future; Be Direct and Respect Your Colleagues; and Meta, Metamates, Me',
    ],
  },
  trackVariants: [
    {
      name: 'Product Architecture (product engineers)',
      description:
        'Design a product people use, such as a news feed or ticketing site. More time on APIs, data model and user flows, though you usually still design the backend.',
    },
    {
      name: 'System Design (infrastructure engineers)',
      description:
        'Design backend systems. More time on scaling, partitioning (splitting data across machines), replication (keeping copies) and failures. The two formats often overlap.',
    },
  ],
  sharedModules: [
    {
      moduleId: 'behavioral/course/adapting-to-big-tech-behaviorals',
      tier: 'must-know',
      whyAsked: 'Shows how to shape your stories for a large company that scores behavior against set values.',
    },
    {
      moduleId: 'ai-coding/fundamentals/codebase-orientation',
      tier: 'high-frequency',
      whyAsked: 'The AI-enabled coding round starts with an unfamiliar codebase spread over several files.',
    },
    {
      moduleId: 'ai-coding/fundamentals/verification-and-testing',
      tier: 'high-frequency',
      whyAsked: 'You are expected to test what the assistant writes and catch its mistakes.',
    },
  ],
};

const CODING_STAGE: LoopStage = {
  name: 'Coding without running code',
  roundType: 'coding',
  durationMin: 45,
  count: '1 round, plus a 45 minute phone screen before the onsite',
  format:
    'Usually two algorithm problems in a plain shared editor. You cannot run the code, so you trace through it by hand. That leaves under 20 minutes per problem.',
  gradingSignals: [
    'Finish both problems with efficient solutions',
    'Explain your plan before typing, then walk through your code with a sample input',
    'Handle edge cases such as empty input and duplicates without being asked',
    'State time and memory cost',
  ],
  redFlags: [
    'Spending so long on the first problem that the second is not attempted',
    'Coding in silence',
    'Bugs you only find after the interviewer points at them',
  ],
};

const AI_CODING_STAGE: LoopStage = {
  name: 'AI-enabled coding',
  roundType: 'ai-coding',
  durationMin: 60,
  count: 'Usually replaces one of the onsite coding rounds; ask your recruiter',
  format:
    'A small multi-file codebase in CoderPad with a file tree, editor and AI chat. You typically fix a bug, add a feature, then make it faster. You can run code and tests.',
  gradingSignals: [
    'Understand the code before asking the AI anything',
    'Give the AI small, clear tasks while you make the design decisions',
    'Read and test what it writes before moving on',
  ],
  redFlags: [
    'Pasting AI output you have not read',
    'Missing off-by-one errors, slow code or made-up functions from the assistant',
  ],
};

const BEHAVIORAL_STAGE: LoopStage = {
  name: 'Behavioral',
  roundType: 'behavioral',
  durationMin: 45,
  count: '1 round',
  format:
    'Questions about your past work, with detailed follow-ups on what you personally did. Expect a question about how you use AI. STAR (Situation, Task, Action, Result) helps structure answers.',
  gradingSignals: [
    'Specific stories with a measurable result',
    'Clear about your own part versus the team part',
    'Honest about what went wrong and what you changed',
  ],
  redFlags: [
    'Vague "we did it" answers',
    'Blaming others or getting defensive',
    'Stories that fall apart under follow-up questions',
  ],
};

const META_DELTAS: LevelDelta[] = [
  {
    slug: 'meta/e3',
    level: 'E3 (Entry / New Grad)',
    defaultLevelBar: 'mid',
    summary:
      'E3 is mostly about coding well and showing you can learn. Expect an online assessment, a phone screen, then two coding rounds and one behavioral round. There is no system design round.',
    roundFocus: [
      'Online assessment',
      'Coding (phone screen and 2 onsite)',
      'AI-enabled coding (some loops)',
      'Behavioral',
    ],
    priorityTracks: ['code', 'ai-coding', 'behavioral'],
    trackVariants: [],
    loopStages: [
      {
        name: 'Online assessment',
        roundType: 'coding',
        durationMin: 90,
        count: '1, before the phone screen',
        format:
          'A timed, monitored CodeSignal test: one project in four stages that build on each other, such as an in-memory database. Some candidates get four separate problems in 70 minutes instead.',
        gradingSignals: [
          'Each stage passes its tests',
          'Code that is easy to extend for the next stage',
        ],
        redFlags: [
          'Optimizing early instead of getting the current stage correct',
        ],
      },
      {
        ...CODING_STAGE,
        count: '2 onsite rounds, plus a 45 minute phone screen',
        format:
          'Plain shared editor, no running code. The phone screen usually has two medium problems; each onsite round has one or two, sometimes harder.',
      },
      {
        ...AI_CODING_STAGE,
        count: 'May replace 1 of the 2 onsite coding rounds',
      },
      BEHAVIORAL_STAGE,
    ],
    levelModules: [
      {
        moduleId: 'code/two-pointers/overview',
        tier: 'must-know',
        whyAsked: 'Arrays and strings come up often, and this pattern solves many of them in one pass.',
      },
      {
        moduleId: 'code/sliding-window/longest-substring-without-repeating-characters',
        tier: 'high-frequency',
        whyAsked: 'Teaches the moving-window idea behind many string questions.',
      },
      {
        moduleId: 'code/depth-first-search/diameter-of-a-binary-tree',
        tier: 'high-frequency',
        whyAsked: 'Tree questions are common, and this one needs both a return value and a running best.',
      },
      {
        moduleId: 'code/breadth-first-search/rightmost-node',
        tier: 'high-frequency',
        whyAsked: 'A right-side view of a tree is on the list of commonly reported Meta questions.',
      },
      {
        moduleId: 'code/heap/kth-largest-element-in-an-array',
        tier: 'high-frequency',
        whyAsked: 'A frequently reported question that tests heaps and partitioning.',
      },
      {
        moduleId: 'code/two-pointers/move-zeroes',
        tier: 'high-frequency',
        whyAsked: 'Practices rearranging an array in place without extra memory.',
      },
      {
        moduleId: 'ai-coding/overview/interview-formats',
        tier: 'role-specific',
        whyAsked: 'Explains what the AI-enabled round looks like before you meet it.',
      },
      {
        moduleId: 'behavioral/course/preparing-for-the-big-three-questions',
        tier: 'must-know',
        whyAsked: 'Prepares the common questions about conflict, failure and your best project.',
      },
    ],
  },
  {
    slug: 'meta/e4',
    level: 'E4 (Mid-Level)',
    defaultLevelBar: 'mid',
    summary:
      'E4 is the first level with a design interview. The usual onsite is one coding round, one AI-enabled coding round, one design round and one behavioral round. Design and behavioral weigh most in setting your level.',
    roundFocus: [
      'Coding without running code',
      'AI-enabled coding',
      'Product Architecture or System Design',
      'Behavioral',
    ],
    priorityTracks: ['code', 'system-design', 'ai-coding', 'behavioral'],
    loopStages: [
      {
        ...CODING_STAGE,
        format:
          'Usually two algorithm problems in a plain shared editor. You cannot run the code. Some candidates also get a 90 minute online assessment before the phone screen.',
      },
      { ...AI_CODING_STAGE, count: '1 round' },
      {
        name: 'Product Architecture or System Design',
        roundType: 'system-design',
        durationMin: 45,
        count: '1 round, type depends on your track',
        format:
          'You design a system on the Excalidraw whiteboard. Interviewers may go into details such as how an index works, and some give very little guidance.',
        gradingSignals: [
          'Agree on requirements, then reach a complete working design',
          'Sensible data model and APIs',
          'Find the main bottleneck and fix it, explaining what you give up',
        ],
        redFlags: [
          'Waiting to be prompted for each next step',
          'Naming technologies you cannot explain',
        ],
      },
      {
        ...BEHAVIORAL_STAGE,
        gradingSignals: [
          'You spotted problems, proposed fixes and saw them through',
          'You settled disagreements with evidence',
          'Your own actions and their results are clear',
        ],
        redFlags: [
          'Stories where you only followed instructions, which reads as E3',
          'Defensive about feedback',
        ],
      },
    ],
    levelModules: [
      {
        moduleId: 'system-design/in-a-hurry/delivery',
        tier: 'must-know',
        whyAsked: 'Gives you an order of steps so a 45 minute design does not run out of time.',
      },
      {
        moduleId: 'system-design/problem-breakdowns/ticketmaster',
        tier: 'must-know',
        whyAsked: 'A commonly reported prompt about stopping two people from buying the same seat.',
      },
      {
        moduleId: 'system-design/problem-breakdowns/leetcode',
        tier: 'must-know',
        whyAsked: 'Designing an online coding judge is among the most reported Meta prompts.',
      },
      {
        moduleId: 'system-design/problem-breakdowns/fb-news-feed',
        tier: 'high-frequency',
        whyAsked: 'Tests whether to build each feed when a post is written or when it is read.',
      },
      {
        moduleId: 'system-design/problem-breakdowns/instagram',
        tier: 'high-frequency',
        whyAsked: 'A reported product prompt covering photo uploads and feeds.',
      },
      {
        moduleId: 'system-design/core-concepts/api-design',
        tier: 'must-know',
        whyAsked: 'Product Architecture spends real time on endpoints and pagination.',
      },
      {
        moduleId: 'system-design/core-concepts/db-indexing',
        tier: 'high-frequency',
        whyAsked: 'Candidates report being asked how indexes actually work.',
      },
      {
        moduleId: 'code/two-pointers/overview',
        tier: 'must-know',
        whyAsked: 'A fast pattern for the array and string questions Meta asks often.',
      },
      {
        moduleId: 'code/depth-first-search/diameter-of-a-binary-tree',
        tier: 'high-frequency',
        whyAsked: 'Tree traversal questions come up often and follow this shape.',
      },
    ],
  },
  {
    slug: 'meta/e5',
    level: 'E5 (Senior)',
    defaultLevelBar: 'senior',
    summary:
      'E5 has the same round types as E4, with a higher bar. Design and behavioral decide whether you are hired at E5 or down-leveled (offered the level below).',
    roundFocus: [
      'Product Architecture or System Design',
      'Behavioral with leadership examples',
      'Coding without running code',
      'AI-enabled coding',
    ],
    priorityTracks: ['system-design', 'code', 'ai-coding', 'behavioral'],
    loopStages: [
      {
        name: 'Product Architecture or System Design',
        roundType: 'system-design',
        durationMin: 45,
        count: '1 round, weighs heavily on your level',
        format:
          'You lead a design on Excalidraw, then defend it in depth: more users, crowded data partitions, failures. Expect to do rough capacity math.',
        gradingSignals: [
          'Reach a working design early and leave time for deep dives',
          'Raise hot keys (one item getting most traffic), race conditions and failures yourself',
          'Justify each storage, cache and queue choice with numbers',
        ],
        redFlags: [
          'Boxes with no data model, sizing or failure plan',
          'The interviewer has to drag every bottleneck out of you',
        ],
      },
      CODING_STAGE,
      AI_CODING_STAGE,
      {
        ...BEHAVIORAL_STAGE,
        count: '1 round, weighs heavily on your level',
        gradingSignals: [
          'Projects that affected a whole team or more, which you drove start to finish',
          'You built agreement without having authority',
          'You can discuss a real failure and its lesson',
        ],
        redFlags: [
          'Stories limited to single tickets',
          'Avoiding your share of a missed deadline or outage',
        ],
      },
    ],
    levelModules: [
      {
        moduleId: 'system-design/in-a-hurry/delivery',
        tier: 'must-know',
        whyAsked: 'Keeps the basic design short so most of the round goes to deep dives.',
      },
      {
        moduleId: 'system-design/problem-breakdowns/ticketmaster',
        tier: 'must-know',
        whyAsked: 'A commonly reported prompt where you must handle many buyers competing for seats.',
      },
      {
        moduleId: 'system-design/problem-breakdowns/fb-news-feed',
        tier: 'must-know',
        whyAsked: 'Tests how you handle accounts with millions of followers.',
      },
      {
        moduleId: 'system-design/problem-breakdowns/leetcode',
        tier: 'high-frequency',
        whyAsked: 'Among the most reported prompts: running user code safely and at scale.',
      },
      {
        moduleId: 'system-design/problem-breakdowns/ad-click-aggregator',
        tier: 'high-frequency',
        whyAsked: 'A reported prompt about counting a heavy stream of events correctly.',
      },
      {
        moduleId: 'system-design/problem-breakdowns/top-k',
        tier: 'high-frequency',
        whyAsked: 'Ranking the most popular items over time windows is a reported question.',
      },
      {
        moduleId: 'system-design/core-concepts/sharding',
        tier: 'must-know',
        whyAsked: 'Follow-ups often ask how to split data when traffic grows a hundredfold.',
      },
      {
        moduleId: 'system-design/core-concepts/caching',
        tier: 'must-know',
        whyAsked: 'Interviewers push on how stale cached data gets removed.',
      },
      {
        moduleId: 'system-design/core-concepts/numbers-to-know',
        tier: 'high-frequency',
        whyAsked: 'You need realistic throughput and latency figures for capacity math.',
      },
      {
        moduleId: 'code/heap/kth-largest-element-in-an-array',
        tier: 'high-frequency',
        whyAsked: 'A frequently reported coding question at this level.',
      },
      {
        moduleId: 'behavioral/course/decode-how-behavioral-interviews-work',
        tier: 'high-frequency',
        whyAsked: 'Helps you pick stories that show senior-level scope.',
      },
    ],
  },
  {
    slug: 'meta/e6',
    level: 'E6 (Staff)',
    defaultLevelBar: 'staff',
    summary:
      'E6 is judged mainly on technical leadership: two design rounds, a behavioral round, one or two coding rounds and sometimes a project review. Strong coding is assumed.',
    roundFocus: [
      'Two design rounds',
      'Cross-team leadership behavioral',
      'Coding, classic and AI-enabled',
      'Project review (some loops)',
    ],
    priorityTracks: ['system-design', 'behavioral', 'code', 'ai-coding'],
    loopStages: [
      {
        name: 'Phone screen: coding and behavioral',
        roundType: 'coding',
        durationMin: 60,
        count: '1, before the onsite',
        format:
          'About 35 minutes on two medium problems without running code, then 25 minutes of behavioral questions. It can already move you to E5.',
        gradingSignals: [
          'Both problems solved while you narrate your approach',
        ],
        redFlags: [
          'Going silent, or leaving no time for the second problem',
        ],
      },
      {
        name: 'Product Architecture or System Design',
        roundType: 'system-design',
        durationMin: 45,
        count: '2 rounds, the main level signal',
        format:
          'Usually on Excalidraw. Some candidates report an AI-enabled version where you write diagrams as Mermaid text in CoderPad; confirm the tool beforehand.',
        gradingSignals: [
          'You anticipate scale, availability and latency needs without prompting',
          'You plan how the system will change and be operated',
          'You compare options and say what each one costs',
        ],
        redFlags: [
          'A senior-level list of parts with no plan for failure or migration',
          'Hand-waving how data stays consistent across regions',
        ],
      },
      {
        ...CODING_STAGE,
        count: '1 to 2 rounds; often one classic and one AI-enabled',
      },
      AI_CODING_STAGE,
      {
        ...BEHAVIORAL_STAGE,
        gradingSignals: [
          'Influence beyond your own team without formal authority',
          'You resolved conflicts between teams',
          'Clear result: who was affected and what changed',
        ],
        redFlags: [
          'Impact that stops at your own team',
        ],
      },
      {
        name: 'Project review',
        roundType: 'project-deep-dive',
        durationMin: 45,
        count: '0 to 1; often instead of a second coding round',
        format:
          'You walk through one large project, sketching its architecture while the interviewer probes decisions, cross-team work and what you would change.',
        gradingSignals: [
          'You made the key technical decisions and can explain the rejected options',
          'Measured impact',
        ],
        redFlags: [
          'A narrow project, or your own role left unclear',
        ],
      },
    ],
    levelModules: [
      {
        moduleId: 'system-design/problem-breakdowns/leetcode',
        tier: 'must-know',
        whyAsked: 'Among the most reported Staff design prompts.',
      },
      {
        moduleId: 'system-design/problem-breakdowns/ad-click-aggregator',
        tier: 'must-know',
        whyAsked: 'A reported prompt that tests stream processing, late events and accurate totals.',
      },
      {
        moduleId: 'system-design/problem-breakdowns/instagram',
        tier: 'high-frequency',
        whyAsked: 'A reported product prompt with media storage and feed trade-offs.',
      },
      {
        moduleId: 'system-design/problem-breakdowns/top-k',
        tier: 'high-frequency',
        whyAsked: 'Popular-item and leaderboard questions test approximate counting at scale.',
      },
      {
        moduleId: 'system-design/problem-breakdowns/whatsapp',
        tier: 'high-frequency',
        whyAsked: 'Chat systems are a reported prompt and test message delivery guarantees.',
      },
      {
        moduleId: 'system-design/core-concepts/consistent-hashing',
        tier: 'must-know',
        whyAsked: 'Deep dives often ask what moves when you add or lose a server.',
      },
      {
        moduleId: 'system-design/core-concepts/cap-theorem',
        tier: 'high-frequency',
        whyAsked: 'You must say what stays correct and what stays available during a network split.',
      },
      {
        moduleId: 'system-design/in-the-wild/meta-zgateway-zippydb',
        tier: 'role-specific',
        whyAsked: 'A real Meta example of routing requests to a very large key-value store.',
      },
      {
        moduleId: 'behavioral/course/special-interview-types',
        tier: 'high-frequency',
        whyAsked: 'Covers how to present one project in depth.',
      },
    ],
  },
  {
    slug: 'meta/m1',
    level: 'M1 (Engineering Manager)',
    defaultLevelBar: 'staff',
    summary:
      'M1 has a behavioral screen and a design screen, then five onsite rounds: people management, project review, behavioral, design and AI-enabled coding. Design is judged at the senior engineer (E5) bar.',
    roundFocus: [
      'People management',
      'Project review',
      'Design at the E5 bar',
      'AI-enabled coding',
      'Behavioral',
    ],
    priorityTracks: ['system-design', 'behavioral', 'ai-coding'],
    loopStages: [
      {
        name: 'People management',
        roundType: 'behavioral',
        durationMin: 45,
        count: '1 round, often decisive',
        format:
          'Real situations with your reports: underperformance, hard feedback, promotions, hiring, team conflict. Some hypothetical questions.',
        gradingSignals: [
          'You set clear expectations and act on poor performance fairly',
          'You grow people, inside and outside review cycles',
          'You can describe how you hire and onboard',
        ],
        redFlags: [
          'Textbook answers with no real case behind them',
          'Doing the work yourself instead of growing the team',
        ],
      },
      {
        name: 'Project review',
        roundType: 'project-deep-dive',
        durationMin: 45,
        count: '1 round',
        format:
          'Either one project from start to finish, or a series of project management questions: goals, plan, stakeholders, delivery, lessons.',
        gradingSignals: [
          'Your role in the success is clear',
          'You link the goals to company priorities',
        ],
        redFlags: [
          'You were mainly an implementer, not the person leading',
        ],
      },
      {
        name: 'Product Architecture or System Design',
        roundType: 'system-design',
        durationMin: 45,
        count: '1 onsite round, plus a design screen',
        format:
          'Same format and bar as a senior engineer. In some cases the task is to design an API or classes instead; follow the interviewer if they narrow the scope.',
        gradingSignals: [
          'You lead the discussion and explain trade-offs',
        ],
        redFlags: [
          'Treating design skill as something managers no longer need',
        ],
      },
      {
        ...AI_CODING_STAGE,
        count: '1 round',
        format:
          'One multi-part task in a real codebase with an AI assistant: for example fix a bug, add a feature, then handle edge cases.',
      },
      {
        ...BEHAVIORAL_STAGE,
        count: '1 onsite round, plus a behavioral screen',
        format:
          'About you more than your team: impact, conflicts with peers, ambiguity, motivation and how you act on feedback.',
      },
    ],
    levelModules: [
      {
        moduleId: 'behavioral/course/special-interview-types',
        tier: 'must-know',
        whyAsked: 'Covers leadership and project review interviews, which carry much of the decision.',
      },
      {
        moduleId: 'behavioral/course/deliver-telling-a-good-story',
        tier: 'must-know',
        whyAsked: 'Interviewers work through a checklist, so stories need to be tight.',
      },
      {
        moduleId: 'system-design/in-a-hurry/delivery',
        tier: 'must-know',
        whyAsked: 'Rebuilds the habit of running a design discussion in 45 minutes.',
      },
      {
        moduleId: 'system-design/problem-breakdowns/dropbox',
        tier: 'high-frequency',
        whyAsked: 'File sync is reported as a common manager design prompt.',
      },
      {
        moduleId: 'system-design/problem-breakdowns/leetcode',
        tier: 'high-frequency',
        whyAsked: 'Designing an online judge is a reported manager prompt.',
      },
      {
        moduleId: 'system-design/problem-breakdowns/online-auction',
        tier: 'high-frequency',
        whyAsked: 'Bidding tests how you handle many writes competing on one item.',
      },
      {
        moduleId: 'ai-coding/fundamentals/driving-the-ai',
        tier: 'high-frequency',
        whyAsked: 'Coding is AI-enabled at M1, so directing the assistant matters more than recall.',
      },
      {
        moduleId: 'ai-coding/problem-breakdowns/maze-solver',
        tier: 'role-specific',
        whyAsked: 'A practice version of a commonly reported AI-enabled coding task.',
      },
    ],
  },
];

export const META_GUIDES: GuidePlaybook[] = META_DELTAS.map((delta) =>
  buildCompanyGuide(META_BASE, delta)
);
