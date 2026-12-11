import { useState } from 'react';
import { allExercises } from '../data/catalog.ts';
import { conceptLabel } from '../data/concepts.ts';
import { STAGES } from '../data/stages.ts';
import type { ConceptProgress } from '../data/types.ts';
import type { ProgressApi } from '../hooks/useProgress.ts';
import { timesSeen } from '../lib/spacedRepetition.ts';
import { Button } from './ui/Button.tsx';

interface ProgressViewProps {
  progress: ProgressApi;
  onBack: () => void;
}

type Status = 'new' | 'review' | 'steady';

function statusOf(record: ConceptProgress | undefined, now: number): Status {
  if (!record || timesSeen(record) === 0) return 'new';
  if (record.timesIncorrect > 0 && record.nextReview <= now) return 'review';
  return 'steady';
}

const STATUS_LABEL: Record<Status, string> = {
  new: 'Not yet',
  review: 'Review',
  steady: 'Steady',
};

export function ProgressView({ progress, onBack }: ProgressViewProps) {
  const [confirmingReset, setConfirmingReset] = useState(false);
  const now = Date.now();
  const exercises = allExercises(progress.state.customExercises);
  const answered = progress.state.results.length;

  return (
    <main className="shell">
      <header className="topbar">
        <button type="button" className="text-btn" onClick={onBack}>
          Back
        </button>
        <p className="brand">Progress</p>
      </header>
      <h1 className="question">What you have read.</h1>
      <p className="lede">
        {answered === 0
          ? 'No answers yet. A session is about five minutes.'
          : `${answered} ${answered === 1 ? 'answer' : 'answers'} saved on this device.`}{' '}
        A different phone will not see this.
      </p>
      {STAGES.map((stage) => {
        const stageExercises = exercises.filter((exercise) => exercise.stage === stage.id);
        const concepts: string[] = [];
        for (const exercise of stageExercises) {
          for (const concept of exercise.concepts) {
            if (!concepts.includes(concept)) concepts.push(concept);
          }
        }
        if (!stage.builtIn && concepts.length === 0) {
          return (
            <section key={stage.id} className="stage-card">
              <p className="stage-index">Stage {stage.id}</p>
              <h2>{stage.title}</h2>
              <p className="later">No exercises yet.</p>
            </section>
          );
        }
        const seen = concepts.filter((concept) => timesSeen(progress.state.concepts[concept]) > 0).length;
        const ratio = concepts.length === 0 ? 0 : seen / concepts.length;
        return (
          <section key={stage.id} className="stage-card">
            <p className="stage-index">Stage {stage.id}</p>
            <h2>{stage.title}</h2>
            <p className="meta">
              {seen} of {concepts.length} ideas seen
            </p>
            <div className="bar" role="meter" aria-valuenow={seen} aria-valuemin={0} aria-valuemax={concepts.length} aria-label={`${stage.title} ideas seen`}>
              <span style={{ width: `${ratio * 100}%` }} />
            </div>
            {concepts.length > 0 && (
              <ul className="concept-list">
                {concepts.map((concept) => {
                  const record = progress.state.concepts[concept];
                  const status = statusOf(record, now);
                  return (
                    <li key={concept} className="concept">
                      <span>{conceptLabel(concept)}</span>
                      <span className={`status status-${status}`}>{STATUS_LABEL[status]}</span>
                      {record && timesSeen(record) > 0 && (
                        <span className="concept-score">
                          {record.timesCorrect} right, {record.timesIncorrect} missed
                        </span>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        );
      })}
      <div className="reset-block">
        {confirmingReset ? (
          <>
            <p>Erase saved answers and imported snippets on this device?</p>
            <div className="actions">
              <Button
                onClick={() => {
                  progress.reset();
                  setConfirmingReset(false);
                }}
              >
                Yes, erase it
              </Button>
              <Button variant="ghost" onClick={() => setConfirmingReset(false)}>
                Cancel
              </Button>
            </div>
          </>
        ) : (
          <Button variant="ghost" onClick={() => setConfirmingReset(true)}>
            Reset progress
          </Button>
        )}
      </div>
    </main>
  );
}
