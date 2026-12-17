import { useTranslation } from 'react-i18next';
import type { Shot, Take } from '../../../shared/types';
import { Button } from '../ui/Button';

interface ShotActionsProps {
  shot: Shot;
  preview: Take | undefined;
  /** A request is in flight or a take is being generated. */
  busy: boolean;
  /** A request is in flight. */
  sending: boolean;
  onGenerate: () => void;
  onEdit: () => void;
  onApprove: (takeId: string) => void;
  onUnapprove: () => void;
}

export function ShotActions({
  shot,
  preview,
  busy,
  sending,
  onGenerate,
  onEdit,
  onApprove,
  onUnapprove,
}: ShotActionsProps) {
  const { t } = useTranslation();

  return (
    <div className="mt-auto flex flex-wrap gap-2 pt-1.5">
      <div className="basis-full sm:basis-auto">
        <Button variant="primary" disabled={busy} onClick={onGenerate}>
          {shot.takes.length === 0 ? t('shot.generate') : t('shot.generateAgain')}
        </Button>
      </div>
      <Button onClick={onEdit} disabled={busy}>
        {t('shot.edit')}
      </Button>
      {preview?.status === 'done' &&
        (preview.id === shot.approvedTakeId ? (
          <Button variant="ghost" disabled={sending} onClick={onUnapprove}>
            {t('shot.unapprove')}
          </Button>
        ) : (
          <Button variant="approve" disabled={sending} onClick={() => onApprove(preview.id)}>
            {shot.takes.length > 1
              ? t('shot.approveTake', { n: shot.takes.indexOf(preview) + 1 })
              : t('shot.approve')}
          </Button>
        ))}
    </div>
  );
}
