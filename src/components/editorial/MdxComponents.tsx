import { Inline } from '@/visuals/Inline';
import type { ComponentPropsWithoutRef, ReactNode } from 'react';
import { InlineStageSlot } from './InlineStageSlot';
import { Section } from './Section';
import { Unconfirmed } from './Provenance';
import { AlgoTrace, StepPlayer } from '@/visuals/algo/embeds';
import { LazyStoryBuilder } from '@/components/practice/LazyStoryBuilder';
import { ArchFlow, Concept3D } from '@/visuals/lazy';
import { BarCompare, Estimator } from '@/visuals/widgets/numbers';
import {
  Approaches,
  ClassMap,
  CodeTabs,
  DecisionPath,
  FlipCards,
  KeyIdeas,
  SequencePlayer,
  StateFlow,
  Steps,
  TryFirst,
} from '@/visuals/widgets/story';

export { InlineStageSlot, Section };

// ---------------------------------------------------------------------------
// Semantic lesson components (Contract A). Server-compatible: no hooks.
// ---------------------------------------------------------------------------

export type CalloutTone = 'note' | 'insight' | 'warn' | 'danger' | 'interview';

const CALLOUT_STYLES: Record<
  CalloutTone,
  { box: string; label: string; defaultTitle: string }
> = {
  note: {
    box: 'border-l-strong bg-subtle',
    label: 'text-ink-secondary',
    defaultTitle: 'Note',
  },
  insight: {
    box: 'border-l-accent bg-accent-soft',
    label: 'text-accent',
    defaultTitle: 'Key point',
  },
  warn: {
    box: 'border-l-warn bg-lens-soft',
    label: 'text-warn',
    defaultTitle: 'Watch out',
  },
  danger: {
    box: 'border-l-bad bg-subtle',
    label: 'text-bad',
    defaultTitle: 'This breaks',
  },
  interview: {
    box: 'border-l-ink bg-surface ring-1 ring-inset ring-hairline',
    label: 'text-ink',
    defaultTitle: 'In the interview',
  },
};

export function Callout({
  tone = 'note',
  title,
  children,
}: {
  tone?: CalloutTone;
  title?: string;
  children?: ReactNode;
}) {
  const s = CALLOUT_STYLES[tone] ?? CALLOUT_STYLES.note;
  return (
    <aside
      role="note"
      data-callout-tone={tone}
      className={`my-6 max-w-measure rounded-md border-l-[3px] px-5 py-4 ${s.box}`}
    >
      <p className={`mb-1 font-sans text-sm font-semibold ${s.label}`}>
        {title ?? s.defaultTitle}
      </p>
      <div className="font-serif text-[1.0625rem] leading-relaxed text-ink-secondary [&>:first-child]:mt-0 [&>:last-child]:mb-0 [&_p]:my-2">
        {children}
      </div>
    </aside>
  );
}

export interface BackOfEnvelopeItem {
  label: string;
  formula: string;
  result: string;
  note?: string;
}

export function BackOfEnvelope({
  title = 'Back of the envelope',
  items,
}: {
  title?: string;
  items: BackOfEnvelopeItem[];
}) {
  return (
    <figure className="my-8 rounded-xl border border-hairline bg-surface">
      <figcaption className="border-b border-hairline px-5 py-3 font-sans text-sm font-semibold text-ink">
        {title}
      </figcaption>
      <dl className="divide-y divide-hairline">
        {items.map((item, i) => (
          <div
            key={`${item.label}-${i}`}
            className="grid gap-x-6 gap-y-1 px-5 py-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)_auto] sm:items-baseline"
          >
            <dt className="font-sans text-sm font-medium text-ink">{item.label}</dt>
            <dd className="font-mono text-[0.8125rem] text-ink-secondary">{item.formula}</dd>
            <dd className="font-sans text-sm font-semibold tabular-nums text-accent sm:text-right">
              {item.result}
            </dd>
            {item.note && (
              <dd className="font-sans text-xs leading-relaxed text-ink-muted sm:col-span-3">
                {item.note}
              </dd>
            )}
          </div>
        ))}
      </dl>
    </figure>
  );
}

