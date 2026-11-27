import { NextResponse } from 'next/server';
import { getGuideBySlug } from '@/content/curriculum';
import { badRequest, readJsonBody, serverError } from '@/study-state/apiGuards';
import type { ThemePreference } from '@/study-state/repository';
import { getStudyRepository } from '@/study-state/sqliteRepository';

export async function POST(request: Request) {
  const parsed = await readJsonBody(request);
  if (!parsed.ok) return parsed.response;
  const { activeGuideSlug, preferredLang, cinemaDefault, theme } = parsed.body;

  if (activeGuideSlug !== undefined) {
    if (typeof activeGuideSlug !== 'string' || !getGuideBySlug(activeGuideSlug)) {
      return badRequest(`Unknown guide slug: ${String(activeGuideSlug)}`);
    }
  }
  if (
    preferredLang !== undefined &&
    preferredLang !== 'python' &&
    preferredLang !== 'typescript'
  ) {
    return badRequest('preferredLang must be "python" or "typescript"');
  }
  if (cinemaDefault !== undefined && typeof cinemaDefault !== 'boolean') {
    return badRequest('cinemaDefault must be a boolean');
  }
  if (theme !== undefined && theme !== 'light' && theme !== 'dark') {
    return badRequest('theme must be "light" or "dark"');
  }

  try {
    const updated = await getStudyRepository().updatePreferences({
      activeGuideSlug: activeGuideSlug as string | undefined,
      preferredLang: preferredLang as 'python' | 'typescript' | undefined,
      cinemaDefault: cinemaDefault as boolean | undefined,
      theme: theme as ThemePreference | undefined,
    });
    return NextResponse.json(updated);
  } catch (err) {
    return serverError(err, 'Failed to update preferences');
  }
}
