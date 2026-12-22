import { integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';

export const moduleProgress = sqliteTable('module_progress', {
  moduleId: text('module_id').primaryKey(),
  mastery: text('mastery').notNull().default('unseen'),
  confidence: integer('confidence').notNull().default(1),
  lastReviewedAt: text('last_reviewed_at'),
  nextReviewAt: text('next_review_at'),
  reviewCount: integer('review_count').notNull().default(0),
  updatedAt: text('updated_at').notNull(),
});

export const sectionNotes = sqliteTable('section_notes', {
  id: text('id').primaryKey(),
  moduleId: text('module_id').notNull(),
  sectionId: text('section_id').notNull(),
  markdown: text('markdown').notNull(),
  pinnedToQuickRef: integer('pinned_to_quick_ref', { mode: 'boolean' })
    .notNull()
    .default(false),
  updatedAt: text('updated_at').notNull(),
});

export const codeSubmissions = sqliteTable('code_submissions', {
  id: text('id').primaryKey(),
  moduleId: text('module_id').notNull(),
  language: text('language').notNull(),
  filesJson: text('files_json').notNull(),
  passedCount: integer('passed_count').notNull().default(0),
  totalCount: integer('total_count').notNull().default(0),
  updatedAt: text('updated_at').notNull(),
});

export const behavioralStories = sqliteTable('behavioral_stories', {
  id: text('id').primaryKey(),
  title: text('title').notNull(),
  context: text('context').notNull(),
  action: text('action').notNull(),
  result: text('result').notNull(),
  learning: text('learning').notNull(),
  signalsJson: text('signals_json').notNull().default('[]'),
  companyFitJson: text('company_fit_json').notNull().default('[]'),
  updatedAt: text('updated_at').notNull(),
});

/** Finished quizzes, mocks and review drills (migration v3). */
export const practiceSessions = sqliteTable('practice_sessions', {
  id: text('id').primaryKey(),
  kind: text('kind').notNull(),
  moduleId: text('module_id'),
  title: text('title').notNull(),
  durationSec: integer('duration_sec').notNull().default(0),
  /** Average self-score or share correct, 0 to 100. */
  score: integer('score').notNull().default(0),
  detailJson: text('detail_json').notNull().default('{}'),
  updatedAt: text('updated_at').notNull(),
});

export const userPreferences = sqliteTable('user_preferences', {
  id: text('id').primaryKey(),
  activeGuideSlug: text('active_guide_slug').notNull().default('google/l4'),
  preferredLang: text('preferred_lang').notNull().default('typescript'),
  cinemaDefault: integer('cinema_default', { mode: 'boolean' })
    .notNull()
    .default(false),
  theme: text('theme').notNull().default('dark'),
  updatedAt: text('updated_at').notNull(),
});

/** Append-only log of counted reviews (migration v1). Never updated or deleted. */
export const reviewEvents = sqliteTable('review_events', {
  id: text('id').primaryKey(),
  moduleId: text('module_id').notNull(),
  mastery: text('mastery').notNull(),
  reviewedAt: text('reviewed_at').notNull(),
});
