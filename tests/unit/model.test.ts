import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  LAYOUTS, PROJECT_VERSION, DESIGN_KEYS, activeDesign, applyDesign, buildPages, defaultProject, designDataOf, designsOf, formatCoords,
  normalizeDesignData, normalizePinboard, normalizeProject, pageFileName, pageFormat, pageTitle, parseCoords, photoInUse, slug,
  syncActiveDesign, uniqueDesignName, switchLayout, normalizeLayoutEdits, normalizeLayoutTexts, type Page, type Project, type Row,
} from '../../src/model';
import { DEFAULT_FORMAT } from '../../src/formats';
import { MOTIF_MAP } from '../../src/motifs/library';
import { FESTE_ZEIT, fixiereZufallUndZeit, zeitZuruecksetzen } from '../helpers/determinismus';
import { leseJson } from '../helpers/fixtures';

beforeEach(fixiereZufallUndZeit);
afterEach(zeitZuruecksetzen);

const day = (p: Project, i: number) => p.rows[i];

describe('Layouts', () => {
  it('es gibt 19 Layouts mit eindeutigen IDs', () => {
    expect(LAYOUTS).toHaveLength(19);
    expect(new Set(LAYOUTS.map((l) => l.id)).size).toBe(19);
  });
});

describe('defaultProject', () => {
  it('enthält die vorausgefüllte 11-tägige Reise', () => {
    const p = defaultProject();
    expect(p.version).toBe(PROJECT_VERSION);
    expect(p.version).toBe(3);
    expect(p.name).toBe('');
    expect(p.rows).toHaveLength(12); // Tag 5 hat zwei Orte
    expect(p.rows.map((r) => r.day)).toEqual([1, 2, 3, 4, 5, 5, 6, 7, 8, 9, 10, 11]);
    expect(p.rows.map((r) => r.place)).toContain('Cinque Terre');
    expect(p.format).toEqual(DEFAULT_FORMAT);
    expect(p.format).not.toBe(DEFAULT_FORMAT);
    expect(p.overview).toMatchObject({ title: 'Unsere Reise', seed: 4711, palette: 'meer' });
    expect(p.achievements.items.length).toBeGreaterThan(0);
  });
  it('nutzt nur bekannte Layouts und Motive', () => {
    const ids = new Set(LAYOUTS.map((l) => l.id));
    for (const r of defaultProject().rows) {
      expect(ids.has(r.layout)).toBe(true);
      for (const m of [...r.motifs, ...r.suggested]) expect(MOTIF_MAP[m], m).toBeDefined();
    }
  });
  it('Seeds sind fest (unabhängig von Zufall), IDs eindeutig', () => {
    const a = defaultProject(), b = defaultProject();
    expect(a.rows.map((r) => r.seed)).toEqual(b.rows.map((r) => r.seed));
    expect(day(a, 2).seed).toBe(1000 + 3 * 37 + 'Cinque Terre'.length);
    expect(new Set(a.rows.map((r) => r.id)).size).toBe(a.rows.length);
  });
  it('Krimidinner hat zwei Beispiel-Designs: Noir-Akte und Pinnwand', () => {
    const krimi = defaultProject().rows.find((r) => r.place === 'Krimidinner')!;
    expect(krimi.designs!.map((d) => d.name)).toEqual(['Noir-Akte', 'Pinnwand']);
    expect(krimi.activeDesignId).toBe(krimi.designs![0].id);
    expect(krimi.designs![1].data).toMatchObject({ layout: 'pinnwand', seed: krimi.seed + 3 });
    expect(krimi.designs![0].data.layout).toBe('krimi');
  });
});

