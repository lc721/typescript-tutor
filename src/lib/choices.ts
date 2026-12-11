import type { Exercise } from '../data/types.ts';

/**
 * Same exercise always shows choices in the same order, but the right answer
 * is not parked in the first slot. Order is a pure function of the id, so
 * re-rendering does not shuffle the list under a tap.
 */
export function orderedChoices(exercise: Exercise): string[] {
  const choices = [...exercise.choices];
  let seed = 2166136261;
  for (const char of exercise.id) {
    seed ^= char.charCodeAt(0);
    seed = Math.imul(seed, 16777619);
  }

  for (let i = choices.length - 1; i > 0; i -= 1) {
    seed = Math.imul(seed, 1664525) + 1013904223;
    const j = (seed >>> 0) % (i + 1);
    const current = choices[i];
    const swap = choices[j];
    if (current === undefined || swap === undefined) continue;
    choices[i] = swap;
    choices[j] = current;
  }
  return choices;
}
