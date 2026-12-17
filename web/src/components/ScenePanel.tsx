import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { MAX_DURATION, MAX_SCENE_LENGTH, MIN_DURATION, MIN_SCENE_LENGTH } from '../../../shared/rules';
import { errorIssues, errorText, issueText } from '../lib/errorText';
import { SAMPLE_SCENE } from '../lib/sampleScene';
import { useCreateScene } from '../queries/board';
import { Elapsed } from './Elapsed';
import { Alert } from '../ui/Alert';
import { Button } from '../ui/Button';
import { cx } from '../ui/cx';
import { CONTROL } from '../ui/Field';
import { Spinner } from '../ui/Spinner';

interface ScenePanelProps {
  initialText?: string;
  planningSince: string | undefined;
  demoMode: boolean;
  onDone: () => void;
  onCancel?: () => void;
}

export function ScenePanel({ initialText = '', planningSince, demoMode, onDone, onCancel }: ScenePanelProps) {
  const { t } = useTranslation();
  const [text, setText] = useState(initialText);
  const createScene = useCreateScene();
  const { isPending, error } = createScene;
  const busy = isPending || planningSince !== undefined;
  const length = text.trim().length;
  const tooLong = length > MAX_SCENE_LENGTH;
  const issues = errorIssues(error);

  return (
    <section className="mt-8 flex flex-col gap-3 rounded-card border border-line bg-surface p-6">
      <h2 className="text-2xl font-bold">{t('scene.title')}</h2>
      <p className="text-muted">{t('scene.hint', { min: MIN_DURATION, max: MAX_DURATION })}</p>
      {onCancel && <Alert tone="warn">{t('scene.replaceWarning')}</Alert>}
      {demoMode && <Alert tone="info">{t('scene.demo')}</Alert>}
      <textarea
        className={cx(CONTROL, 'resize-y font-mono')}
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="INT. ROOFTOP RESTAURANT — EVENING&#10;…"
        rows={12}
        disabled={busy}
        aria-label={t('scene.textLabel')}
      />
      {tooLong && <Alert tone="danger">{t('scene.tooLong', { length, max: MAX_SCENE_LENGTH })}</Alert>}
      <div className="flex flex-wrap gap-2">
        <Button
          variant="primary"
          onClick={() => createScene.mutate(text, { onSuccess: onDone })}
          disabled={busy || length < MIN_SCENE_LENGTH || tooLong}
        >
          {busy && <Spinner />}
          {busy ? t('scene.submitting') : t('scene.submit')}
          {planningSince && <Elapsed since={planningSince} />}
        </Button>
        <Button onClick={() => setText(SAMPLE_SCENE)} disabled={busy}>
          {t('scene.sample')}
        </Button>
        {onCancel && (
          <Button variant="ghost" onClick={onCancel} disabled={busy}>
            {t('common.cancel')}
          </Button>
        )}
      </div>

      {busy && (
        <div className="flex flex-col gap-2" aria-hidden>
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="h-18 animate-shimmer rounded-card bg-linear-to-r from-soft via-soft-shine to-soft bg-size-[200%_100%]"
            />
          ))}
        </div>
      )}

      {error && !busy && (
        <Alert tone="danger">
          <div className="flex flex-col gap-1.5">
            <strong>{errorText(t, error)}</strong>
            {issues.length > 0 && (
              <>
                <p>{t('scene.issuesTitle')}</p>
                <ul className="list-disc pl-5">
                  {issues.slice(0, 6).map((issue) => (
                    <li key={JSON.stringify(issue)}>{issueText(t, issue)}</li>
                  ))}
                </ul>
              </>
            )}
            <p>{issues.length > 0 ? t('scene.nextInvalid') : t('scene.nextDefault')}</p>
          </div>
        </Alert>
      )}
    </section>
  );
}
