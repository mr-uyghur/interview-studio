import type { Tone } from './algo/types';

/** CSS variable behind each tone. Defined for light, dark and `.stage-scope` in globals.css. */
export const TONE_VAR: Record<Tone, string> = {
  idle: 'var(--border-strong)',
  active: 'var(--viz-active)',
  compare: 'var(--viz-compare)',
  done: 'var(--viz-done)',
  bad: 'var(--viz-bad)',
  alt: 'var(--viz-alt)',
  mute: 'var(--border-hairline)',
};

export function toneFill(tone: Tone = 'idle'): string {
  if (tone === 'idle') return 'var(--surface-subtle)';
  if (tone === 'mute') return 'var(--surface-card)';
  return `color-mix(in oklab, ${TONE_VAR[tone]} 24%, var(--surface-card))`;
}

export function toneInk(tone: Tone = 'idle'): string {
  return tone === 'mute' ? 'var(--ink-muted)' : 'var(--ink-primary)';
}

/** Second channel beside hue, so red and green never rely on colour alone. */
export function toneDash(tone: Tone = 'idle'): string | undefined {
  return tone === 'bad' ? '4 3' : tone === 'mute' ? '2 3' : undefined;
}
