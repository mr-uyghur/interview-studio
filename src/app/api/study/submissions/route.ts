import { NextResponse } from 'next/server';
import { getModuleById } from '@/content/curriculum';
import { badRequest, readJsonBody, serverError } from '@/study-state/apiGuards';
import { getStudyRepository } from '@/study-state/sqliteRepository';

const MAX_FILES_JSON_BYTES = 256 * 1024;

function toCount(value: unknown): number | null {
  if (value === undefined) return 0;
  return typeof value === 'number' && Number.isInteger(value) && value >= 0 ? value : null;
}

export async function POST(request: Request) {
  const parsed = await readJsonBody(request);
  if (!parsed.ok) return parsed.response;
  const { moduleId, language, filesJson } = parsed.body;

  if (typeof moduleId !== 'string' || !moduleId) return badRequest('moduleId is required');
  if (!getModuleById(moduleId)) return badRequest(`Unknown moduleId: ${moduleId}`);
  if (language !== 'python' && language !== 'typescript') {
    return badRequest('language must be "python" or "typescript"');
  }
  if (typeof filesJson !== 'string') return badRequest('filesJson is required');
  if (Buffer.byteLength(filesJson, 'utf8') > MAX_FILES_JSON_BYTES) {
    return badRequest('filesJson too large');
  }
  const passedCount = toCount(parsed.body.passedCount);
  const totalCount = toCount(parsed.body.totalCount);
  if (passedCount === null || totalCount === null) {
    return badRequest('passedCount and totalCount must be non-negative integers');
  }

  try {
    const submission = await getStudyRepository().saveSubmission({
      moduleId,
      language,
      filesJson,
      passedCount,
      totalCount,
    });
    return NextResponse.json(submission);
  } catch (err) {
    return serverError(err, 'Failed to save submission');
  }
}
