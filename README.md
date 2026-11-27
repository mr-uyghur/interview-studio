# Interview Studio

Interactive technical interview mastery workspace combining editorial MDX lessons, 3D/2D architecture & algorithm visualizations, client-side Python/TypeScript Web Worker sandboxes, spaced repetition, and level-calibrated company playbooks.

## Stack
- **Framework & Styling:** Next.js 16 (App Router, Turbopack), React 19, TypeScript (strict), Tailwind CSS v4 (`@theme inline` Slate-Ink Dark default + Warm Paper Light toggle)
- **Content & Guides:** `@mdx-js/mdx`, `remark-gfm`, `gray-matter`, Zod-validated frontmatter, 7 company base + 23 level-delta playbooks
- **Simulations:** `@react-three/fiber` v9 + `@react-three/drei` v10 + `three` (`frameloop="demand"`), `@xyflow/react`, analytical queueing / consistent hashing / contention models
- **Coding Sandbox:** `@monaco-editor/react`, `sucrase` (TypeScript Web Worker), `pyodide` (Python WASM Web Worker), deterministic `TraceGenerator` steppers
- **Local Study State:** Drizzle ORM + `better-sqlite3` (`data/study.db` or `STUDY_DB_PATH`) with spaced-repetition scheduling & margin notes

## Getting Started

```powershell
pnpm install
pnpm setup:pyodide
pnpm generate:curriculum
pnpm dev
```

For production mode:

```powershell
pnpm build
pnpm start
```

## Checks

```powershell
pnpm typecheck
pnpm test
```
