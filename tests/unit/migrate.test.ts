import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fixiereZufallUndZeit, zeitZuruecksetzen } from '../helpers/determinismus';
import { leseJson } from '../helpers/fixtures';

// Die Migration v1 → v2 rendert jede Seite grob auf ein Canvas und fragt danach ab, welche Motive das
// Layout gezeigt hat. Node hat kein Canvas: renderPage und lastContentIds werden hier ersetzt.
// Der echte Ablauf mit Rendering wird zusätzlich im Browser geprüft (tests/e2e/migration.spec.ts).
const gezeigt: Set<string>[] = [];
vi.mock('../../src/render/page', () => ({ renderPage: vi.fn() }));
vi.mock('../../src/motifs/draw', () => ({ lastContentIds: vi.fn(() => gezeigt.shift() ?? new Set()) }));

const { migrateProject } = await import('../../src/migrate');
const { normalizeProject, defaultRows, PROJECT_VERSION } = await import('../../src/model');
const { renderPage } = await import('../../src/render/page');

beforeEach(() => {
  fixiereZufallUndZeit();
  gezeigt.length = 0;
  vi.mocked(renderPage).mockClear();
  vi.stubGlobal('document', { createElement: () => ({ width: 0, height: 0, getContext: () => ({}) }) });
});
afterEach(() => {
  zeitZuruecksetzen();
  vi.unstubAllGlobals();
});

describe('migrateProject', () => {
  it('ein aktuelles Projekt (v3) bleibt unverändert', () => {
    const raw = leseJson('browserstand-v3.json');
    const p = normalizeProject(JSON.parse(JSON.stringify(raw)));
    expect(migrateProject(p)).toBe(false);
    expect(JSON.parse(JSON.stringify(p))).toEqual(raw);
    expect(renderPage).not.toHaveBeenCalled();
  });

  it('v2 → v3: Version wird angehoben, jede Zeile hat ein Design „Standard“, Inhalte bleiben gleich', () => {
    const raw = leseJson('reiseplan-v2.json');
    const p = normalizeProject(raw);
    expect(p.version).toBe(2);
    expect(migrateProject(p)).toBe(true);
    expect(p.version).toBe(PROJECT_VERSION);
    expect(renderPage).not.toHaveBeenCalled();
    p.rows.forEach((r, i) => {
      expect(r.designs).toHaveLength(1);
      expect(r.designs![0].name).toBe('Standard');
      expect(r.activeDesignId).toBe(r.designs![0].id);
      expect(r.motifs).toEqual(raw.rows[i].motifs);
      expect(r.suggested).toEqual(raw.rows[i].suggested);
      expect(r.designs![0].data.layout).toBe(raw.rows[i].layout);
      expect(r.id).toBe(raw.rows[i].id);
    });
    expect(migrateProject(p)).toBe(false);
  });

  it('v1 → v3: nur bisher sichtbare Motive bleiben aktiv, die übrigen wandern in die Vorschläge', () => {
    const raw = leseJson('reiseplan-v1.json');
    const p = normalizeProject(raw);
    expect(p.version).toBe(1);
    // je Tagesseite: welche Motive hat das Layout gezeigt? (Seite 1: zweites Motiv sichtbar, sonst nur das erste)
    gezeigt.push(new Set([raw.rows[0].motifs[1]]));
    expect(migrateProject(p)).toBe(true);
    expect(p.version).toBe(3);
    expect(renderPage).toHaveBeenCalledTimes(p.rows.length);
    const opts = vi.mocked(renderPage).mock.calls[0][3];
    expect(opts).toMatchObject({ pxPerMm: 0.3, preview: true, noExtras: true });

    const defaults = defaultRows();
    p.rows.forEach((r, i) => {
      const alle: string[] = raw.rows[i].motifs;
      const keep = i === 0 ? alle.slice(0, 2) : alle.slice(0, 1);
      expect(r.motifs).toEqual(keep);
      // nichts geht verloren, keine Doppelten, aktive Motive nicht in den Vorschlägen
      for (const m of alle) expect([...r.motifs, ...r.suggested]).toContain(m);
      expect(new Set(r.suggested).size).toBe(r.suggested.length);
      for (const m of keep) expect(r.suggested).not.toContain(m);
      // Reihenfolge: bisherige Vorschläge (keine), dann ausgeblendete Motive, dann Vorschläge der Beispielreise
      const def = defaults.find((d) => d.place === r.place)!;
      const erwartet = Array.from(new Set([...alle.filter((m) => !keep.includes(m)), ...def.suggested])).filter((m) => !keep.includes(m));
      expect(r.suggested).toEqual(erwartet);
      expect(r.designs).toHaveLength(1);
    });
  });

  it('v1 mit zusammengefassten Seiten rendert einmal pro Seite', () => {
    const raw = leseJson('reiseplan-v1.json');
    raw.rows[5].mergeWithPrev = true;
    const p = normalizeProject(raw);
    migrateProject(p);
    expect(renderPage).toHaveBeenCalledTimes(p.rows.length - 1);
  });

  it('heutiges Verhalten: das Design „Standard“ entsteht vor der v1-Migration und enthält noch alle Motive', () => {
    // Dokumentiert den Ist-Zustand (siehe Bericht). Die Arbeitskopie ist korrekt migriert; beim nächsten
    // Speichern überträgt syncActiveDesign sie in das aktive Design.
    const raw = leseJson('reiseplan-v1.json');
    const p = normalizeProject(raw);
    migrateProject(p);
    expect(p.rows[0].designs![0].data.motifs).toEqual(raw.rows[0].motifs);
    expect(p.rows[0].motifs).toEqual(raw.rows[0].motifs.slice(0, 1));
  });
});
