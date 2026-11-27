import { NextResponse } from 'next/server';
import { getModuleById } from '@/content/curriculum';
import type { MasteryLevel } from '@/content/types';
import { badRequest, readJsonBody, serverError } from '@/study-state/apiGuards';
import { getStudyRepository } from '@/study-state/sqliteRepository';

const VALID_MASTERY = new Set<MasteryLevel>(['unseen', 'shaky', 'solid', 'interview-ready']);

export async function POST(request: Request) {
  const parsed = await readJsonBody(request);
  if (!parsed.ok) return parsed.response;
  const { moduleId, mastery, confidence } = parsed.body;

  if (typeof moduleId !== 'string' || !moduleId) return badRequest('moduleId is required');
  if (!getModuleById(moduleId)) return badRequest(`Unknown moduleId: ${moduleId}`);
  if (typeof mastery !== 'string' || !VALID_MASTERY.has(mastery as MasteryLevel)) {
    return badRequest('Invalid mastery level');
  }

  try {
    const record = await getStudyRepository().upsertProgress({
      moduleId,
      mastery: mastery as MasteryLevel,
      confidence: typeof confidence === 'number' && Number.isFinite(confidence) ? confidence : 3,
    });
    return NextResponse.json(record);
  } catch (err) {
    return serverError(err, 'Failed to save progress');
  }
}
