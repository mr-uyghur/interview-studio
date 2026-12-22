# Interview Studio: guide for AI agents

Single-user, local-first study app for technical interviews: MDX lessons, interactive simulations, an in-browser
Python/TypeScript sandbox, spaced repetition with notes, and company interview playbooks. There is no auth, no remote
backend and no LLM integration. State lives in one local SQLite file.

**Source and focus**: the curriculum is based on [Hello Interview](https://www.hellointerview.com). The owner's main focus
is system design and DSA (`system-design` and `code` tracks); the other tracks are welcome but secondary. Module ids and
sections follow Hello Interview's URLs, and each module's `sourceUrl` points to its source page.

## The goal (set by the owner; keep working towards it)

> Hello Interview (hellointerview.com) is the source. This repo is my personalized version of it: condensed, visual, and
> easier to understand, with 3D and interactive visuals for system design and step-by-step animations for DSA.
> Finish it. Everything on Hello Interview is in scope, system design and DSA first. Bring the long, text-heavy lessons
> we already have up to the same standard. Use original wording, and label anything you couldn't confirm from the source.

Working method: one lead agent plans, owns every shared file, reviews, commits and pushes. Subagents (Sonnet is fine)
work in parallel, each on its own section, and create only lesson and spec files. **`PROGRESS.md` says what is done and
what is next; `docs/AUTHORING.md` is the standard every lesson must meet.** "Source" means topic list and fact check:
never copy or closely paraphrase its text, and never work around its paywall.

Stack: Next.js 16 App Router, React 19, strict TypeScript, Tailwind v4, Drizzle + better-sqlite3, pnpm.
Import alias: `@/*` → `src/*`.

Read this first, then open only the files your task touches. If you change something described here, update this file.

## Commands

| Task | Command |
| --- | --- |
| Install | `pnpm install` |
| Stage Python runtime into `public/pyodide/` (gitignored) | `pnpm setup:pyodide` |
| Dev server | `pnpm dev` |
| Regenerate `curriculum.json` and the spec registry | `pnpm generate:curriculum` |
| Check lessons and run their code and animations | `pnpm check:lesson <module id or section>` |
| Screenshot lessons (needs a dev server and Playwright) | `pnpm shoot <module id> --out <dir> [--theme light]` |
| Refresh the table in `PROGRESS.md` | `pnpm progress` |
| Typecheck / tests / build | `pnpm typecheck` / `pnpm test` / `pnpm build` |
| One test file | `pnpm vitest run src/study-state/__tests__/study.test.ts` |

- Before finishing, run `typecheck` and `test`; also run `build` for routing, MDX-loading or RSC changes. There is no
  linter and no CI config.
- **Set `STUDY_DB_PATH` to a temp file (or `:memory:`) for ad-hoc scripts and browser runs.** Otherwise you write to
  the user's real study data in `data/study.db`.
- Known-working Node: 22.24. The generator needs `registerHooks` from `node:module`, so older versions may fail.
- `next/font/google` fetches fonts, so a clean build needs network access. Without `setup:pyodide`, the Python worker
  falls back to the jsDelivr CDN. The Monaco editor always loads from jsDelivr.

## Map

```
scripts/generate-curriculum.mjs   Source of truth for module ids, tracks, titles, outlines, practice surfaces
public/workers/{js,py}-worker.js  Sandbox runtimes: plain JS, not bundled or typechecked
src/app/                          Routes and /api/study/* handlers
src/components/                   App shell, page clients, the two lesson layouts
  AppProvider.tsx                 Client contexts, theme, keyboard shortcuts
  editorial/                      MDX component map, Section, InlineStageSlot, lesson contexts
  practice/                       Mock, quiz, code review and story bank screens
  PathView.tsx                    Study path cards and page
src/content/                      Pure data + loaders
  types.ts                        Core types and Zod frontmatter schema
  curriculum.json                 GENERATED, never hand-edit; read it through curriculum.ts
  mdx.ts                          Server-only MDX loader
  lessons/<module id>.mdx         Lesson bodies
  specs/<module id>.ts            Coding specs (solutions, tests, animation); specs/registry.generated.ts is GENERATED
  stages/*.stage.tsx              Simulation plugins, registered in stages/registry.ts
  companies/*.ts                  Playbooks: one company base + per-level deltas (helpers.ts merges them)
  practice/                       Mock prompts, code review drills, behavioral questions
  paths.ts                        Reading order for system design and DSA (STUDY_PATHS)
  quick-references.ts             Cheat-sheet cards; rows link to lessons through moduleId
src/visuals/                      Everything lessons draw with (see /dev/visuals on a dev server)
  algo/                           Step-by-step player: frame format, panels, <StepPlayer>, <AlgoTrace>
  arch/                           <ArchFlow>: architecture diagram in 3D and flat, with stages and request flows
  scenes/                         <Concept3D>: ready-made 3D experiments (B-tree, quorum, Kafka log…)
  widgets/                        Estimator, Approaches, SequencePlayer, StateFlow, FlipCards…
  kit3d.tsx                       3D building blocks, labels, automatic camera framing
  Inline.tsx                      Renders `code`, **bold** and internal links in text props
src/sandbox/                      Monaco workspace, worker client, transpile step, test harness, blank exercises
src/test/                         Test helpers: run a spec through the real worker code and python3
src/simulations/                  Consistent-hashing stage and its math, shared 3D canvas, stage chrome
src/study-state/                  SQLite repository, schema, SRS math, API guards, client hook
```

Largest files, worth grepping instead of reading whole: `curriculum.json` (~10k lines), `generate-curriculum.mjs`,
`sqliteRepository.ts`, `CodeWorkspace.tsx`, `companies/*.ts`.

## Core concepts

- **Module id** is `<track>/<section>/<slug>`, e.g. `code/two-pointers/3-sum`. The same string keys the MDX path, the
  frontmatter `id`, the coding spec, playbook references and DB rows. Renaming one orphans saved user data.
- **Status**: 317 modules in 9 tracks, all with finished lessons; `PROGRESS.md` has the table. A module without an MDX
  file would be `indexed` and render `PlannedModuleView` from its outline.
- **Guide / lens**: 23 playbooks across 7 companies, with slugs like `google/l4`. The active one is a user preference;
  it sets the default level bar and highlights modules. A module's `companyTags` are derived from the playbooks'
  `curatedModules`; do not author them.
- **Lesson layouts**: `editorial` (single column) or `coding` (prose beside a sticky workspace), chosen in frontmatter.

## How things flow

**Lesson page** (`src/app/learn/[track]/[...slug]/page.tsx`): resolve module → `loadMdxLesson` (validate frontmatter,
evaluate MDX, cache by mtime) → load the coding spec if `codingSpecId` is set → `ModulePageClient` picks the layout.
Short URLs that contain only the slug also resolve. Layouts inject note buttons and checkpoints into each `<Section>`
through `SectionMetaContext`.

**Study state**: the root layout loads a snapshot on the server and passes it to `AppProvider`, so every page is
dynamic. Mutations go `useStudyState` (optimistic, per-key rollback) → `/api/study/*` → `getStudyRepository()`. In
components use `useStudyData`, `useStudyActions` or `useUi`; `useAppContext` is a legacy merged hook.

**Spaced repetition**: `computeReviewTransition` in `spacedRepetition.ts` is shared by client and server so they cannot
drift. Re-rating within 12 hours is not a new review; `shaky` resets the count to 1; `unseen` clears the schedule.

**Sandbox**: `CodeWorkspace` → `sandboxRunner` → `transpile.ts` flattens the files into one scope (Sucrase for TS) → web
worker. Runs time out after 2.5 s (20 s for Python's first boot) and the worker is respawned. `harness.ts` converts JSON
test data into lists, trees, graphs or class calls (`spec.io`). "Solve it yourself" starts from a blank made by `stub.ts`
and keeps the draft in localStorage.

**Practice** (`/practice/<slug>`): mocks, review drills and the quiz save results through `/api/study/practice`; stories go
through `/api/study/stories`. The quiz draws on every lesson's checkpoints, so new lessons add questions by themselves.

**Animations**: `spec.trace.frames(input)` returns frames of panels (array, tree, grid…). It re-runs the algorithm; it is
not a recording of the reader's code. Traces are functions, so the page sends the spec without them and the workspace
loads them in the browser. Tests run every preset and compare its `result` with the real solution.

**Visual props**: MDX runs on the server, so props to visual components must be plain data. Each component checks its
props with a zod schema in dev and tests (`checkProps`), and says which field is wrong.

**Stages**: `<InlineStageSlot />` lazy-loads a plugin near the viewport. On editorial pages, the active section's
`simPresetId` selects the preset. 3D stages unmount off-screen to keep a single WebGL context.

## Rules

Enforced by tests:
- `content/`, `simulations/` and `sandbox/` must not import `study-state` or `better-sqlite3`, nor `fs`/`path`
  (except `content/mdx.ts`).
- Lessons: section ids, word limits, required visuals, checkpoints and provenance (`content/__tests__/lessons.test.tsx`).
- Specs: both solutions pass their tests, highlighted lines exist, animations end with the right answer
  (`content/__tests__/specs.test.ts`).
- Counts are hard-coded: 317 modules, 23 guides, 6 practice surfaces.
  Intentional changes need those tests updated; the guide count is also checked in the generator.

Conventions:
- `companies/*.ts` are imported by the generator under plain Node: use extensionless relative imports, not `@/`
  (type-only imports are erased), and no JSX.
- Mutating API routes use `readJsonBody` (JSON content type required, as CSRF protection), validate ids against the
  curriculum, and return errors through `badRequest` / `serverError`.
- Style with the semantic tokens from `globals.css` (`bg-canvas`, `bg-surface`, `text-ink`, `border-hairline`,
  `text-accent`, `stage-*`), not raw palette colours. Check both themes: dark is the default, light is optional.
- Stage registry entries must use dynamic `import()`. Three.js scenes render on demand, so call `invalidate()` after
  changes outside React.
- Company playbooks carry `sources`, `asOf` and `calibrationStatus`; keep them truthful when editing.

## Recipes

**Add or rewrite a lesson**: follow `docs/AUTHORING.md`. Then `pnpm check:lesson <id>`, `pnpm generate:curriculum`,
`pnpm progress`, and commit the generated files too.

**Add a module**: add the slug to the section lists in `generate-curriculum.mjs`, update that track's `expectedCount`,
regenerate, and update the count tests. An MDX file whose id is not in those lists is unreachable, though the
generator still counts it as live in its log line.

**Add a stage**: create `stages/<id>.stage.tsx` (default export taking `StagePluginProps`), register it, and set
`stagePluginId` in frontmatter. In `coding` lessons pass `stagePluginId` and `presetId` to
`InlineStageSlot` explicitly, because that layout does not provide them.

**Change the DB schema**: update `schema.ts`, the record types in `repository.ts`, and append to `MIGRATIONS` in
`sqliteRepository.ts` (never edit an existing one). If you also change the base DDL for new databases, make the
migration tolerate a column that already exists, as v2 does. There is no drizzle-kit. Restart the dev server after
repository changes: the instance is cached on `globalThis`.

## Known gaps and traps

- Submissions are saved but never loaded back into the editor; drafts live in localStorage.
- `simPresetId` has no effect in `coding` lessons.
- Do not test 3D or animations against a dev server that others are editing: hot reloads break long browser runs. Use
  `pnpm build` and `pnpm start -p 3001` with its own `STUDY_DB_PATH`.
- `pnpm dev` and `pnpm build` rewrite `next-env.d.ts`; do not commit that change.
- MDX strips indentation from multi-line template literals in props. `mdx.ts` puts it back, so write code normally.
- `data/` holds the user's database and `data/backups/` (JSON snapshot and notes rollup). Never delete or commit it.
- `AGENTS.md` is gitignored, which is why this guide is `CLAUDE.md`.
