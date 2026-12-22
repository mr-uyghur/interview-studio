# Interview Studio: guide for AI agents

Single-user, local-first study app for technical interviews: MDX lessons, interactive simulations, an in-browser
Python/TypeScript sandbox, spaced repetition with notes, and company interview playbooks. There is no auth, no remote
backend and no LLM integration. State lives in one local SQLite file.

**Source and focus**: the curriculum is based on [Hello Interview](https://www.hellointerview.com). The owner's main focus
is system design and DSA (`system-design` and `code` tracks); the other tracks are welcome but secondary. Module ids and
sections follow Hello Interview's URLs, and each module's `sourceUrl` points to its source page.

Stack: Next.js 16 App Router, React 19, strict TypeScript, Tailwind v4, Drizzle + better-sqlite3, pnpm.
Import alias: `@/*` → `src/*`.

Read this first, then open only the files your task touches. If you change something described here, update this file.

## Commands

| Task | Command |
| --- | --- |
| Install | `pnpm install` |
| Stage Python runtime into `public/pyodide/` (gitignored) | `pnpm setup:pyodide` |
| Dev server | `pnpm dev` |
| Regenerate `curriculum.json` | `pnpm generate:curriculum` |
| Typecheck / tests / build | `pnpm typecheck` / `pnpm test` / `pnpm build` |
| One test file | `pnpm vitest run src/sandbox/__tests__/traces.test.ts` |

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
src/content/                      Pure data + loaders
  types.ts                        Core types and Zod frontmatter schema
  curriculum.json                 GENERATED, never hand-edit; read it through curriculum.ts
  mdx.ts                          Server-only MDX loader
  lessons/<module id>.mdx         Lesson bodies
  specs/<module id>.ts            Coding specs (starter files, tests), registered in specs/registry.ts
  stages/*.stage.tsx              Simulation plugins, registered in stages/registry.ts
  companies/*.ts                  Playbooks: one company base + per-level deltas (helpers.ts merges them)
  quick-references.ts             Cheat-sheet cards
src/sandbox/                      Monaco workspace, worker client, transpile step, algorithm traces
src/simulations/                  math/ (pure models), three/ (R3F), flow/ (2D), hud/ (stage chrome)
src/study-state/                  SQLite repository, schema, SRS math, API guards, client hook
```

Largest files, worth grepping instead of reading whole: `curriculum.json` (~10k lines), `generate-curriculum.mjs`,
`sqliteRepository.ts`, `CodeWorkspace.tsx`, `ArrayPointerViz.tsx`, `companies/*.ts`.

## Core concepts

- **Module id** is `<track>/<section>/<slug>`, e.g. `code/two-pointers/3-sum`. The same string keys the MDX path, the
  frontmatter `id`, the coding spec, playbook references and DB rows. Renaming one orphans saved user data.
- **Status**: 269 modules in 7 tracks. 38 are `live` (have an MDX file): all 8 `code/two-pointers`, all 8
  `system-design/in-a-hurry`, all 9 `system-design/core-concepts`, all 7 `system-design/patterns`, and 6 of 32
  `system-design/problem-breakdowns` (`bitly`, `dropbox`, `fb-news-feed`, `ticketmaster`, `uber`, `whatsapp`). The rest are `indexed` and render `PlannedModuleView` from their outline.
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
worker. Runs time out after 2.5 s (20 s for Python's first boot) and the worker is respawned. Custom inputs drive
`ArrayPointerViz` through a `TraceGenerator`; traces are separate implementations, not recordings of the user's code.

**Stages**: `<InlineStageSlot />` lazy-loads a plugin near the viewport. On editorial pages, the active section's
`simPresetId` selects the preset. 3D stages unmount off-screen to keep a single WebGL context.

## Rules

Enforced by tests:
- `content/`, `simulations/` and `sandbox/` must not import `study-state` or `better-sqlite3`, nor `fs`/`path`
  (except `content/mdx.ts`).
- Trace `tsLine`/`pyLine` are hard-coded line numbers in the spec's `solution` starter files. After editing either side,
  `traceLines.test.ts` shows which steps now point at the wrong code. New coding specs need an entry there.
- Counts are hard-coded: 269 modules, 23 guides, 6 practice surfaces. The stage registry test lists the exact keys.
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

**Add a lesson for an existing module**
1. Create `src/content/lessons/<module id>.mdx`. Copy a live lesson with the same layout.
2. Frontmatter `id` must equal the path. Required: `subtitle`, `readingMinutes`, `layout`, `tier` (1–3), `sections`.
3. Wrap each part in `<Section id=… title=…>` with an id matching a frontmatter section; the link is not validated, and
   a mismatch silently drops its checkpoint. Put checkpoints in frontmatter, never in the body.
4. Available components: `Section`, `Callout`, `BackOfEnvelope`, `TradeoffTable`, `Figure`, `FollowUps`,
   `InlineStageSlot`.
5. Run `pnpm generate:curriculum` and commit the updated `curriculum.json`.

**Make it a coding lesson**: also add `src/content/specs/<module id>.ts`, register it in `specs/registry.ts`, and set
`layout: coding` and `codingSpecId`. Use a camelCase `entryFnName`; the Python worker also tries snake_case. Set
`inPlaceArgIndex` for mutating functions and `unorderedArray` when order is irrelevant. Add a trace in
`sandbox/traces/` and register it, with presets, in `traces/index.ts`: an unknown trace id silently falls back to
two-sum. Add the expected source line for each step type to `sandbox/__tests__/traceLines.test.ts`.

**Add a module**: add the slug to the section lists in `generate-curriculum.mjs`, update that track's `expectedCount`,
regenerate, and update the count tests. An MDX file whose id is not in those lists is unreachable, though the
generator still counts it as live in its log line.

**Add a stage**: create `stages/<id>.stage.tsx` (default export taking `StagePluginProps`), register it, update the
registry test, and set `stagePluginId` in frontmatter. In `coding` lessons pass `stagePluginId` and `presetId` to
`InlineStageSlot` explicitly, because that layout does not provide them.

**Change the DB schema**: update `schema.ts`, the record types in `repository.ts`, and append to `MIGRATIONS` in
`sqliteRepository.ts` (never edit an existing one). If you also change the base DDL for new databases, make the
migration tolerate a column that already exists, as v2 does. There is no drizzle-kit. Restart the dev server after
repository changes: the instance is cached on `globalThis`.

## Known gaps and traps

- Starter files contain complete working solutions, not stubs.
- Submissions are saved but never loaded back into the editor; it always opens with the starter code.
- `/practice` is a roadmap page; none of its six modes exist. The behavioral Story Builder has a table and a repository
  method, but no API route or UI.
- `simPresetId` has no effect in `coding` lessons.
- Unused code: `TelemetryHud`, `LevelRubricTabs`, `SolutionTierToggle`, `CheckpointGate`, and the legacy
  `LiveModuleDefinition` / `SplitLessonShellProps` types. Check usage before extending them.
- `formatNotesRollupMarkdown` in `sqliteRepository.ts` has a mis-encoded dash (`â€”`) that appears in the notes backup.
  Five files start with a UTF-8 BOM: `content/{types,mdx,lessonContract}.ts` and
  `study-state/{repository,sqliteRepository}.ts`.
- `data/` holds the user's database and `data/backups/` (JSON snapshot and notes rollup). Never delete or commit it.
- `AGENTS.md` is gitignored, which is why this guide is `CLAUDE.md`.
