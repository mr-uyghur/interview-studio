'use client';

import dynamic from 'next/dynamic';

/** `<StoryBuilder />` inside lessons. It needs the study store, so it loads in the browser only. */
export const LazyStoryBuilder = dynamic(() => import('./StoryBuilder').then((m) => m.StoryBuilder), {
  ssr: false,
  loading: () => <p className="font-sans text-sm text-ink-muted">Loading your stories…</p>,
});