describe('buildPages', () => {
  it('Übersicht, eine Seite je Zeile und Erfolge-Seite', () => {
    const pages = buildPages(defaultProject());
    expect(pages).toHaveLength(14);
    expect(pages[0]).toEqual({ kind: 'overview' });
    expect(pages[13]).toEqual({ kind: 'achievements' });
    expect(pages.slice(1, 13).every((p) => p.kind === 'day' && p.rows.length === 1)).toBe(true);
  });
  it('fasst Zeilen mit mergeWithPrev auf einer Seite zusammen', () => {
    const p = defaultProject();
    p.rows[5].mergeWithPrev = true; // Lucca zu Carrara
    const pages = buildPages(p);
    expect(pages).toHaveLength(13);
    const merged = pages[5] as Extract<Page, { kind: 'day' }>;
    expect(merged.rows.map((r) => r.place)).toEqual(['Carrara', 'Lucca']);
    expect(pageTitle(merged.rows)).toBe('Carrara & Lucca');
    expect(pageFileName(merged, p)).toBe('Tag05_Carrara-Lucca.png');
  });
  it('mergeWithPrev in der ersten Zeile beginnt trotzdem eine Seite', () => {
    const p = defaultProject();
    p.rows[0].mergeWithPrev = true;
    expect(buildPages(p)).toHaveLength(14);
  });
  it('ohne Erfolge-Seite, wenn ausgeschaltet oder leer', () => {
    const p = defaultProject();
    p.achievements.showPage = false;
    expect(buildPages(p).some((x) => x.kind === 'achievements')).toBe(false);
    p.achievements.showPage = true;
    p.achievements.items = [];
    expect(buildPages(p).some((x) => x.kind === 'achievements')).toBe(false);
  });
});

describe('Format pro Seite', () => {
  const hoch = { ...DEFAULT_FORMAT, presetId: 'gross-hoch', widthCm: 21, heightCm: 28 };
  it('Tagesseite: Format der ersten Zeile, sonst Projektformat', () => {
    const p = defaultProject();
    p.rows[1].format = hoch;
    const pages = buildPages(p);
    expect(pageFormat(pages[2], p)).toBe(hoch);
    expect(pageFormat(pages[3], p)).toBe(p.format);
  });
  it('Übersicht, Erfolge und Motiv-Übersicht', () => {
    const p = defaultProject();
    expect(pageFormat({ kind: 'overview' }, p)).toBe(p.format);
    p.overview.format = hoch;
    p.achievements.format = { ...hoch, spread: true };
    expect(pageFormat({ kind: 'overview' }, p)).toBe(hoch);
    expect(pageFormat({ kind: 'achievements' }, p)).toMatchObject({ spread: true });
    expect(pageFormat({ kind: 'motifs' }, p)).toBe(p.format);
  });
  it('das Format gehört zum Design', () => {
    expect(DESIGN_KEYS).toContain('format');
    const r = defaultProject().rows[0];
    r.format = hoch;
    expect(designDataOf(r).format).toEqual(hoch);
  });
});

