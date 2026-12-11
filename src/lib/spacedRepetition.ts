import type { ConceptProgress } from '../data/types.ts';

export const DAY_MS = 24 * 60 * 60 * 1000;

const STARTING_EASE = 2.5;
const MIN_EASE = 1.3;
const MAX_EASE = 3;

export function blankConcept(concept: string): ConceptProgress {
  return {
    concept,
    timesCorrect: 0,
    timesIncorrect: 0,
    lastSeen: 0,
    nextReview: 0,
    ease: STARTING_EASE,
    intervalDays: 0,
  };
}

/**
 * Simplified SM-2.
 * A correct answer pushes the next review out by a growing number of days.
 * A miss is due again on the next session (not later in the same one — the
 * session is built up front). Sessions are the spacing unit, because practice
 * often happens in a few minutes, then again later the same day.
 */
export function recordConcept(
  previous: ConceptProgress | undefined,
  concept: string,
  correct: boolean,
  now: number,
): ConceptProgress {
  const base = previous ?? blankConcept(concept);

  if (correct) {
    const intervalDays = base.intervalDays <= 0 ? 1 : Math.max(1, Math.round(base.intervalDays * base.ease));
    return {
      ...base,
      timesCorrect: base.timesCorrect + 1,
      lastSeen: now,
      intervalDays,
      nextReview: now + intervalDays * DAY_MS,
      ease: Math.min(MAX_EASE, roundEase(base.ease + 0.1)),
    };
  }

  return {
    ...base,
    timesIncorrect: base.timesIncorrect + 1,
    lastSeen: now,
    intervalDays: 0,
    nextReview: now,
    ease: Math.max(MIN_EASE, roundEase(base.ease - 0.2)),
  };
}

function roundEase(value: number): number {
  return Math.round(value * 100) / 100;
}

export function isDue(progress: ConceptProgress | undefined, now: number): boolean {
  if (!progress) return true;
  return progress.nextReview <= now;
}

export function timesSeen(progress: ConceptProgress | undefined): number {
  if (!progress) return 0;
  return progress.timesCorrect + progress.timesIncorrect;
}
