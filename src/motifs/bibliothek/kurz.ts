/** Kurzschreibweisen für Motiv-Elemente: S = nur Linie, F = Fläche mit Linie, N = Fläche ohne Linie, T = Text. */
import type { El, FillKey } from '../library';

export const S = (d: string, o: Partial<El> = {}): El => ({ d, ...o });
export const F = (f: FillKey, d: string, o: Partial<El> = {}): El => ({ d, f, ...o });
export const N = (f: FillKey, d: string, o: Partial<El> = {}): El => ({ d, f, s: null, ...o });
export const T = (text: string, x: number, y: number, size: number, f: FillKey, o: Partial<El> = {}): El => ({
  text, x, y, size, f, s: null, font: 'Josefin Sans', weight: 700, tracking: 0.12, ...o,
});
