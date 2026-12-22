import Link from 'next/link';
import { Fragment } from 'react';

/** Renders `code`, **bold** and [links](/to/app/pages) inside plain text props, so lesson data can stay plain strings. */
export function Inline({ children }: { children?: string | null }) {
  if (!children) return null;
  if (!/`|\*\*|\]\(\//.test(children)) return <>{children}</>;
  return (
    <>
      {children.split(/(`[^`]+`|(?<!\w)\*\*[^*\s][^*]*\*\*|\[[^\]]+\]\(\/[^)\s]*\))/g).map((part, i) =>
        part.startsWith('`') && part.length > 2 ? (
          <code key={i} className="rounded bg-subtle px-1 py-px font-mono text-[0.88em] text-ink">{part.slice(1, -1)}</code>
        ) : part.startsWith('**') && part.length > 4 ? (
          <strong key={i} className="font-semibold text-ink">{part.slice(2, -2)}</strong>
        ) : /^\[[^\]]+\]\(\//.test(part) ? (
          <Link key={i} href={part.slice(part.indexOf('](') + 2, -1)} className="text-accent underline underline-offset-2">{part.slice(1, part.indexOf(']('))}</Link>
        ) : (
          <Fragment key={i}>{part}</Fragment>
        )
      )}
    </>
  );
}
