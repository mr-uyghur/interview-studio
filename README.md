# Interview Studio

A personal, local-first study app for technical interviews. Short lessons with 3D and interactive visuals for system
design, step-by-step animations for data structures and algorithms, a Python and TypeScript sandbox, timed practice, and
spaced repetition.

The topic list follows [Hello Interview](https://www.hellointerview.com). All wording, diagrams, code and animations are
original. Every lesson says when it was checked against its source page and what could not be confirmed.

## Run it

```bash
pnpm install
pnpm setup:pyodide
pnpm dev
```

Then open http://localhost:3000. For a faster production version, use `pnpm build` and `pnpm start`.

Your progress, notes, stories and practice results live in `data/study.db` on your machine. Back up the `data` folder to
keep them.

## What is inside

| Page | What it does |
| --- | --- |
| Curriculum | 280 lessons in 8 tracks |
| Study paths | An order to read system design and DSA in |
| Practice | Timed mocks, code review drills, a quiz over every lesson, a story bank |
| Guides | Interview loops for 7 companies by level |
| Quick references | Short tables for the last day, plus your pinned notes |

## Work on it

`CLAUDE.md` explains the code, `docs/AUTHORING.md` the lesson standard, and `PROGRESS.md` what is done.

```bash
pnpm typecheck
pnpm test
pnpm build
```
