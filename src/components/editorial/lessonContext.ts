'use client';

import { createContext, useContext, type ReactNode } from 'react';

/**
 * Lesson-scoped context provided by EditorialLessonLayout (owned by the
 * shell-ui agent). Everything is optional so MDX content also renders
 * outside a layout (tests, previews).
 */
export interface EditorialLessonContextValue {
  /** Lesson-level default stage plugin (frontmatter `stagePluginId`). */
  stagePluginId?: string;
  /** Preset currently selected by the active section (frontmatter `simPresetId`). */
  activePresetId?: string;
  cinemaMode?: boolean;
  onToggleCinema?: () => void;
}

export const EditorialLessonContext = createContext<EditorialLessonContextValue>({});

export function useEditorialLesson(): EditorialLessonContextValue {
  return useContext(EditorialLessonContext);
}

/**
 * Per-section chrome injected by EditorialLessonLayout so CheckpointGate and
 * the NoteSheet trigger are rendered exactly once per section (never by
 * lesson authors in MDX).
 */
export interface SectionMetaContextValue {
  /** Small control rendered at the end of the section header (e.g. note trigger). */
  renderHeaderAction?: (sectionId: string) => ReactNode;
  /** Rendered after the section body (e.g. the checkpoint gate). */
  renderFooter?: (sectionId: string) => ReactNode;
}

export const SectionMetaContext = createContext<SectionMetaContextValue>({});

export function useSectionMeta(): SectionMetaContextValue {
  return useContext(SectionMetaContext);
}
