import fs from 'node:fs';
import { registerHooks } from 'node:module';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import matter from 'gray-matter';
import { transform } from 'sucrase';

// Allow Node ESM to import pure TypeScript modules under src/content/companies/
// without duplicating data into .mjs mirror files.
registerHooks({
  resolve(specifier, context, nextResolve) {
    if (
      (specifier.startsWith('./') || specifier.startsWith('../')) &&
      !path.extname(specifier) &&
      context.parentURL?.startsWith('file:')
    ) {
      const parentDir = path.dirname(fileURLToPath(context.parentURL));
      const tsCandidate = path.resolve(parentDir, `${specifier}.ts`);
      if (fs.existsSync(tsCandidate)) {
        return { url: pathToFileURL(tsCandidate).href, shortCircuit: true };
      }
    }
    return nextResolve(specifier, context);
  },
  load(url, context, nextLoad) {
    if (url.endsWith('.ts')) {
      const source = fs.readFileSync(fileURLToPath(url), 'utf8');
      const { code } = transform(source, { transforms: ['typescript'] });
      return { format: 'module', source: code, shortCircuit: true };
    }
    return nextLoad(url, context);
  },
});

const MODALITY_3D_SLUGS = new Set([
  'consistent-hashing',
  'sharding',
  'db-indexing',
  'proximity-search',
  'vector-databases',
  'kafka',
  'flink',
  'cassandra',
  'dynamodb',
  'backtracking',
  'dynamic-programming',
  'embeddings',
]);

const TITLE_OVERRIDES = {
  'api-design': 'API Design',
  'db-indexing': 'Database Indexing',
  'cap-theorem': 'CAP Theorem',
  'api-gateway': 'API Gateway',
  'change-data-capture': 'Change Data Capture (CDC)',
  dynamodb: 'DynamoDB',
  postgresql: 'PostgreSQL',
  postgres: 'PostgreSQL',
  'time-series-databases': 'Time-Series Databases',
  'vector-databases': 'Vector Databases',
  zookeeper: 'ZooKeeper',
  'ad-click-aggregator': 'Ad Click Aggregator',
  bitly: 'Bit.ly URL Shortener',
  camelcamelcamel: 'CamelCamelCamel Price Tracker',
  chatgpt: 'ChatGPT',
  'llm-fundamentals': 'LLM Fundamentals',
  'agents-and-harnesses': 'Agents and Harnesses',
  rag: 'Retrieval (RAG)',
  'fb-live-comments': 'FB Live Comments',
  'fb-news-feed': 'FB News Feed',
  'fb-post-search': 'FB Post Search',
  gopuff: 'Gopuff Delivery',
  leetcode: 'LeetCode Judge',
  'top-k': 'Top-K Heavy Hitters',
  youtube: 'YouTube',
  'discord-messages-scylladb': 'Discord Messages (ScyllaDB)',
  'figma-multiplayer': 'Figma Multiplayer Sync',
  'meta-zgateway-zippydb': 'Meta ZGateway & ZippyDB',
  'shopify-inventory-reservations': 'Shopify Inventory Reservations',
  'slack-job-queue': 'Slack Job Queue',
  'spotify-data-lake-point-queries': 'Spotify Data Lake Point Queries',
  '3-sum': '3-Sum',
  'two-sum': 'Two Sum (Sorted)',
  '01-matrix': '01 Matrix',
  'path-sum-2': 'Path Sum II',
  'course-schedule-ii': 'Course Schedule II',
  'jump-game-ii': 'Jump Game II',
  'paint-house-ii': 'Paint House II',
  'oop-concepts': 'OOP Concepts',
  bookmyshow: 'BookMyShow',
  'why-the-behavioral-matters': 'Why Behavioral Matters',
  'preparing-for-the-big-three-questions': 'Preparing for the Big Three Questions',
  'answering-ai-questions': 'Answering AI Era Questions',
  'adapting-to-big-tech-behaviorals': 'Adapting to Big Tech Behaviorals',
};

function toTitle(slug) {
  if (TITLE_OVERRIDES[slug]) return TITLE_OVERRIDES[slug];
  return slug
    .split('-')
    .map((w) =>
      w.length <= 2 && ['ii', 'ai', 'ml'].includes(w)
        ? w.toUpperCase()
        : w.charAt(0).toUpperCase() + w.slice(1)
    )
    .join(' ');
}

