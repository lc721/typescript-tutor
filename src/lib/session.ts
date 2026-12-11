import type { ConceptProgress, Exercise } from '../data/types.ts';

export const SESSION_SIZE = 5;

/** At most this many review questions, so a session still teaches something new. */
const REVIEW_CAP = 2;

export function shuffle<T>(items: readonly T[], rng: () => number = Math.random): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const current = copy[i];
    const swap = copy[j];
    if (current === undefined || swap === undefined) continue;
    copy[i] = swap;
    copy[j] = current;
  }
  return copy;
}

function isStruggleDue(exercise: Exercise, concepts: Record<string, ConceptProgress>, now: number): boolean {
  return exercise.concepts.some((concept) => {
    const progress = concepts[concept];
    return progress !== undefined && progress.timesIncorrect > 0 && progress.nextReview <= now;
  });
}

function hasUnseenConcept(exercise: Exercise, concepts: Record<string, ConceptProgress>): boolean {
  return exercise.concepts.some((concept) => concepts[concept] === undefined);
}

/**
 * Review questions come first (ideas he missed, now due), then unseen ideas,
 * then anything else. The queue is fixed when the session starts, so a miss
 * waits for a later session instead of repeating immediately.
 */
export function buildSession(
  exercises: Exercise[],
  concepts: Record<string, ConceptProgress>,
  now: number,
  size = SESSION_SIZE,
  rng: () => number = Math.random,
): Exercise[] {
  const due = exercises.filter((exercise) => isStruggleDue(exercise, concepts, now));
  const review = shuffle(due, rng).slice(0, Math.min(REVIEW_CAP, size));
  const reviewIds = new Set(review.map((exercise) => exercise.id));
  const rest = exercises.filter((exercise) => !reviewIds.has(exercise.id));
  const fresh = shuffle(
    rest.filter((exercise) => hasUnseenConcept(exercise, concepts)),
    rng,
  );
  const freshIds = new Set(fresh.map((exercise) => exercise.id));
  const other = shuffle(
    rest.filter((exercise) => !freshIds.has(exercise.id)),
    rng,
  );

  const picked: Exercise[] = [];
  const seen = new Set<string>();
  for (const exercise of [...review, ...fresh, ...other]) {
    if (picked.length >= size) break;
    if (seen.has(exercise.id)) continue;
    seen.add(exercise.id);
    picked.push(exercise);
  }
  return picked;
}

export function dueConceptNames(
  exercises: Exercise[],
  concepts: Record<string, ConceptProgress>,
  now: number,
): string[] {
  const names = new Set<string>();
  for (const exercise of exercises) {
    for (const concept of exercise.concepts) {
      const progress = concepts[concept];
      if (progress && progress.timesIncorrect > 0 && progress.nextReview <= now) {
        names.add(concept);
      }
    }
  }
  return [...names];
}