export function TradeoffTable({
  headers,
  rows,
}: {
  headers: string[];
  rows: ReactNode[][];
}) {
  return (
    <div className="my-8 overflow-x-auto rounded-xl border border-hairline bg-surface">
      <table className="w-full border-collapse text-left font-sans text-sm">
        <thead className="bg-subtle">
          <tr>
            {headers.map((h, i) => (
              <th
                key={`${h}-${i}`}
                scope="col"
                className="border-b border-hairline px-4 py-2.5 font-semibold text-ink"
              >
                <Inline>{h}</Inline>
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-hairline">
          {rows.map((row, r) => (
            <tr key={r} className="align-top">
              {row.map((cell, c) => (
                <td
                  key={c}
                  className={`px-4 py-2.5 leading-relaxed ${
                    c === 0 ? 'font-medium text-ink' : 'text-ink-secondary'
                  }`}
                >
                  {typeof cell === 'string' ? <Inline>{cell}</Inline> : cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function Figure({
  title,
  caption,
  children,
}: {
  title?: string;
  caption?: string;
  children?: ReactNode;
}) {
  return (
    <figure className="my-8">
      <div className="overflow-hidden rounded-xl border border-hairline bg-surface">
        {title && (
          <div className="border-b border-hairline px-4 py-2 font-sans text-sm font-medium text-ink">
            {title}
          </div>
        )}
        <div className="p-4">{children}</div>
      </div>
      {caption && (
        <figcaption className="mt-2 max-w-measure font-sans text-sm leading-relaxed text-ink-muted">
          {caption}
        </figcaption>
      )}
    </figure>
  );
}

export interface FollowUpItem {
  question: string;
  signal: string;
  redFlag?: string;
}

export function FollowUps({
  title = 'Likely follow-ups',
  items,
}: {
  title?: string;
  items: FollowUpItem[];
}) {
  return (
    <div className="my-8 max-w-measure">
      <h3 className="mb-3 font-sans text-lg font-semibold text-ink">{title}</h3>
      <ol className="space-y-5">
        {items.map((item, i) => (
          <li key={i} className="border-l-2 border-hairline pl-4">
            <p className="font-serif text-[1.0625rem] font-medium leading-snug text-ink">
              <Inline>{item.question}</Inline>
            </p>
            <p className="mt-1.5 font-sans text-sm leading-relaxed text-ink-secondary">
              <span className="font-semibold text-ok">Strong signal: </span>
              <Inline>{item.signal}</Inline>
            </p>
            {item.redFlag && (
              <p className="mt-1 font-sans text-sm leading-relaxed text-ink-secondary">
                <span className="font-semibold text-bad">Red flag: </span>
                <Inline>{item.redFlag}</Inline>
              </p>
            )}
          </li>
        ))}
      </ol>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Warm Paper typography for plain Markdown elements.
// ---------------------------------------------------------------------------

type P<T extends keyof React.JSX.IntrinsicElements> = ComponentPropsWithoutRef<T>;

function cx(...parts: Array<string | undefined>): string {
  return parts.filter(Boolean).join(' ');
}

const elements = {
  h1: ({ className, ...props }: P<'h1'>) => (
    <h1
      {...props}
      className={cx(
        'mb-4 max-w-measure font-sans text-4xl font-semibold leading-tight tracking-tight text-ink',
        className
      )}
    />
  ),
  h2: ({ className, ...props }: P<'h2'>) => (
    <h2
      {...props}
      className={cx(
        'mb-4 mt-10 max-w-measure font-sans text-2xl font-semibold leading-snug tracking-tight text-ink',
        className
      )}
    />
  ),
  h3: ({ className, ...props }: P<'h3'>) => (
    <h3
      {...props}
      className={cx(
        'mb-3 mt-8 max-w-measure font-sans text-lg font-semibold leading-snug text-ink',
        className
      )}
    />
  ),
  h4: ({ className, ...props }: P<'h4'>) => (
    <h4
      {...props}
      className={cx(
        'mb-2 mt-6 max-w-measure font-sans text-base font-semibold text-ink',
        className
      )}
    />
  ),
  p: ({ className, ...props }: P<'p'>) => (
    <p
      {...props}
      className={cx(
        'my-5 max-w-measure font-serif text-[1.1875rem] leading-[1.75] text-ink-secondary',
        className
      )}
    />
  ),
  ul: ({ className, ...props }: P<'ul'>) => (
    <ul
      {...props}
      className={cx(
        'my-5 max-w-measure list-disc space-y-2 pl-6 font-serif text-[1.1875rem] leading-[1.7] text-ink-secondary marker:text-ink-muted',
        className
      )}
    />
  ),
  ol: ({ className, ...props }: P<'ol'>) => (
    <ol
      {...props}
      className={cx(
        'my-5 max-w-measure list-decimal space-y-2 pl-6 font-serif text-[1.1875rem] leading-[1.7] text-ink-secondary marker:font-sans marker:text-ink-muted',
        className
      )}
    />
  ),
  li: ({ className, ...props }: P<'li'>) => (
    <li {...props} className={cx('pl-1 [&>ol]:my-2 [&>p]:my-2 [&>ul]:my-2', className)} />
  ),
  a: ({ className, ...props }: P<'a'>) => (
    <a
      {...props}
      className={cx(
        'text-accent underline decoration-accent/40 underline-offset-2 transition-colors hover:decoration-accent',
        className
      )}
    />
  ),
  strong: ({ className, ...props }: P<'strong'>) => (
    <strong {...props} className={cx('font-semibold text-ink', className)} />
  ),
  hr: ({ className, ...props }: P<'hr'>) => (
    <hr {...props} className={cx('my-10 border-0 border-t border-hairline', className)} />
  ),
  blockquote: ({ className, ...props }: P<'blockquote'>) => (
    <blockquote
      {...props}
      className={cx(
        'my-6 max-w-measure border-l-[3px] border-strong pl-5 font-serif text-[1.1875rem] italic leading-[1.7] text-ink-secondary [&>p]:my-2',
        className
      )}
    />
  ),
  code: ({ className, ...props }: P<'code'>) => (
    <code
      {...props}
      className={cx(
        'rounded bg-subtle px-1.5 py-0.5 font-mono text-[0.875em] text-ink [pre_&]:bg-transparent [pre_&]:p-0 [pre_&]:text-[0.8125rem] [pre_&]:leading-relaxed',
        className
      )}
    />
  ),
  pre: ({ className, ...props }: P<'pre'>) => (
    <pre
      {...props}
      className={cx(
        'my-6 overflow-x-auto rounded-xl border border-hairline bg-subtle px-5 py-4 font-mono text-[0.8125rem] leading-relaxed text-ink',
        className
      )}
    />
  ),
  table: ({ className, ...props }: P<'table'>) => (
    <div className="my-8 overflow-x-auto rounded-xl border border-hairline bg-surface">
      <table
        {...props}
        className={cx('w-full border-collapse text-left font-sans text-sm', className)}
      />
    </div>
  ),
  thead: ({ className, ...props }: P<'thead'>) => (
    <thead {...props} className={cx('bg-subtle', className)} />
  ),
  tbody: ({ className, ...props }: P<'tbody'>) => (
    <tbody {...props} className={cx('divide-y divide-hairline', className)} />
  ),
  th: ({ className, ...props }: P<'th'>) => (
    <th
      {...props}
      className={cx('border-b border-hairline px-4 py-2.5 font-semibold text-ink', className)}
    />
  ),
  td: ({ className, ...props }: P<'td'>) => (
    <td
      {...props}
      className={cx('px-4 py-2.5 align-top leading-relaxed text-ink-secondary', className)}
    />
  ),
};

/** Component map bound to every compiled MDX lesson. */
export const mdxComponents = {
  ...elements,
  Section,
  Callout,
  BackOfEnvelope,
  TradeoffTable,
  Figure,
  FollowUps,
  StoryBuilder: LazyStoryBuilder,
  InlineStageSlot,
  Unconfirmed,
  AlgoTrace,
  StepPlayer,
  ArchFlow,
  Concept3D,
  BarCompare,
  Estimator,
  Approaches,
  ClassMap,
  CodeTabs,
  DecisionPath,
  FlipCards,
  KeyIdeas,
  SequencePlayer,
  StateFlow,
  Steps,
  TryFirst,
};
