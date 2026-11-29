import { describe, expect, it } from 'vitest';
import { defaultProject, defaultStudio, normalizeProject, normalizeStudio, pageFormat, studioFormat, studioOf } from '../../src/model';
import { leseJson } from '../helpers/fixtures';

describe('Motiv-Studio: Daten', () => {
  it('neue und geladene Projekte haben kein Studio, bis es geöffnet wird', () => {
    expect('studio' in defaultProject()).toBe(false);
    expect('studio' in normalizeProject(leseJson('reiseplan-v3.json'))).toBe(false);
    const p = defaultProject();
    expect(studioOf(p)).toEqual(defaultStudio());
    expect(p.studio).toBeDefined();
  });

  it('Bildformat: längere Kante 10 cm, ohne Beschnitt, eigenes Seitenverhältnis', () => {
    const st = defaultStudio();
    expect(studioFormat(st)).toMatchObject({ widthCm: 10, heightCm: 10, bleedMm: 0, spread: false });
    expect(studioFormat({ ...st, ratio: '16:9' })).toMatchObject({ widthCm: 10, heightCm: 5.625 });
    expect(studioFormat({ ...st, ratio: '3:4' })).toMatchObject({ widthCm: 7.5, heightCm: 10 });
    const p = defaultProject();
    expect(pageFormat({ kind: 'studio' }, p).widthCm).toBe(10);
    // das Projektformat bleibt unberührt
    expect(p.format.widthCm).toBe(28);
  });

  it('Normalisierung: gültige Werte bleiben, kaputte werden ersetzt', () => {
    expect(normalizeStudio(null)).toBeUndefined();
    const st = normalizeStudio({
      item: { kind: 'badge', id: 'x' }, palette: 'noir', background: 'transparent', ratio: '4:3', sizePx: 999999, fileType: 'jpg',
      texts: [{ id: 'a', text: 'Hallo', font: 'caveat', color: '#ff0000', size: 500 }, { text: 42 }, null],
      edits: { 'studiotext-a#0': { dx: 1, dy: 2, s: 1 } }, badgeStyle: 'siegel',
    })!;
    expect(st.item).toEqual({ kind: 'badge', id: 'x' });
    expect(st).toMatchObject({ palette: 'noir', background: 'transparent', ratio: '4:3', sizePx: 8192, fileType: 'jpg', badgeStyle: 'siegel' });
    expect(st.texts).toEqual([{ id: 'a', text: 'Hallo', font: 'caveat', color: '#ff0000', size: 60 }]);
    const kaputt = normalizeStudio({ item: { kind: 'foo' }, background: 'lila', ratio: '2:1' })!;
    expect(kaputt).toMatchObject({ item: defaultStudio().item, background: 'palette', ratio: '1:1', texts: [] });
  });

  it('Studio übersteht Speichern und Laden über JSON', () => {
    const p = defaultProject();
    const st = studioOf(p);
    st.texts.push({ id: 't1', text: 'Ciao', font: 'greatvibes', color: '#123456', size: 12 });
    st.edits['studiotext-t1#0'] = { dx: 3, dy: -4, s: 1.2, r: 10 };
    const wieder = normalizeProject(JSON.parse(JSON.stringify(p)));
    expect(wieder.studio).toEqual(st);
  });
});
