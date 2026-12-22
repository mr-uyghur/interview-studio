'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { ToastBanner, type ToastState } from '@/components/editorial/ToastBanner';
import { getGuideBySlug } from '@/content/curriculum';
import type { LiveLessonStudyCallbacks } from '@/content/lessonContract';
import type { GuidePlaybook, MasteryLevel } from '@/content/types';
import type { StudySnapshot, ThemePreference } from '@/study-state/repository';
import {
  useStudyState,
  type UseStudyStateReturn,
} from '@/study-state/useStudyState';

// ---------------------------------------------------------------------------
// Three contexts so consumers subscribe only to what they need:
//  - StudyDataContext:    snapshot + derived data (changes on every mutation)
//  - StudyActionsContext: stable callbacks (never changes after mount)
//  - UiContext:           command palette, cinema, toast (changes rarely)
// `useAppContext()` merges all three for backwards compatibility.
// ---------------------------------------------------------------------------

export interface StudyDataValue {
  snapshot: StudySnapshot;
  isLoading: boolean;
  error: string | null;
  activeGuide: GuidePlaybook | undefined;
  buildLessonCallbacks: (moduleId: string) => LiveLessonStudyCallbacks;
}

export interface StudyActionsValue {
  refresh: UseStudyStateReturn['refresh'];
  saveProgress: UseStudyStateReturn['saveProgress'];
  saveNote: UseStudyStateReturn['saveNote'];
  deleteNote: UseStudyStateReturn['deleteNote'];
  saveSubmission: UseStudyStateReturn['saveSubmission'];
  saveStory: UseStudyStateReturn['saveStory'];
  deleteStory: UseStudyStateReturn['deleteStory'];
  savePractice: UseStudyStateReturn['savePractice'];
  updatePreferences: UseStudyStateReturn['updatePreferences'];
  clearError: () => void;
}

export interface UiValue {
  commandPaletteOpen: boolean;
  setCommandPaletteOpen: React.Dispatch<React.SetStateAction<boolean>>;
  cinemaMode: boolean;
  setCinemaMode: React.Dispatch<React.SetStateAction<boolean>>;
  toggleCinemaMode: () => void;
  theme: ThemePreference;
  toggleTheme: () => void;
  toast: ToastState | null;
  dismissToast: () => void;
}

export type AppContextValue = StudyDataValue & StudyActionsValue & UiValue;

const StudyDataContext = createContext<StudyDataValue | null>(null);
const StudyActionsContext = createContext<StudyActionsValue | null>(null);
const UiContext = createContext<UiValue | null>(null);

function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
  if (target.isContentEditable) return true;
  if (target.closest('.monaco-editor')) return true;
  return false;
}

