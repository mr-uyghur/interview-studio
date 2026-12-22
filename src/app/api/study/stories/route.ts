import { NextResponse } from 'next/server';
import { badRequest, readJsonBody, serverError } from '@/study-state/apiGuards';
import { getStudyRepository } from '@/study-state/sqliteRepository';

const TEXT_FIELDS = ['title', 'context', 'action', 'result', 'learning'] as const;
const LIST_FIELDS = ['signalsJson', 'companyFitJson'] as const;
const MAX_CHARS = 8_000;

function isStringListJson(value: unknown): value is string {
  if (typeof value !== 'string' || value.length > MAX_CHARS) return false;
  try {
    const list: unknown = JSON.parse(value);
    return Array.isArray(list) && list.every((x) => typeof x === 'string');
  } catch {
    return false;
  }
}

export async function POST(request: Request) {
  const parsed = await readJsonBody(request);
  if (!parsed.ok) return parsed.response;
  const { body } = parsed;

  for (const field of TEXT_FIELDS) {
    const value = body[field];
    if (typeof value !== 'string') return badRequest(`${field} must be a string`);
    if (value.length > MAX_CHARS) return badRequest(`${field} exceeds ${MAX_CHARS} characters`);
  }
  if (!(body.title as string).trim()) return badRequest('title is required');
  for (const field of LIST_FIELDS) {
    if (!isStringListJson(body[field])) return badRequest(`${field} must be a JSON list of strings`);
  }
  if (body.id !== undefined && typeof body.id !== 'string') return badRequest('id must be a string');

  try {
    const story = await getStudyRepository().upsertStory({
      id: (body.id as string | undefined) ?? '',
      title: (body.title as string).trim(),
      context: body.context as string,
      action: body.action as string,
      result: body.result as string,
      learning: body.learning as string,
      signalsJson: body.signalsJson as string,
      companyFitJson: body.companyFitJson as string,
    });
    return NextResponse.json(story);
  } catch (err) {
    return serverError(err, 'Failed to save story');
  }
}

export async function DELETE(request: Request) {
  const parsed = await readJsonBody(request);
  if (!parsed.ok) return parsed.response;
  const { id } = parsed.body;
  if (typeof id !== 'string' || !id) return badRequest('id is required');

  try {
    await getStudyRepository().deleteStory(id);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return serverError(err, 'Failed to delete story');
  }
}
