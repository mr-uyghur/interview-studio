import type { ReactElement } from 'react';
import type {
  CurriculumNode,
  LessonFrontmatter,
  LessonModuleMeta,
  LevelBar,
  MasteryLevel,
} from './types';

export interface LiveLessonStudyCallbacks {
  defaultLevelBar: LevelBar;
  preferredLang: 'python' | 'typescript';
  cinemaMode: boolean;
  onToggleCinema: () => void;
  mastery: MasteryLevel;
  confidence: number;
  onSaveProgress: (mastery: MasteryLevel, confidence: number) => Promise<void>;
  notesBySection: Record<
    string,
    Array<{
      id: string;
      markdown: string;
      pinnedToQuickRef: boolean;
      updatedAt: string;
    }>
  >;
  onSaveNote: (
    sectionId: string,
    markdown: string,
    pinnedToQuickRef: boolean,
    id?: string
  ) => Promise<void>;
  onDeleteNote: (id: string) => Promise<void>;
  onSaveSubmission?: (
    language: 'python' | 'typescript',
    filesJson: string,
    passedCount: number,
    totalCount: number
  ) => Promise<void>;
}

/**
 * Result of loadMdxLesson(): validated frontmatter plus an evaluated MDX
 * element (components already bound). Render `content` inside
 * EditorialLessonLayout from a Server Component.
 */
export interface LoadedLesson {
  frontmatter: LessonFrontmatter;
  content: ReactElement;
}