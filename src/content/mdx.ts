import fs from 'node:fs';
import path from 'node:path';
import { createElement } from 'react';
import * as runtime from 'react/jsx-runtime';
import { evaluate } from '@mdx-js/mdx';
import matter from 'gray-matter';
import remarkGfm from 'remark-gfm';
import { mdxComponents } from '@/components/editorial/MdxComponents';
import type { LoadedLesson } from './lessonContract';
import { LessonFrontmatterSchema } from './types';

/**
 * Server-side MDX lesson loader (Contract A).
 *
 * This is the ONLY file in src/content allowed to touch node:fs / node:path.
 * Call it from Server Components only. The returned `content` is an already
 * evaluated React element (serializable through the RSC boundary because it
 * only references MdxComponents server/client references), so pages can just
 * render `{content}`.
 */

const SAFE_MODULE_ID = /^[a-z0-9][a-z0-9-]*(?:\/[a-z0-9][a-z0-9-]*)*$/;

export interface LoadMdxLessonOptions {
  /** Override the lessons root (tests). Defaults to <cwd>/src/content/lessons. */
  lessonsDir?: string;
}

export class LessonFormatError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'LessonFormatError';
  }
}

function resolveLessonPath(moduleId: string, lessonsDir?: string): string | null {
  if (!SAFE_MODULE_ID.test(moduleId)) return null;
  const root = path.resolve(
    /*turbopackIgnore: true*/ lessonsDir ?? path.join(process.cwd(), 'src', 'content', 'lessons')
  );
  const file = path.resolve(/*turbopackIgnore: true*/ root, `${moduleId}.mdx`);
  if (!file.startsWith(root + path.sep)) return null;
  return file;
}

const cache = new Map<string, { mtimeMs: number; lesson: LoadedLesson }>();

export interface LessonCard {
  id: string;
  subtitle: string;
  checkpoints: Array<{
    sectionId: string;
    sectionTitle: string;
    prompt: string;
    options: string[];
    correctIndex: number;
    explanation: string;
  }>;
  levels: Partial<Record<'mid' | 'senior' | 'staff', string[]>>;
}

const cardCache = new Map<string, { mtimeMs: number; card: LessonCard }>();

/** Frontmatter only, for pages that list or quiz many lessons. Unreadable lessons are skipped. */
export function loadLessonCards(moduleIds: string[]): LessonCard[] {
  const out: LessonCard[] = [];
  for (const id of moduleIds) {
    const file = resolveLessonPath(id);
    if (!file || !fs.existsSync(/*turbopackIgnore: true*/ file)) continue;
    const { mtimeMs } = fs.statSync(/*turbopackIgnore: true*/ file);
    const cached = cardCache.get(id);
    if (cached?.mtimeMs === mtimeMs) {
      out.push(cached.card);
      continue;
    }
    const parsed = LessonFrontmatterSchema.safeParse(
      matter(fs.readFileSync(/*turbopackIgnore: true*/ file, 'utf8'), {}).data
    );
    if (!parsed.success) continue;
    const fm = parsed.data;
    const card: LessonCard = {
      id,
      subtitle: fm.subtitle,
      checkpoints: fm.sections.flatMap((s) =>
        s.checkpoint ? [{ sectionId: s.id, sectionTitle: s.title, ...s.checkpoint }] : []
      ),
      levels: fm.levelExpectations ?? {},
    };
    cardCache.set(id, { mtimeMs, card });
    out.push(card);
  }
  return out;
}

/** True if an .mdx file exists on disk for this module id. */
export function hasMdxLesson(moduleId: string, options: LoadMdxLessonOptions = {}): boolean {
  const file = resolveLessonPath(moduleId, options.lessonsDir);
  return !!file && fs.existsSync(/*turbopackIgnore: true*/ file);
}

/**
 * MDX drops two columns of indentation from every continuation line of a JSX attribute, which
 * breaks code passed as a template literal. Adding them first keeps the code as written.
 */
function keepCodeIndent(source: string): string {
  return source.replace(/=\{`(?:\\[\s\S]|[^`\\])*`\}/g, (literal) => literal.replace(/\n(?=[^\n])/g, '\n  '));
}

/**
 * Loads, validates and evaluates `src/content/lessons/<moduleId>.mdx`.
 * Returns `null` when the module has no authored lesson file; throws
 * LessonFormatError when frontmatter/MDX is invalid.
 */
export async function loadMdxLesson(
  moduleId: string,
  options: LoadMdxLessonOptions = {}
): Promise<LoadedLesson | null> {
  const file = resolveLessonPath(moduleId, options.lessonsDir);
  if (!file) return null;

  let stat: fs.Stats;
  try {
    stat = fs.statSync(/*turbopackIgnore: true*/ file);
  } catch {
    return null;
  }

  const cached = cache.get(file);
  if (cached && cached.mtimeMs === stat.mtimeMs) return cached.lesson;

  const raw = fs.readFileSync(/*turbopackIgnore: true*/ file, 'utf8');
  // gray-matter memoizes by input string; empty options object avoids shared-state surprises.
  const parsed = matter(raw, {});
  const result = LessonFrontmatterSchema.safeParse(parsed.data);
  if (!result.success) {
    const issues = result.error.issues
      .map((i) => `  - ${i.path.join('.') || '(root)'}: ${i.message}`)
      .join('\n');
    throw new LessonFormatError(`Invalid frontmatter in ${moduleId}.mdx:\n${issues}`);
  }
  const frontmatter = result.data;
  if (frontmatter.id !== moduleId) {
    throw new LessonFormatError(
      `Frontmatter id "${frontmatter.id}" does not match module id "${moduleId}" (${moduleId}.mdx)`
    );
  }

  let MDXContent: Awaited<ReturnType<typeof evaluate>>['default'];
  try {
    const mod = await evaluate(keepCodeIndent(parsed.content), {
      ...(runtime as unknown as Record<string, unknown>),
      remarkPlugins: [remarkGfm],
    } as Parameters<typeof evaluate>[1]);
    MDXContent = mod.default;
  } catch (err) {
    throw new LessonFormatError(
      `Failed to compile ${moduleId}.mdx: ${err instanceof Error ? err.message : String(err)}`
    );
  }

  const lesson: LoadedLesson = {
    frontmatter,
    content: createElement(MDXContent, { components: mdxComponents }),
  };
  cache.set(file, { mtimeMs: stat.mtimeMs, lesson });
  return lesson;
}
