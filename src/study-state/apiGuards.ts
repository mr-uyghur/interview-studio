import { NextResponse } from 'next/server';

/**
 * Shared guards for mutating /api/study/* routes.
 * Requiring application/json forces a CORS preflight for cross-origin browser
 * requests, which blocks simple-form CSRF against the local study DB.
 */
export function requireJson(request: Request): NextResponse | null {
  const type = request.headers.get('content-type') ?? '';
  if (!type.toLowerCase().startsWith('application/json')) {
    return NextResponse.json(
      { error: 'Content-Type must be application/json' },
      { status: 415 }
    );
  }
  return null;
}

export type JsonBodyResult =
  | { ok: true; body: Record<string, unknown> }
  | { ok: false; response: NextResponse };

/** Content-type check + JSON object parse. Malformed JSON is a 400, never a 500. */
export async function readJsonBody(request: Request): Promise<JsonBodyResult> {
  const bad = requireJson(request);
  if (bad) return { ok: false, response: bad };
  try {
    const parsed: unknown = await request.json();
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return {
        ok: false,
        response: NextResponse.json({ error: 'JSON object body required' }, { status: 400 }),
      };
    }
    return { ok: true, body: parsed as Record<string, unknown> };
  } catch {
    return {
      ok: false,
      response: NextResponse.json({ error: 'Malformed JSON body' }, { status: 400 }),
    };
  }
}

export function badRequest(message: string): NextResponse {
  return NextResponse.json({ error: message }, { status: 400 });
}

export function serverError(err: unknown, fallback: string): NextResponse {
  console.error(`[api/study] ${fallback}:`, err);
  return NextResponse.json(
    { error: err instanceof Error ? err.message : fallback },
    { status: 500 }
  );
}
