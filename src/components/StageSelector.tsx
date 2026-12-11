import { exerciseCount, exercisesForStage } from '../data/catalog.ts';
import { conceptLabel } from '../data/concepts.ts';
import { STAGES, stageIsOpen } from '../data/stages.ts';
import type { StageId } from '../data/types.ts';
import type { ProgressApi } from '../hooks/useProgress.ts';
import { SESSION_SIZE, dueConceptNames } from '../lib/session.ts';
import { Button } from './ui/Button.tsx';

interface StageSelectorProps {
  progress: ProgressApi;
  onStart: (stage: StageId) => void;
  onProgress: () => void;
  onImport: () => void;
}

export function StageSelector({ progress, onStart, onProgress, onImport }: StageSelectorProps) {
  const custom = progress.state.customExercises;
  const now = Date.now();

  return (
    <main className="shell">
      <header className="topbar">
        <p className="brand">TypeScript Tutor</p>
        <div className="top-actions">
          <button type="button" className="text-btn" onClick={onImport}>
            Add snippets
          </button>
          <button type="button" className="text-btn" onClick={onProgress}>
            Progress
          </button>
        </div>
      </header>
      <h1 className="question">Practice reading TypeScript.</h1>
      <p className="lede">
        Short sessions for reviewing code from Cursor, Claude Code, and other agents. Each question takes a couple of
        minutes. Progress stays in this browser. There is no account.
      </p>
      <ol className="stage-list">
        {STAGES.map((stage) => {
          const open = stageIsOpen(stage, custom);
          const count = exerciseCount(stage.id, custom);
          const due = open
            ? dueConceptNames(exercisesForStage(stage.id, custom), progress.state.concepts, now)
            : [];
          return (
            <li key={stage.id} className={`stage-card${open ? '' : ' is-locked'}`}>
              <p className="stage-index">Stage {stage.id}</p>
              <h2>{stage.title}</h2>
              <p>{stage.summary}</p>
              {open ? (
                <>
                  <p className="meta">
                    {count} {count === 1 ? 'exercise' : 'exercises'} · {Math.min(SESSION_SIZE, count)} in a session
                  </p>
                  {due.length > 0 && (
                    <p className="due">To review: {due.map(conceptLabel).join(', ')}</p>
                  )}
                  <Button onClick={() => onStart(stage.id)} disabled={count === 0}>
                    Start
                  </Button>
                </>
              ) : (
                <p className="later">Not in this version. Stages 1 and 2 come first.</p>
              )}
            </li>
          );
        })}
      </ol>
    </main>
  );
}
