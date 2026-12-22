import type { CodingSpec } from '@/content/specs/types';
import type { AlgoTrace, Frame, Tone } from '@/visuals/algo/types';

interface Input {
  friendships: string[][];
  user: string;
  k: number;
}

const calls = ({ friendships, user, k }: Input) => [
  ['FriendRecommender', 'recommend'],
  [[friendships], [user, k]],
];

const CLUB: string[][] = [['mia', 'ben'], ['mia', 'cal'], ['mia', 'dee'], ['ben', 'eli'], ['cal', 'eli'], ['dee', 'eli'], ['cal', 'fay'], ['dee', 'fay'], ['ben', 'cal'], ['dee', 'gus']];

const trace: AlgoTrace<Input> = {
  presets: [
    { label: 'Climbing club', input: { friendships: CLUB, user: 'mia', k: 2 } },
    { label: 'A tie', input: { friendships: [['ana', 'bo'], ['bo', 'zed'], ['bo', 'cy']], user: 'ana', k: 1 } },
    { label: 'Everyone is a friend', input: { friendships: [['ana', 'bo'], ['ana', 'cy'], ['bo', 'cy']], user: 'ana', k: 3 } },
  ],
  validate: ({ friendships, user, k }) => {
    if (!Array.isArray(friendships) || friendships.length > 14 || friendships.some((p) => !Array.isArray(p) || p.length !== 2 || p.some((n) => !/^[a-z]{1,6}$/.test(n))))
      return 'Use up to 14 pairs of short lowercase names.';
    if (new Set(friendships.flat()).size > 9) return 'Use at most 9 people.';
    if (!/^[a-z]{1,6}$/.test(user)) return 'The user is a short lowercase name.';
    return Number.isInteger(k) && k >= 0 && k <= 9 ? null : 'k is a whole number from 0 to 9.';
  },
  args: calls,
  frames: ({ friendships, user, k }) => {
    const frames: Frame[] = [];
    const graph = new Map<string, Set<string>>();
    for (const [a, b] of friendships) {
      if (a === b) continue;
      if (!graph.has(a)) graph.set(a, new Set());
      if (!graph.has(b)) graph.set(b, new Set());
      graph.get(a)!.add(b);
      graph.get(b)!.add(a);
    }
    const people = [...new Set([user, ...friendships.flat()])];
    const friends = graph.get(user) ?? new Set<string>();
    const tally = new Map<string, number>();

    const show = (title: string, note: string, code: Frame['code'], via: string | null, hit: string | null, picked: string[] | null = null) => {
      const tone = (p: string): Tone =>
        p === user ? 'active' : picked?.includes(p) ? 'done' : p === hit ? 'compare' : p === via ? 'alt' : friends.has(p) ? 'idle' : tally.has(p) ? 'compare' : 'mute';
      const seen = new Set<string>();
      frames.push({
        title,
        note,
        code,
        panels: [
          {
            kind: 'graph',
            label: 'Friendships (numbers are mutual friends so far)',
            nodes: people.map((p) => ({ id: p, tone: tone(p), badge: tally.has(p) ? String(tally.get(p)) : undefined })),
            edges: friendships
              .filter(([a, b]) => {
                const key = [a, b].sort().join(' ');
                if (a === b || seen.has(key)) return false;
                seen.add(key);
                return true;
              })
              .map(([a, b]) => ({ from: a, to: b, tone: (a === via && b === hit) || (b === via && a === hit) ? ('active' as Tone) : undefined })),
          },
          { kind: 'map', label: 'Candidate → mutual friends', entries: [...tally].map(([key, value]) => ({ key, value, tone: picked?.includes(key) ? ('done' as Tone) : key === hit ? ('active' as Tone) : ('idle' as Tone) })) },
        ],
        vars: { user, k },
        ...(picked ? { result: [null, picked] } : {}),
      });
    };

    show(`Who should ${user} meet?`, 'Only people two hops away can share a friend, so nobody else needs to be looked at.', { ts: 'const friends = this.graph.friendsOf(user);', py: 'friends = self.graph.friends_of(user)' }, null, null);
    for (const friend of friends) {
      show(`Walk through ${friend}`, `Every friend of ${friend} shares at least ${friend} with ${user}.`, { ts: 'for (const friend of friends) {', py: 'for friend in friends:' }, friend, null);
      for (const other of graph.get(friend)!) {
        if (other === user || friends.has(other)) continue;
        tally.set(other, (tally.get(other) ?? 0) + 1);
        show(`${other}: ${tally.get(other)} mutual`, `${friend} is a mutual friend of ${user} and ${other}. One path, one point.`, { ts: 'mutual.set(other, (mutual.get(other) ?? 0) + 1);', py: 'mutual[other] += 1' }, friend, other);
      }
    }
    const ranked = [...tally.keys()].sort((a, b) => tally.get(b)! - tally.get(a)! || (a < b ? -1 : 1));
    const picked = ranked.slice(0, k);
    show(
      picked.length ? `Suggest ${picked.join(', ')}` : 'Nobody to suggest',
      picked.length ? 'Sort by mutual count, highest first, then by name, and keep the first k.' : 'No non-friend is two hops away, so the list is empty. Do not pad it with strangers.',
      { ts: 'return ranked.slice(0, k);', py: 'return ranked[:k]' },
      null,
      null,
      picked
    );
    return frames;
  },
};

