import type { Exercise } from '../../data/types.ts';
import { CodeBlock } from '../ui/CodeBlock.tsx';

export function SpotBugExercise({ exercise }: { exercise: Exercise }) {
  return (
    <div className="snippet">
      <p className="banner">One mistake was added for practice. This is not a claim that the original file is broken.</p>
      <CodeBlock code={exercise.code} />
    </div>
  );
}
