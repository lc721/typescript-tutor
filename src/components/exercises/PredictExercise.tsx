import type { Exercise } from '../../data/types.ts';
import { CodeBlock } from '../ui/CodeBlock.tsx';

export function PredictExercise({ exercise }: { exercise: Exercise }) {
  return (
    <div className="snippet">
      <p className="hint">Read the snippet, then choose what it does.</p>
      <CodeBlock code={exercise.code} />
    </div>
  );
}