describe('Design-Varianten', () => {
  it('designsOf legt beim ersten Zugriff „Standard“ aus dem aktuellen Stand an', () => {
    const r = defaultProject().rows[0];
    expect(r.designs).toBeUndefined();
    const ds = designsOf(r);
    expect(ds).toHaveLength(1);
    expect(ds[0]).toMatchObject({ name: 'Standard', updated: FESTE_ZEIT.toISOString() });
    expect(r.activeDesignId).toBe(ds[0].id);
    expect(ds[0].data).toEqual(designDataOf(r));
    expect(designsOf(r)).toBe(ds);
  });
  it('designsOf repariert eine ungültige activeDesignId', () => {
    const r = defaultProject().rows[7];
    r.activeDesignId = 'gibt-es-nicht';
    designsOf(r);
    expect(r.activeDesignId).toBe(r.designs![0].id);
  });
  it('designDataOf enthält nur Designfelder und ist eine tiefe Kopie', () => {
    const r = defaultProject().rows[1];
    const d = designDataOf(r);
    expect(Object.keys(d).sort()).toEqual(DESIGN_KEYS.filter((k) => r[k] !== undefined).sort());
    expect(d).not.toHaveProperty('place');
    (d.motifs as string[]).push('x');
    expect(r.motifs).not.toContain('x');
  });
  it('syncActiveDesign schreibt nur bei Änderungen und setzt dann den Zeitstempel', () => {
    const r = defaultProject().rows[0];
    const d = activeDesign(r);
    d.updated = 'alt';
    syncActiveDesign(r);
    expect(d.updated).toBe('alt');
    r.palette = 'noir';
    syncActiveDesign(r);
    expect(d.data.palette).toBe('noir');
    expect(d.updated).toBe(FESTE_ZEIT.toISOString());
  });
  it('applyDesign übernimmt ein Design und entfernt optionale Felder, die dort fehlen', () => {
    const p = defaultProject();
    const krimi = p.rows[7];
    krimi.format = { ...DEFAULT_FORMAT, spread: true };
    krimi.pinboard = { threads: [] };
    const pin = krimi.designs![1];
    applyDesign(krimi, pin);
    expect(krimi.layout).toBe('pinnwand');
    expect(krimi.activeDesignId).toBe(pin.id);
    expect(krimi).not.toHaveProperty('format');
    expect(krimi).not.toHaveProperty('pinboard');
    krimi.motifs.push('neu');
    expect(pin.data.motifs).not.toContain('neu');
  });
  it('uniqueDesignName vergibt fortlaufende Namen (ohne Groß-/Kleinschreibung)', () => {
    const r = defaultProject().rows[7]; // Noir-Akte, Pinnwand
    expect(uniqueDesignName(r, 'Neu')).toBe('Neu');
    expect(uniqueDesignName(r, 'pinnwand')).toBe('pinnwand 2');
    expect(uniqueDesignName(r, '   ')).toBe('Design');
    expect(uniqueDesignName(r, 'Pinnwand', r.designs![1].id)).toBe('Pinnwand');
  });
  it('photoInUse prüft Zeilen und alle Designs', () => {
    const p = defaultProject();
    expect(photoInUse(p, 'f1')).toBe(false);
    p.rows[7].designs![1].data.photoId = 'f1';
    expect(photoInUse(p, 'f1')).toBe(true);
    p.rows[0].photoId = 'f2';
    expect(photoInUse(p, 'f2')).toBe(true);
  });
});

