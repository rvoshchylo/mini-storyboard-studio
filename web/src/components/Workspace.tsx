import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { BoardState } from '../../../shared/types';
import { queuePositions } from '../lib/board';
import { errorText } from '../lib/errorText';
import { useGenerateAll, useRetryFailed } from '../queries/board';
import { Alert } from '../ui/Alert';
import { ProgressHeader } from './ProgressHeader';
import { ScenePanel } from './ScenePanel';
import { ShotCard } from './ShotCard';

export function Workspace({ board }: { board: BoardState }) {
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
