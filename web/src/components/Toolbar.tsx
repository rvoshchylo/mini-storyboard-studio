import { useTranslation } from 'react-i18next';
import { useTheme } from '../hooks/useTheme';
import { LANGUAGES, setLanguage } from '../i18n';
import { Button } from '../ui/Button';

export function Toolbar() {
  const { t, i18n } = useTranslation();
  const { theme, toggle } = useTheme();
  const themeLabel = theme === 'dark' ? t('settings.toLight') : t('settings.toDark');

  return (
    <div className="flex items-center gap-2 pt-3">
      <span className="mr-auto font-bold">Mini Storyboard Studio</span>
      <div
        className="flex overflow-hidden rounded-control border border-line"
        role="group"
        aria-label={t('settings.language')}
      >
        {LANGUAGES.map((language) => (
          <button
            key={language}
            lang={language}
            className="bg-surface px-3 py-2 text-sm font-semibold text-muted -outline-offset-2! aria-pressed:bg-accent-soft aria-pressed:text-accent"
            aria-pressed={i18n.language === language}
            onClick={() => setLanguage(language)}
          >
            {language.toUpperCase()}
          </button>
        ))}
      </div>
      <Button square onClick={(e) => toggle(e.currentTarget)} aria-label={themeLabel} title={themeLabel}>
        {theme === 'dark' ? '☀\uFE0E' : '☾'}
      </Button>
    </div>
  );
}
