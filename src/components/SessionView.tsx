import { useEffect, useRef } from 'react';
import { conceptLabel } from '../data/concepts.ts';
import { STAGES, TYPE_LABELS } from '../data/stages.ts';
import type { StageId } from '../data/types.ts';
import { useSession } from '../hooks/useSession.ts';
import type { ProgressApi } from '../hooks/useProgress.ts';
import { orderedChoices } from '../lib/choices.ts';
import { timesSeen } from '../lib/spacedRepetition.ts';
import { Glossary } from './Glossary.tsx';
import { ExplainLineExercise } from './exercises/ExplainLineExercise.tsx';
import { PredictExercise } from './exercises/PredictExercise.tsx';
import { ReviewDiffExercise } from './exercises/ReviewDiffExercise.tsx';
import { SpotBugExercise } from './exercises/SpotBugExercise.tsx';
import { Button } from './ui/Button.tsx';
import { ChoiceList } from './ui/ChoiceList.tsx';

interface SessionViewProps {
  stageId: StageId;
  progress: ProgressApi;
  onExit: () => void;
  onAgain: () => void;
}

export function SessionView({ stageId, progress, onExit, onAgain }: SessionViewProps) {
  const stage = STAGES.find((item) => item.id === stageId);
  const session = useSession(stageId, progress.state, progress.recordAnswer);
  const topRef = useRef<HTMLDivElement>(null);
  const { queue, exercise, index, phase, selected, select, outcomes, finished, check, next } = session;

  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    topRef.current?.scrollIntoView({ block: 'start', behavior: reduce ? 'auto' : 'smooth' });
  }, [index, finished]);

  useEffect(() => {
    if (phase !== 'result') return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    document.querySelector('.feedback')?.scrollIntoView({ block: 'nearest', behavior: reduce ? 'auto' : 'smooth' });
  }, [phase, index]);

  if (finished) {
    const correctCount = outcomes.filter((outcome) => outcome.correct).length;
    const missed = [...new Set(outcomes.filter((outcome) => !outcome.correct).flatMap((outcome) => outcome.concepts))];
    return (
      <main className="shell screen" ref={topRef}>
        <p className="eyebrow">{stage?.title}</p>
        <h1 className="question">Session done.</h1>
        <p className="lede">
          {correctCount} of {outcomes.length} right. Finished answers are saved on this device.
        </p>
        {missed.length > 0 ? (
          <p>Next session will bring these back: {missed.map(conceptLabel).join(', ')}.</p>
        ) : (
          <p>Nothing in this set needs a redo.</p>
        )}
        <div className="actions">
          <Button onClick={onAgain}>Another set</Button>
          <Button variant="ghost" onClick={onExit}>
            Back to stages
          </Button>
        </div>
      </main>
    );
  }

  if (!exercise) {
    return (
      <main className="shell screen">
        <h1 className="question">Nothing to practice in this stage yet.</h1>
        <p>Import a JSON file tagged with this stage, or pick another one.</p>
        <Button onClick={onExit}>Back to stages</Button>
      </main>
    );
  }

  const revealed = phase === 'result';
  const correct = selected === exercise.answer;
  const unseen = exercise.concepts.some((concept) => timesSeen(progress.state.concepts[concept]) === 0);

  return (
    <main className="shell screen has-dock" ref={topRef}>
      <header className="topbar">
        <button type="button" className="text-btn" onClick={onExit}>
          Close
        </button>
        <p className="progress-count">
          {index + 1} of {queue.length}
        </p>
      </header>
      <div
        className="meter"
        role="meter"
        aria-valuemin={0}
        aria-valuemax={queue.length}
        aria-valuenow={index + (revealed ? 1 : 0)}
        aria-label="Session progress"
      >
        <span style={{ width: `${((index + (revealed ? 1 : 0)) / queue.length) * 100}%` }} />
      </div>
      <p className="eyebrow">
        {stage?.title} · {TYPE_LABELS[exercise.type]}
      </p>
      {exercise.source && <p className="source">{exercise.source}</p>}
      <Glossary key={exercise.id} entries={exercise.glossary} startOpen={unseen} />
      <h1 className="question">{exercise.question}</h1>
      {exercise.type === 'predict' && <PredictExercise exercise={exercise} />}
      {exercise.type === 'explain-line' && <ExplainLineExercise key={exercise.id} exercise={exercise} />}
      {exercise.type === 'spot-bug' && <SpotBugExercise exercise={exercise} />}
      {exercise.type === 'review-diff' && <ReviewDiffExercise exercise={exercise} />}
      <ChoiceList
        choices={orderedChoices(exercise)}
        selected={selected}
        revealed={revealed}
        answer={exercise.answer}
        onSelect={select}
      />
      {revealed && (
        <div className={`feedback ${correct ? 'ok' : 'no'}`} role="status">
          <p className="feedback-title">{correct ? 'Yes.' : 'Not quite.'}</p>
          <p>{exercise.explanation}</p>
        </div>
      )}
      <div className="dock">
        {revealed ? (
          <Button onClick={next}>{index + 1 >= queue.length ? 'See results' : 'Next'}</Button>
        ) : (
          <Button onClick={check} disabled={selected === null}>
            Check
          </Button>
        )}
      </div>
    </main>
  );
}
