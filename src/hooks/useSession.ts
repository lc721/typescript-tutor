import { useRef, useState } from 'react';
import { exercisesForStage } from '../data/catalog.ts';
import type { Exercise, ProgressState, StageId } from '../data/types.ts';
import { buildSession } from '../lib/session.ts';

export interface Outcome {
  exerciseId: string;
  correct: boolean;
  concepts: string[];
}

/**
 * Builds the question list once, when the session starts.
 * A miss is recorded for later sessions. It is not repeated in this one.
 */
export function useSession(
  stage: StageId,
  progress: ProgressState,
  recordAnswer: (exercise: Exercise, correct: boolean) => void,
) {
  const [queue] = useState(() =>
    buildSession(exercisesForStage(stage, progress.customExercises), progress.concepts, Date.now()),
  );
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<'ask' | 'result'>('ask');
  const [selected, setSelected] = useState<string | null>(null);
  const [outcomes, setOutcomes] = useState<Outcome[]>([]);
  const [finished, setFinished] = useState(false);
  const locked = useRef(false);

  const exercise = queue[index];

  function select(choice: string) {
    if (phase !== 'ask') return;
    setSelected(choice);
  }

  function check() {
    if (locked.current || !exercise || selected === null || phase !== 'ask') return;
    locked.current = true;
    const correct = selected === exercise.answer;
    recordAnswer(exercise, correct);
    setOutcomes((previous) => [
      ...previous,
      { exerciseId: exercise.id, correct, concepts: exercise.concepts },
    ]);
    setPhase('result');
  }

  function next() {
    if (index + 1 >= queue.length) {
      setFinished(true);
      return;
    }
    locked.current = false;
    setIndex((current) => current + 1);
    setSelected(null);
    setPhase('ask');
  }

  return { queue, exercise, index, phase, selected, select, outcomes, finished, check, next };
}
