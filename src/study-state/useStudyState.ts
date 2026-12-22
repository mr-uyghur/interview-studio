'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { MasteryLevel } from '@/content/types';
import type { ToastState } from '@/components/editorial/ToastBanner';
import {
  EMPTY_STUDY_SNAPSHOT,
  MAX_PRACTICE_SESSIONS,
  trimSubmissions,
  type BehavioralStoryRecord,
  type CodeSubmissionRecord,
  type ModuleProgressRecord,
  type PracticeSessionRecord,
  type SectionNoteRecord,
  type StudySnapshot,
  type UserPreferencesRecord,
} from './repository';
import { computeReviewTransition } from './spacedRepetition';

type PreferenceInput = Partial<Omit<UserPreferencesRecord, 'id' | 'updatedAt'>>;

export type StoryInput = Omit<BehavioralStoryRecord, 'id' | 'updatedAt'> & { id?: string };
export type PracticeInput = Omit<PracticeSessionRecord, 'id' | 'updatedAt'>;

export interface UseStudyStateReturn {
  snapshot: StudySnapshot;
  isLoading: boolean;
  error: string | null;
  clearError: () => void;
  toast: ToastState | null;
  dismissToast: () => void;
  refresh: () => Promise<void>;
  saveProgress: (
    moduleId: string,
    mastery: MasteryLevel,
    confidence: number
  ) => Promise<void>;
  saveNote: (
    moduleId: string,
    sectionId: string,
    markdown: string,
    pinnedToQuickRef: boolean,
    id?: string
  ) => Promise<void>;
  deleteNote: (id: string) => Promise<void>;
  saveSubmission: (
    moduleId: string,
    language: 'python' | 'typescript',
    filesJson: string,
    passedCount: number,
    totalCount: number
  ) => Promise<void>;
  /** Resolves to the saved story, or null when saving failed (an error toast is shown). */
  saveStory: (input: StoryInput) => Promise<BehavioralStoryRecord | null>;
  deleteStory: (id: string) => Promise<void>;
  savePractice: (input: PracticeInput) => Promise<PracticeSessionRecord | null>;
  updatePreferences: (input: PreferenceInput) => Promise<void>;
}

const MASTERY_LABELS: Record<MasteryLevel, string> = {
  unseen: 'Unseen',
  shaky: 'Needs review',
  solid: 'Solid',
  'interview-ready': 'Interview-ready',
};

function describeProgressSave(record: ModuleProgressRecord): string {
  if (record.mastery === 'unseen' || !record.nextReviewAt) return 'Reset to Unseen';
  const days = Math.max(
    1,
    Math.round((Date.parse(record.nextReviewAt) - Date.now()) / (24 * 60 * 60 * 1000))
  );
  return `Saved: ${MASTERY_LABELS[record.mastery]} · next review in ${days} ${days === 1 ? 'day' : 'days'}`;
}

async function postJson<T>(
  url: string,
  method: 'POST' | 'DELETE',
  body: unknown,
  failure: string
): Promise<T> {
  const res = await fetch(url, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    let detail = '';
    try {
      const data = (await res.json()) as { error?: string };
      detail = data.error ? `: ${data.error}` : '';
    } catch {
      /* non-JSON error body */
    }
    throw new Error(`${failure} (${res.status})${detail}`);
  }
  return (await res.json()) as T;
}

/**
 * Study-state hook with optimistic updates.
 *
 * - Seeded from a server-loaded `initialSnapshot` (no EMPTY flash, no initial fetch).
 * - All state writes are functional (`setSnapshot(prev => …)`), so concurrent
 *   mutations never clobber each other.
 * - Rollback is per key: a failed request restores only the record it touched,
 *   and only if no newer request for that key has started since.
 * - The server response is authoritative and replaces the optimistic record.
 * - All returned callbacks are referentially stable.
 */