const graphPy = `class SocialGraph:
    """Undirected friendships. No duplicates, no self links."""

    def __init__(self):
        self._links = {}

    def add(self, a: str, b: str) -> None:
        if a == b:
            return
        # dicts keep insertion order, and ignore a repeated key
        self._links.setdefault(a, {})[b] = True
        self._links.setdefault(b, {})[a] = True

    def friends_of(self, user: str) -> dict:
        return self._links.get(user, {})
`;

const graphTs = `/** Undirected friendships. No duplicates, no self links. */
export class SocialGraph {
  private links = new Map<string, Set<string>>();

  add(a: string, b: string): void {
    if (a === b) return;
    if (!this.links.has(a)) this.links.set(a, new Set());
    if (!this.links.has(b)) this.links.set(b, new Set());
    this.links.get(a)!.add(b);
    this.links.get(b)!.add(a);
  }

  friendsOf(user: string): Set<string> {
    return this.links.get(user) ?? new Set();
  }
}
`;

const t = (id: string, name: string, friendships: string[][], user: string, k: number, expected: string[]) => ({
  id,
  name,
  inputDisplay: `${user}, top ${k}, ${friendships.length} pairs`,
  args: calls({ friendships, user, k }),
  expected: [null, expected],
});

const spec: CodingSpec = {
  id: 'ai-coding/problem-breakdowns/friend-recommender',
  title: 'Friend recommender',
  entryFnName: 'FriendRecommender',
  defaultLang: 'python',
  io: { className: 'FriendRecommender' },
  starterFiles: {
    python: [
      { path: 'graph.py', content: graphPy },
      {
        path: 'solution.py',
        content: `from graph import SocialGraph

class FriendRecommender:
    """Suggests people who share the most friends with a user."""

    def __init__(self, friendships: list):
        self.graph = SocialGraph()
        for a, b in friendships:
            self.graph.add(a, b)

    def add_friendship(self, a: str, b: str) -> None:
        self.graph.add(a, b)

    def recommend(self, user: str, k: int) -> list[str]:
        friends = self.graph.friends_of(user)
        mutual = Counter()
        for friend in friends:
            for other in self.graph.friends_of(friend):
                if other != user and other not in friends:
                    mutual[other] += 1

        ranked = sorted(mutual, key=lambda name: (-mutual[name], name))
        return ranked[:k]
`,
      },
    ],
    typescript: [
      { path: 'graph.ts', content: graphTs },
      {
        path: 'solution.ts',
        content: `import { SocialGraph } from './graph';

export class FriendRecommender {
  private graph = new SocialGraph();

  constructor(friendships: string[][]) {
    for (const [a, b] of friendships) this.graph.add(a, b);
  }

  addFriendship(a: string, b: string): void {
    this.graph.add(a, b);
  }

  recommend(user: string, k: number): string[] {
    const friends = this.graph.friendsOf(user);
    const mutual = new Map<string, number>();
    for (const friend of friends) {
      for (const other of this.graph.friendsOf(friend)) {
        if (other === user || friends.has(other)) continue;
        mutual.set(other, (mutual.get(other) ?? 0) + 1);
      }
    }

    const ranked = [...mutual.keys()].sort(
      (a, b) => mutual.get(b)! - mutual.get(a)! || (a < b ? -1 : 1)
    );
    return ranked.slice(0, k);
  }
}
`,
      },
    ],
  },
  testCases: [
    t('club', 'Rank by mutual count', CLUB, 'mia', 2, ['eli', 'fay']),
    t('tie', 'Tie breaks by name', [['ana', 'bo'], ['bo', 'zed'], ['bo', 'cy']], 'ana', 5, ['cy', 'zed']),
    t('dupes', 'A pair listed twice counts once', [['a', 'b'], ['b', 'a'], ['b', 'd'], ['a', 'c'], ['c', 'e'], ['e', 'a'], ['e', 'f'], ['c', 'f']], 'a', 2, ['f', 'd']),
    t('closed', 'Everyone is already a friend', [['ana', 'bo'], ['ana', 'cy'], ['bo', 'cy']], 'ana', 3, []),
    t('unknown', 'Unknown user', [['ana', 'bo']], 'zoe', 3, []),
    {
      id: 'update',
      name: 'A new friendship changes the answer',
      inputDisplay: 'recommend, add ana and cy, recommend',
      args: [['FriendRecommender', 'recommend', 'addFriendship', 'recommend'], [[[['ana', 'bo'], ['bo', 'cy'], ['cy', 'dee']]], ['ana', 3], ['ana', 'cy'], ['ana', 3]]],
      expected: [null, ['cy'], null, ['dee']],
    },
  ],
  complexity: { bruteForce: 'O(users × degree) per query', optimal: 'O(sum of friends’ degrees + c log c) per query, c candidates' },
  trace,
};

export default spec;
