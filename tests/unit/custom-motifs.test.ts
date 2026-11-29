import { afterEach, describe, expect, it } from 'vitest';
import { defaultProject, normalizeCustomMotifs, normalizeProject } from '../../src/model';
import { CUSTOM_CAT, MOTIFS, MOTIF_MAP, motifCategories } from '../../src/motifs/library';
import { isCustomMotifId, motifNameFromFile, syncCustomMotifs } from '../../src/motifs/custom';

describe('Eigene Motive', () => {
  const vorher = MOTIFS.length;
  afterEach(() => syncCustomMotifs(undefined));

  it('normalizeCustomMotifs übernimmt nur gültige, eindeutige Einträge', () => {
    expect(normalizeCustomMotifs(undefined)).toEqual([]);
    expect(normalizeCustomMotifs([
      { id: 'eigen_a', name: ' Strand ' },
      { id: 'eigen_a', name: 'doppelt' },
      { id: 'lanterna', name: 'kein eigenes' },
      { id: 'eigen_b' },
      null, 'Text',
    ])).toEqual([{ id: 'eigen_a', name: 'Strand' }, { id: 'eigen_b', name: 'Eigenes Motiv' }]);
  });

  it('normalizeProject: ohne eigene Motive kein neues Feld, mit bleiben sie erhalten', () => {
    const p = defaultProject();
    expect('customMotifs' in normalizeProject(JSON.parse(JSON.stringify(p)))).toBe(false);
    const q = normalizeProject({ ...JSON.parse(JSON.stringify(p)), customMotifs: [{ id: 'eigen_x', name: 'Villa' }] });
    expect(q.customMotifs).toEqual([{ id: 'eigen_x', name: 'Villa' }]);
  });

  it('syncCustomMotifs trägt eigene Motive in die Bibliothek ein und wieder aus', () => {
    expect(syncCustomMotifs([{ id: 'eigen_1', name: 'Strandkorb' }, { id: 'eigen_2', name: 'Eis' }])).toBe(true);
    expect(MOTIFS.length).toBe(vorher + 2);
    expect(MOTIF_MAP.eigen_1).toMatchObject({ name: 'Strandkorb', cat: CUSTOM_CAT, image: true });
    expect(motifCategories()[0]).toBe(CUSTOM_CAT);
    // gleiche Liste: nichts zu tun
    expect(syncCustomMotifs([{ id: 'eigen_1', name: 'Strandkorb' }, { id: 'eigen_2', name: 'Eis' }])).toBe(false);
    // umbenennen und eines entfernen
    syncCustomMotifs([{ id: 'eigen_2', name: 'Gelato' }]);
    expect(MOTIF_MAP.eigen_1).toBeUndefined();
    expect(MOTIF_MAP.eigen_2.name).toBe('Gelato');
    syncCustomMotifs(undefined);
    expect(MOTIFS.length).toBe(vorher);
    expect(motifCategories()).not.toContain(CUSTOM_CAT);
  });

  it('mitgelieferte Motive lassen sich nicht überschreiben', () => {
    const name = MOTIF_MAP.lanterna.name;
    syncCustomMotifs([{ id: 'lanterna', name: 'Falsch' }]);
    expect(MOTIF_MAP.lanterna.name).toBe(name);
    expect(MOTIFS.length).toBe(vorher);
  });

  it('Name aus dem Dateinamen', () => {
    expect(motifNameFromFile('IMG_2041-Strand.jpg')).toBe('IMG 2041 Strand');
    expect(motifNameFromFile('.png')).toBe('Eigenes Motiv');
    expect(isCustomMotifId('eigen_r1')).toBe(true);
    expect(isCustomMotifId('lanterna')).toBe(false);
  });
});
