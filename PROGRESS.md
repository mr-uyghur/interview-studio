# Progress

How to resume: read the goal in `CLAUDE.md`, run `pnpm install && pnpm generate:curriculum && pnpm progress`, then take
the next open item below. The table is generated from the files on disk, so it is always true.

## Lessons

<!-- table -->
**224 of 280 lessons meet the standard.**

| Section | Done | Left |
| --- | --- | --- |
| system-design/in-a-hurry | 8/8 | done |
| system-design/core-concepts | 9/9 | done |
| system-design/patterns | 7/7 | done |
| system-design/deep-dives | 15/15 | done |
| system-design/problem-breakdowns | 32/32 | done |
| system-design/in-the-wild | 6/6 | done |
| code/two-pointers | 8/8 | done |
| code/sliding-window | 7/7 | done |
| code/intervals | 6/6 | done |
| code/stack | 7/7 | done |
| code/linked-list | 6/6 | done |
| code/binary-search | 6/6 | done |
| code/heap | 6/6 | done |
| code/depth-first-search | 20/20 | done |
| code/breadth-first-search | 11/11 | done |
| code/backtracking | 8/8 | done |
| code/graphs | 8/8 | done |
| code/dynamic-programming | 12/12 | done |
| code/greedy | 6/6 | done |
| code/trie | 3/3 | done |
| code/prefix-sum | 3/3 | done |
| code/matrices | 3/3 | done |
| ai-coding/overview | 4/4 | done |
| ai-coding/fundamentals | 5/5 | done |
| ai-coding/sessions | 1/1 | done |
| ai-coding/patterns | 0/7 | write: backtracking, data-structure-design, dynamic-programming, graph-search, greedy-algorithms, string-matching, topological-sort |
| ai-coding/problem-breakdowns | 1/13 | write: card-game, connect-four, friend-recommender, inventory-packer, kitchen-orders, maximize-unique-chars, maze-solver, nonogram-solver, route-planner, spell-checker, task-scheduler, word-container |
| low-level-design/in-a-hurry | 5/5 | done |
| low-level-design/concurrency | 0/4 | write: intro, correctness, coordination, scarcity |
| low-level-design/problem-breakdowns | 1/9 | write: bookmyshow, connect-four, elevator, file-system, inventory-management, logging-service, parking-lot, rate-limiter |
| ml-system-design/in-a-hurry | 2/2 | done |
| ml-system-design/core-concepts | 4/4 | done |
| ml-system-design/problem-breakdowns | 0/3 | write: bot-detection, harmful-content, video-recommendations |
| agentic-system-design/in-a-hurry | 2/2 | done |
| agentic-system-design/core-concepts | 2/5 | write: context-engineering, rag, evals |
| agentic-system-design/problem-breakdowns | 0/4 | write: support-agent, code-review-bot, incident-investigation-agent, personal-assistant |
| behavioral/course | 0/10 | write: why-the-behavioral-matters, decode-how-behavioral-interviews-work, select-choosing-responses-strategically, deliver-telling-a-good-story, preparing-for-the-big-three-questions, answering-ai-questions, adapting-to-big-tech-behaviorals, special-interview-types, common-pitfalls, practicing |
| behavioral/workspace | 0/1 | write: story-builder |
| salary-negotiation/guide | 0/4 | write: introduction, knowing-who-youre-talking-to, compensation-breakdown, how-to-negotiate |
<!-- /table -->

## Everything else

- [x] Shared visuals: step-by-step player, 3D architecture diagrams, 3D concept scenes, widgets (`/dev/visuals`)
- [x] Automatic checks for lessons and coding specs (`pnpm check:lesson`)
- [x] Agentic System Design track added to the curriculum (it was missing)
- [ ] Remove the old two-pointer trace system (`sandbox/traces`, `ArrayPointerViz`, `traceLines.test.ts`)
- [ ] Practice: quizzes, timed mocks, code review drill
- [ ] Behavioral Story Builder screen and API
- [ ] Study path
- [ ] Quick references for the new lessons
- [ ] Final review: originality check against source pages, both themes, build

## Decisions

- Hello Interview is used as a topic list and fact check only. All wording, examples and diagrams are original.
- Not brought over: community questions and answers, user submissions, comments, live events, pricing, and anything behind
  the paywall. Lessons whose source page is partly locked say so.
