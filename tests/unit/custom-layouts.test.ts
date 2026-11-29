import { afterEach, describe, expect, it } from 'vitest';
import { LAYOUTS, defaultProject, isLayoutId, normalizeCustomLayouts, normalizeProject, switchLayout } from '../../src/model';
import { layoutImageRect, slotNames, syncCustomLayouts } from '../../src/render/layouts/eigen';
import { placeholderOf } from '../../src/svg-layout';

describe('Eigene Layouts', () => {
  const vorher = LAYOUTS.length;
  afterEach(() => syncCustomLayouts(undefined));

  it('Platzhalter-Namen: deutsch, englisch, nummeriert, Illustrator- und Inkscape-Schreibweisen', () => {
    expect(placeholderOf('titel')).toEqual({ slot: 'titel', n: 1 });
    expect(placeholderOf('Title')).toEqual({ slot: 'titel', n: 1 });
    expect(placeholderOf('motiv-2')).toEqual({ slot: 'motiv', n: 2 });
    expect(placeholderOf('motif_3')).toEqual({ slot: 'motiv', n: 3 });
    expect(placeholderOf('motiv 4')).toEqual({ slot: 'motiv', n: 4 });
    expect(placeholderOf('foto_1_')).toEqual({ slot: 'foto', n: 1 });
    expect(placeholderOf('map')).toEqual({ slot: 'karte', n: 1 });
    expect(placeholderOf('rect842')).toBeNull();
    expect(placeholderOf('layer1')).toBeNull();
    expect(placeholderOf('')).toBeNull();
  });

  it('normalizeCustomLayouts prüft ids, Zahlen, Farben und Platzhalter', () => {
    expect(normalizeCustomLayouts(undefined)).toEqual([]);
    const out = normalizeCustomLayouts([
      { id: 'eigen_layout_a', name: ' Rahmen ', kind: 'svg', aspect: 1.5, fit: 'contain', photoUnder: true,
        slots: { titel: [{ x: 0.1, y: 0.2, w: 0.5, h: 0.1, color: '#7a3b2e', align: 'left' }], motiv: [{ x: 0, y: 0, w: 0, h: 0.2 }], quatsch: [{ x: 0, y: 0, w: 1, h: 1 }] } },
      { id: 'eigen_layout_a', name: 'doppelt' },
      { id: 'postkarte', name: 'kein eigenes' },
      { id: 'eigen_layout_b', aspect: 'breit', slots: { titel: [{ x: 0, y: 0, w: 1, h: 1, color: 'url(x)' }] } },
    ]);
    expect(out).toEqual([
      { id: 'eigen_layout_a', name: 'Rahmen', kind: 'svg', aspect: 1.5, fit: 'contain', photoUnder: true,
        slots: { titel: [{ x: 0.1, y: 0.2, w: 0.5, h: 0.1, color: '#7a3b2e', align: 'left' }] } },
      { id: 'eigen_layout_b', name: 'Eigenes Layout', kind: 'raster', aspect: 4 / 3, fit: 'cover', slots: { titel: [{ x: 0, y: 0, w: 1, h: 1 }] } },
    ]);
  });

  it('Projekt: ohne eigene Layouts kein neues Feld; Anpassungen eigener Layouts überstehen das Laden', () => {
    const p = defaultProject();
    expect('customLayouts' in normalizeProject(JSON.parse(JSON.stringify(p)))).toBe(false);
    const r = p.rows[2];
    r.motifEdits = { 'titel#0': { dx: 3, dy: 0, s: 1 } };
    switchLayout(r, 'eigen_layout_x');
    r.motifEdits = { 'titel#0': { dx: -5, dy: 2, s: 1.2 } };
    switchLayout(r, 'postkarte');
    const q = normalizeProject({ ...JSON.parse(JSON.stringify(p)), customLayouts: [{ id: 'eigen_layout_x', name: 'X', kind: 'raster', aspect: 1.4, fit: 'cover' }] });
    expect(q.rows[2].layoutEdits?.eigen_layout_x).toEqual({ 'titel#0': { dx: -5, dy: 2, s: 1.2 } });
    expect(isLayoutId('eigen_layout_x')).toBe(true);
    expect(isLayoutId('gibtsnicht')).toBe(false);
  });

  it('syncCustomLayouts trägt eigene Layouts in die Auswahl ein und wieder aus', () => {
    const l = { id: 'eigen_layout_1' as const, name: 'Rahmen', kind: 'svg' as const, aspect: 1.4, fit: 'cover' as const, slots: { titel: [{ x: 0, y: 0, w: 1, h: 0.2 }], motiv: [{ x: 0, y: 0.5, w: 0.2, h: 0.2 }, { x: 0.5, y: 0.5, w: 0.2, h: 0.2 }] } };
    expect(syncCustomLayouts([l])).toBe(true);
    expect(LAYOUTS.length).toBe(vorher + 1);
    expect(LAYOUTS.at(-1)).toMatchObject({ id: 'eigen_layout_1', name: 'Rahmen' });
    expect(LAYOUTS.at(-1)!.hint).toContain('3 Platzhalter');
    expect(slotNames(l)).toEqual(['titel', 'motiv-1', 'motiv-2']);
    expect(syncCustomLayouts([l])).toBe(false);
    syncCustomLayouts(undefined);
    expect(LAYOUTS.length).toBe(vorher);
  });

  it('layoutImageRect: füllen deckt den Beschnitt, einpassen bleibt im Endformat', () => {
    const full = { x: -3, y: -3, w: 286, h: 216 }, trim = { x: 0, y: 0, w: 280, h: 210 };
    // gleiches Seitenverhältnis wie das Endformat
    const cover = layoutImageRect({ aspect: 280 / 210, fit: 'cover' }, full, trim);
    expect(cover.w).toBeGreaterThanOrEqual(full.w - 1e-9);
    expect(cover.h).toBeGreaterThanOrEqual(full.h - 1e-9);
    // Hochformat-Bild auf Querformat-Seite eingepasst: volle Höhe, mittig
    const contain = layoutImageRect({ aspect: 0.75, fit: 'contain' }, full, trim);
    expect(contain).toEqual({ x: (280 - 157.5) / 2, y: 0, w: 157.5, h: 210 });
  });
});
