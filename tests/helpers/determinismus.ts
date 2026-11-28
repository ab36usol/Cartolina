import { vi } from 'vitest';

/** Fester Zeitpunkt für alle Tests (Zeitstempel in Designs und Projektdatei). */
export const FESTE_ZEIT = new Date('2026-11-28T12:00:00.000Z');

/**
 * Macht newId(), randomSeed() und new Date() vorhersagbar – nur im Test, der App-Code bleibt unverändert.
 * Math.random liefert eine feste Folge, Date.now() die feste Zeit.
 */
export function fixiereZufallUndZeit(): void {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(FESTE_ZEIT);
  let s = 12345;
  vi.spyOn(Math, 'random').mockImplementation(() => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  });
}

export function zeitZuruecksetzen(): void {
  vi.useRealTimers();
}
