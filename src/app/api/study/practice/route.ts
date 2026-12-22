import { NextResponse } from 'next/server';
import { getModuleById } from '@/content/curriculum';
import { badRequest, readJsonBody, serverError } from '@/study-state/apiGuards';
import { PRACTICE_KINDS, type PracticeKind } from '@/study-state/repository';
import { getStudyRepository } from '@/study-state/sqliteRepository';

const MAX_DETAIL_CHARS = 100_000;

export async function POST(request: Request) {
  const parsed = await readJsonBody(request);
  if (!parsed.ok) return parsed.response;
  const { kind, moduleId, title, durationSec, score, detailJson } = parsed.body;

  if (!PRACTICE_KINDS.includes(kind as PracticeKind)) return badRequest('Unknown practice kind');
  if (moduleId !== null && (typeof moduleId !== 'string' || !getModuleById(moduleId))) {
    return badRequest(`Unknown moduleId: ${String(moduleId)}`);
  }
  if (typeof title !== 'string' || !title.trim() || title.length > 200) {
    return badRequest('title must be 1 to 200 characters');
  }
  if (!Number.isInteger(durationSec) || (durationSec as number) < 0) {
    return badRequest('durationSec must be a non-negative integer');
  }
  if (!Number.isInteger(score) || (score as number) < 0 || (score as number) > 100) {
    return badRequest('score must be an integer from 0 to 100');
  }
  if (typeof detailJson !== 'string' || detailJson.length > MAX_DETAIL_CHARS) {
    return badRequest(`detailJson must be a string of at most ${MAX_DETAIL_CHARS} characters`);
  }

  try {
    const session = await getStudyRepository().savePracticeSession({
      kind: kind as PracticeKind,
      moduleId: moduleId as string | null,
      title: title.trim(),
      durationSec: durationSec as number,
      score: score as number,
      detailJson,
    });
    return NextResponse.json(session);
  } catch (err) {
    return serverError(err, 'Failed to save practice session');
  }
}
