import type { ComponentType, ReactElement, ReactNode } from 'react';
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

export interface LiveLessonProps {
  node: CurriculumNode;
  study: LiveLessonStudyCallbacks;
}

export interface LiveModuleDefinition {
  meta: LessonModuleMeta;
  Component: ComponentType<LiveLessonProps>;
}

export interface SplitLessonShellProps {
  node: CurriculumNode;
  meta: LessonModuleMeta;
  study: LiveLessonStudyCallbacks;
  activeSectionId: string;
  onActiveSectionChange: (sectionId: string) => void;
  scrollSync: boolean;
  onToggleScrollSync: () => void;
  renderSectionBody: (sectionId: string) => ReactNode;
  renderStage: () => ReactNode;
  stageHeaderControls?: ReactNode;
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