export function AppProvider({
  children,
  initialSnapshot,
}: {
  children: React.ReactNode;
  initialSnapshot?: StudySnapshot;
}) {
  const study = useStudyState(initialSnapshot);
  const {
    snapshot,
    isLoading,
    error,
    toast,
    dismissToast,
    refresh,
    saveProgress,
    saveNote,
    deleteNote,
    saveSubmission,
    saveStory,
    deleteStory,
    savePractice,
    updatePreferences,
    clearError,
  } = study;

  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [cinemaMode, setCinemaMode] = useState(
    initialSnapshot?.preferences.cinemaDefault ?? false
  );
  const [initializedCinema, setInitializedCinema] = useState(Boolean(initialSnapshot));

  // Only needed when no server snapshot was provided: adopt the persisted default once loaded.
  useEffect(() => {
    if (!isLoading && !initializedCinema) {
      setCinemaMode(snapshot.preferences.cinemaDefault);
      setInitializedCinema(true);
    }
  }, [initializedCinema, isLoading, snapshot.preferences.cinemaDefault]);

  const toggleCinemaMode = useCallback(() => {
    setCinemaMode((prev) => !prev);
  }, []);

  const theme: ThemePreference =
    snapshot.preferences.theme === 'light' ? 'light' : 'dark';

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }, [theme]);

  const toggleTheme = useCallback(() => {
    const next: ThemePreference = theme === 'dark' ? 'light' : 'dark';
    document.documentElement.classList.toggle('dark', next === 'dark');
    void updatePreferences({ theme: next });
  }, [theme, updatePreferences]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setCommandPaletteOpen((prev) => !prev);
        return;
      }

      if (
        !event.metaKey &&
        !event.ctrlKey &&
        !event.altKey &&
        event.key.toLowerCase() === 'f' &&
        !commandPaletteOpen &&
        !isTypingTarget(event.target)
      ) {
        event.preventDefault();
        setCinemaMode((prev) => !prev);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [commandPaletteOpen]);

  const activeGuideSlug = snapshot.preferences.activeGuideSlug;
  const activeGuide = useMemo(() => getGuideBySlug(activeGuideSlug), [activeGuideSlug]);

  const buildLessonCallbacks = useCallback(
    (moduleId: string): LiveLessonStudyCallbacks => {
      const progress = snapshot.progress[moduleId];
      const notesBySection: LiveLessonStudyCallbacks['notesBySection'] = {};
      for (const note of snapshot.notes) {
        if (note.moduleId !== moduleId) continue;
        (notesBySection[note.sectionId] ??= []).push({
          id: note.id,
          markdown: note.markdown,
          pinnedToQuickRef: note.pinnedToQuickRef,
          updatedAt: note.updatedAt,
        });
      }

      return {
        defaultLevelBar: activeGuide?.defaultLevelBar ?? 'senior',
        preferredLang: snapshot.preferences.preferredLang,
        cinemaMode,
        onToggleCinema: toggleCinemaMode,
        mastery: (progress?.mastery ?? 'unseen') as MasteryLevel,
        confidence: progress?.confidence ?? 3,
        onSaveProgress: async (mastery, confidence) => {
          await saveProgress(moduleId, mastery, confidence);
        },
        notesBySection,
        onSaveNote: async (sectionId, markdown, pinnedToQuickRef, id) => {
          await saveNote(moduleId, sectionId, markdown, pinnedToQuickRef, id);
        },
        onDeleteNote: async (id) => {
          await deleteNote(id);
        },
        onSaveSubmission: async (language, filesJson, passedCount, totalCount) => {
          await saveSubmission(moduleId, language, filesJson, passedCount, totalCount);
        },
      };
    },
    [
      activeGuide,
      cinemaMode,
      deleteNote,
      saveNote,
      saveProgress,
      saveSubmission,
      snapshot.notes,
      snapshot.preferences.preferredLang,
      snapshot.progress,
      toggleCinemaMode,
    ]
  );

  const dataValue = useMemo<StudyDataValue>(
    () => ({ snapshot, isLoading, error, activeGuide, buildLessonCallbacks }),
    [snapshot, isLoading, error, activeGuide, buildLessonCallbacks]
  );

  const actionsValue = useMemo<StudyActionsValue>(
    () => ({
      refresh,
      saveProgress,
      saveNote,
      deleteNote,
      saveSubmission,
      saveStory,
      deleteStory,
      savePractice,
      updatePreferences,
      clearError,
    }),
    [refresh, saveProgress, saveNote, deleteNote, saveSubmission, saveStory, deleteStory, savePractice, updatePreferences, clearError]
  );

  const uiValue = useMemo<UiValue>(
    () => ({
      commandPaletteOpen,
      setCommandPaletteOpen,
      cinemaMode,
      setCinemaMode,
      toggleCinemaMode,
      theme,
      toggleTheme,
      toast,
      dismissToast,
    }),
    [commandPaletteOpen, cinemaMode, toggleCinemaMode, theme, toggleTheme, toast, dismissToast]
  );

  return (
    <StudyActionsContext.Provider value={actionsValue}>
      <StudyDataContext.Provider value={dataValue}>
        <UiContext.Provider value={uiValue}>
          {children}
          <ToastBanner toast={toast} onDismiss={dismissToast} />
        </UiContext.Provider>
      </StudyDataContext.Provider>
    </StudyActionsContext.Provider>
  );
}

function useRequired<T>(ctx: T | null, name: string): T {
  if (!ctx) throw new Error(`${name} must be used inside AppProvider`);
  return ctx;
}

export function useStudyData(): StudyDataValue {
  return useRequired(useContext(StudyDataContext), 'useStudyData');
}

export function useStudyActions(): StudyActionsValue {
  return useRequired(useContext(StudyActionsContext), 'useStudyActions');
}

export function useUi(): UiValue {
  return useRequired(useContext(UiContext), 'useUi');
}

/** Backwards-compatible merged view; re-renders on any change. Prefer the focused hooks. */
export function useAppContext(): AppContextValue {
  const data = useRequired(useContext(StudyDataContext), 'useAppContext');
  const actions = useRequired(useContext(StudyActionsContext), 'useAppContext');
  const ui = useRequired(useContext(UiContext), 'useAppContext');
  return useMemo(() => ({ ...data, ...actions, ...ui }), [data, actions, ui]);
}
