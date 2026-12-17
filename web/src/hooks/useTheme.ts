import { useEffect, useState } from 'react';
import { flushSync } from 'react-dom';

export type Theme = 'light' | 'dark';

// Keep in sync with the inline script in index.html.
const STORAGE_KEY = 'theme';
const systemDark = () => window.matchMedia('(prefers-color-scheme: dark)');

/** The new theme spreads from the pressed button; see ::view-transition in styles.css. */
function revealFrom(button: Element, update: () => void): void {
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (calm || !('startViewTransition' in document)) return update();

  const { left, top, width, height } = button.getBoundingClientRect();
  const { style } = document.documentElement;
  style.setProperty('--reveal-x', `${left + width / 2}px`);
  style.setProperty('--reveal-y', `${top + height / 2}px`);
  // The browser compares the page before and after the callback, so React must render inside it.
  document.startViewTransition(() => flushSync(update));
}

export function useTheme() {
  const [theme, setTheme] = useState<Theme>(() =>
    document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light',
  );

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  useEffect(() => {
    const media = systemDark();
    const follow = () => {
      if (!localStorage.getItem(STORAGE_KEY)) setTheme(media.matches ? 'dark' : 'light');
    };
    media.addEventListener('change', follow);
    return () => media.removeEventListener('change', follow);
  }, []);

  const toggle = (button: Element) => {
    const next = theme === 'dark' ? 'light' : 'dark';
    localStorage.setItem(STORAGE_KEY, next);
    revealFrom(button, () => setTheme(next));
  };

  return { theme, toggle };
}
