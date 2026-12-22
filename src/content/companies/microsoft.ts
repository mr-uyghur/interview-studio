import type { GuidePlaybook } from '../types';
import { buildCompanyGuide, type CompanyBase, type LevelDelta } from './helpers';

const MICROSOFT_BASE: CompanyBase = {
  company: 'Microsoft',
  asOf: '2026-12',
  calibrationStatus: 'verified',
  sources: [],
  behavioralRubric: {
    framework: 'Behavioral questions inside each technical round, with a focus on growth mindset (learning from setbacks)',
    keySignals: [
      'Admitting a real failure and showing what you learned',
      'Resolving conflict with teammates',
      'Mentoring and leading others',
      'A specific answer to "Why Microsoft?"',
    ],
  },
  trackVariants: [
    {
      name: 'No separate behavioral round (up to L64)',
      description:
        'Each coding and design round includes behavioral questions. You are usually told the theme for each round in advance.',
    },
  ],
  sharedModules: [],
};

const MICROSOFT_DELTAS: LevelDelta[] = [
  {
    slug: 'microsoft/senior',
    level: 'Senior SWE (L63 to L64)',
    defaultLevelBar: 'senior',
    summary:
      'Expect a recruiter call, an online assessment or phone screen, then two to three coding rounds and a system design round, each with behavioral questions. Design weighs heavily on your level.',
    roundFocus: [
      'System design',
      'Coding (2 to 3 rounds)',
      'Behavioral in every round',
    ],
    priorityTracks: ['system-design', 'code', 'behavioral'],
    loopStages: [
      {
        name: 'Online assessment or phone screen',
        roundType: 'coding',
        durationMin: 90,
        count: '1 (assessment 90 minutes, or a live screen of up to 60)',
        format:
          'Most seniors get a HackerRank test: two problems, one easier and one hard, with hidden test cases and no retakes. A live screen is easier and more interactive.',
        gradingSignals: [
          'Correct on edge cases and large inputs',
        ],
        redFlags: ['A slow simple solution that times out', 'Never reaching the second problem'],
      },
      {
        name: 'Coding with behavioral',
        roundType: 'coding',
        durationMin: 45,
        count: '2 to 3 rounds of 45 to 60 minutes',
        format:
          'Data structure and algorithm problems such as trees, graphs and arrays. Start by checking the requirements and a sample input.',
        gradingSignals: [
          'Choose the right approach and explain why',
          'Correct code, then improve its speed',
          'Use feedback from the interviewer',
        ],
        redFlags: ['Coding before clarifying', 'Small bugs left unchecked'],
      },
      {
        name: 'System design with behavioral',
        roundType: 'system-design',
        durationMin: 60,
        count: '1 round, key to being hired at this level',
        format:
          'A broad prompt such as a chat app or review site. Start simple, then scale it. At this level you make reasonable assumptions instead of waiting for a full spec.',
        gradingSignals: [
          'Split the system into services and explain how they talk',
          'Handle growth with load balancing, sharding and copies',
          'Name the constraint that drives each technology choice',
        ],
        redFlags: [
          'Stalling because requirements are unclear',
          'Adding complexity before the basic data flow works',
        ],
      },
      {
        name: '"As appropriate" round (optional)',
        roundType: 'behavioral',
        durationMin: 45,
        count: '0 to 1 (length not confirmed)',
        format:
          'A senior engineer or manager discusses the team and your interests. Being invited is a good sign, but it still counts.',
        gradingSignals: ['Real interest in the work of the team'],
        redFlags: ['Relaxing as if the offer were already made'],
      },
    ],
    levelModules: [
      {
        moduleId: 'system-design/in-a-hurry/delivery',
        tier: 'must-know',
        whyAsked: 'Helps you scope a vague prompt without waiting to be led.',
      },
      {
        moduleId: 'system-design/problem-breakdowns/distributed-rate-limiter',
        tier: 'must-know',
        whyAsked: 'A reported design prompt for this level.',
      },
      {
        moduleId: 'system-design/problem-breakdowns/whatsapp',
        tier: 'must-know',
        whyAsked: 'Chat design is given as a typical prompt and is close to Teams.',
      },
      {
        moduleId: 'system-design/problem-breakdowns/top-k',
        tier: 'high-frequency',
        whyAsked: 'Finding the most popular items is a reported prompt.',
      },
      {
        moduleId: 'system-design/problem-breakdowns/yelp',
        tier: 'high-frequency',
        whyAsked: 'A review site is given as a typical prompt.',
      },
      {
        moduleId: 'system-design/core-concepts/consistent-hashing',
        tier: 'must-know',
        whyAsked: 'Needed when you explain sharding and adding servers.',
      },
      {
        moduleId: 'system-design/deep-dives/kafka',
        tier: 'high-frequency',
        whyAsked: 'Interviewers may ask why you chose one queue over another.',
      },
      {
        moduleId: 'code/linked-list/overview',
        tier: 'high-frequency',
        whyAsked: 'Underpins the reported LRU cache question.',
      },
      {
        moduleId: 'code/depth-first-search/fundamentals',
        tier: 'high-frequency',
        whyAsked: 'Saving and rebuilding a tree is a reported question.',
      },
      {
        moduleId: 'code/graphs/topological-sort',
        tier: 'high-frequency',
        whyAsked: 'Graph problems appear in both the assessment and onsite.',
      },
      {
        moduleId: 'code/dynamic-programming/solving-a-question-with-dp',
        tier: 'high-frequency',
        whyAsked: 'The harder assessment problem may need dynamic programming.',
      },
      {
        moduleId: 'behavioral/course/preparing-for-the-big-three-questions',
        tier: 'must-know',
        whyAsked: 'Failure, conflict and hardest-challenge questions are reported.',
      },
      {
        moduleId: 'behavioral/course/deliver-telling-a-good-story',
        tier: 'high-frequency',
        whyAsked: 'Keeps stories short when they share a round with coding or design.',
      },
    ],
  },
];

export const MICROSOFT_GUIDES: GuidePlaybook[] = MICROSOFT_DELTAS.map((delta) =>
  buildCompanyGuide(MICROSOFT_BASE, delta)
);