const CUSTOM_OUTLINES = {
  'system-design/core-concepts/consistent-hashing': [
    'Consistent Hashing via an Example',
    'First Attempt: Simple Modulo Hashing',
    'Consistent Hashing Ring & Virtual Nodes',
    'Addressing Hot Spots (Key Salting)',
    'Data Movement in Practice',
    'Consistent Hashing in the Real World',
    'When to Use Consistent Hashing in an Interview',
  ],
  'system-design/problem-breakdowns/ticketmaster': [
    'Understanding the Problem (Functional & Non-Functional Requirements)',
    'The Set Up (Planning, Core Entities, System API)',
    'High-Level Design (View, Search, Book)',
    'Deep Dive 1: Seat Reservation Locks (Bad -> Good -> Great)',
    'Deep Dive 2: Scaling High-Traffic Event Views',
    'Deep Dive 3: Flash-Sale Virtual Waiting Queue & SSE',
    'Deep Dive 4: Low-Latency Event Search (SQL vs Elasticsearch)',
    'Deep Dive 5: Query & Edge Caching',
    'Final Design & Level Expectations (Mid-level / Senior / Staff+)',
  ],
  'code/two-pointers/overview': [
    'Two-Pointer Intuition & Core Invariant',
    'Problem: Two Sum on Sorted Arrays',
    'Eliminating Pairs in O(N) Time',
    'When to Use Converging vs Same-Direction Pointers',
    'Pattern Triggers & Edge Cases',
  ],
  'code/two-pointers/3-sum': [
    'Problem Breakdown & Reduction to Two Sum',
    'Sorting & Anchor Pointer Selection',
    'Avoiding Duplicate Triplets (Anchor & Inner Skip)',
    'Early Termination & Complexity Proof',
  ],
  'code/two-pointers/trapping-rain-water': [
    'Water Column Geometry: min(leftMax, rightMax) - height[i]',
    'O(N) Space Prefix/Suffix Arrays vs O(1) Space Two Pointers',
    'Why Moving the Smaller Wall Guarantees a Safe Bound',
    'Edge Cases & Complexity Verification',
  ],
  'system-design/problem-breakdowns/chatgpt': [
    'Understanding the Problem (Functional & Non-Functional Requirements)',
    'The Set Up (Core Entities & Streaming API)',
    'High-Level Design (Prompt -> Token Stream & Chat Persistence)',
    'Deep Dive 1: Token Streaming over SSE / WebSockets',
    'Deep Dive 2: Resuming Streams Across Reconnects & Deploys',
    'Deep Dive 3: GPU Worker Routing & KV-Cache Affinity',
    'Deep Dive 4: Fair Queuing & Tiered Rate Limiting',
    'Deep Dive 5: Long-Context Summarization & Cost Control',
    'Level Expectations (Mid-level / Senior / Staff+)',
  ],
};

function defaultOutline(track, section, slug) {
  const key = `${track}/${section}/${slug}`;
  if (CUSTOM_OUTLINES[key]) return CUSTOM_OUTLINES[key];
  if (track === 'system-design' && section === 'problem-breakdowns') {
    return [
      'Understanding the Problem (Functional & Non-Functional)',
      'The Set Up (Core Entities & API)',
      'High-Level Design',
      'Potential Deep Dives (Bad -> Good -> Great)',
      'Final Design & Level Expectations (Mid / Senior / Staff+)',
    ];
  }
  if (track === 'system-design' && section === 'deep-dives') {
    return [
      'Core Architecture & Storage / Messaging Internals',
      'Data Partitioning, Replication & Consistency Guarantees',
      'Failure Modes, Bottlenecks & Tuning Knobs',
      'When to Choose vs Alternatives in Interviews',
    ];
  }
  if (track === 'code') {
    return [
      'Pattern Recognition & Brute-Force Baseline',
      'Core Invariant & State Transition',
      'Step-by-Step Trace & Complexity Analysis',
      'Edge Cases & Implementation',
    ];
  }
  if (track === 'low-level-design') {
    return [
      'Clarifying Requirements & Extensibility Scope',
      'Core Entities, Interfaces & Class Relationships',
      'Concurrency & Thread-Safety Guarantees',
      'Implementation & Follow-up Extensions',
    ];
  }
  if (track === 'ai-coding') {
    return [
      'Codebase Orientation & Constraints',
      'Planning & Interface Decomposition',
      'Iterative AI Driving & Verification Tests',
      'Edge Cases & Refactoring Hygiene',
    ];
  }
  if (track === 'ml-system-design') {
    return [
      'Problem Framing & Business -> ML Metrics',
      'Feature Engineering & Training Data Pipeline',
      'Model Architecture (Retrieval -> Ranking -> Re-ranking)',
      'Offline/Online Evaluation, Serving Latency & Feedback Loops',
    ];
  }
  if (track === 'agentic-system-design') {
    return [
      'What the Agent Must Do and Never Do',
      'Loop, Tools and Permissions',
      'Context, Retrieval and Memory',
      'Evals, Cost and Failure Recovery',
    ];
  }
  if (track === 'behavioral') {
    return [
      'What Interviewers Evaluate (Core Signals)',
      'CARL Structuring & Scope Framing',
      'Level Calibration & Anti-Patterns',
    ];
  }
  return [
    'Core Framework & Mechanics',
    'Tactical Scripts & Scenarios',
    'Common Mistakes to Avoid',
  ];
}

