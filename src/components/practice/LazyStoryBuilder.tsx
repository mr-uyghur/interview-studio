'use client';

import { useEffect, useState } from 'react';
import { StoryBuilder } from './StoryBuilder';

/** `<StoryBuilder />` inside lessons. It needs the study store, so it appears once the page is running. */
export function LazyStoryBuilder() {
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  return ready ? <StoryBuilder /> : <p className="font-sans text-sm text-ink-muted">Loading your stories…</p>;
}
