import { useState } from 'react';
import type { StageId } from '../data/types.ts';
import { useProgress } from '../hooks/useProgress.ts';
import { ImportView } from './ImportView.tsx';
import { ProgressView } from './ProgressView.tsx';
import { SessionView } from './SessionView.tsx';
import { StageSelector } from './StageSelector.tsx';

type View = { name: 'home' } | { name: 'session'; stage: StageId } | { name: 'progress' } | { name: 'import' };

export function App() {
  const progress = useProgress();
  const [view, setView] = useState<View>({ name: 'home' });
  const [sessionNonce, setSessionNonce] = useState(0);

  return (
    <div className="app">
      {view.name === 'home' && (
        <StageSelector
          progress={progress}
          onStart={(stage) => setView({ name: 'session', stage })}
          onProgress={() => setView({ name: 'progress' })}
          onImport={() => setView({ name: 'import' })}
        />
      )}
      {view.name === 'session' && (
        <SessionView
          key={`${view.stage}-${sessionNonce}`}
          stageId={view.stage}
          progress={progress}
          onExit={() => setView({ name: 'home' })}
          onAgain={() => setSessionNonce((nonce) => nonce + 1)}
        />
      )}
      {view.name === 'progress' && <ProgressView progress={progress} onBack={() => setView({ name: 'home' })} />}
      {view.name === 'import' && <ImportView progress={progress} onBack={() => setView({ name: 'home' })} />}
    </div>
  );
}