export function useStudyState(initialSnapshot?: StudySnapshot): UseStudyStateReturn {
  const [snapshot, setSnapshot] = useState<StudySnapshot>(
    initialSnapshot ?? EMPTY_STUDY_SNAPSHOT
  );
  const [isLoading, setIsLoading] = useState<boolean>(!initialSnapshot);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastState | null>(null);

  const snapshotRef = useRef(snapshot);
  snapshotRef.current = snapshot;
  const seqRef = useRef<Map<string, number>>(new Map());
  const toastIdRef = useRef(0);

  /** Registers a new in-flight request for `key`; returns a predicate for "still the latest". */
  const beginRequest = useCallback((key: string) => {
    const next = (seqRef.current.get(key) ?? 0) + 1;
    seqRef.current.set(key, next);
    return () => seqRef.current.get(key) === next;
  }, []);

  const fail = useCallback((err: unknown, fallback: string) => {
    const message = err instanceof Error ? err.message : fallback;
    setError(message);
    toastIdRef.current += 1;
    setToast({ id: toastIdRef.current, message: `Not saved — ${message}`, tone: 'error' });
  }, []);

  const clearError = useCallback(() => setError(null), []);
  const dismissToast = useCallback(() => setToast(null), []);

  const refresh = useCallback(async () => {
    try {
      setError(null);
      const res = await fetch('/api/study/state', { cache: 'no-store' });
      if (!res.ok) throw new Error(`Failed to fetch study state (${res.status})`);
      setSnapshot((await res.json()) as StudySnapshot);
    } catch (err) {
      fail(err, 'Failed to load study state');
    } finally {
      setIsLoading(false);
    }
  }, [fail]);

  useEffect(() => {
    if (!initialSnapshot) void refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- initial load only
  }, []);

  const saveProgress = useCallback(
    async (moduleId: string, mastery: MasteryLevel, confidence: number) => {
      const isLatest = beginRequest(`progress:${moduleId}`);
      const previous: ModuleProgressRecord | undefined =
        snapshotRef.current.progress[moduleId];
      const now = new Date();
      const t = computeReviewTransition(previous, { mastery, confidence }, now);
      const optimistic: ModuleProgressRecord = {
        moduleId,
        mastery: t.mastery,
        confidence: t.confidence,
        lastReviewedAt: t.lastReviewedAt,
        nextReviewAt: t.nextReviewAt,
        reviewCount: t.reviewCount,
        updatedAt: now.toISOString(),
      };

      setSnapshot((prev) => ({
        ...prev,
        progress: { ...prev.progress, [moduleId]: optimistic },
      }));

      try {
        const saved = await postJson<ModuleProgressRecord>(
          '/api/study/progress',
          'POST',
          { moduleId, mastery, confidence },
          'Failed to save progress'
        );
        if (!isLatest()) return;
        setSnapshot((prev) => ({
          ...prev,
          progress: { ...prev.progress, [moduleId]: saved },
        }));
        toastIdRef.current += 1;
        setToast({
          id: toastIdRef.current,
          message: describeProgressSave(saved),
          tone: 'success',
        });
      } catch (err) {
        if (isLatest()) {
          setSnapshot((prev) => {
            const progress = { ...prev.progress };
            if (previous) progress[moduleId] = previous;
            else delete progress[moduleId];
            return { ...prev, progress };
          });
        }
        fail(err, 'Failed to save progress');
      }
    },
    [beginRequest, fail]
  );

  const saveNote = useCallback(
    async (
      moduleId: string,
      sectionId: string,
      markdown: string,
      pinnedToQuickRef: boolean,
      id?: string
    ) => {
      const tempId = id ?? `temp-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      const isLatest = beginRequest(`note:${tempId}`);
      const previous = snapshotRef.current.notes.find((n) => n.id === tempId);
      const optimistic: SectionNoteRecord = {
        id: tempId,
        moduleId,
        sectionId,
        markdown,
        pinnedToQuickRef,
        updatedAt: new Date().toISOString(),
      };

      setSnapshot((prev) => ({
        ...prev,
        notes: [optimistic, ...prev.notes.filter((n) => n.id !== tempId)],
      }));

      try {
        const saved = await postJson<SectionNoteRecord>(
          '/api/study/notes',
          'POST',
          { id, moduleId, sectionId, markdown, pinnedToQuickRef },
          'Failed to save note'
        );
        if (!isLatest()) return;
        setSnapshot((prev) => ({
          ...prev,
          notes: [saved, ...prev.notes.filter((n) => n.id !== tempId && n.id !== saved.id)],
        }));
      } catch (err) {
        if (isLatest()) {
          setSnapshot((prev) => ({
            ...prev,
            notes: previous
              ? [previous, ...prev.notes.filter((n) => n.id !== tempId)]
              : prev.notes.filter((n) => n.id !== tempId),
          }));
        }
        fail(err, 'Failed to save note');
      }
    },
    [beginRequest, fail]
  );

  const deleteNote = useCallback(
    async (id: string) => {
      const isLatest = beginRequest(`note:${id}`);
      const previous = snapshotRef.current.notes.find((n) => n.id === id);
      setSnapshot((prev) => ({ ...prev, notes: prev.notes.filter((n) => n.id !== id) }));

      try {
        await postJson<{ ok: true }>('/api/study/notes', 'DELETE', { id }, 'Failed to delete note');
      } catch (err) {
        if (isLatest() && previous) {
          setSnapshot((prev) =>
            prev.notes.some((n) => n.id === id)
              ? prev
              : { ...prev, notes: [previous, ...prev.notes] }
          );
        }
        fail(err, 'Failed to delete note');
      }
    },
    [beginRequest, fail]
  );

  const saveSubmission = useCallback(
    async (
      moduleId: string,
      language: 'python' | 'typescript',
      filesJson: string,
      passedCount: number,
      totalCount: number
    ) => {
      const tempId = `temp-sub-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      const optimistic: CodeSubmissionRecord = {
        id: tempId,
        moduleId,
        language,
        filesJson,
        passedCount,
        totalCount,
        updatedAt: new Date().toISOString(),
      };

      setSnapshot((prev) => ({
        ...prev,
        submissions: trimSubmissions([optimistic, ...prev.submissions]),
      }));

      try {
        const saved = await postJson<CodeSubmissionRecord>(
          '/api/study/submissions',
          'POST',
          { moduleId, language, filesJson, passedCount, totalCount },
          'Failed to save submission'
        );
        setSnapshot((prev) => ({
          ...prev,
          submissions: trimSubmissions([
            saved,
            ...prev.submissions.filter((s) => s.id !== tempId),
          ]),
        }));
      } catch (err) {
        setSnapshot((prev) => ({
          ...prev,
          submissions: prev.submissions.filter((s) => s.id !== tempId),
        }));
        fail(err, 'Failed to save submission');
      }
    },
    [fail]
  );

  // Stories and sessions are saved explicitly by a button, so they wait for the
  // server instead of updating optimistically: the form keeps the text if it fails.
  const saveStory = useCallback(
    async (input: StoryInput) => {
      try {
        const saved = await postJson<BehavioralStoryRecord>(
          '/api/study/stories',
          'POST',
          input,
          'Failed to save story'
        );
        setSnapshot((prev) => ({
          ...prev,
          stories: [saved, ...prev.stories.filter((s) => s.id !== saved.id)],
        }));
        return saved;
      } catch (err) {
        fail(err, 'Failed to save story');
        return null;
      }
    },
    [fail]
  );

  const deleteStory = useCallback(
    async (id: string) => {
      try {
        await postJson<{ ok: true }>('/api/study/stories', 'DELETE', { id }, 'Failed to delete story');
        setSnapshot((prev) => ({ ...prev, stories: prev.stories.filter((s) => s.id !== id) }));
      } catch (err) {
        fail(err, 'Failed to delete story');
      }
    },
    [fail]
  );

  const savePractice = useCallback(
    async (input: PracticeInput) => {
      try {
        const saved = await postJson<PracticeSessionRecord>(
          '/api/study/practice',
          'POST',
          input,
          'Failed to save practice session'
        );
        setSnapshot((prev) => ({
          ...prev,
          practice: [saved, ...prev.practice].slice(0, MAX_PRACTICE_SESSIONS),
        }));
        return saved;
      } catch (err) {
        fail(err, 'Failed to save practice session');
        return null;
      }
    },
    [fail]
  );

  const updatePreferences = useCallback(
    async (input: PreferenceInput) => {
      const keys = (Object.keys(input) as Array<keyof PreferenceInput>).filter(
        (k) => input[k] !== undefined
      );
      const latestFlags = keys.map((k) => beginRequest(`pref:${k}`));
      const previousPrefs = snapshotRef.current.preferences;

      setSnapshot((prev) => ({
        ...prev,
        preferences: { ...prev.preferences, ...input, updatedAt: new Date().toISOString() },
      }));

      try {
        const saved = await postJson<UserPreferencesRecord>(
          '/api/study/preferences',
          'POST',
          input,
          'Failed to update preferences'
        );
        setSnapshot((prev) => {
          // Only adopt server values for keys whose request is still the newest.
          const merged = { ...prev.preferences, updatedAt: saved.updatedAt };
          keys.forEach((k, i) => {
            if (latestFlags[i]()) (merged as Record<string, unknown>)[k] = saved[k];
          });
          return { ...prev, preferences: merged };
        });
      } catch (err) {
        setSnapshot((prev) => {
          const reverted = { ...prev.preferences };
          keys.forEach((k, i) => {
            if (latestFlags[i]()) (reverted as Record<string, unknown>)[k] = previousPrefs[k];
          });
          return { ...prev, preferences: reverted };
        });
        fail(err, 'Failed to update preferences');
      }
    },
    [beginRequest, fail]
  );

  return useMemo(
    () => ({
      snapshot,
      isLoading,
      error,
      clearError,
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
    }),
    [
      snapshot,
      isLoading,
      error,
      clearError,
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
    ]
  );
}
