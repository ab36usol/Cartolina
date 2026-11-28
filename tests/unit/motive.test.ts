import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { MOTIFS, MOTIF_CATEGORIES, MOTIF_MAP } from '../../src/motifs/library';

/** Sicherheitsnetz für die Motiv-Bibliothek: Reihenfolge und Inhalt aller Motive bleiben gleich. */
describe('Motiv-Bibliothek', () => {
  it('Reihenfolge der Motive und Kategorien', () => {
    expect(MOTIFS.map((m) => `${m.cat}: ${m.id}`)).toMatchSnapshot();
    expect(MOTIF_CATEGORIES).toMatchSnapshot();
  });
  it('Inhalt aller Motive (Pfade, Farben, Texte) unverändert', () => {
    const hash = createHash('sha256').update(JSON.stringify(MOTIFS)).digest('hex');
    expect(hash).toMatchSnapshot();
  });
  it('IDs sind eindeutig und über MOTIF_MAP erreichbar', () => {
    expect(new Set(MOTIFS.map((m) => m.id)).size).toBe(MOTIFS.length);
    for (const m of MOTIFS) expect(MOTIF_MAP[m.id]).toBe(m);
  });
});
