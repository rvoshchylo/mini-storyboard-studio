import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { BoardState } from '../../shared/types';
import { ProgressHeader } from './components/ProgressHeader';
import { ScenePanel } from './components/ScenePanel';
import { ShotCard } from './components/ShotCard';
import { Toolbar } from './components/Toolbar';
import { queuePositions } from './lib/board';
import { errorText } from './lib/errorText';
import { Alert } from './ui/Alert';
import { useBoardQuery, useGenerateAll, useRetryFailed } from './queries/board';

export function App() {
  const { t } = useTranslation();
  const { data: board, isError: offline } = useBoardQuery();

  return (
    <main className="mx-auto max-w-4xl px-4 pb-16">
      <Toolbar />
      {board && offline && (
        <div
          className="fixed bottom-4 left-1/2 z-20 w-max max-w-[calc(100vw-2rem)] -translate-x-1/2 rounded-control border border-warn bg-warn-soft px-3 py-2 text-sm text-warn"
          role="status"
        >
          {t('connection.lost')}
        </div>
      )}
      {board ? (
        <Workspace board={board} />
      ) : (
        <p className="py-12 text-center text-muted">
          {offline ? t('connection.waiting') : t('connection.loading')}
        </p>
      )}
    </main>
  );
}

function Workspace({ board }: { board: BoardState }) {
  const { t } = useTranslation();
  const [creating, setCreating] = useState(false);
  const generateAll = useGenerateAll();
  const retryFailed = useRetryFailed();
  const actionError = generateAll.error ?? retryFailed.error;
  const queue = useMemo(() => queuePositions(board.shots), [board.shots]);

  if (!board.scene || creating || board.planning) {
    return (
      <ScenePanel
        initialText={board.planning?.text ?? board.scene?.text}
        planningSince={board.planning?.createdAt}
        demoMode={board.meta.llmProvider === 'mock'}
        onDone={() => setCreating(false)}
        onCancel={board.scene ? () => setCreating(false) : undefined}
      />
    );
  }

  return (
    <>
      <ProgressHeader
        board={board}
        busy={generateAll.isPending || retryFailed.isPending}
        onGenerateAll={() => {
          retryFailed.reset();
          generateAll.mutate();
        }}
        onRetryFailed={() => {
          generateAll.reset();
          retryFailed.mutate();
        }}
        onNewScene={() => setCreating(true)}
      />
      {actionError && (
        <div className="mb-3">
          <Alert tone="danger">{errorText(t, actionError)}</Alert>
        </div>
      )}
      <div className="flex flex-col gap-3">
        {board.shots.map((shot) => (
          <ShotCard
            key={shot.id}
            shot={shot}
            script={board.scene?.text ?? ''}
            characters={board.characters}
            queue={queue}
            expected={board.meta.generationSeconds}
          />
        ))}
      </div>
    </>
  );
}
