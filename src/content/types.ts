import { z } from 'zod';

export type TrackId =
  | 'system-design'
  | 'code'
  | 'ai-coding'
  | 'low-level-design'
  | 'ml-system-design'
  | 'agentic-system-design'
  | 'behavioral'
  | 'salary-negotiation'
  | 'articles';

export type Modality =
  | '3d'
  | '2d'
  | 'hybrid'
  | 'code-sandbox'
  | 'interactive-tool';

export type MasteryLevel =
  | 'unseen'
  | 'shaky'
  | 'solid'
  | 'interview-ready';

export type LevelBar = 'mid' | 'senior' | 'staff';

export type LessonTier = 1 | 2 | 3;
export type LessonLayoutKind = 'editorial' | 'coding';

export type DeepDiveTier = 'bad' | 'good' | 'great';

export interface CurriculumNode {
  id: string;
  track: TrackId;
  section: string;
  slug: string;
  title: string;
  status: 'indexed' | 'live';
  modality: Modality;
  companyTags: string[];
  levelFocus: LevelBar[];
  prerequisites: string[];
  publicOutline: string[];
  sourceUrl: string;
  estimatedMinutes: number;
  /** Derived from MDX frontmatter by generate-curriculum when status === 'live'. */
  tier?: LessonTier;
  layout?: LessonLayoutKind;
  readingMinutes?: number;
}

export type RoundType =
  | 'coding'
  | 'system-design'
  | 'ai-coding'
  | 'low-level-design'
  | 'ml-system-design'
  | 'behavioral'
  | 'code-review'
  | 'project-deep-dive';

/** Contract B — one round of a company's interview loop. */
export interface LoopStage {
  name: string;
  roundType: RoundType;
  durationMin: number;
  count: string;
  format: string;
  gradingSignals: string[];
  redFlags: string[];
}

/** Contract B — curated study-path entry pointing at a real module id. */
export interface CuratedModuleRef {
  moduleId: string;
  tier: 'must-know' | 'high-frequency' | 'role-specific';
  whyAsked: string;
  levelBarNote?: string;
}

/** Contract B — GuidePlaybook V2. */
export interface GuidePlaybook {
  slug: string;
  company: string;
  level: string;
  title: string;
  defaultLevelBar: LevelBar;
  summary: string;
  calibrationStatus: 'verified' | 'general';
  asOf: string;
  sources: string[];
  roundFocus: string[];
  loopStages: LoopStage[];
  behavioralRubric?: { framework: string; keySignals: string[] };
  trackVariants?: Array<{ name: string; description: string }>;
  curatedModules: CuratedModuleRef[];
  priorityTracks: TrackId[];
  sourceUrl: string;
}
export interface PracticeSurface {
  slug: string;
  title: string;
  description: string;
  sourceUrl: string;
}

export interface TrackSummary {
  id: TrackId;
  title: string;
  description: string;
  order: number;
  expectedCount: number;
}

export interface CurriculumManifest {
  version: string;
  generatedAt?: string;
  totalModules: number;
  tracks: TrackSummary[];
  modules: CurriculumNode[];
  guides: GuidePlaybook[];
  practiceSurfaces: PracticeSurface[];
}

export interface CheckpointQuestion {
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface LessonSection {
  id: string;
  title: string;
  eyebrow?: string;
  simPresetId: string;
  checkpoint?: CheckpointQuestion;
}

/** Legacy (pre-MDX) section shape; new lessons use LessonFrontmatter. */
export interface LessonModuleMeta {
  id: string;
  subtitle: string;
  readingMinutes: number;
  sections: LessonSection[];
  levelExpectations?: Record<LevelBar, string[]>;
}

// ---------------------------------------------------------------------------
// Contract A — MDX lesson frontmatter (validated at load time).
// ---------------------------------------------------------------------------

export const CheckpointSchema = z.object({
  prompt: z.string().min(1),
  options: z.array(z.string().min(1)).min(2),
  correctIndex: z.number().int().nonnegative(),
  explanation: z.string().min(1),
}).refine((c) => c.correctIndex < c.options.length, {
  message: 'checkpoint.correctIndex must index into options',
  path: ['correctIndex'],
});

export const LessonSectionSchema = z.object({
  id: z.string().regex(/^[a-z0-9][a-z0-9-]*$/, 'section id must be kebab-case'),
  title: z.string().min(1),
  eyebrow: z.string().optional(),
  simPresetId: z.string().optional(),
  checkpoint: CheckpointSchema.optional(),
});

export const LessonFrontmatterSchema = z
  .object({
    id: z.string().min(1),
    subtitle: z.string(),
    readingMinutes: z.number().positive(),
    layout: z.enum(['editorial', 'coding']),
    tier: z.union([z.literal(1), z.literal(2), z.literal(3)]),
    stagePluginId: z.string().optional(),
    codingSpecId: z.string().optional(),
    /**
     * How far the lesson was checked against its source page.
     * confirmed: page readable, claims agree. partial: some of it was not visible.
     * unconfirmed: the page could not be read.
     */
    provenance: z
      .object({
        status: z.enum(['confirmed', 'partial', 'unconfirmed']),
        checkedOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
        /** Specific claims or parts that rest on general engineering knowledge instead. */
        unconfirmed: z.array(z.string()).default([]),
      })
      .refine((p) => p.status === 'confirmed' || p.unconfirmed.length > 0, {
        message: 'say what could not be confirmed',
      })
      .optional(),
    sections: z.array(LessonSectionSchema),
    levelExpectations: z
      .object({
        mid: z.array(z.string()),
        senior: z.array(z.string()),
        staff: z.array(z.string()),
      })
      .optional(),
  })
  .superRefine((fm, ctx) => {
    const seen = new Set<string>();
    fm.sections.forEach((s, i) => {
      if (seen.has(s.id)) {
        ctx.addIssue({
          code: 'custom',
          message: `duplicate section id "${s.id}"`,
          path: ['sections', i, 'id'],
        });
      }
      seen.add(s.id);
    });
  });

export type LessonFrontmatter = z.infer<typeof LessonFrontmatterSchema>;
export type LessonFrontmatterSection = z.infer<typeof LessonSectionSchema>;