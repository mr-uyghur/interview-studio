# Progress

How to resume: read the goal in `CLAUDE.md`, run `pnpm install && pnpm generate:curriculum && pnpm progress`, then take
the next open item below. The table is generated from the files on disk, so it is always true.

## Lessons

<!-- table -->
**317 of 317 lessons meet the standard.**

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
| ai-coding/patterns | 7/7 | done |
| ai-coding/problem-breakdowns | 13/13 | done |
| low-level-design/in-a-hurry | 5/5 | done |
| low-level-design/concurrency | 4/4 | done |
| low-level-design/problem-breakdowns | 9/9 | done |
| ml-system-design/in-a-hurry | 2/2 | done |
| ml-system-design/core-concepts | 4/4 | done |
| ml-system-design/problem-breakdowns | 3/3 | done |
| agentic-system-design/in-a-hurry | 2/2 | done |
| agentic-system-design/core-concepts | 5/5 | done |
| agentic-system-design/problem-breakdowns | 4/4 | done |
| behavioral/course | 10/10 | done |
| behavioral/workspace | 1/1 | done |
| salary-negotiation/guide | 4/4 | done |
| articles/company-interviews | 14/14 | done |
| articles/preparation | 5/5 | done |
| articles/system-design-notes | 12/12 | done |
| articles/people-and-career | 6/6 | done |
<!-- /table -->

## Everything else

- [x] Shared visuals: step-by-step player, 3D architecture diagrams, 3D concept scenes, widgets (`/dev/visuals`)
- [x] Automatic checks for lessons and coding specs (`pnpm check:lesson`)
- [x] Agentic System Design track added to the curriculum (it was missing)
- [x] Old two-pointer trace system and the unused Ticketmaster stage removed
- [x] Practice: timed mocks, code review drills, quiz over every lesson
- [x] Behavioral story bank: screen, API, and inside the lesson
- [x] Study paths for system design and DSA (`/paths/system-design`, `/paths/dsa`)
- [x] Quick references for the new lessons
- [x] Articles track: our own short versions of the source's blog topics
- [x] Company guides rewritten and checked against the public guide pages
- [x] Every lesson compared with the public text of its source page; what could not be seen is in its `provenance`
- [x] Final review: shared-wording check against source pages, every lesson opened in a browser, samples in the light
      theme and at phone width, tests and build

Nothing is open. When Hello Interview adds pages, compare its sitemap with `scripts/generate-curriculum.mjs`.

## Decisions

- Hello Interview is used as a topic list and fact check only. All wording, examples and diagrams are original.
- Not brought over: community questions and answers, user submissions, comments, live events, pricing, and anything behind
  the paywall. Lessons whose source page is partly locked say so.
