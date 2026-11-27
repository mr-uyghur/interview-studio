import { NextResponse } from 'next/server';
import { getStudyRepository } from '@/study-state/sqliteRepository';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const repo = getStudyRepository();
    const snapshot = await repo.getFullSnapshot();
    return NextResponse.json(snapshot);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to load study state' },
      { status: 500 }
    );
  }
}