function inferModality(track, section, slug) {
  if (track === 'code' || track === 'ai-coding') return 'code-sandbox';
  if (track === 'low-level-design') {
    return section === 'problem-breakdowns' || section === 'concurrency' ? 'code-sandbox' : '2d';
  }
  if (track === 'behavioral' || track === 'salary-negotiation') return 'interactive-tool';
  if (MODALITY_3D_SLUGS.has(slug)) return '3d';
  if (track === 'system-design' && (section === 'problem-breakdowns' || section === 'in-the-wild')) return 'hybrid';
  if (track === 'ml-system-design' && section === 'problem-breakdowns') return 'hybrid';
  if (track === 'agentic-system-design') return section === 'problem-breakdowns' ? 'hybrid' : '2d';
  return '2d';
}

const SD_SECTIONS = {
  'in-a-hurry': [
    'introduction',
    'how-to-prepare',
    'delivery',
    'core-concepts',
    'key-technologies',
    'patterns',
    'problem-breakdowns',
    'quick-references',
  ],
  'core-concepts': [
    'api-design',
    'caching',
    'cap-theorem',
    'consistent-hashing',
    'data-modeling',
    'db-indexing',
    'networking-essentials',
    'numbers-to-know',
    'sharding',
  ],
  patterns: [
    'dealing-with-contention',
    'large-blobs',
    'long-running-tasks',
    'multi-step-processes',
    'realtime-updates',
    'scaling-reads',
    'scaling-writes',
  ],
  'deep-dives': [
    'api-gateway',
    'cassandra',
    'change-data-capture',
    'data-structures-for-big-data',
    'dynamodb',
    'elasticsearch',
    'flink',
    'kafka',
    'postgres',
    'proximity-search',
    'redis',
    'temporal',
    'time-series-databases',
    'vector-databases',
    'zookeeper',
  ],
  'problem-breakdowns': [
    'ad-click-aggregator',
    'bitly',
    'camelcamelcamel',
    'chatgpt',
    'distributed-cache',
    'distributed-rate-limiter',
    'dropbox',
    'fb-live-comments',
    'fb-news-feed',
    'fb-post-search',
    'flash-sale',
    'google-docs',
    'google-news',
    'gopuff',
    'instagram',
    'job-scheduler',
    'leetcode',
    'metrics-monitoring',
    'notification-system',
    'online-auction',
    'online-chess',
    'payment-system',
    'robinhood',
    'strava',
    'ticketmaster',
    'tinder',
    'top-k',
    'uber',
    'web-crawler',
    'whatsapp',
    'yelp',
    'youtube',
  ],
  'in-the-wild': [
    'discord-messages-scylladb',
    'figma-multiplayer',
    'meta-zgateway-zippydb',
    'shopify-inventory-reservations',
    'slack-job-queue',
    'spotify-data-lake-point-queries',
  ],
};