describe('normalizeProject', () => {
  it('lehnt ungültige Dateien ab', () => {
    expect(() => normalizeProject(null)).toThrow('Keine gültige Reiseplan-Datei.');
    expect(() => normalizeProject({ rows: 'x' })).toThrow();
    expect(() => normalizeProject('text')).toThrow();
  });
  it('ein normalisiertes heutiges Projekt bleibt unverändert', () => {
    const raw = leseJson('browserstand-v3.json');
    const p = normalizeProject(JSON.parse(JSON.stringify(raw)));
    expect(JSON.parse(JSON.stringify(p))).toEqual(raw);
  });
  it('füllt eine unvollständige Datei mit Standardwerten auf', () => {
    const p = normalizeProject(leseJson('reiseplan-unvollstaendig.json'));
    expect(p.version).toBe(1);
    expect(p.name).toBe('');
    expect(p.paperTexture).toBe(true);
    expect(p.format).toEqual({ ...DEFAULT_FORMAT, presetId: 'gross-pano', spread: true });
    expect(p.overview).toMatchObject({ title: 'Nur ein Titel', subtitle: 'Ligurien & Toskana · 11 Tage', seed: 4711 });
    expect(p.overview.format).toEqual({ ...DEFAULT_FORMAT, widthCm: 30 });
    expect(p.achievements.style).toBe('medaille');
    expect(p.achievements.items).toHaveLength(2);
    expect(p.achievements.items[0]).toMatchObject({ title: 'Ohne ID', unlocked: false, motif: 'sonne', tint: 'gruen' });
    expect(typeof p.achievements.items[0].id).toBe('string');
    expect(p.achievements.items[1]).toMatchObject({ id: 'a2', title: '42', unlocked: true });
    expect(p.achievements.colors).toEqual({});
  });
  it('repariert Zeilen', () => {
    const [a, b, c] = normalizeProject(leseJson('reiseplan-unvollstaendig.json')).rows;
    // nur ein Ort
    expect(a).toMatchObject({ day: 1, place: 'Nur ein Ort', subtitle: '', motifs: [], suggested: [], layout: 'postkarte', palette: 'meer', colors: {}, motifEdits: {} });
    expect(typeof a.id).toBe('string');
    expect(a.designs).toHaveLength(1);
    expect(a).not.toHaveProperty('format');
    // viele Fehler
    expect(b.id).toBe('zeile-2');
    expect(b.suggested).toEqual([]);
    expect(b.colors).toEqual({});
    expect(b.motifEdits).toEqual({});
    expect(b.format).toEqual({ ...DEFAULT_FORMAT, widthCm: 21, heightCm: 28 });
    expect(b.pinboard).toEqual({ threads: [{ points: [{ anchor: 'fallkarte', u: 1.1, v: -0.1 }, { u: 0.5, v: 0.5 }] }] });
    expect(b.designs).toHaveLength(1);
    expect(b.designs![0].name).toBe('Design');
    expect(b.designs![0].data).toMatchObject({ layout: 'stempel', motifs: [], photoId: null, palette: 'meer' });
    expect(b.activeDesignId).toBe(b.designs![0].id);
    // falsche Typen
    expect(typeof c.id).toBe('string');
    expect(c).not.toHaveProperty('pinboard');
    expect(c).not.toHaveProperty('format');
  });
  it('bereinigte Werte haben Vorrang vor Rohwerten aus der Datei (day, motifs, layout)', () => {
    const b = normalizeProject(leseJson('reiseplan-unvollstaendig.json')).rows[1];
    expect(b.day).toBe(7);
    expect(b.motifs).toEqual(['qualle', '5']);
    expect(b.layout).toBe('pinnwand');
    const raw = leseJson('reiseplan-unvollstaendig.json');
    raw.rows[0].layout = null;
    raw.rows[0].place = 42;
    const a = normalizeProject(raw).rows[0];
    expect(a.layout).toBe('postkarte');
    expect(a.place).toBe('42');
  });
});

describe('normalizeDesignData / normalizePinboard', () => {
  it('ergänzt fehlende Designfelder', () => {
    const d = normalizeDesignData({ layout: 'krimi', motifs: [1, 'lupe'], colors: 'rot', format: { spread: true }, pinboard: { threads: 1 } });
    expect(d).toMatchObject({ layout: 'krimi', motifs: ['1', 'lupe'], suggested: [], colors: {}, motifEdits: {}, palette: 'meer', fontSet: 'elegant', photoId: null });
    expect(d.format).toEqual({ ...DEFAULT_FORMAT, spread: true });
    expect(d).not.toHaveProperty('pinboard');
    expect(d).not.toHaveProperty('cityMap');
  });
  it('begrenzt Schnurpunkte auf -0,1 … 1,1', () => {
    expect(normalizePinboard(undefined)).toBeUndefined();
    expect(normalizePinboard({ threads: [{ points: [{ u: 5, v: Infinity, anchor: '' }] }] })).toEqual({ threads: [{ points: [{ u: 1.1, v: 0.5 }] }] });
  });
});

