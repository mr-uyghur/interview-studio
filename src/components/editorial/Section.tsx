'use client';

import type { ReactNode } from 'react';
import { useSectionMeta } from './lessonContext';

export interface SectionProps {
  id: string;
  /** Optional: renders the section heading. Omit if the MDX body starts with `## Heading`. */
  title?: string;
  eyebrow?: string;
  children?: ReactNode;
}

/**
 * Semantic section wrapper with a Warm Paper hairline divider. Checkpoint and
 * note chrome come from SectionMetaContext (provided by the lesson layout).
 */
export function Section({ id, title, eyebrow, children }: SectionProps) {
  const meta = useSectionMeta();
  const action = meta.renderHeaderAction?.(id);
  const footer = meta.renderFooter?.(id);
  const hasHeader = Boolean(title || eyebrow || action);

  return (
    <section
      id={id}
      data-section-id={id}
      className="mt-14 scroll-mt-24 border-t border-hairline pt-10 first:mt-0 first:border-t-0 first:pt-0"
    >
      {hasHeader && (
        <header className="mb-4 flex items-start justify-between gap-4">
          <div className="min-w-0">
            {eyebrow && (
              <p className="mb-1 font-sans text-xs font-medium uppercase tracking-[0.08em] text-ink-muted">
                {eyebrow}
              </p>
            )}
            {title && (
              <h2 className="font-sans text-2xl font-semibold leading-snug tracking-tight text-ink">
                {title}
              </h2>
            )}
          </div>
          {action && <div className="shrink-0">{action}</div>}
        </header>
      )}
      {children}
      {footer && <div className="mt-8">{footer}</div>}
    </section>
  );
}