const CODE_SECTIONS = {
  'two-pointers': [
    'overview',
    'two-sum',
    'container-with-most-water',
    '3-sum',
    'valid-triangle-number',
    'move-zeroes',
    'sort-colors',
    'trapping-rain-water',
  ],
  'sliding-window': [
    'fixed-length',
    'maximum-sum-of-subarrays-of-size-k',
    'maximum-points-you-can-obtain-from-cards',
    'maximum-sum-of-distinct-subarrays-with-length-k',
    'variable-length',
    'longest-substring-without-repeating-characters',
    'longest-repeating-character-replacement',
  ],
  intervals: [
    'overview',
    'can-attend-meetings',
    'insert-interval',
    'merge-intervals',
    'non-overlapping-intervals',
    'employee-free-time',
  ],
  stack: [
    'overview',
    'valid-parentheses',
    'decode-string',
    'longest-valid-parentheses',
    'monotonic-stack',
    'daily-temperatures',
    'largest-rectangle-in-histogram',
  ],
  'linked-list': [
    'overview',
    'linked-list-cycle',
    'palindrome-linked-list',
    'remove-nth-node-from-end-of-list',
    'swap-nodes-in-pairs',
    'reorder-list',
  ],
  'binary-search': [
    'overview',
    'search-in-rotated-sorted-array',
    'apple-harvest',
    'minimum-shipping-capacity',
    'split-array-largest-sum',
    'kth-smallest-element-in-a-sorted-matrix',
  ],
  heap: [
    'overview',
    'kth-largest-element-in-an-array',
    'k-closest-points-to-origin',
    'find-k-closest-elements',
    'merge-k-sorted-lists',
    'find-median-from-data-stream',
  ],
  'depth-first-search': [
    'introduction',
    'fundamentals',
    'return-values',
    'global-variables',
    'maximum-depth-of-binary-tree',
    'path-sum',
    'path-sum-2',
    'validate-binary-search-tree',
    'calculate-tilt',
    'diameter-of-a-binary-tree',
    'longest-univalue-path',
    'graphs-overview',
    'adjacency-list',
    'copy-graph',
    'graph-valid-tree',
    'matrices',
    'flood-fill',
    'number-of-islands',
    'surrounded-regions',
    'pacific-atlantic-water-flow',
  ],
  'breadth-first-search': [
    'introduction',
    'fundamentals',
    'level-order-sum',
    'rightmost-node',
    'zigzag-level-order',
    'maximum-width-of-binary-tree',
    'graphs-overview',
    '01-matrix',
    'rotting-oranges',
    'minimum-knight-moves',
    'bus-routes',
  ],
  backtracking: [
    'overview',
    'solution-space-trees',
    'subsets',
    'combination-sum',
    'generate-parentheses',
    'n-queens',
    'palindrome-partitioning',
    'word-search',
  ],
  graphs: [
    'topological-sort',
    'course-schedule',
    'course-schedule-ii',
    'shortest-path-algorithms',
    'network-delay-time',
    'path-minimum-effort',
    'cheapest-flights-k-stops',
    'find-city-fewest-reachable',
  ],
  'dynamic-programming': [
    'fundamentals',
    'solving-a-question-with-dp',
    'counting-bits',
    'decode-ways',
    'unique-paths',
    'longest-increasing-subsequence',
    'word-break',
    'maximal-square',
    'paint-house',
    'paint-house-ii',
    'maximum-profit-in-job-scheduling',
    'minimum-window-subsequence',
  ],
  greedy: [
    'overview',
    'best-time-to-buy-and-sell-stock',
    'jump-game',
    'jump-game-ii',
    'gas-station',
    'partition-labels',
  ],
  trie: ['overview', 'implement-trie', 'prefix-matching'],
  'prefix-sum': ['overview', 'count-vowels', 'subarray-sum-equals-k'],
  matrices: ['spiral-matrix', 'rotate-image', 'set-matrix-zeroes'],
};

const AI_CODING_SECTIONS = {
  overview: ['introduction', 'how-to-prepare', 'interview-formats', 'patterns'],
  fundamentals: [
    'codebase-orientation',
    'planning-your-approach',
    'driving-the-ai',
    'verification-and-testing',
    'communication',
  ],
  sessions: ['open-ended-sessions'],
  patterns: [
    'backtracking',
    'data-structure-design',
    'dynamic-programming',
    'graph-search',
    'greedy-algorithms',
    'string-matching',
    'topological-sort',
  ],
  'problem-breakdowns': [
    'battleship',
    'card-game',
    'connect-four',
    'friend-recommender',
    'inventory-packer',
    'kitchen-orders',
    'maximize-unique-chars',
    'maze-solver',
    'nonogram-solver',
    'route-planner',
    'spell-checker',
    'task-scheduler',
    'word-container',
  ],
};

