import { useState } from 'react';
import sample from '../../examples/import-snippet.json';
import { builtInExercises } from '../data/catalog.ts';
import { parseExerciseFile } from '../data/parseExercises.ts';
import type { ProgressApi } from '../hooks/useProgress.ts';
import { Button } from './ui/Button.tsx';

interface ImportViewProps {
  progress: ProgressApi;
  onBack: () => void;
}

export function ImportView({ progress, onBack }: ImportViewProps) {
  const [errors, setErrors] = useState<string[]>([]);
  const [notice, setNotice] = useState<string | null>(null);

  function onFile(file: File | undefined) {
    setErrors([]);
    setNotice(null);
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data: unknown = JSON.parse(String(reader.result));
        const existing = new Set(
          [...builtInExercises, ...progress.state.customExercises].map((exercise) => exercise.id),
        );
        const result = parseExerciseFile(data, existing);
        if (result.errors.length > 0) {
          setErrors(result.errors);
          return;
        }
        progress.addCustomExercises(result.exercises);
        const stages = [...new Set(result.exercises.map((exercise) => exercise.stage))].join(', ');
        setNotice(
          `Added ${result.exercises.length} ${result.exercises.length === 1 ? 'exercise' : 'exercises'} to stage ${stages}. They show up the next time you start that stage.`,
        );
      } catch {
        setErrors(['That file is not JSON.']);
      }
    };
    reader.readAsText(file);
  }

  function downloadStarter() {
    const blob = new Blob([JSON.stringify(sample, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'typescript-tutor-exercise.json';
    link.click();
    URL.revokeObjectURL(url);
  }

  const custom = progress.state.customExercises;

  return (
    <main className="shell">
      <header className="topbar">
        <button type="button" className="text-btn" onClick={onBack}>
          Back
        </button>
        <p className="brand">Add snippets</p>
      </header>
      <h1 className="question">Bring in code from a project.</h1>
      <p className="lede">
        Choose a JSON file. Each exercise needs a stage from 1 to 5, a list of concepts, the snippet, a question, at
        least two choices, and an answer that matches one choice exactly.
      </p>
      <div className="actions">
        <label className="btn btn-primary file-btn">
          Choose a JSON file
          <input
            type="file"
            accept="application/json,.json"
            onChange={(event) => {
              onFile(event.target.files?.[0]);
              event.target.value = '';
            }}
          />
        </label>
        <Button variant="ghost" onClick={downloadStarter}>
          Download a starter file
        </Button>
      </div>
      {notice && <p className="notice">{notice}</p>}
      {errors.length > 0 && (
        <ul className="errors">
          {errors.map((error) => (
            <li key={error}>{error}</li>
          ))}
        </ul>
      )}
      <section className="stage-card">
        <h2>Imported</h2>
        {custom.length === 0 ? (
          <p className="later">No imported snippets yet. The starter file is a short question from bts-fan-bridge.</p>
        ) : (
          <ul className="import-list">
            {custom.map((exercise) => (
              <li key={exercise.id}>
                <p>{exercise.question}</p>
                <p className="meta">
                  Stage {exercise.stage} · {exercise.id}
                </p>
                <button type="button" className="text-btn" onClick={() => progress.removeCustomExercise(exercise.id)}>
                  Remove
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
