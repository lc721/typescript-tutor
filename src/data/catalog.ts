import stage1 from './exercises/stage1-basics.json';
import stage2 from './exercises/stage2-data-decisions.json';
import { parseExerciseFile } from './parseExercises.ts';
import type { Exercise, StageId } from './types.ts';

function loadBuiltIn(data: unknown, file: string, existingIds: Set<string>): Exercise[] {
  const result = parseExerciseFile(data, existingIds);
  if (result.errors.length > 0) {
    throw new Error(`${file}\n${result.errors.join('\n')}`);
  }
  return result.exercises;
}

const stage1Exercises = loadBuiltIn(stage1, 'Stage 1 exercises', new Set());
const stage2Exercises = loadBuiltIn(
  stage2,
  'Stage 2 exercises',
  new Set(stage1Exercises.map((exercise) => exercise.id)),
);

export const builtInExercises: readonly Exercise[] = [...stage1Exercises, ...stage2Exercises];

export function allExercises(custom: readonly Exercise[]): Exercise[] {
  return [...builtInExercises, ...custom];
}

export function exercisesForStage(stage: StageId, custom: readonly Exercise[]): Exercise[] {
  return allExercises(custom).filter((exercise) => exercise.stage === stage);
}

export function exerciseCount(stage: StageId, custom: readonly Exercise[]): number {
  return exercisesForStage(stage, custom).length;
}
