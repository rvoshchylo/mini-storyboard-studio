import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { isStale } from '../../../shared/imagePrompt';
import type { Character, Shot } from '../../../shared/types';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';

interface TakesDialogProps {
  shot: Shot;
  characters: Character[];
  disabled: boolean;
  onApprove: (takeId: string) => void;
  onClose: () => void;
}

export function TakesDialog({ shot, characters, disabled, onApprove, onClose }: TakesDialogProps) {
  const { t } = useTranslation();
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  return (
    <dialog
      ref={ref}
      className="m-auto max-h-[calc(100dvh-1.5rem)] max-w-[min(60rem,calc(100vw-1.5rem))] rounded-card border border-line bg-surface text-ink backdrop:bg-scrim"
      aria-label={t('compare.title', { n: shot.n })}
      onCancel={onClose}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="flex flex-col gap-3 p-5 wrap-anywhere">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-2xl font-bold">{t('compare.title', { n: shot.n })}</h2>
          <Button onClick={onClose}>{t('compare.close')}</Button>
        </div>
        <p>{shot.action}</p>
        <div className="flex flex-wrap gap-4">
          {shot.takes.map(
            (take, i) =>
              take.status === 'done' && (
                <figure key={take.id} className="flex flex-col items-center gap-2.5">
                  <img
                    className="aspect-frame w-[min(17rem,70vw)] rounded-control bg-soft object-cover"
                    src={take.imageUrl}
                    alt={t('takes.take', { n: i + 1 })}
                  />
                  {take.id === shot.approvedTakeId ? (
                    <Badge tone="okSolid">✓ {t('takes.approvedTake', { n: i + 1 })}</Badge>
                  ) : (
                    <Button variant="approve" disabled={disabled} onClick={() => onApprove(take.id)}>
                      {t('shot.approveTake', { n: i + 1 })}
                    </Button>
                  )}
                  {isStale(take, shot, characters) && <Badge tone="warn">⚠ {t('takes.stale')}</Badge>}
                </figure>
              ),
          )}
        </div>
      </div>
    </dialog>
  );
}
