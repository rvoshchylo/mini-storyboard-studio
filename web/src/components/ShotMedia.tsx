import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import type { BoardMeta, Take, TakeStatus } from '../../../shared/types';
import { Elapsed } from './Elapsed';
import { cx } from '../ui/cx';
import { Spinner } from '../ui/Spinner';

const TONES: Record<TakeStatus | 'none', string> = {
  none: 'bg-soft text-muted',
  queued: 'bg-soft text-muted',
  generating: 'bg-accent-soft text-accent',
  done: 'bg-soft text-muted',
  error: 'bg-danger-soft text-danger',
};

const Caption = ({ children }: { children: ReactNode }) => (
  <span className="flex flex-col items-center gap-0.5 p-1.5">{children}</span>
);

function Frame({ url, onOpen }: { url: string | undefined; onOpen: () => void }) {
  const { t } = useTranslation();
  const [broken, setBroken] = useState(false);
  if (broken) return <Caption>{t('media.notLoaded')}</Caption>;
  return (
    <button className="absolute inset-0 cursor-zoom-in!" onClick={onOpen} title={t('media.open')}>
      <img
        className="size-full object-cover"
        src={url}
        alt={t('media.alt')}
        loading="lazy"
        onError={() => setBroken(true)}
      />
      <span aria-hidden className="absolute right-1 bottom-1 rounded-md bg-scrim px-1.5 text-on-solid">
        ⤢
      </span>
    </button>
  );
}

interface ShotMediaProps {
  take: Take | undefined;
  queuePosition: number | undefined;
  expected: BoardMeta['generationSeconds'];
  onOpen: () => void;
}

export function ShotMedia({ take, queuePosition, expected, onOpen }: ShotMediaProps) {
  const { t } = useTranslation();
  return (
    <div
      className={cx(
        'relative grid aspect-frame w-frame-sm place-items-center self-start overflow-hidden rounded-control text-center text-xs sm:row-span-2 sm:w-frame',
        TONES[take?.status ?? 'none'],
      )}
    >
      {!take && <Caption>{t('media.none')}</Caption>}
      {take?.status === 'queued' && (
        <Caption>
          {t('media.queued')}
          <b className="text-lg">{t('media.position', { value: queuePosition })}</b>
        </Caption>
      )}
      {take?.status === 'generating' && (
        <Caption>
          <Spinner />
          {t('media.generating')}
          <b className="text-lg">{take.startedAt && <Elapsed since={take.startedAt} />}</b>
          <small className="opacity-80">{t('media.expected', expected)}</small>
        </Caption>
      )}
      {take?.status === 'error' && <Caption>✕ {t('media.failed')}</Caption>}
      {take?.status === 'done' && <Frame key={take.id} url={take.imageUrl} onOpen={onOpen} />}
    </div>
  );
}
