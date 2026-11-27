import type { MasteryLevel } from '@/content/types';

const MS_PER_DAY = 24 * 60 * 60 * 1000;

export interface SpacedRepetitionResult {
  nextReviewAt: string | null;
  intervalDays: number | null;
}

/**
 * Computes the next spaced-repetition review timestamp from mastery level and
 * consecutive review count.
 *
 * - 'unseen': null (no scheduled review)
 * - 'shaky': +1 day
 * - 'solid': +5 days * min(4, 2 ** max(0, reviewCount - 1)) (max 20 days)
 * - 'interview-ready': min(60, 14 * 2 ** max(0, reviewCount - 1)) days (max 60 days)
 */
export function computeNextReview(
  mastery: MasteryLevel,
  reviewCount: number,
  now: Date = new Date()
): SpacedRepetitionResult {
  if (mastery === 'unseen') {
    return { nextReviewAt: null, intervalDays: null };
  }

  const effectiveReviews = Math.max(1, reviewCount);
  let intervalDays: number;

  switch (mastery) {
    case 'shaky':
      intervalDays = 1;
      break;
    case 'solid': {
      const multiplier = Math.min(4, 2 ** Math.max(0, effectiveReviews - 1));
      intervalDays = 5 * multiplier;
      break;
    }
    case 'interview-ready': {
      const multiplier = 2 ** Math.max(0, effectiveReviews - 1);
      intervalDays = Math.min(60, 14 * multiplier);
      break;
    }
  }

  const nextDate = new Date(now.getTime() + intervalDays * MS_PER_DAY);
  return {
    nextReviewAt: nextDate.toISOString(),
    intervalDays,
  };
}

export function isDueForReview(
  nextReviewAt: string | null,
  now: Date = new Date()
): boolean {
  if (!nextReviewAt) return false;
  const dueMs = Date.parse(nextReviewAt);
  if (Number.isNaN(dueMs)) return false;
  return dueMs <= now.getTime();
}

/** Re-rating within this window of the last counted review is NOT a new review. */
export const REVIEW_COOLDOWN_MS = 12 * 60 * 60 * 1000;

export interface ReviewTransitionInput {
  mastery: MasteryLevel;
  confidence: number;
}

export interface ReviewTransitionExisting {
  mastery: MasteryLevel;
  lastReviewedAt: string | null;
  reviewCount: number;
}

export interface ReviewTransition {
  mastery: MasteryLevel;
  confidence: number;
  lastReviewedAt: string | null;
  nextReviewAt: string | null;
  reviewCount: number;
  /** True only when this rating counts as a new review (log a review_event). */
  isNewReview: boolean;
}

/**
 * Pure progress transition shared by the server repository and the optimistic
 * client update so they cannot drift.
 *
 * - 'unseen' resets (reviewCount 0, no schedule, never an event).
 * - unseen -> active: reviewCount = 1, new review.
 * - active re-rated within REVIEW_COOLDOWN_MS of lastReviewedAt: re-rate only
 *   (reviewCount unchanged, lastReviewedAt unchanged, no event) so mashing the
 *   mastery pills cannot inflate the interval.
 * - otherwise: reviewCount + 1, new review.
 * - any rating of 'shaky' resets reviewCount to 1 (lapse restarts the ladder).
 */
export function computeReviewTransition(
  existing: ReviewTransitionExisting | null | undefined,
  input: ReviewTransitionInput,
  now: Date = new Date()
): ReviewTransition {
  const confidence = Math.min(5, Math.max(1, Math.round(input.confidence)));
  const nowIso = now.toISOString();

  if (input.mastery === 'unseen') {
    return {
      mastery: 'unseen',
      confidence,
      lastReviewedAt: null,
      nextReviewAt: null,
      reviewCount: 0,
      isNewReview: false,
    };
  }

  const wasActive = !!existing && existing.mastery !== 'unseen';
  const lastMs = existing?.lastReviewedAt ? Date.parse(existing.lastReviewedAt) : NaN;
  const withinCooldown =
    wasActive && !Number.isNaN(lastMs) && now.getTime() - lastMs < REVIEW_COOLDOWN_MS;

  let reviewCount: number;
  let lastReviewedAt: string;
  let isNewReview: boolean;

  if (!wasActive) {
    reviewCount = 1;
    lastReviewedAt = nowIso;
    isNewReview = true;
  } else if (withinCooldown) {
    reviewCount = Math.max(1, existing!.reviewCount);
    lastReviewedAt = existing!.lastReviewedAt as string;
    isNewReview = false;
  } else {
    reviewCount = existing!.reviewCount + 1;
    lastReviewedAt = nowIso;
    isNewReview = true;
  }

  if (input.mastery === 'shaky') reviewCount = 1;

  const { nextReviewAt } = computeNextReview(input.mastery, reviewCount, now);
  return {
    mastery: input.mastery,
    confidence,
    lastReviewedAt,
    nextReviewAt,
    reviewCount,
    isNewReview,
  };
}
