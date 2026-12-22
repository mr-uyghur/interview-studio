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

const TITLE_SMALL_WORDS = new Set(['a', 'an', 'and', 'at', 'by', 'for', 'from', 'in', 'of', 'on', 'or', 'the', 'to', 'with']);

const TITLE_OVERRIDES = {
  'knowing-who-youre-talking-to': "Knowing Who You're Talking To",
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

/** Lessons whose slug alone says too little outside their section (guides, search, reading paths). */
const TITLES_BY_ID = {
  'code/two-pointers/overview': 'Two Pointers Overview',
  'code/intervals/overview': 'Intervals Overview',
  'code/stack/overview': 'Stack Overview',
  'code/linked-list/overview': 'Linked List Overview',
  'code/binary-search/overview': 'Binary Search Overview',
  'code/heap/overview': 'Heap Overview',
  'code/backtracking/overview': 'Backtracking Overview',
  'code/greedy/overview': 'Greedy Overview',
  'code/trie/overview': 'Trie Overview',
  'code/prefix-sum/overview': 'Prefix Sum Overview',
  'code/depth-first-search/introduction': 'Depth-First Search Introduction',
  'code/breadth-first-search/introduction': 'Breadth-First Search Introduction',
  'code/depth-first-search/fundamentals': 'Depth-First Search Fundamentals',
  'code/breadth-first-search/fundamentals': 'Breadth-First Search Fundamentals',
  'code/dynamic-programming/fundamentals': 'Dynamic Programming Fundamentals',
  'code/sliding-window/fixed-length': 'Fixed-Length Sliding Window',
  'code/sliding-window/variable-length': 'Variable-Length Sliding Window',
  'code/depth-first-search/return-values': 'DFS With Return Values',
  'code/depth-first-search/global-variables': 'DFS With Global Variables',
  'code/depth-first-search/graphs-overview': 'DFS on Graphs',
  'code/breadth-first-search/graphs-overview': 'BFS on Graphs',
  'code/depth-first-search/matrices': 'DFS on Matrices',
  'system-design/in-a-hurry/introduction': 'System Design Introduction',
  'system-design/in-a-hurry/how-to-prepare': 'How to Prepare for System Design',
  'system-design/in-a-hurry/delivery': 'System Design Delivery',
  'system-design/in-a-hurry/core-concepts': 'System Design Core Concepts',
  'system-design/in-a-hurry/patterns': 'System Design Patterns',
  'system-design/in-a-hurry/problem-breakdowns': 'System Design Problems at a Glance',
  'system-design/in-a-hurry/quick-references': 'System Design Quick References',
  'ai-coding/overview/introduction': 'AI Coding Introduction',
  'ai-coding/overview/how-to-prepare': 'How to Prepare for AI Coding',
  'ai-coding/overview/patterns': 'AI Coding Patterns',
  'low-level-design/in-a-hurry/introduction': 'Low-Level Design Introduction',
  'low-level-design/in-a-hurry/delivery': 'Low-Level Design Delivery',
  'low-level-design/in-a-hurry/patterns': 'Object Design Patterns',
  'ml-system-design/in-a-hurry/introduction': 'ML System Design Introduction',
  'ml-system-design/in-a-hurry/delivery': 'ML System Design Delivery',
  'agentic-system-design/in-a-hurry/introduction': 'Agentic Design Introduction',
  'agentic-system-design/in-a-hurry/delivery': 'Agentic Design Delivery',
  'salary-negotiation/guide/introduction': 'Salary Negotiation Introduction',
  'behavioral/course/why-the-behavioral-matters': 'Why the Behavioral Round Matters',
  'behavioral/course/decode-how-behavioral-interviews-work': 'How Behavioral Interviews Work',
  'behavioral/course/select-choosing-responses-strategically': 'Choosing the Right Story',
  'behavioral/course/answering-ai-questions': 'Answering Questions About AI',
  'behavioral/course/practicing': 'Practising Behavioral Answers',
  'behavioral/course/common-pitfalls': 'Common Behavioral Mistakes',
  'behavioral/course/adapting-to-big-tech-behaviorals': 'Moving Your Stories to Big Tech',
  'behavioral/course/deliver-telling-a-good-story': 'Telling a Good Story',
};

/** Titles for the articles track, by `<section>/<slug>`. Our own wording, not the source's headlines. */
const ARTICLE_TITLES = {
  'company-interviews/google-interview-process': 'Google: From Application to Offer',
  'company-interviews/the-meta-swe-interview': 'Meta: The Software Engineer Loop',
  'company-interviews/meta-system-vs-product-design': 'Meta: System or Product Design?',
  'company-interviews/how-to-prepare-meta-pa': 'Meta: Preparing for Product Architecture',
  'company-interviews/meta-ai-enabled-coding': 'Meta: Coding With an AI Assistant',
  'company-interviews/linkedin-ai-enabled-coding': 'LinkedIn: Coding With an AI Assistant',
  'company-interviews/shopify-ai-enabled-coding': 'Shopify: Coding With an AI Assistant',
  'company-interviews/openai-coding-questions': 'OpenAI: What Coding Rounds Look Like',
  'company-interviews/companies-without-leetcode': 'Interviews Without Algorithm Puzzles',
  'company-interviews/tips-meta-em-interviews': 'Meta: Engineering Manager Interviews',
  'company-interviews/meta-people-management': 'Meta: The People Management Round',
  'company-interviews/understanding-job-levels-at-faang-companies': 'Job Levels at Big Tech Companies',
  'company-interviews/what-happens-after-the-interview': 'After Your Last Round',
  'company-interviews/team-match-survival-guide': 'Getting Through Team Match',
  'preparation/how-id-prepare': 'A Preparation Plan From Scratch',
  'preparation/prepare-as-experienced-engineer': 'Preparing as an Experienced Engineer',
  'preparation/how-to-prepare-lld': 'Preparing for Low-Level Design',
  'preparation/pattern-matching': 'Learning to Recognise Patterns',
  'preparation/dealing-with-bad-interviewers': 'When the Interviewer Is Difficult',
  'system-design-notes/the-system-design-interview-what-is-expected-at-each-level': 'What Each Level Must Show',
  'system-design-notes/system-design-requirements': 'Choosing Requirements That Matter',
  'system-design-notes/mastering-estimation': 'Estimation That Changes a Decision',
  'system-design-notes/patterns': 'Seven Patterns for Most Designs',
  'system-design-notes/networking-tricks': 'Networking Techniques for Fast Services',
  'system-design-notes/sql-vs-nosql': 'SQL or NoSQL?',
  'system-design-notes/kafka-vs-rabbitmq': 'Kafka or RabbitMQ?',
  'system-design-notes/event-driven-architecture': 'Event-Driven Architecture',
  'system-design-notes/counting-events-at-scale': 'Counting Events at Scale',
  'system-design-notes/system-design-trackers-from-netflix-ad-tracking-launch': 'Ad Event Tracking, Learned From Netflix',
  'system-design-notes/over-engineering-is-getting-you-down-levelled': 'Why Overbuilding Costs You a Level',
  'system-design-notes/staff-level-system-design': 'System Design at Staff Level',
  'people-and-career/how-behavioral-interviews-really-work': 'What Happens in a Behavioral Interview',
  'people-and-career/ace-faang-behavioral-interview': 'Behavioral Rounds at Big Tech',
  'people-and-career/story-crafting-101': 'Building a Good Story',
  'people-and-career/soft-skills-in-software-engineering': 'Soft Skills for Engineers',
  'people-and-career/startup-vs-big-tech': 'Startup or Big Tech?',
  'people-and-career/ramp-up-like-a-pro': 'Your First 90 Days',
};

function toTitle(slug) {
  if (TITLE_OVERRIDES[slug]) return TITLE_OVERRIDES[slug];
  return slug
    .split('-')
    .map((w, i, all) => {
      if (['ii', 'ai', 'ml', 'dp', 'llm', 'api', 'sql'].includes(w)) return w.toUpperCase();
      if (i > 0 && i < all.length - 1 && TITLE_SMALL_WORDS.has(w)) return w;
      return w.charAt(0).toUpperCase() + w.slice(1);
    })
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

/** Short articles on the topics of Hello Interview's public blog. */
const ARTICLE_SECTIONS = {
  'company-interviews': [
    'google-interview-process',
    'the-meta-swe-interview',
    'meta-system-vs-product-design',
    'how-to-prepare-meta-pa',
    'meta-ai-enabled-coding',
    'linkedin-ai-enabled-coding',
    'shopify-ai-enabled-coding',
    'openai-coding-questions',
    'companies-without-leetcode',
    'tips-meta-em-interviews',
    'meta-people-management',
    'understanding-job-levels-at-faang-companies',
    'what-happens-after-the-interview',
    'team-match-survival-guide',
  ],
  preparation: [
    'how-id-prepare',
    'prepare-as-experienced-engineer',
    'how-to-prepare-lld',
    'pattern-matching',
    'dealing-with-bad-interviewers',
  ],
  'system-design-notes': [
    'the-system-design-interview-what-is-expected-at-each-level',
    'system-design-requirements',
    'mastering-estimation',
    'patterns',
    'networking-tricks',
    'sql-vs-nosql',
    'kafka-vs-rabbitmq',
    'event-driven-architecture',
    'counting-events-at-scale',
    'system-design-trackers-from-netflix-ad-tracking-launch',
    'over-engineering-is-getting-you-down-levelled',
    'staff-level-system-design',
  ],
  'people-and-career': [
    'how-behavioral-interviews-really-work',
    'ace-faang-behavioral-interview',
    'story-crafting-101',
    'soft-skills-in-software-engineering',
    'startup-vs-big-tech',
    'ramp-up-like-a-pro',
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
  ['articles', ARTICLE_SECTIONS],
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
  if (track === 'articles') return `https://www.hellointerview.com/blog/${slug}`;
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
    title: TITLES_BY_ID[id] ?? ARTICLE_TITLES[`${section}/${slug}`] ?? toTitle(slug),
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
      'How to run the round, the building blocks, seven scaling patterns, and 32 full designs to walk through.',
    order: 1,
    expectedCount: 77,
  },
  {
    id: 'code',
    title: 'Coding Patterns',
    description:
      'Sixteen patterns. Each problem has a step-by-step animation and a Python and TypeScript editor.',
    order: 2,
    expectedCount: 120,
  },
  {
    id: 'ai-coding',
    title: 'AI-Enabled Coding',
    description:
      'Rounds where you may use an assistant: plan, prompt, check its work, and practise on 13 problems.',
    order: 3,
    expectedCount: 30,
  },
  {
    id: 'low-level-design',
    title: 'Low-Level Design',
    description:
      'Turning requirements into classes, writing thread-safe code, and nine worked designs.',
    order: 4,
    expectedCount: 18,
  },
  {
    id: 'ml-system-design',
    title: 'ML System Design',
    description:
      'From a product goal to data, features, a model and honest evaluation.',
    order: 5,
    expectedCount: 9,
  },
  {
    id: 'agentic-system-design',
    title: 'Agentic System Design',
    description:
      'How LLM agents work, how to test them, and four worked designs.',
    order: 6,
    expectedCount: 11,
  },
  {
    id: 'behavioral',
    title: 'Behavioral',
    description:
      'Pick your stories, tell them well, and keep them in your own story bank.',
    order: 7,
    expectedCount: 11,
  },
  {
    id: 'salary-negotiation',
    title: 'Salary Negotiation',
    description:
      'What an offer is made of, who you are talking to, and how to ask for more.',
    order: 8,
    expectedCount: 4,
  },
  {
    id: 'articles',
    title: 'Articles',
    description:
      'Short reads: how company loops work, how to prepare, system design judgement, and life after the offer.',
    order: 9,
    expectedCount: 37,
  },
];

const practiceSurfaces = [
  {
    slug: 'system-design',
    title: 'System Design Mock',
    description:
      'A timed design round: phases, notes, surprise requirements, then score yourself against the level bar.',
    sourceUrl: 'https://www.hellointerview.com/practice/system-design',
  },
  {
    slug: 'low-level-design',
    title: 'Low-Level Design Mock',
    description:
      'Design the classes for one problem, then see whether a new requirement breaks them.',
    sourceUrl: 'https://www.hellointerview.com/practice/low-level-design',
  },
  {
    slug: 'ai-coding',
    title: 'AI-Coding Session',
    description:
      'A timed session with your own AI assistant: plan, prompt, verify, and stay in charge.',
    sourceUrl: 'https://www.hellointerview.com/practice/ai-coding',
  },
  {
    slug: 'code-review',
    title: 'Code Review Drill',
    description:
      'Read a change, flag the lines you would block, and see what you missed.',
    sourceUrl: 'https://www.hellointerview.com/practice/code-review',
  },
  {
    slug: 'behavioral',
    title: 'Behavioral Mock',
    description:
      'One question, your own story, and the follow-ups that usually come next.',
    sourceUrl: 'https://www.hellointerview.com/practice/behavioral',
  },
  {
    slug: 'quiz',
    title: 'Rapid-Fire Quiz',
    description:
      'Fast recall across every lesson, with a pile for the ones you got wrong.',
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
