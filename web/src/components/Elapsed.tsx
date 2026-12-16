import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

export function Elapsed({ since }: { since: string }) {
  const { t } = useTranslation();
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  return <>{t('common.seconds', { value: Math.max(0, Math.round((now - Date.parse(since)) / 1000)) })}</>;
}
