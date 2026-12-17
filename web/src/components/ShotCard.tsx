import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { isStale } from '../../../shared/imagePrompt';
import { isActive, shotStatus } from '../../../shared/rules';
import type { BoardMeta, Character, Shot, ShotStatus } from '../../../shared/types';
import { isRetrying, LATEST, nextStepAfterFailure, previewTake, type TakeSelection } from '../lib/board';
import { errorText } from '../lib/errorText';
import { useApproveTake, useGenerateShot, useUnapproveShot } from '../queries/board';
import { Alert } from '../ui/Alert';
import { Badge, type BadgeTone } from '../ui/Badge';
import { cx } from '../ui/cx';
import { ShotActions } from './ShotActions';
import { ShotDetails } from './ShotDetails';
import { ShotEditor } from './ShotEditor';
import { ShotMedia } from './ShotMedia';
import { TakesDialog } from './TakesDialog';
import { TakeStrip } from './TakeStrip';

interface ShotCardProps {
  shot: Shot;
  script: string;
  characters: Character[];
  queue: Map<string, number>;
  expected: BoardMeta['generationSeconds'];
}

const STATUS_TONE: Record<ShotStatus, BadgeTone> = {
  waiting: 'neutral',
  generating: 'accent',
  done: 'ok',
  error: 'danger',
};

export function ShotCard({ shot, script, characters, queue, expected }: ShotCardProps) {
  const { t } = useTranslation();
  const generate = useGenerateShot(shot.id);
  const approve = useApproveTake(shot.id);
  const unapprove = useUnapproveShot(shot.id);
  const actions = [generate, approve, unapprove];
  const actionError = actions.find((m) => m.error)?.error;
  const [selection, setSelection] = useState<TakeSelection>(null);
  const [editing, setEditing] = useState(false);
  const [comparing, setComparing] = useState(false);

  const run = (action: () => void) => {
    actions.forEach((m) => m.reset());
    action();
  };

  const status = shotStatus(shot);
  const latest = shot.takes.at(-1);
  const sending = actions.some((m) => m.isPending);
  const busy = sending || shot.takes.some(isActive);
  const preview = previewTake(shot, selection);
  const nameOf = (id: string) => characters.find((c) => c.id === id)?.name ?? id;

  const takeError =
    latest?.status === 'error' &&
    [
      t('shot.takeFailed', { n: shot.takes.length }),
      t(`generationErrors.${latest.errorCode ?? 'unknown'}`),
      t(`nextSteps.${nextStepAfterFailure(shot)}`),
    ].join(' ');
  const problem = actionError ? errorText(t, actionError) : takeError;
  const retryNotice =
    isRetrying(shot) && t('shot.retrying', { failed: shot.takes.length - 1, n: shot.takes.length });
  const staleNotice =
    preview &&
    isStale(preview, shot, characters) &&
    t('shot.takeStale', { n: shot.takes.indexOf(preview) + 1 });
  const problemTone = !actionError && shot.approvedTakeId ? 'warn' : 'danger';

  return (
    <article
      id={`shot-${shot.n}`}
      className={cx(
        'grid scroll-mt-4 grid-cols-[auto_1fr] gap-x-2.5 gap-y-1.5 rounded-card border border-l-4 border-line bg-surface p-3.5 sm:scroll-mt-36 sm:grid-rows-[auto_1fr] sm:gap-x-4',
        Boolean(shot.approvedTakeId) && 'border-l-ok',
      )}
      aria-label={t('shot.title', { n: shot.n })}
    >
      <ShotMedia
        take={preview}
        queuePosition={preview && queue.get(preview.id)}
        expected={expected}
        onOpen={() => setComparing(true)}
      />
      {comparing && (
        <TakesDialog
          shot={shot}
          characters={characters}
          disabled={sending}
          onApprove={(takeId) => {
            setSelection(null);
            run(() => approve.mutate(takeId));
          }}
          onClose={() => setComparing(false)}
        />
      )}

      <div className="flex min-w-0 flex-col gap-1.5 wrap-anywhere">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-bold">{t('shot.title', { n: shot.n })}</span>
          <span className="text-muted">{t('common.seconds', { value: shot.duration })}</span>
          <Badge tone={STATUS_TONE[status]}>{t(`status.${status}`)}</Badge>
          {shot.approvedTakeId && <Badge tone="okSolid">✓ {t('shot.approved')}</Badge>}
          <span className="basis-full text-sm text-muted sm:ml-auto sm:basis-auto">
            {shot.characters.map(nameOf).join(', ')}
          </span>
        </div>

        {!editing && <ShotDetails shot={shot} script={script} nameOf={nameOf} />}
      </div>
      <div className="col-span-2 flex min-w-0 flex-col gap-1.5 sm:col-span-1 sm:col-start-2">
        {editing ? (
          <ShotEditor shot={shot} characters={characters} onClose={() => setEditing(false)} />
        ) : (
          <>
            <div className="flex min-h-16 items-center gap-2">
              <TakeStrip
                shot={shot}
                characters={characters}
                selectedId={preview?.id}
                onSelect={setSelection}
              />
              {problem && (
                <Alert compact tone={problemTone}>
                  {problem}
                </Alert>
              )}
              {!problem && retryNotice && (
                <Alert compact tone="info">
                  {retryNotice}
                </Alert>
              )}
              {!problem && !retryNotice && staleNotice && (
                <Alert compact tone="warn">
                  {staleNotice}
                </Alert>
              )}
            </div>

            <ShotActions
              shot={shot}
              preview={preview}
              busy={busy}
              sending={sending}
              onGenerate={() => {
                setSelection(LATEST);
                run(() => generate.mutate());
              }}
              onEdit={() => setEditing(true)}
              onApprove={(takeId) => run(() => approve.mutate(takeId))}
              onUnapprove={() => run(() => unapprove.mutate())}
            />
          </>
        )}
      </div>
    </article>
  );
}
