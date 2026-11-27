import 'server-only';
import { connection } from 'next/server';
import { EMPTY_STUDY_SNAPSHOT, trimSubmissions, type StudySnapshot } from './repository';
import { getStudyRepository } from './sqliteRepository';

/**
 * Server-only snapshot loader for the root layout, so SSR renders real study
 * state (no EMPTY_SNAPSHOT flash) and the client does no initial fetch.
 *
 * Only the newest submission per (module, language) is inlined into the HTML
 * payload; the full (<=10) history stays available via GET /api/study/state.
 */
export async function getServerStudySnapshot(): Promise<StudySnapshot> {
  // Opt this render into request-time (dynamic) rendering: study state is per-user and mutable.
  await connection();
  try {
    const snapshot = await getStudyRepository().getFullSnapshot();
    return { ...snapshot, submissions: trimSubmissions(snapshot.submissions, 1) };
  } catch (err) {
    console.error('[study-state] failed to load server snapshot:', err);
    return EMPTY_STUDY_SNAPSHOT;
  }
}
