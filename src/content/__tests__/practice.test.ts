import { describe, expect, it } from 'vitest';
import { getModuleById, practiceSurfaces } from '../curriculum';
import { STUDY_PATHS } from '../paths';
import { BEHAVIORAL_QUESTIONS } from '../practice/behavioral-questions';
import { MOCKS } from '../practice/mocks';
import { REVIEW_DRILLS } from '../practice/reviews';
import { BehavioralQuestionSchema, ReviewDrillSchema } from '../practice/types';

const unique = (ids: string[]) => expect(new Set(ids).size).toBe(ids.length);

describe('study paths', () => {
  it.each(STUDY_PATHS)('$slug lists real lessons once each', (path) => {
    const ids = path.parts.flatMap((p) => p.moduleIds);
    unique(ids);
    expect(ids.filter((id) => !getModuleById(id))).toEqual([]);
  });
});

describe('practice content', () => {
  it('every surface is a mock, the review drill or the quiz', () => {
    const slugs = [...MOCKS.map((m) => m.slug), 'code-review', 'quiz'].sort();
    expect(practiceSurfaces.map((s) => s.slug).sort()).toEqual(slugs);
  });

  it.each(REVIEW_DRILLS)('drill $id points at real lines', (drill) => {
    ReviewDrillSchema.parse(drill);
    const code = drill.code.replace(/\n$/, '').split('\n');
    const lines = [...drill.issues.flatMap((i) => i.lines), ...(drill.decoys ?? []).map((d) => d.line)];
    unique(lines.map(String));
    for (const n of lines) expect(code[n - 1]?.trim(), `line ${n}`).toBeTruthy();
  });

  it('behavioral questions are valid', () => {
    for (const q of BEHAVIORAL_QUESTIONS) BehavioralQuestionSchema.parse(q);
    unique(BEHAVIORAL_QUESTIONS.map((q) => q.id));
    unique(REVIEW_DRILLS.map((d) => d.id));
  });
});
