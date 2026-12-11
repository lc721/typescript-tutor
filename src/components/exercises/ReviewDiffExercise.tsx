import type { Exercise } from '../../data/types.ts';
import { DiffView } from '../ui/DiffView.tsx';

export function ReviewDiffExercise({ exercise }: { exercise: Exercise }) {
  return (
    <div className="snippet">
      <p className="hint">Removed lines come first in each change, then the suggestion. Would you keep it?</p>
      <DiffView before={exercise.diffBefore ?? ''} after={exercise.code} />
    </div>
  );
}
