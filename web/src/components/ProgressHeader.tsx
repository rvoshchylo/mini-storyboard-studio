import { useTranslation } from 'react-i18next';
import type { BoardState } from '../../../shared/types';
import { boardStats } from '../lib/board';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';

interface ProgressHeaderProps {
  board: BoardState;
  busy: boolean;
  onGenerateAll: () => void;
  onRetryFailed: () => void;
  onNewScene: () => void;
}

export function ProgressHeader({
  board,
  busy,
  onGenerateAll,
  onRetryFailed,
  onNewScene,
}: ProgressHeaderProps) {
  const { t } = useTranslation();
  const { total, approved, generating, queued, failed, notStarted, toReview } = boardStats(board.shots);
  const title = t('progress.title', { approved, count: total });

  return (
    <header className="z-10 mb-4 flex flex-col gap-2.5 border-b border-line bg-canvas pt-4 pb-3 sm:sticky sm:top-0">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-bold">{title}</h1>
        <div className="flex flex-wrap gap-2">
          <Button variant="primary" onClick={onGenerateAll} disabled={busy || notStarted === 0}>
            {t('progress.generateAll')}
            {` (${notStarted})`}
          </Button>
          <Button onClick={onRetryFailed} disabled={busy || failed === 0}>
            {t('progress.retryFailed')}
            {` (${failed})`}
          </Button>
          <Button onClick={onNewScene}>{t('progress.newScene')}</Button>
        </div>
      </div>

      <div
        className="h-2 overflow-hidden rounded-full bg-line"
        role="progressbar"
        aria-label={title}
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={approved}
      >
        <div
          className="h-full bg-ok-solid transition-[width] duration-300"
          style={{ width: `${total ? (approved / total) * 100 : 0}%` }}
        />
      </div>

      <div className="flex flex-wrap gap-1.5">
        <Badge tone="outline">
          {t('progress.generating', { value: generating, max: board.meta.maxConcurrent })}
        </Badge>
        <Badge tone="outline">{t('progress.queued', { value: queued })}</Badge>
        <Badge tone={failed ? 'danger' : 'outline'}>{t('progress.failed', { value: failed })}</Badge>
        {total > 0 && approved === total ? (
          <Badge tone="okSolid">✓ {t('progress.allDone')}</Badge>
        ) : (
          <Badge tone={toReview[0] ? 'accent' : 'outline'} href={toReview[0] && `#shot-${toReview[0].n}`}>
            {t('progress.toReview', { value: toReview.length })} ↓
          </Badge>
        )}
        {board.meta.llmProvider === 'mock' && <Badge tone="warn">{t('progress.demo')}</Badge>}
      </div>
    </header>
  );
}
