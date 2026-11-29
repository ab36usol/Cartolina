import { describe, expect, it, vi } from 'vitest';

// editors.ts liegt in der Oberfläche; für applyPhotoMeta genügen Attrappen der DOM-Helfer.
vi.mock('../../src/ui/dom', () => ({ h: vi.fn(), clear: vi.fn(), toast: vi.fn() }));
const { applyPhotoMeta } = await import('../../src/ui/editors');
const { defaultProject } = await import('../../src/model');

describe('applyPhotoMeta (Daten aus dem Foto in den Tag übernehmen)', () => {
  it('füllt leere Felder', () => {
    const r = defaultProject().rows[3]; // Pool-Tag: ohne Datum
    r.lat = r.lon = null;
    expect(applyPhotoMeta(r, { date: { year: 2026, month: 8, day: 5 }, lat: 44.123456, lon: 9.87654 })).toEqual(['Datum 05.08.2026', 'Koordinaten']);
    expect(r).toMatchObject({ date: '05.08.2026', lat: 44.1235, lon: 9.8765 });
  });
  it('überschreibt nie eingetragene Werte', () => {
    const r = defaultProject().rows[1]; // La Spezia: Koordinaten vorhanden
    r.date = '12.08.';
    expect(applyPhotoMeta(r, { date: { year: 2026, month: 8, day: 5 }, lat: 1, lon: 2 })).toEqual([]);
    expect(r).toMatchObject({ date: '12.08.', lat: 44.1025, lon: 9.8241 });
  });
  it('ohne EXIF-Daten passiert nichts', () => {
    const r = defaultProject().rows[3];
    expect(applyPhotoMeta(r, {})).toEqual([]);
    expect(r.date).toBe('');
  });
});
