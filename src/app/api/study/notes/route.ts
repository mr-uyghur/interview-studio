import { NextResponse } from 'next/server';
import { getModuleById } from '@/content/curriculum';
import { badRequest, readJsonBody, serverError } from '@/study-state/apiGuards';
import { getStudyRepository } from '@/study-state/sqliteRepository';

const MAX_NOTE_CHARS = 20_000;

export async function POST(request: Request) {
  const parsed = await readJsonBody(request);
  if (!parsed.ok) return parsed.response;
  const { id, moduleId, sectionId, markdown, pinnedToQuickRef } = parsed.body;

  if (typeof moduleId !== 'string' || !moduleId) return badRequest('moduleId is required');
  if (!getModuleById(moduleId)) return badRequest(`Unknown moduleId: ${moduleId}`);
  if (typeof sectionId !== 'string' || !sectionId) return badRequest('sectionId is required');
  if (typeof markdown !== 'string') return badRequest('markdown is required');
  if (markdown.length > MAX_NOTE_CHARS) {
    return badRequest(`markdown exceeds ${MAX_NOTE_CHARS} characters`);
  }
  if (id !== undefined && typeof id !== 'string') return badRequest('id must be a string');

  try {
    const note = await getStudyRepository().upsertNote({
      id: id as string | undefined,
      moduleId,
      sectionId,
      markdown,
      pinnedToQuickRef: Boolean(pinnedToQuickRef),
    });
    return NextResponse.json(note);
  } catch (err) {
    return serverError(err, 'Failed to save note');
  }
}

export async function DELETE(request: Request) {
  const parsed = await readJsonBody(request);
  if (!parsed.ok) return parsed.response;
  const { id } = parsed.body;
  if (typeof id !== 'string' || !id) return badRequest('id is required');

  try {
    await getStudyRepository().deleteNote(id);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return serverError(err, 'Failed to delete note');
  }
}
