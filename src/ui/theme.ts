/**
 * Helles oder dunkles Erscheinungsbild der Oberfläche. Betrifft nur die Bedienoberfläche –
 * die Seiten des Fotobuchs (Vorschau und Export) behalten immer ihre Farben.
 * Die Wahl wird im Browser gemerkt; voreingestellt ist hell.
 */
export type Theme = 'light' | 'dark';

const THEME_KEY = 'cartolina.erscheinungsbild';

export function loadTheme(): Theme {
  try {
    return localStorage.getItem(THEME_KEY) === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

/** Setzt das Erscheinungsbild am <html>-Element (CSS: :root[data-theme='dark']) und merkt es sich. */
export function applyTheme(t: Theme, remember = true): void {
  document.documentElement.dataset.theme = t;
  if (!remember) return;
  try {
    localStorage.setItem(THEME_KEY, t);
  } catch {
    /* Speicher gesperrt: gilt dann nur bis zum Neuladen */
  }
}

/** Beschriftung und Hinweis des Umschalters: zeigt jeweils das Ziel (🌙 = dunkel schalten). */
export function themeButtonLabel(t: Theme): { text: string; title: string } {
  return t === 'dark'
    ? { text: '☀', title: 'Helles Erscheinungsbild' }
    : { text: '🌙', title: 'Dunkles Erscheinungsbild' };
}
