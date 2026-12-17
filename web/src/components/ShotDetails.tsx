import { useTranslation } from 'react-i18next';
import type { Shot } from '../../../shared/types';
import { isInScript } from '../lib/script';

interface ShotDetailsProps {
  shot: Shot;
  script: string;
  nameOf: (characterId: string) => string;
}

export function ShotDetails({ shot, script, nameOf }: ShotDetailsProps) {
  const { t } = useTranslation();
  const outfitChanges = Object.entries(shot.outfits ?? {}).filter(([id]) => shot.characters.includes(id));

  return (
    <>
      <p className="text-sm text-muted">{[shot.setting, shot.camera].filter(Boolean).join(' · ')}</p>
      <p>{shot.action}</p>
      {outfitChanges.length > 0 && (
        <p className="text-sm text-muted">
          {t('shot.outfits')}: {outfitChanges.map(([id, outfit]) => `${nameOf(id)} — ${outfit}`).join('; ')}
        </p>
      )}
      {shot.line && (
        <p className="rounded-control bg-soft px-2.5 py-1.5 text-sm">
          <b>{nameOf(shot.line.speaker)}:</b> «{shot.line.text}»
          {!isInScript(shot.line.text, script) && (
            <span className="ml-2 text-xs text-warn">⚠ {t('shot.notInScript')}</span>
          )}
        </p>
      )}
    </>
  );
}