describe('Hilfen', () => {
  it('slug', () => {
    expect(slug('Fluss & Joggen')).toBe('Fluss-Joggen');
    expect(slug('Größe Übung')).toBe('Groesse-Uebung');
    expect(slug('Città di Lucca')).toBe('Citta-di-Lucca');
    expect(slug('???')).toBe('Seite');
  });
  it('Dateinamen der Seiten', () => {
    const p = defaultProject();
    const pages = buildPages(p);
    expect(pageFileName(pages[0], p)).toBe('00_Unsere-Reise.png');
    expect(pageFileName(pages[3], p)).toBe('Tag03_Cinque-Terre.png');
    expect(pageFileName(pages[13], p)).toBe('99_Erfolge.png');
    expect(pageFileName({ kind: 'motifs' }, p)).toBe('Motiv-Uebersicht.png');
  });
  it('Koordinaten', () => {
    expect(formatCoords(44.1025, 9.8241)).toBe('44.10° N · 9.82° E');
    expect(formatCoords(-33.9, -70.6, 1)).toBe('33.9° S · 70.6° W');
    expect(formatCoords(null, 1)).toBe('');
    expect(parseCoords('44,1025, 9,8241')).toEqual({ lat: 44.1025, lon: 9.8241 });
    expect(parseCoords('33.9° S · 70.6° W')).toEqual({ lat: -33.9, lon: -70.6 });
    expect(parseCoords('100, 200')).toEqual({ lat: null, lon: null });
    expect(parseCoords('')).toEqual({ lat: null, lon: null });
  });
  it('pageTitle', () => {
    const rows = [{ place: 'A' }, { place: ' ' }, { place: 'B' }, { place: 'C' }] as Row[];
    expect(pageTitle(rows)).toBe('A, B & C');
    expect(pageTitle([])).toBe('');
  });
});

describe('Layoutwechsel behält Anpassungen (switchLayout)', () => {
  const edit = (dx: number) => ({ dx, dy: 0, s: 1 });

  it('hebt die Anpassungen des alten Layouts auf und stellt sie beim Zurückwechseln wieder her', () => {
    const r = defaultProject().rows[2]; // skizzenbuch
    r.motifEdits = { wanderweg: edit(5) };
    switchLayout(r, 'stempel');
    expect(r.layout).toBe('stempel');
    expect(r.motifEdits).toEqual({});
    expect(r.layoutEdits).toEqual({ skizzenbuch: { wanderweg: edit(5) } });
    r.motifEdits.wanderschuh = edit(-3);
    switchLayout(r, 'skizzenbuch');
    expect(r.motifEdits).toEqual({ wanderweg: edit(5) });
    expect(r.layoutEdits).toEqual({ stempel: { wanderschuh: edit(-3) } });
    switchLayout(r, 'stempel');
    expect(r.motifEdits).toEqual({ wanderschuh: edit(-3) });
  });

  it('legt layoutEdits nur an, wenn es etwas aufzuheben gibt', () => {
    const r = defaultProject().rows[2];
    switchLayout(r, 'stempel');
    switchLayout(r, 'postkarte');
    expect(r).not.toHaveProperty('layoutEdits');
    expect(designDataOf(r)).not.toHaveProperty('layoutEdits');
  });

  it('gleiches Layout: keine Änderung', () => {
    const r = defaultProject().rows[2];
    r.motifEdits = { a: edit(1) };
    switchLayout(r, 'skizzenbuch');
    expect(r.motifEdits).toEqual({ a: edit(1) });
    expect(r).not.toHaveProperty('layoutEdits');
  });

  it('gehört zum Design: jedes Design hat eigene aufgehobene Anpassungen', () => {
    const r = defaultProject().rows[7]; // Krimidinner: Noir-Akte, Pinnwand
    r.motifEdits = { lupe: edit(2) };
    switchLayout(r, 'postkarte');
    expect(DESIGN_KEYS).toContain('layoutEdits');
    syncActiveDesign(r);
    expect(activeDesign(r).data.layoutEdits).toEqual({ krimi: { lupe: edit(2) } });
    applyDesign(r, r.designs![1]);
    expect(r).not.toHaveProperty('layoutEdits'); // Design „Pinnwand“ hat keine
    applyDesign(r, r.designs![0]);
    expect(r.layoutEdits).toEqual({ krimi: { lupe: edit(2) } });
  });

  it('normalisiert gespeicherte Werte: unbekannte Layouts, leere und kaputte Einträge entfallen', () => {
    expect(normalizeLayoutEdits(undefined)).toBeUndefined();
    expect(normalizeLayoutEdits([1])).toBeUndefined();
    expect(normalizeLayoutEdits({ gibtsnicht: { a: edit(1) }, krimi: {}, stempel: 'x' })).toBeUndefined();
    expect(normalizeLayoutEdits({ krimi: { a: edit(1) }, stempel: null })).toEqual({ krimi: { a: edit(1) } });
    const d = normalizeDesignData({ layout: 'krimi', layoutEdits: { postkarte: { b: edit(4) }, quatsch: {} } });
    expect(d.layoutEdits).toEqual({ postkarte: { b: edit(4) } });
    expect(normalizeDesignData({ layoutEdits: {} })).not.toHaveProperty('layoutEdits');
  });
});

