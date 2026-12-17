import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { buildImagePrompt } from '../../../shared/imagePrompt';
import {
  checkShot,
  countWords,
  lineFits,
  MAX_DURATION,
  maxWords,
  MIN_DURATION,
  withSpeaker,
} from '../../../shared/rules';
import type { Character, Shot } from '../../../shared/types';
import { errorIssues, errorText, issueText } from '../lib/errorText';
import { useEditShot } from '../queries/board';
import { Alert } from '../ui/Alert';
import { Button } from '../ui/Button';
import { cx } from '../ui/cx';
import { CONTROL, Field } from '../ui/Field';

interface ShotEditorProps {
  shot: Shot;
  characters: Character[];
  onClose: () => void;
}

export function ShotEditor({ shot, characters, onClose }: ShotEditorProps) {
  const { t } = useTranslation();
  const editShot = useEditShot(shot.id);
  const { isPending, error } = editShot;
  const [action, setAction] = useState(shot.action);
  const [durationText, setDurationText] = useState(String(shot.duration));
  const [present, setPresent] = useState(shot.characters);
  const [speaker, setSpeaker] = useState(shot.line?.speaker ?? '');
  const [text, setText] = useState(shot.line?.text ?? '');

  const duration = Number(durationText);
  const line = speaker && text.trim() ? { speaker, text: text.trim() } : null;
  const emptyLine = Boolean(speaker) && !line;
  const inShot = withSpeaker(present, line);
  const losesApproval =
    shot.approvedTakeId !== null &&
    buildImagePrompt({ ...shot, action: action.trim(), characters: inShot }, characters) !==
      buildImagePrompt(shot, characters);
  // Keeps the original order: it is a part of the image prompt.
  const toggleCharacter = (id: string) => {
    const wanted = present.includes(id) ? present.filter((c) => c !== id) : [...present, id];
    setPresent([
      ...shot.characters.filter((c) => wanted.includes(c)),
      ...wanted.filter((c) => !shot.characters.includes(c)),
    ]);
  };
  const issues = checkShot(
    { duration, action, line, characters: inShot },
    characters.map((c) => c.id),
    shot.n,
  );
  const durationIssue = issues.some((i) => i.code === 'duration');
  const problems = [
    ...(durationIssue ? issues.filter((i) => i.code !== 'line_too_long') : issues).map((issue) =>
      issueText(t, issue),
    ),
    ...(error ? [errorText(t, error), ...errorIssues(error).map((issue) => issueText(t, issue))] : []),
  ];

  return (
    <div className="flex flex-col gap-2.5">
      <Field label={t('editor.action')}>
        <textarea className={CONTROL} rows={3} value={action} onChange={(e) => setAction(e.target.value)} />
      </Field>
      <div className="flex flex-wrap gap-2">
        <Field label={t('editor.duration')}>
          <input
            className={CONTROL}
            type="number"
            min={MIN_DURATION}
            max={MAX_DURATION}
            step={1}
            value={durationText}
            onChange={(e) => setDurationText(e.target.value)}
          />
        </Field>
        <Field label={t('editor.speaker')}>
          <select className={CONTROL} value={speaker} onChange={(e) => setSpeaker(e.target.value)}>
            <option value="">{t('editor.noLine')}</option>
            {characters.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </Field>
      </div>
      <fieldset className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
        <legend className="mb-1 text-muted">{t('editor.characters')}</legend>
        {characters.map((c) => (
          <label key={c.id} className="flex items-center gap-1.5 py-1">
            <input
              type="checkbox"
              className="size-4 accent-accent-solid"
              checked={inShot.includes(c.id)}
              disabled={line?.speaker === c.id}
              onChange={() => toggleCharacter(c.id)}
            />
            {c.name}
          </label>
        ))}
      </fieldset>
      {speaker && (
        <Field
          label={t('editor.line')}
          hint={
            <span className={cx('font-semibold', !lineFits(text, duration) && 'text-danger')}>
              {t('editor.counter', { words: countWords(text), max: maxWords(duration) })}
            </span>
          }
        >
          <textarea className={CONTROL} rows={3} value={text} onChange={(e) => setText(e.target.value)} />
        </Field>
      )}
      {emptyLine && <Alert tone="info">{t('editor.emptyLine')}</Alert>}
      {losesApproval && <Alert tone="info">{t('editor.approvalWarning')}</Alert>}
      {problems.length > 0 && (
        <Alert tone="danger">
          <ul className="list-disc pl-4">
            {[...new Set(problems)].map((problem) => (
              <li key={problem}>{problem}</li>
            ))}
          </ul>
        </Alert>
      )}
      <div className="flex flex-wrap gap-2">
        <Button
          variant="primary"
          onClick={() =>
            editShot.mutate({ duration, characters: present, action, line }, { onSuccess: onClose })
          }
          disabled={isPending || emptyLine || issues.length > 0}
        >
          {t('editor.save')}
        </Button>
        <Button variant="ghost" onClick={onClose} disabled={isPending}>
          {t('common.cancel')}
        </Button>
      </div>
    </div>
  );
}
