import { z } from 'zod';

/** One phase of a timed mock: what to do, for how long, and what tends to go wrong. */
export interface MockPhase {
  title: string;
  minutes: number;
  goal: string;
  /** Prompts to fall back on when stuck. Hidden until asked for. */
  nudges: string[];
}

/** Self-scored from 1 to 4 after the mock. `levels` describes each score. */
export interface RubricItem {
  id: string;
  title: string;
  levels: [string, string, string, string];
}

export interface MockKind {
  slug: 'system-design' | 'low-level-design' | 'ai-coding' | 'behavioral';
  title: string;
  intro: string;
  /** Lessons whose id starts with one of these can be drawn as a problem. */
  problemPrefixes: string[];
  phases: MockPhase[];
  /** Thrown in while the clock runs, like an interviewer would. */
  curveballs: string[];
  rubric: RubricItem[];
}

/** A short piece of code with planted problems for the review drill. */
export const ReviewDrillSchema = z.strictObject({
  id: z.string().regex(/^[a-z0-9-]+$/),
  title: z.string().max(60),
  language: z.enum(['python', 'typescript']),
  /** What the change is meant to do, as a pull request description. */
  brief: z.string().max(320),
  difficulty: z.enum(['warm-up', 'interview', 'hard']),
  code: z.string().min(80),
  issues: z
    .array(
      z.strictObject({
        /** 1-based lines where a reviewer may point; the first is the main one. */
        lines: z.array(z.number().int().min(1)).min(1).max(6),
        severity: z.enum(['blocker', 'major', 'minor']),
        title: z.string().max(80),
        why: z.string().max(360),
        fix: z.string().max(360),
      })
    )
    .min(2)
    .max(6),
  /** Things that look wrong but are fine, so guessing does not pay. */
  decoys: z.array(z.strictObject({ line: z.number().int().min(1), why: z.string().max(240) })).max(4).optional(),
});
export type ReviewDrill = z.infer<typeof ReviewDrillSchema>;

export const BehavioralQuestionSchema = z.strictObject({
  id: z.string().regex(/^[a-z0-9-]+$/),
  question: z.string().max(180),
  /** What the interviewer is trying to learn. */
  signals: z.array(z.enum(['ownership', 'scope', 'ambiguity', 'conflict', 'leadership', 'growth', 'communication', 'drive', 'judgement'])).min(1).max(3),
  listeningFor: z.string().max(240),
  followUps: z.array(z.string().max(160)).min(2).max(4),
  trap: z.string().max(200),
});
export type BehavioralQuestion = z.infer<typeof BehavioralQuestionSchema>;