const LLD_SECTIONS = {
  'in-a-hurry': ['introduction', 'delivery', 'oop-concepts', 'design-principles', 'patterns'],
  concurrency: ['intro', 'correctness', 'coordination', 'scarcity'],
  'problem-breakdowns': [
    'amazon-locker',
    'bookmyshow',
    'connect-four',
    'elevator',
    'file-system',
    'inventory-management',
    'logging-service',
    'parking-lot',
    'rate-limiter',
  ],
};

const ML_SD_SECTIONS = {
  'in-a-hurry': ['introduction', 'delivery'],
  'core-concepts': ['embeddings', 'evaluation', 'feature-engineering', 'generalization'],
  'problem-breakdowns': ['bot-detection', 'harmful-content', 'video-recommendations'],
};

const AGENTIC_SECTIONS = {
  'in-a-hurry': ['introduction', 'delivery'],
  'core-concepts': ['llm-fundamentals', 'agents-and-harnesses', 'context-engineering', 'rag', 'evals'],
  'problem-breakdowns': [
    'support-agent',
    'code-review-bot',
    'incident-investigation-agent',
    'personal-assistant',
  ],
};

const BEHAVIORAL_SECTIONS = {
  course: [
    'why-the-behavioral-matters',
    'decode-how-behavioral-interviews-work',
    'select-choosing-responses-strategically',
    'deliver-telling-a-good-story',
    'preparing-for-the-big-three-questions',
    'answering-ai-questions',
    'adapting-to-big-tech-behaviorals',
    'special-interview-types',
    'common-pitfalls',
    'practicing',
  ],
  workspace: ['story-builder'],
};

const NEGOTIATION_SECTIONS = {
  guide: [
    'introduction',
    'knowing-who-youre-talking-to',
    'compensation-breakdown',
    'how-to-negotiate',
  ],
};

const TRACK_MAP = [
  ['system-design', SD_SECTIONS],
  ['code', CODE_SECTIONS],
  ['ai-coding', AI_CODING_SECTIONS],
  ['low-level-design', LLD_SECTIONS],
  ['ml-system-design', ML_SD_SECTIONS],
  ['agentic-system-design', AGENTIC_SECTIONS],
  ['behavioral', BEHAVIORAL_SECTIONS],
  ['salary-negotiation', NEGOTIATION_SECTIONS],
];

function assignSourceUrl(track, section, slug) {
  if (track === 'system-design' && slug === 'quick-references') {
    return 'https://www.hellointerview.com/learn/system-design/in-a-hurry/patterns/quick-reference';
  }
  if (track === 'agentic-system-design' && slug === 'evals') {
    return 'https://www.hellointerview.com/learn/agentic-system-design/evals';
  }
  if (track === 'ai-coding' && section === 'sessions') {
    return 'https://www.hellointerview.com/learn/ai-coding/open-ended-sessions';
  }
  if (track === 'behavioral' && section === 'workspace') {
    return 'https://www.hellointerview.com/learn/behavioral/story-builder';
  }
  if (track === 'salary-negotiation') {
    return `https://www.hellointerview.com/learn/salary-negotiation/${slug}`;
  }
  return `https://www.hellointerview.com/learn/${track}/${section}/${slug}`;
}

/**
 * Recursively scans src/content/lessons for .mdx files and parses frontmatter
 * via gray-matter to derive live module status and metadata.
 */
function scanLiveLessons(lessonsRoot) {
  const liveById = new Map();
  if (!fs.existsSync(lessonsRoot)) return liveById;

  function walk(dir) {
    const entries = fs.readdirSync(dir, { withFileTypes: true });
    entries.sort((a, b) => a.name.localeCompare(b.name));
    for (const entry of entries) {
      const fullPath = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(fullPath);
      } else if (entry.isFile() && entry.name.endsWith('.mdx')) {
        const raw = fs.readFileSync(fullPath, 'utf8');
        const { data } = matter(raw);
        const relId = path
          .relative(lessonsRoot, fullPath)
          .replace(/\.mdx$/, '')
          .split(path.sep)
          .join('/');
        const id =
          typeof data.id === 'string' && data.id.trim().length > 0
            ? data.id.trim()
            : relId;

        const meta = {};
        if (data.tier === 1 || data.tier === 2 || data.tier === 3) {
          meta.tier = data.tier;
        }
        if (data.layout === 'editorial' || data.layout === 'coding') {
          meta.layout = data.layout;
        }
        if (typeof data.readingMinutes === 'number' && data.readingMinutes > 0) {
          meta.readingMinutes = data.readingMinutes;
        }
        liveById.set(id, meta);
      }
    }
  }

  walk(lessonsRoot);
  return liveById;
}

