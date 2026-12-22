import type { MasteryLevel } from '@/content/types';

export interface ModuleProgressRecord {
  moduleId: string;
  mastery: MasteryLevel;
  confidence: number;
  lastReviewedAt: string | null;
  nextReviewAt: string | null;
  reviewCount: number;
  updatedAt: string;
}

export interface SectionNoteRecord {
  id: string;
  moduleId: string;
  sectionId: string;
  markdown: string;
  pinnedToQuickRef: boolean;
  updatedAt: string;
}

export interface CodeSubmissionRecord {
  id: string;
  moduleId: string;
  language: 'python' | 'typescript';
  filesJson: string;
  passedCount: number;
  totalCount: number;
  updatedAt: string;
}

export interface BehavioralStoryRecord {
  id: string;
  title: string;
  context: string;
  action: string;
  result: string;
  learning: string;
  signalsJson: string;
  companyFitJson: string;
  updatedAt: string;
}

export const PRACTICE_KINDS = [
  'system-design',
  'low-level-design',
  'ai-coding',
  'code-review',
  'behavioral',
  'quiz',
] as const;
export type PracticeKind = (typeof PRACTICE_KINDS)[number];

export interface PracticeSessionRecord {
  id: string;
  kind: PracticeKind;
  moduleId: string | null;
  title: string;
  durationSec: number;
  /** 0 to 100: share correct for quizzes and drills, average self-score for mocks. */
  score: number;
  /** Kind-specific detail, e.g. notes per phase and rubric scores. */
  detailJson: string;
  updatedAt: string;
}

export type ThemePreference = 'light' | 'dark';

export interface UserPreferencesRecord {
  id: string;
  activeGuideSlug: string;
  preferredLang: 'python' | 'typescript';
  cinemaDefault: boolean;
  theme: ThemePreference;
  updatedAt: string;
}

export interface ReviewEventRecord {
  id: string;
  moduleId: string;
  mastery: MasteryLevel;
  reviewedAt: string;
}

export interface StudySnapshot {
  progress: Record<string, ModuleProgressRecord>;
  notes: SectionNoteRecord[];
  submissions: CodeSubmissionRecord[];
  stories: BehavioralStoryRecord[];
  /** Newest first, at most MAX_PRACTICE_SESSIONS. */
  practice: PracticeSessionRecord[];
  preferences: UserPreferencesRecord;
}

export interface StudyRepository {
  getFullSnapshot(): Promise<StudySnapshot>;
  upsertProgress(input: {
    moduleId: string;
    mastery: MasteryLevel;
    confidence: number;
  }): Promise<ModuleProgressRecord>;
  upsertNote(input: {
    id?: string;
    moduleId: string;
    sectionId: string;
    markdown: string;
    pinnedToQuickRef: boolean;
  }): Promise<SectionNoteRecord>;
  deleteNote(id: string): Promise<void>;
  saveSubmission(input: {
    moduleId: string;
    language: 'python' | 'typescript';
    filesJson: string;
    passedCount: number;
    totalCount: number;
  }): Promise<CodeSubmissionRecord>;
  upsertStory(input: Omit<BehavioralStoryRecord, 'updatedAt'>): Promise<BehavioralStoryRecord>;
  deleteStory(id: string): Promise<void>;
  savePracticeSession(
    input: Omit<PracticeSessionRecord, 'id' | 'updatedAt'>
  ): Promise<PracticeSessionRecord>;
  updatePreferences(
    input: Partial<Omit<UserPreferencesRecord, 'id' | 'updatedAt'>>
  ): Promise<UserPreferencesRecord>;
}

export const EMPTY_STUDY_SNAPSHOT: StudySnapshot = {
  progress: {},
  notes: [],
  submissions: [],
  stories: [],
  practice: [],
  preferences: {
    id: 'default',
    activeGuideSlug: 'google/l4',
    preferredLang: 'typescript',
    cinemaDefault: false,
    theme: 'dark',
    updatedAt: '',
  },
};

export const MAX_PRACTICE_SESSIONS = 100;

/** Max submissions kept per (moduleId, language) in any snapshot. */
export const MAX_SUBMISSIONS_PER_KEY = 10;

/** Keeps the newest `limit` submissions per (moduleId, language); input order preserved. Input must be newest-first. */
export function trimSubmissions(
  submissions: CodeSubmissionRecord[],
  limit: number = MAX_SUBMISSIONS_PER_KEY
): CodeSubmissionRecord[] {
  const counts = new Map<string, number>();
  const out: CodeSubmissionRecord[] = [];
  for (const s of submissions) {
    const key = `${s.moduleId}\u0000${s.language}`;
    const n = counts.get(key) ?? 0;
    if (n < limit) {
      out.push(s);
      counts.set(key, n + 1);
    }
  }
  return out;
}