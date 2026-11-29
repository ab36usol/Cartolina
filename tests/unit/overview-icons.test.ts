import { describe, expect, it } from 'vitest';
import { normalizeProject } from '../../src/model';
import { overviewIcon } from '../../src/render/layouts/overview';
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
