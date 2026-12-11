import { useState } from 'react';
import type { Exercise } from '../../data/types.ts';
import { CodeBlock } from '../ui/CodeBlock.tsx';

export function ExplainLineExercise({ exercise }: { exercise: Exercise }) {
  const [line, setLine] = useState<number | null>(null);
  const note = line === null ? undefined : exercise.lineAnnotations?.[String(line)];

  return (
    <div className="snippet">
      <p className="hint">Tap a line to read it in plain English. Then answer.</p>
      <CodeBlock code={exercise.code} activeLine={line} onLineClick={setLine} />
      <div className="note" aria-live="polite">
        {line === null && <p>No line selected yet.</p>}
        {line !== null && note && (
          <>
            <p className="note-label">Line {line}</p>
            <p>{note}</p>
          </>
        )}
        {line !== null && !note && <p>Line {line} has no separate note. The notes are on the lines that carry the idea.</p>}
      </div>
    </div>
  );
}
