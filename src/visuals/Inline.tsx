import { Fragment } from 'react';

/** Renders `code` and **bold** inside plain text props, so lesson data can stay plain strings. */
export function Inline({ children }: { children?: string | null }) {
  if (!children) return null;
  if (!/`|\*\*/.test(children)) return <>{children}</>;
  return (
    <>
      {children.split(/(`[^`]+`|(?<!\w)\*\*[^*\s][^*]*\*\*)/g).map((part, i) =>
        part.startsWith('`') && part.length > 2 ? (
          <code key={i} className="rounded bg-subtle px-1 py-px font-mono text-[0.88em] text-ink">{part.slice(1, -1)}</code>
        ) : part.startsWith('**') && part.length > 4 ? (
          <strong key={i} className="font-semibold text-ink">{part.slice(2, -2)}</strong>
        ) : (
          <Fragment key={i}>{part}</Fragment>
        )
      )}
    </>
  );
}
