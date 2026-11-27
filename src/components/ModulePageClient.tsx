'use client';

import type { ReactNode } from 'react';
import type { CodingSpec } from '@/content/specs/types';
import type { CurriculumNode, LessonFrontmatter } from '@/content/types';
import { CodingLessonLayout } from './CodingLessonLayout';
import { EditorialLessonLayout } from './EditorialLessonLayout';

export interface ModulePageClientProps {
  node: CurriculumNode;
  frontmatter: LessonFrontmatter;
  spec?: CodingSpec;
  prevAuthored?: CurriculumNode | null;
  nextAuthored?: CurriculumNode | null;
  children: ReactNode;
}

export function ModulePageClient({
  node,
  frontmatter,
  spec,
  prevAuthored,
  nextAuthored,
  children,
}: ModulePageClientProps) {
  if (frontmatter.layout === 'coding') {
    return (
      <CodingLessonLayout
        node={node}
        frontmatter={frontmatter}
        spec={spec}
        prevAuthored={prevAuthored}
        nextAuthored={nextAuthored}
      >
        {children}
      </CodingLessonLayout>
    );
  }

  return (
    <EditorialLessonLayout
      node={node}
      frontmatter={frontmatter}
      prevAuthored={prevAuthored}
      nextAuthored={nextAuthored}
    >
      {children}
    </EditorialLessonLayout>
  );
}
