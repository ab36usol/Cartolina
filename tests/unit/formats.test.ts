import { describe, expect, it } from 'vitest';
import { DEFAULT_FORMAT, FORMAT_PRESETS, formatLabel, geometry, normalizeFormat, pixelSize, PX_PER_MM_300, sameFormat, type PageFormat } from '../../src/formats';

const fmt = (o: Partial<PageFormat> = {}): PageFormat => ({ ...DEFAULT_FORMAT, ...o });

describe('geometry', () => {
  it('rechnet Einzelseite in mm inkl. Beschnitt', () => {
    expect(geometry(fmt())).toEqual({ trimW: 280, trimH: 210, bleed: 3, fullW: 286, fullH: 216 });
  });
  it('verdoppelt bei Doppelseiten nur die Breite', () => {
    expect(geometry(fmt({ spread: true }))).toMatchObject({ trimW: 560, trimH: 210, fullW: 566, fullH: 216 });
  });
  it('behandelt negativen Beschnitt als 0', () => {
    expect(geometry(fmt({ bleedMm: -5 }))).toMatchObject({ bleed: 0, fullW: 280, fullH: 210 });
  });
});

describe('pixelSize', () => {
  it('300 dpi ist Standard und entspricht den Beispiel-Exporten (3378 × 2551 px)', () => {
    expect(pixelSize(fmt())).toEqual({ w: 3378, h: 2551 });
    expect(pixelSize(fmt(), 300)).toEqual({ w: 3378, h: 2551 });
  });
  it('Test-Ansicht mit 100 dpi', () => {
    expect(pixelSize(fmt(), 100)).toEqual({ w: 1126, h: 850 });
  });
  it('Doppelseite und Hochformat', () => {
    expect(pixelSize(fmt({ spread: true }), 300)).toEqual({ w: 6685, h: 2551 });
    expect(pixelSize(fmt({ widthCm: 21, heightCm: 28 }), 300)).toEqual({ w: 2551, h: 3378 });
  });
  it('rundet auf ganze Pixel', () => {
    const { w, h } = pixelSize(fmt({ widthCm: 14.3, heightCm: 9.7, bleedMm: 2 }), 150);
    expect(Number.isInteger(w) && Number.isInteger(h)).toBe(true);
    expect(w).toBe(Math.round(147 * (150 / 25.4)));
  });
  it('PX_PER_MM_300 passt zu 300 dpi', () => {
    expect(PX_PER_MM_300).toBeCloseTo(11.811, 3);
  });
});

describe('normalizeFormat', () => {
  it('liefert bei fehlender Eingabe das Standardformat (als Kopie)', () => {
    const f = normalizeFormat(undefined);
    expect(f).toEqual(DEFAULT_FORMAT);
    expect(f).not.toBe(DEFAULT_FORMAT);
    expect(normalizeFormat('quatsch')).toEqual(DEFAULT_FORMAT);
  });
  it('ersetzt ungültige Zahlen und Werte durch Standardwerte', () => {
    expect(normalizeFormat({ widthCm: 'breit', heightCm: 0, bleedMm: -1, safeMm: NaN, spread: 1, spreadTextSide: 'oben', presetId: 5 })).toEqual({
      presetId: 'custom', widthCm: 28, heightCm: 21, bleedMm: 3, safeMm: 10, spread: true, spreadTextSide: 'right',
    });
  });
  it('übernimmt gültige Werte und behält zusätzliche Felder', () => {
    expect(normalizeFormat({ widthCm: 21, heightCm: 28, spreadTextSide: 'left', extra: 1 })).toEqual({ ...DEFAULT_FORMAT, widthCm: 21, heightCm: 28, spreadTextSide: 'left', extra: 1 });
  });
  it('nutzt eine eigene Basis', () => {
    const base = fmt({ widthCm: 30, heightCm: 30 });
    expect(normalizeFormat({ heightCm: -2 }, base)).toMatchObject({ widthCm: 30, heightCm: 30 });
  });
});

describe('sameFormat / formatLabel / Vorlagen', () => {
  it('vergleicht ohne presetId', () => {
    expect(sameFormat(fmt(), fmt({ presetId: 'custom' }))).toBe(true);
    expect(sameFormat(fmt(), fmt({ spread: true }))).toBe(false);
  });
  it('beschriftet deutsch', () => {
    expect(formatLabel(fmt())).toBe('28 × 21 cm');
    expect(formatLabel(fmt({ spread: true, widthCm: 10.5 }))).toBe('Doppelseite 10,5 × 21 cm');
  });
  it('Vorlagen haben eindeutige IDs und das Standardformat ist eine davon', () => {
    const ids = FORMAT_PRESETS.map((p) => p.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(FORMAT_PRESETS.find((p) => p.id === DEFAULT_FORMAT.presetId)).toMatchObject({ w: 28, h: 21 });
  });
});
