/**
 * Study paths: an order to read lessons in, grouped by the idea they share.
 * Module ids are written without their track to stay readable; `paths.test.ts` checks that each one exists.
 */
export interface PathPart {
  title: string;
  /** What this part gives you, in one line. */
  point: string;
  moduleIds: string[];
}

export interface StudyPath {
  slug: string;
  title: string;
  intro: string;
  parts: PathPart[];
}

const sd = (...ids: string[]) => ids.map((id) => `system-design/${id}`);
const code = (...ids: string[]) => ids.map((id) => `code/${id}`);
const problems = (...slugs: string[]) => slugs.map((s) => `system-design/problem-breakdowns/${s}`);

export const STUDY_PATHS: StudyPath[] = [
  {
    slug: 'system-design',
    title: 'System design from the start',
    intro: 'Each part teaches one kind of problem: the ideas first, then designs that need them. Stop after part 4 and you can already hold a mid-level interview.',
    parts: [
      { title: 'How the interview works', point: 'Know the steps before you learn the parts.', moduleIds: sd('in-a-hurry/introduction', 'in-a-hurry/how-to-prepare', 'in-a-hurry/delivery') },
      { title: 'Foundations', point: 'Requests, data and rough numbers. Everything else builds on these.', moduleIds: sd('core-concepts/networking-essentials', 'core-concepts/api-design', 'core-concepts/data-modeling', 'core-concepts/db-indexing', 'core-concepts/numbers-to-know') },
      { title: 'A first full design', point: 'Two small systems, start to finish.', moduleIds: [...problems('bitly', 'dropbox'), ...sd('patterns/large-blobs')] },
      { title: 'Many readers', point: 'Copies of data: caches, replicas and precomputed answers.', moduleIds: [...sd('core-concepts/caching', 'deep-dives/redis', 'patterns/scaling-reads'), ...problems('fb-news-feed', 'instagram', 'google-news', 'distributed-cache')] },
      { title: 'Many writers', point: 'Split the data, then live with the split.', moduleIds: [...sd('core-concepts/sharding', 'core-concepts/consistent-hashing', 'core-concepts/cap-theorem', 'patterns/scaling-writes', 'deep-dives/kafka', 'deep-dives/cassandra', 'deep-dives/dynamodb'), ...problems('ad-click-aggregator', 'top-k', 'metrics-monitoring', 'strava')] },
      { title: 'Everyone wants the same thing', point: 'Stay correct when requests collide.', moduleIds: [...sd('patterns/dealing-with-contention', 'deep-dives/postgres'), ...problems('ticketmaster', 'flash-sale', 'online-auction', 'gopuff')] },
      { title: 'Live updates', point: 'Push changes to people the moment they happen.', moduleIds: [...sd('patterns/realtime-updates'), ...problems('whatsapp', 'fb-live-comments', 'google-docs', 'online-chess', 'robinhood', 'notification-system')] },
      { title: 'Work that takes a while', point: 'Queues, workers, retries and steps that must all happen.', moduleIds: [...sd('patterns/long-running-tasks', 'patterns/multi-step-processes', 'deep-dives/temporal', 'deep-dives/change-data-capture'), ...problems('job-scheduler', 'web-crawler', 'payment-system', 'leetcode', 'youtube', 'chatgpt')] },
      { title: 'Search and maps', point: 'Find things by words, by place and by meaning.', moduleIds: [...sd('deep-dives/elasticsearch', 'deep-dives/proximity-search', 'deep-dives/vector-databases'), ...problems('fb-post-search', 'yelp', 'uber', 'tinder')] },
      { title: 'Specialist tools', point: 'Know what each one is for, and when to leave it out.', moduleIds: [...sd('deep-dives/api-gateway', 'deep-dives/flink', 'deep-dives/time-series-databases', 'deep-dives/zookeeper', 'deep-dives/data-structures-for-big-data'), ...problems('distributed-rate-limiter', 'camelcamelcamel')] },
      { title: 'How real companies did it', point: 'Six designs that had to work in production.', moduleIds: sd('in-the-wild/discord-messages-scylladb', 'in-the-wild/figma-multiplayer', 'in-the-wild/meta-zgateway-zippydb', 'in-the-wild/shopify-inventory-reservations', 'in-the-wild/slack-job-queue', 'in-the-wild/spotify-data-lake-point-queries') },
      { title: 'The night before', point: 'Short recaps only.', moduleIds: sd('in-a-hurry/core-concepts', 'in-a-hurry/key-technologies', 'in-a-hurry/patterns', 'in-a-hurry/problem-breakdowns', 'in-a-hurry/quick-references') },
    ],
  },
  {
    slug: 'dsa',
    title: 'DSA by pattern',
    intro: 'Ordered so each pattern reuses the one before. Watch the animation, then solve it yourself from a blank file the next day.',
    parts: [
      { title: 'Walk an array once', point: 'Two positions or a moving window replace a nested loop.', moduleIds: code('two-pointers/overview', 'two-pointers/two-sum', 'two-pointers/container-with-most-water', 'two-pointers/3-sum', 'two-pointers/valid-triangle-number', 'two-pointers/move-zeroes', 'two-pointers/sort-colors', 'two-pointers/trapping-rain-water', 'sliding-window/fixed-length', 'sliding-window/maximum-sum-of-subarrays-of-size-k', 'sliding-window/maximum-points-you-can-obtain-from-cards', 'sliding-window/maximum-sum-of-distinct-subarrays-with-length-k', 'sliding-window/variable-length', 'sliding-window/longest-substring-without-repeating-characters', 'sliding-window/longest-repeating-character-replacement', 'prefix-sum/overview', 'prefix-sum/count-vowels', 'prefix-sum/subarray-sum-equals-k') },
      { title: 'Order helps', point: 'Sort or halve, and most of the input stops mattering.', moduleIds: code('intervals/overview', 'intervals/can-attend-meetings', 'intervals/insert-interval', 'intervals/merge-intervals', 'intervals/non-overlapping-intervals', 'intervals/employee-free-time', 'binary-search/overview', 'binary-search/search-in-rotated-sorted-array', 'binary-search/apple-harvest', 'binary-search/minimum-shipping-capacity', 'binary-search/split-array-largest-sum', 'binary-search/kth-smallest-element-in-a-sorted-matrix') },
      { title: 'The right container', point: 'Stacks, lists, heaps and grids.', moduleIds: code('stack/overview', 'stack/valid-parentheses', 'stack/decode-string', 'stack/longest-valid-parentheses', 'stack/monotonic-stack', 'stack/daily-temperatures', 'stack/largest-rectangle-in-histogram', 'linked-list/overview', 'linked-list/linked-list-cycle', 'linked-list/palindrome-linked-list', 'linked-list/remove-nth-node-from-end-of-list', 'linked-list/swap-nodes-in-pairs', 'linked-list/reorder-list', 'heap/overview', 'heap/kth-largest-element-in-an-array', 'heap/k-closest-points-to-origin', 'heap/find-k-closest-elements', 'heap/merge-k-sorted-lists', 'heap/find-median-from-data-stream', 'matrices/spiral-matrix', 'matrices/rotate-image', 'matrices/set-matrix-zeroes') },
      { title: 'Trees', point: 'Trust the recursive call. Decide what it returns.', moduleIds: code('depth-first-search/introduction', 'depth-first-search/fundamentals', 'depth-first-search/return-values', 'depth-first-search/maximum-depth-of-binary-tree', 'depth-first-search/path-sum', 'depth-first-search/path-sum-2', 'depth-first-search/validate-binary-search-tree', 'depth-first-search/global-variables', 'depth-first-search/calculate-tilt', 'depth-first-search/diameter-of-a-binary-tree', 'depth-first-search/longest-univalue-path', 'breadth-first-search/introduction', 'breadth-first-search/fundamentals', 'breadth-first-search/level-order-sum', 'breadth-first-search/rightmost-node', 'breadth-first-search/zigzag-level-order', 'breadth-first-search/maximum-width-of-binary-tree', 'trie/overview', 'trie/implement-trie', 'trie/prefix-matching') },
      { title: 'Graphs', point: 'A tree walk plus a visited set. Then distances and order.', moduleIds: code('depth-first-search/graphs-overview', 'depth-first-search/adjacency-list', 'depth-first-search/copy-graph', 'depth-first-search/graph-valid-tree', 'depth-first-search/matrices', 'depth-first-search/flood-fill', 'depth-first-search/number-of-islands', 'depth-first-search/surrounded-regions', 'depth-first-search/pacific-atlantic-water-flow', 'breadth-first-search/graphs-overview', 'breadth-first-search/01-matrix', 'breadth-first-search/rotting-oranges', 'breadth-first-search/minimum-knight-moves', 'breadth-first-search/bus-routes', 'graphs/topological-sort', 'graphs/course-schedule', 'graphs/course-schedule-ii', 'graphs/shortest-path-algorithms', 'graphs/network-delay-time', 'graphs/path-minimum-effort', 'graphs/cheapest-flights-k-stops', 'graphs/find-city-fewest-reachable') },
      { title: 'Try every choice', point: 'Choose, explore, undo. Cut branches early.', moduleIds: code('backtracking/overview', 'backtracking/solution-space-trees', 'backtracking/subsets', 'backtracking/combination-sum', 'backtracking/generate-parentheses', 'backtracking/n-queens', 'backtracking/palindrome-partitioning', 'backtracking/word-search') },
      { title: 'Never solve it twice', point: 'Remember answers to smaller problems, or prove one choice is enough.', moduleIds: code('dynamic-programming/fundamentals', 'dynamic-programming/solving-a-question-with-dp', 'dynamic-programming/counting-bits', 'dynamic-programming/decode-ways', 'dynamic-programming/unique-paths', 'dynamic-programming/longest-increasing-subsequence', 'dynamic-programming/word-break', 'dynamic-programming/maximal-square', 'dynamic-programming/paint-house', 'dynamic-programming/paint-house-ii', 'dynamic-programming/maximum-profit-in-job-scheduling', 'dynamic-programming/minimum-window-subsequence', 'greedy/overview', 'greedy/best-time-to-buy-and-sell-stock', 'greedy/jump-game', 'greedy/jump-game-ii', 'greedy/gas-station', 'greedy/partition-labels') },
    ],
  },
];

export const getStudyPath = (slug: string): StudyPath | undefined => STUDY_PATHS.find((p) => p.slug === slug);
