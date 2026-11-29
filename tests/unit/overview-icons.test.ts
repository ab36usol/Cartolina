import { describe, expect, it } from 'vitest';
import { defaultProject, emptyProject, normalizeProject } from '../../src/model';
import { DEFAULT_HOME_ICON, groupByPlace, homeGroup, homeIcon, overviewIcon, spreadBadges } from '../../src/render/layouts/overview';
import { leseJson } from '../helpers/fixtures';

describe('Übersicht: eigenes Motiv je Station', () => {
  const projekt = () => normalizeProject(leseJson('reiseplan-v3.json'));

  it('ohne eigene Wahl erscheint das Hauptmotiv der Zeile', () => {
    const p = projekt();
    const r = p.rows.find((x) => x.motifs.length)!;
    expect(overviewIcon(p.overview, r)).toBe(r.motifs[0]);
  });

  it('eigene Wahl ersetzt das Hauptmotiv, die Zeile bleibt unverändert', () => {
    const p = projekt();
    const r = p.rows.find((x) => x.motifs.length)!;
    const vorher = [...r.motifs];
    const anderes = p.rows.flatMap((x) => x.motifs).find((m) => m !== r.motifs[0])!;
    p.overview.icons = { [r.id]: anderes };
    expect(overviewIcon(p.overview, r)).toBe(anderes);
    expect(r.motifs).toEqual(vorher);
  });

  it('unbekannte Motive fallen auf das Hauptmotiv zurück', () => {
    const p = projekt();
    const r = p.rows.find((x) => x.motifs.length)!;
    p.overview.icons = { [r.id]: 'gibt_es_nicht' };
    expect(overviewIcon(p.overview, r)).toBe(r.motifs[0]);
  });

  it('Normalisierung behält gültige Einträge und verwirft kaputte', () => {
    const raw = leseJson('reiseplan-v3.json');
    raw.overview = { ...(raw.overview ?? {}), icons: { a: 'lanterna', b: 42, c: '' } };
    expect(normalizeProject(raw).overview.icons).toEqual({ a: 'lanterna' });
    raw.overview.icons = 'kaputt';
    expect('icons' in normalizeProject(raw).overview).toBe(false);
  });
});

describe('Übersicht: Stationen zusammenfassen', () => {
  const R = 10;
  it('mindestens drei Tage am selben Ort gelten als Unterkunft', () => {
    expect(homeGroup([[0, 0], [100, 0], [0, 1], [1, 0]], R)).toEqual([0, 2, 3]);
    expect(homeGroup([[0, 0], [0, 1], [100, 0]], R)).toBeNull();
  });
  it('nahe Stationen teilen sich ein Etikett', () => {
    expect(groupByPlace([[0, 0], [20, 0], [100, 0]], R, 2.6)).toEqual([[0, 1], [2]]);
    expect(groupByPlace([[0, 0], [20, 0], [100, 0]], R)).toEqual([[0], [1], [2]]);
  });
  it('Nummern verdecken sich nicht, feste Punkte bleiben stehen', () => {
    const out = spreadBadges([[50, 50], [50, 50], [52, 50], [200, 200]], R, 1);
    expect(out[0]).toEqual([50, 50]);
    expect(out[3]).toEqual([200, 200]);
    for (let i = 0; i < 3; i++) for (let j = i + 1; j < 3; j++) {
      expect(Math.hypot(out[i][0] - out[j][0], out[i][1] - out[j][1])).toBeGreaterThan(R * 2);
    }
  });
});

describe('Übersicht: Unterkunft, ausgeblendete Stationen, Anreiseweg', () => {
  it('Beispielreise: Kiesstrand ausgeblendet, Anreise über den Brenner, Villa als Unterkunft', () => {
    const p = defaultProject();
    expect(p.overview.hidden).toEqual([p.rows.find((r) => r.place === 'Kiesstrand')!.id]);
    expect(p.overview.approach).toBe('brenner');
    expect(homeIcon(p.overview)).toBe(DEFAULT_HOME_ICON);
  });
  it('leeres Projekt und geladene Projekte bekommen nichts davon untergeschoben', () => {
    const e = emptyProject();
    expect('hidden' in e.overview || 'approach' in e.overview).toBe(false);
    const geladen = normalizeProject(leseJson('reiseplan-v3.json'));
    expect('hidden' in geladen.overview || 'approach' in geladen.overview).toBe(false);
  });
  it('Normalisierung: gültige Werte bleiben, kaputte fallen weg', () => {
    const raw = leseJson('reiseplan-v3.json');
    raw.overview = { ...(raw.overview ?? {}), hidden: ['a', 3, ''], homeIcon: 'villa_pool', approach: 'brenner' };
    const o = normalizeProject(raw).overview;
    expect(o.hidden).toEqual(['a']);
    expect(o.homeIcon).toBe('villa_pool');
    expect(o.approach).toBe('brenner');
    expect(homeIcon({ ...o, homeIcon: 'gibt_es_nicht' })).toBe(DEFAULT_HOME_ICON);
  });
});