const repoRoot = process.cwd();
const lessonsRoot = path.join(repoRoot, 'src', 'content', 'lessons');
const liveById = scanLiveLessons(lessonsRoot);

// Collect canonical module IDs first so we can validate guide curatedModules.
const rawModules = [];
const moduleIdSet = new Set();

for (const [track, sectionsObj] of TRACK_MAP) {
  for (const [section, slugs] of Object.entries(sectionsObj)) {
    for (const slug of slugs) {
      const id = `${track}/${section}/${slug}`;
      moduleIdSet.add(id);
      rawModules.push({ track, section, slug, id });
    }
  }
}

const companiesEntryUrl = pathToFileURL(
  path.join(repoRoot, 'src', 'content', 'companies', 'index.ts')
).href;
const { ALL_COMPANY_GUIDES: guides } = await import(companiesEntryUrl);

if (!Array.isArray(guides) || guides.length !== 23) {
  throw new Error(
    `Expected 23 company playbooks from src/content/companies/index.ts, got ${guides?.length ?? 0}`
  );
}

// Build reverse index: moduleId -> ordered unique guide slugs
const companyTagsByModuleId = new Map();
const seenGuideSlugs = new Set();

for (const guide of guides) {
  if (seenGuideSlugs.has(guide.slug)) {
    throw new Error(`Duplicate guide slug "${guide.slug}"`);
  }
  seenGuideSlugs.add(guide.slug);

  if (!Array.isArray(guide.curatedModules) || guide.curatedModules.length === 0) {
    throw new Error(`Guide "${guide.slug}" has 0 curatedModules`);
  }
  if (
    guide.roundFocus.some((r) => r.toLowerCase().includes('salary negotiation')) ||
    guide.loopStages.some((s) => s.name.toLowerCase().includes('salary negotiation'))
  ) {
    throw new Error(`Guide "${guide.slug}" contains forbidden Salary Negotiation Round`);
  }

  for (const ref of guide.curatedModules) {
    if (!moduleIdSet.has(ref.moduleId)) {
      throw new Error(
        `Guide "${guide.slug}" references unknown moduleId "${ref.moduleId}"`
      );
    }
    const tags = companyTagsByModuleId.get(ref.moduleId) ?? [];
    if (!tags.includes(guide.slug)) {
      tags.push(guide.slug);
      companyTagsByModuleId.set(ref.moduleId, tags);
    }
  }
}

const modules = rawModules.map(({ track, section, slug, id }) => {
  const liveMeta = liveById.get(id);
  const isLive = Boolean(liveMeta);
  return {
    id,
    track,
    section,
    slug,
    title: toTitle(slug),
    status: isLive ? 'live' : 'indexed',
    ...(liveMeta?.tier !== undefined ? { tier: liveMeta.tier } : {}),
    ...(liveMeta?.layout !== undefined ? { layout: liveMeta.layout } : {}),
    ...(liveMeta?.readingMinutes !== undefined
      ? { readingMinutes: liveMeta.readingMinutes }
      : {}),
    modality: inferModality(track, section, slug),
    companyTags: companyTagsByModuleId.get(id) ?? [],
    levelFocus:
      track === 'system-design' && (section === 'problem-breakdowns' || section === 'in-the-wild')
        ? ['mid', 'senior', 'staff']
        : ['mid', 'senior'],
    prerequisites:
      id === 'system-design/problem-breakdowns/ticketmaster'
        ? [
            'system-design/core-concepts/consistent-hashing',
            'system-design/patterns/dealing-with-contention',
          ]
        : [],
    publicOutline: defaultOutline(track, section, slug),
    sourceUrl: assignSourceUrl(track, section, slug),
    estimatedMinutes: section === 'problem-breakdowns' ? 35 : track === 'code' ? 20 : 15,
  };
});

// Sanity-check that every guide matches >= 1 module via companyTags
for (const guide of guides) {
  const matched = modules.filter((m) => m.companyTags.includes(guide.slug));
  if (matched.length === 0) {
    throw new Error(`Guide "${guide.slug}" has 0 matching modules via reverse companyTags index`);
  }
}

