import { useTranslation } from 'react-i18next';
import { isStale } from '../../../shared/imagePrompt';
import type { Character, Shot } from '../../../shared/types';
import { cx } from '../ui/cx';

interface TakeStripProps {
  shot: Shot;
  characters: Character[];
  selectedId: string | undefined;
  onSelect: (takeId: string) => void;
}

export function TakeStrip({ shot, characters, selectedId, onSelect }: TakeStripProps) {
  const { t } = useTranslation();
  return (
    <div className="flex min-h-16 flex-wrap gap-1.5" role="group" aria-label={t('takes.label')}>
      {shot.takes.map((take, i) => {
        const approved = take.id === shot.approvedTakeId;
        const stale = isStale(take, shot, characters);
        const label = t(approved ? 'takes.approvedTake' : 'takes.take', { n: i + 1 });
        return (
          <button
            key={take.id}
            className={cx(
              'relative grid h-16 w-take place-items-center overflow-hidden rounded-md border-2',
              take.id === selectedId ? 'border-accent' : 'border-transparent',
              take.status === 'error' ? 'bg-danger-soft text-danger' : 'bg-soft',
              approved && 'ring-2 ring-ok',
            )}
            onClick={() => onSelect(take.id)}
            aria-pressed={take.id === selectedId}
            aria-label={stale ? `${label}, ${t('takes.stale')}` : label}
            title={stale ? t('takes.stale') : undefined}
          >
            {take.status === 'done' ? (
              <img className="size-full object-cover" src={take.imageUrl} alt="" />
            ) : (
              <span>{take.status === 'error' ? '✕' : '…'}</span>
            )}
            {stale && (
              <span
                aria-hidden
                className="absolute top-0.5 right-0.5 rounded-sm bg-warn-soft px-1 text-[0.625rem] text-warn"
              >
                ⚠
              </span>
            )}
            <span className="absolute bottom-0.5 left-0.5 rounded-sm bg-scrim px-1 text-[0.625rem] text-on-solid">
              {i + 1}
            </span>
          </button>
        );
      })}
    </div>
  );
}
