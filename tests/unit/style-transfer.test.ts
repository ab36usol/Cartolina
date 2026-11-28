import { describe, expect, it, vi } from 'vitest';

// style-transfer.ts liegt in der Oberfläche; für die reine Übertragungslogik genügen Attrappen der DOM-Helfer.
vi.mock('../../src/ui/dom', () => ({ h: vi.fn(), toast: vi.fn() }));
const { transferStyle } = await import('../../src/ui/style-transfer');
const { defaultProject } = await import('../../src/model');

describe('transferStyle', () => {
  it('überträgt nur die gewählten Teile', () => {
    const p = defaultProject();
    const src = p.rows[2], t = p.rows[8]; // Cinque Terre (skizzenbuch, bunt, verspielt) → Genua (unterwasser, unterwasser, elegant)
    src.colors = { a1: '#123456' };
    transferStyle(src, t, { layout: false, palette: true, fontSet: false, format: false });
    expect(t).toMatchObject({ palette: 'bunt', colors: { a1: '#123456' }, fontSet: 'elegant', layout: 'unterwasser' });
    expect(t.colors).not.toBe(src.colors); // Kopie
    transferStyle(src, t, { layout: true, palette: false, fontSet: true, format: false });
    expect(t).toMatchObject({ layout: 'skizzenbuch', fontSet: 'verspielt' });
  });

  it('Layout: Anpassungen des Ziels bleiben pro Layout erhalten', () => {
    const p = defaultProject();
    const src = p.rows[2], t = p.rows[8];
    t.motifEdits = { qualle: { dx: 3, dy: 0, s: 1 } };
    transferStyle(src, t, { layout: true, palette: false, fontSet: false, format: false });
    expect(t.motifEdits).toEqual({});
    expect(t.layoutEdits).toEqual({ unterwasser: { qualle: { dx: 3, dy: 0, s: 1 } } });
  });

  it('Format: eigenes Format kopieren bzw. Standard übernehmen', () => {
    const p = defaultProject();
    const src = p.rows[2], t = p.rows[8];
    src.format = { ...p.format, widthCm: 21, heightCm: 28 };
    transferStyle(src, t, { layout: false, palette: false, fontSet: false, format: true });
    expect(t.format).toEqual(src.format);
    expect(t.format).not.toBe(src.format);
    delete src.format;
    transferStyle(src, t, { layout: false, palette: false, fontSet: false, format: true });
    expect(t).not.toHaveProperty('format');
  });
});