const tracks = [
  {
    id: 'system-design',
    title: 'System Design',
    description:
      'In a Hurry, Core Concepts, Scaling Patterns, Deep Dives, 32 Problem Breakdowns, and 6 In-the-Wild Architectures.',
    order: 1,
    expectedCount: 77,
  },
  {
    id: 'code',
    title: 'Coding Patterns',
    description:
      '16 algorithmic pattern clusters with dual-mode trace steppers and Python/TypeScript WASM sandboxes.',
    order: 2,
    expectedCount: 120,
  },
  {
    id: 'ai-coding',
    title: 'AI-Enabled Coding',
    description:
      'Codebase orientation, driving AI pair-programming, verification tests, and 13 multi-file problem breakdowns.',
    order: 3,
    expectedCount: 30,
  },
  {
    id: 'low-level-design',
    title: 'Low-Level Design',
    description:
      'OOP foundations, concurrency correctness/coordination/scarcity, and 9 object-oriented system breakdowns.',
    order: 4,
    expectedCount: 18,
  },
  {
    id: 'ml-system-design',
    title: 'ML System Design',
    description:
      'Embeddings, feature engineering, offline/online evaluation, and ranking/safety breakdowns.',
    order: 5,
    expectedCount: 9,
  },
  {
    id: 'agentic-system-design',
    title: 'Agentic System Design',
    description:
      'LLM fundamentals, agent loops, context, retrieval and evals, plus 4 agent problem breakdowns.',
    order: 6,
    expectedCount: 11,
  },
  {
    id: 'behavioral',
    title: 'Behavioral',
    description: '10-part hiring committee course and interactive CARL Story Builder matrix.',
    order: 7,
    expectedCount: 11,
  },
  {
    id: 'salary-negotiation',
    title: 'Salary Negotiation',
    description: 'Compensation structure, leveling leverage, and multi-year offer modeling.',
    order: 8,
    expectedCount: 4,
  },
];

const practiceSurfaces = [
  {
    slug: 'system-design',
    title: 'System Design Mock',
    description:
      'Timed 45-min architecture interview with AI probing and level-calibrated rubric grading.',
    sourceUrl: 'https://www.hellointerview.com/practice/system-design',
  },
  {
    slug: 'low-level-design',
    title: 'Low-Level Design Mock',
    description:
      'Multi-file class hierarchy + concurrency follow-ups graded against SOLID & extensibility.',
    sourceUrl: 'https://www.hellointerview.com/practice/low-level-design',
  },
  {
    slug: 'ai-coding',
    title: 'AI-Coding Session',
    description:
      'Multi-file codebase task evaluating prompt orchestration, verification, and edge-case discipline.',
    sourceUrl: 'https://www.hellointerview.com/practice/ai-coding',
  },
  {
    slug: 'code-review',
    title: 'Code Review Drill',
    description:
      'Spot concurrency races, subtle off-by-ones, security bugs, and API flaws under time pressure.',
    sourceUrl: 'https://www.hellointerview.com/practice/code-review',
  },
  {
    slug: 'behavioral',
    title: 'Behavioral Mock',
    description:
      'Live follow-up probing on scope, ambiguity, and conflict using your CARL Story Bank.',
    sourceUrl: 'https://www.hellointerview.com/practice/behavioral',
  },
  {
    slug: 'quiz',
    title: 'Rapid-Fire Quiz',
    description:
      'Spaced-repetition recall drills on numbers-to-know, DB internals, and complexity traps.',
    sourceUrl: 'https://www.hellointerview.com/quiz',
  },
];

const manifest = {
  version: '2.0.0',
  totalModules: modules.length,
  tracks,
  modules,
  guides,
  practiceSurfaces,
};

const outPath = path.join(repoRoot, 'src', 'content', 'curriculum.json');
fs.mkdirSync(path.dirname(outPath), { recursive: true });
const tmpPath = `${outPath}.${process.pid}.tmp`;
fs.writeFileSync(tmpPath, JSON.stringify(manifest, null, 2) + '\n', 'utf8');
fs.renameSync(tmpPath, outPath);
console.log(
  `Generated ${modules.length} modules (${liveById.size} live MDX), ${guides.length} guides, ${practiceSurfaces.length} practice surfaces -> ${outPath}`
);
