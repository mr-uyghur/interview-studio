import { Inline } from './Inline';
import type { ReactNode } from 'react';

/** Card around every inline visual: title bar, body, caption. Breaks out a little wider than the prose. */
export function VisualFrame({
  title,
  caption,
  actions,
  children,
  stage = false,
}: {
  title?: string;
  caption?: string;
  actions?: ReactNode;
  children: ReactNode;
  /** Always-dark frame for 3D scenes. */
  stage?: boolean;
}) {
  return (
    <figure className={`visual-wide my-8 ${stage ? 'stage-scope' : ''}`}>
      <div className="overflow-hidden rounded-xl border border-hairline bg-surface text-ink">
        {(title || actions) && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline px-5 py-2.5">
            <p className="font-sans text-sm font-semibold text-ink"><Inline>{title}</Inline></p>
            {actions && <div className="flex flex-wrap items-center gap-1.5">{actions}</div>}
          </div>
        )}
        {children}
      </div>
      {caption && (
        <figcaption className="mt-2 max-w-measure font-sans text-sm leading-relaxed text-[var(--caption-ink)]">
          <Inline>{caption}</Inline>
        </figcaption>
      )}
    </figure>
  );
}
