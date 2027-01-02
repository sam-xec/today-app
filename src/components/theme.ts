import type { Theme } from '../domain/types.ts';

const KEY = 'today-theme';
const PAPER = { light: '#f3f1ea', dark: '#101c17' };

/** Applies the theme and remembers it, so index.html can set it before the first paint. */
export function applyTheme(theme: Theme): void {
  if (theme === 'auto') {
    delete document.documentElement.dataset.theme;
    localStorage.removeItem(KEY);
  } else {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem(KEY, theme);
  }
  for (const meta of document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')) {
    const system = meta.media.includes('dark') ? 'dark' : 'light';
    meta.content = PAPER[theme === 'auto' ? system : theme];
  }
}