describe('Farbpalette pro Layout (switchLayout)', () => {
  it('neues Layout übernimmt die aktuelle Palette; beim Zurückwechseln kommt die alte wieder', () => {
    const r = defaultProject().rows[2]; // skizzenbuch, Palette „bunt“
    r.colors = { a1: '#112233' };
    switchLayout(r, 'stempel');
    expect(r.palette).toBe('bunt'); // noch keine eigene → aktuelle bleibt
    expect(r.colors).toEqual({ a1: '#112233' });
    r.palette = 'noir';
    r.colors = {};
    switchLayout(r, 'skizzenbuch');
    expect(r.palette).toBe('bunt');
    expect(r.colors).toEqual({ a1: '#112233' });
    switchLayout(r, 'stempel');
    expect(r.palette).toBe('noir');
    expect(r.colors).toEqual({});
    expect(r.layoutPalettes).toEqual({ skizzenbuch: { palette: 'bunt', colors: { a1: '#112233' } } });
  });

  it('gehört zum Design und wird normalisiert', () => {
    expect(DESIGN_KEYS).toContain('layoutPalettes');
    const d = normalizeDesignData({ layoutPalettes: { krimi: { palette: 'noir' }, quatsch: { palette: 'meer' }, stempel: { colors: {} } } });
    expect(d.layoutPalettes).toEqual({ krimi: { palette: 'noir', colors: {} } });
    expect(normalizeDesignData({ layoutPalettes: 'x' })).not.toHaveProperty('layoutPalettes');
  });
});

describe('Eigene Texte (texts)', () => {
  it('gehören zum Design und werden normalisiert', () => {
    expect(DESIGN_KEYS).toContain('texts');
    expect(normalizeLayoutTexts({ fahrkarte: { '€ 9,90#0': '€ 12', leer: '', zahl: 5 }, gibtsnicht: { a: 'b' }, krimi: {} }))
      .toEqual({ fahrkarte: { '€ 9,90#0': '€ 12' } });
    expect(normalizeLayoutTexts('x')).toBeUndefined();
    expect(normalizeDesignData({ texts: { wegweiser: { '9 km#0': '12 km' } } }).texts).toEqual({ wegweiser: { '9 km#0': '12 km' } });
    expect(normalizeDesignData({ texts: {} })).not.toHaveProperty('texts');
  });
  it('Übersicht: eigene Texte bleiben, leere entfallen', () => {
    const raw = leseJson('browserstand-v3.json');
    raw.overview.texts = { 'Ligurien#0': 'Riviera', x: '' };
    expect(normalizeProject(raw).overview.texts).toEqual({ 'Ligurien#0': 'Riviera' });
    raw.overview.texts = { x: '' };
    expect(normalizeProject(raw).overview).not.toHaveProperty('texts');
  });
});
