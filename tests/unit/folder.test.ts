import { deflateRawSync } from 'node:zlib';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FESTE_ZEIT, fixiereZufallUndZeit, zeitZuruecksetzen } from '../helpers/determinismus';
import { leseOrdner, MINI_JPEG } from '../helpers/fixtures';
import { MockDir } from '../helpers/mock-fs';

// Fotos liegen in der App in IndexedDB – hier in einer Map.
const fotoDb = new Map<string, Blob>();
vi.mock('../../src/photos', () => ({ loadPhotoBlob: async (id: string) => fotoDb.get(id) ?? null }));

const {
  MANIFEST, filesToZip, pickProjectFolder, pickSaveFolder, projectFromFiles, projectToFiles, readDirectory, rebaseFiles, writeDirectory, zipToFiles,
} = await import('../../src/storage/folder');
type FileMap = Map<string, Blob>;
const { defaultProject, designDataOf, designsOf, PROJECT_VERSION } = await import('../../src/model');

beforeEach(() => {
  fixiereZufallUndZeit();
  fotoDb.clear();
});
afterEach(() => {
  zeitZuruecksetzen();
  vi.unstubAllGlobals();
});

const text = (b: Blob | undefined) => b!.text();
const bytes = async (b: Blob) => new Uint8Array(await b.arrayBuffer());
const plain = <T>(v: T): T => JSON.parse(JSON.stringify(v));

/** Projekt mit Foto, eigenem Format und mehreren Designs pro Tag. */
function beispielProjekt() {
  const p = defaultProject();
  p.name = 'Meine Reise';
  p.rows[6].photoId = 'foto1';
  fotoDb.set('foto1', new Blob([MINI_JPEG], { type: 'image/jpeg' }));
  p.rows[1].format = { presetId: 'gross-hoch', widthCm: 21, heightCm: 28, spread: false, bleedMm: 3, safeMm: 10, spreadTextSide: 'right' };
  const r = p.rows[2];
  designsOf(r);
  r.designs!.push({ id: 'd2', name: 'Zweites Design', updated: '2026-01-01T00:00:00.000Z', data: { ...designDataOf(r), layout: 'stempel', photoId: 'foto2' } });
  fotoDb.set('foto2', new Blob([MINI_JPEG], { type: 'image/png' }));
  return p;
}

describe('gespeicherter Projektordner (heutiges Format)', () => {
  it('lädt ohne Warnungen und genau wie gespeichert', async () => {
    const { project, photos, warnings } = await projectFromFiles(leseOrdner('ordner-v1'));
    expect(warnings).toEqual([]);
    expect(project.name).toBe('Testreise');
    expect(project.version).toBe(PROJECT_VERSION);
    expect(project.rows).toHaveLength(12);
    const tag3 = project.rows[2];
    expect(tag3.designs!.map((d) => d.name)).toEqual(['Skizze', 'Stempel breit']);
    expect(tag3.activeDesignId).toBe(tag3.designs![0].id);
    expect(tag3.layout).toBe('skizzenbuch'); // Arbeitskopie = aktives Design
    expect(tag3.designs![1].data.format).toMatchObject({ spread: true, spreadTextSide: 'left' });
    expect(project.rows[1].format).toMatchObject({ widthCm: 21, heightCm: 28 });
    expect(project.rows[1].motifEdits.hafen).toEqual({ dx: 4, dy: -2.5, s: 1.2, r: 15 });
    expect(project.rows[8].designs![1].data.cityMap!.route).toHaveLength(3);
    expect(project.rows[7].designs![1].data.pinboard!.threads[0].points[0]).toEqual({ anchor: 'fallkarte', u: 0.5, v: 0.4 });
    expect(photos.get('foto1')!.type).toBe('image/jpeg');
    expect(await bytes(photos.get('foto1')!)).toEqual(MINI_JPEG);
  });

  it('erneutes Speichern ergibt Byte für Byte dieselben Dateien', async () => {
    const original = leseOrdner('ordner-v1');
    const { project, photos } = await projectFromFiles(original);
    for (const [id, b] of photos) fotoDb.set(id, b);
    const neu = await projectToFiles(project);
    expect(Array.from(neu.keys()).sort()).toEqual(Array.from(original.keys()).sort());
    for (const [path, blob] of original) expect(await bytes(neu.get(path)!), path).toEqual(await bytes(blob));
  });

  it('Fotos ohne Dateityp bekommen ihn über die Endung', async () => {
    const { photos } = await projectFromFiles(leseOrdner('ordner-v1', false));
    expect(photos.get('foto1')!.type).toBe('image/jpeg');
  });
});

describe('projectToFiles: Dateinamen und Struktur', () => {
  it('eine Datei pro Tag und Design, Fotos mit passender Endung, Projektdatei', async () => {
    const files = await projectToFiles(beispielProjekt());
    const paths = Array.from(files.keys());
    expect(paths).toContain(MANIFEST);
    expect(paths).toContain('tage/Tag01_Anreise/Standard.json');
    expect(paths).toContain('tage/Tag06_Fluss-Joggen/Standard.json');
    expect(paths).toContain('tage/Tag03_Cinque-Terre/Zweites-Design.json');
    expect(paths).toContain('tage/Tag07_Krimidinner/Noir-Akte.json');
    expect(paths).toContain('tage/Tag07_Krimidinner/Pinnwand.json');
    expect(paths).toContain('fotos/foto1.jpg');
    expect(paths).toContain('fotos/foto2.png');
    expect(paths.filter((p) => p.endsWith('.json'))).toHaveLength(1 + 12 + 2);
    const m = JSON.parse(await text(files.get(MANIFEST)));
    expect(m).toMatchObject({ format: 'cartolina-projekt', version: 1, app: 'Cartolina', saved: FESTE_ZEIT.toISOString(), name: 'Meine Reise' });
    expect(Object.keys(m)).toEqual(['format', 'version', 'app', 'saved', 'name', 'project', 'rows', 'photos']);
    expect(Object.keys(m.project)).toEqual(['version', 'format', 'paperTexture', 'overview', 'achievements']);
    expect(m.photos).toEqual({ foto1: 'fotos/foto1.jpg', foto2: 'fotos/foto2.png' });
    // Inhalte des Tages stehen im Manifest, Designfelder nur in den Design-Dateien
    expect(m.rows[0]).toHaveProperty('place', 'Anreise');
    expect(m.rows[0]).not.toHaveProperty('layout');
    expect(m.rows[0].designs[0]).toEqual({ id: expect.any(String), name: 'Standard', file: 'tage/Tag01_Anreise/Standard.json' });
    const d = JSON.parse(await text(files.get('tage/Tag03_Cinque-Terre/Zweites-Design.json')));
    expect(Object.keys(d)).toEqual(['format', 'version', 'rowId', 'day', 'place', 'id', 'name', 'updated', 'design']);
    expect(d.design.layout).toBe('stempel');
    // lesbares JSON mit Zeilenumbruch am Ende
    expect(await text(files.get(MANIFEST))).toMatch(/^\{\n {2}"format"[\s\S]*\}\n$/);
  });

  it('gleiche Namen werden eindeutig (Ordner und Designs, ohne Groß-/Kleinschreibung)', async () => {
    const p = defaultProject();
    p.rows[1].day = 1;
    p.rows[1].place = 'anreise';
    const r = p.rows[0];
    designsOf(r).push({ ...r.designs![0], id: 'x2', name: 'standard' });
    const paths = Array.from((await projectToFiles(p)).keys());
    expect(paths).toContain('tage/Tag01_Anreise/Standard.json');
    expect(paths).toContain('tage/Tag01_Anreise/standard_2.json');
    expect(paths).toContain('tage/Tag01_anreise_2/Standard.json');
  });

  it('fehlende Fotos werden übersprungen', async () => {
    const p = defaultProject();
    p.rows[0].photoId = 'weg';
    const files = await projectToFiles(p);
    expect(Array.from(files.keys()).some((k) => k.startsWith('fotos/'))).toBe(false);
    expect(JSON.parse(await text(files.get(MANIFEST))).photos).toEqual({});
  });
});

describe('Round-Trip', () => {
  it('Projekt → Dateien → Projekt ist identisch (inkl. Fotos und mehrerer Designs)', async () => {
    const p = beispielProjekt();
    const files = await projectToFiles(p);
    const { project, photos, warnings } = await projectFromFiles(files);
    expect(warnings).toEqual([]);
    expect(plain(project)).toEqual(plain(p));
    expect(Array.from(photos.keys()).sort()).toEqual(['foto1', 'foto2']);
    expect(photos.get('foto2')!.type).toBe('image/png');
  });

  it('auch mit anderem aktivem Design', async () => {
    const p = beispielProjekt();
    const krimi = p.rows[7];
    const { applyDesign } = await import('../../src/model');
    applyDesign(krimi, krimi.designs![1]);
    const { project } = await projectFromFiles(await projectToFiles(p));
    expect(project.rows[7].activeDesignId).toBe(krimi.designs![1].id);
    expect(project.rows[7].layout).toBe('pinnwand');
    expect(plain(project)).toEqual(plain(p));
  });

  it('aufgehobene Anpassungen anderer Layouts werden mitgespeichert', async () => {
    const p = beispielProjekt();
    const { switchLayout } = await import('../../src/model');
    const r = p.rows[3];
    r.motifEdits = { pool: { dx: 3, dy: 1, s: 1.1 } };
    switchLayout(r, 'speisekarte');
    r.motifEdits = { liegestuhl: { dx: -2, dy: 0, s: 1, r: 10 } };
    const files = await projectToFiles(p);
    const datei = JSON.parse(await text(files.get('tage/Tag04_Pool-Tag/Standard.json')));
    expect(datei.design.layoutEdits).toEqual({ grosseZahl: { pool: { dx: 3, dy: 1, s: 1.1 } } });
    const { project } = await projectFromFiles(files);
    expect(plain(project)).toEqual(plain(p));
    switchLayout(project.rows[3], 'grosseZahl');
    expect(project.rows[3].motifEdits).toEqual({ pool: { dx: 3, dy: 1, s: 1.1 } });
  });

  it('eigene Texte und Paletten pro Layout werden mitgespeichert', async () => {
    const p = beispielProjekt();
    p.rows[2].texts = { fahrkarte: { '€ 9,90#0': '€ 12,50' } };
    p.rows[2].layoutPalettes = { stempel: { palette: 'noir', colors: { a1: '#123456' } } };
    p.overview.texts = { 'Unsere Reise#0': 'Bella Italia' };
    const files = await projectToFiles(p);
    const datei = JSON.parse(await text(files.get('tage/Tag03_Cinque-Terre/Skizzenbuch.json') ?? files.get([...files.keys()].find((k) => k.startsWith('tage/Tag03_Cinque-Terre/Standard'))!)));
    expect(datei.design.texts).toEqual({ fahrkarte: { '€ 9,90#0': '€ 12,50' } });
    expect(datei.design.layoutPalettes).toEqual({ stempel: { palette: 'noir', colors: { a1: '#123456' } } });
    const { project } = await projectFromFiles(files);
    expect(plain(project)).toEqual(plain(p));
  });

  it('über ZIP (Speichern ohne Ordnerzugriff)', async () => {
    const p = beispielProjekt();
    const zip = await filesToZip(await projectToFiles(p), 'Meine-Reise');
    const files = await zipToFiles(zip);
    expect(Array.from(files.keys()).every((k) => k.startsWith('Meine-Reise/'))).toBe(true);
    const { project } = await projectFromFiles(files);
    // inhaltlich gleich; nur designs/activeDesignId stehen nach dem Laden in anderer Reihenfolge
    expect(plain(project)).toEqual(plain(p));
  });

  it('über einen Ordner (File System Access API nachgebaut)', async () => {
    const p = beispielProjekt();
    const dir = new MockDir('Meine-Reise');
    const files = await projectToFiles(p);
    await writeDirectory(dir, files);
    expect(dir.paths()).toEqual(Array.from(files.keys()).sort());
    const { project } = await projectFromFiles(await readDirectory(dir));
    expect(plain(project)).toEqual(plain(p));
  });
});

describe('projectFromFiles: Fehler und Sonderfälle', () => {
  it('ohne Projektdatei oder mit ungültiger Projektdatei', async () => {
    await expect(projectFromFiles(new Map())).rejects.toThrow('keine „cartolina-projekt.json“ gefunden');
    await expect(projectFromFiles(new Map([[MANIFEST, new Blob(['{kaputt'])]]))).rejects.toThrow('keine gültige Cartolina-Projektdatei');
    await expect(projectFromFiles(new Map([[MANIFEST, new Blob(['{"format":"cartolina-projekt","version":2,"rows":[]}'])]]))).rejects.toThrow('neueren Cartolina-Version');
  });

  it('Projektdatei in einem Unterordner (z. B. entpacktes ZIP)', async () => {
    const files: FileMap = new Map();
    for (const [k, v] of leseOrdner('ordner-v1')) files.set('Download/Testreise/' + k, v);
    files.set('Download/fremd.txt', new Blob(['x']));
    const rebased = rebaseFiles(files)!;
    expect(rebased.has(MANIFEST)).toBe(true);
    expect(rebased.has('fremd.txt')).toBe(false);
    const { project, warnings } = await projectFromFiles(files);
    expect(warnings).toEqual([]);
    expect(project.name).toBe('Testreise');
  });

  it('fehlende Design-Datei, kaputte Datei, fehlendes Foto → Hinweise statt Abbruch', async () => {
    const files = leseOrdner('ordner-v1');
    files.delete('tage/Tag03_Cinque-Terre/Stempel-breit.json');
    files.set('tage/Tag04_Pool-Tag/Standard.json', new Blob(['nicht json']));
    files.delete('fotos/foto1.jpg');
    const { project, warnings } = await projectFromFiles(files);
    expect(warnings).toEqual([
      'tage/Tag04_Pool-Tag/Standard.json: keine gültige Design-Datei',
      'Tag 3 (Cinque Terre): Design-Datei „tage/Tag03_Cinque-Terre/Stempel-breit.json“ fehlt',
      'Tag 4 (Pool-Tag): Design-Datei „tage/Tag04_Pool-Tag/Standard.json“ fehlt',
      'Tag 4 (Pool-Tag): kein Design gefunden – Standardwerte',
      'Foto „fotos/foto1.jpg“ fehlt',
    ]);
    expect(project.rows[2].designs).toHaveLength(1);
    expect(project.rows[3].designs).toHaveLength(1);
    expect(project.rows[3].designs![0].name).toBe('Standard');
  });

  it('von Hand in den Ordner kopierte Design-Datei wird dem Tag zugeordnet', async () => {
    const files = leseOrdner('ordner-v1');
    const vorlage = JSON.parse(await text(files.get('tage/Tag01_Anreise/Standard.json')));
    files.set('tage/Tag01_Anreise/Kopie.json', new Blob([JSON.stringify({ ...vorlage, name: '', id: vorlage.id })]));
    const { project, warnings } = await projectFromFiles(files);
    expect(warnings).toEqual([]);
    const ds = project.rows[0].designs!;
    expect(ds.map((d) => d.name)).toEqual(['Standard', 'Kopie']);
    expect(ds[1].id).toBe(`${vorlage.id}_2`);
  });
});

describe('ZIP lesen', () => {
  /** ZIP mit Deflate-Kompression, wie es z. B. der Windows-Explorer erzeugt. */
  function deflateZip(entries: [string, string][]): Blob {
    const enc = new TextEncoder();
    const parts: Uint8Array[] = [], central: Uint8Array[] = [];
    let off = 0;
    for (const [name, content] of entries) {
      const n = enc.encode(name), raw = enc.encode(content), comp = new Uint8Array(deflateRawSync(raw));
      const lh = new Uint8Array(30 + n.length), lv = new DataView(lh.buffer);
      lv.setUint32(0, 0x04034b50, true); lv.setUint16(8, 8, true); lv.setUint32(18, comp.length, true); lv.setUint32(22, raw.length, true); lv.setUint16(26, n.length, true);
      lh.set(n, 30);
      const ch = new Uint8Array(46 + n.length), cv = new DataView(ch.buffer);
      cv.setUint32(0, 0x02014b50, true); cv.setUint16(10, 8, true); cv.setUint32(20, comp.length, true); cv.setUint32(24, raw.length, true); cv.setUint16(28, n.length, true); cv.setUint32(42, off, true);
      ch.set(n, 46);
      parts.push(lh, comp); central.push(ch);
      off += lh.length + comp.length;
    }
    const size = central.reduce((s, c) => s + c.length, 0);
    const end = new Uint8Array(22), ev = new DataView(end.buffer);
    ev.setUint32(0, 0x06054b50, true); ev.setUint16(8, entries.length, true); ev.setUint16(10, entries.length, true); ev.setUint32(12, size, true); ev.setUint32(16, off, true);
    return new Blob([...parts, ...central, end]);
  }

  it('liest auch komprimierte ZIPs und ignoriert Ordner-Einträge', async () => {
    const files = await zipToFiles(deflateZip([['Reise/', ''], ['Reise\\a.json', '{"x":1}'], ['Reise/b.txt', 'hallo hallo hallo']]));
    expect(Array.from(files.keys())).toEqual(['Reise/a.json', 'Reise/b.txt']);
    expect(await text(files.get('Reise/b.txt'))).toBe('hallo hallo hallo');
  });

  it('lehnt Nicht-ZIP-Dateien ab', async () => {
    await expect(zipToFiles(new Blob(['kein zip']))).rejects.toThrow('Keine gültige ZIP-Datei.');
  });
});

describe('writeDirectory / readDirectory', () => {
  it('räumt beim erneuten Speichern veraltete Design-Dateien, Fotos und leere Tagesordner auf', async () => {
    const p = beispielProjekt();
    const dir = new MockDir('Reise');
    dir.put('notizen.txt', new Blob(['von Hand']));
    await writeDirectory(dir, await projectToFiles(p));
    expect(dir.file('tage/Tag03_Cinque-Terre/Zweites-Design.json')).toBeDefined();

    // zweites Design löschen, Foto entfernen, Tag umbenennen
    p.rows[2].designs!.pop();
    p.rows[6].photoId = null;
    p.rows[10].place = 'Strand';
    await writeDirectory(dir, await projectToFiles(p));
    expect(dir.file('tage/Tag03_Cinque-Terre/Zweites-Design.json')).toBeUndefined();
    expect(dir.file('fotos/foto2.png')).toBeUndefined();
    expect(dir.file('fotos/foto1.jpg')).toBeUndefined();
    expect(dir.paths().some((x) => x.startsWith('tage/Tag10_Kiesstrand/'))).toBe(false);
    expect((dir.entries.get('tage') as MockDir).entries.has('Tag10_Kiesstrand')).toBe(false);
    expect(dir.file('tage/Tag10_Strand/Standard.json')).toBeDefined();
    expect(dir.file('notizen.txt')).toBeDefined(); // fremde Dateien bleiben
  });

  it('schreibt vorhandene Fotos gleicher Größe nicht neu', async () => {
    const p = beispielProjekt();
    const dir = new MockDir('Reise');
    await writeDirectory(dir, await projectToFiles(p));
    const foto = dir.file('fotos/foto1.jpg')!;
    const manifest = dir.file(MANIFEST)!;
    await writeDirectory(dir, await projectToFiles(p));
    expect(foto.writes).toBe(1);
    expect(manifest.writes).toBe(2);
  });

  it('liest nur Projektdatei, tage/ und fotos/', async () => {
    const dir = new MockDir('Reise');
    for (const [k, v] of leseOrdner('ordner-v1')) dir.put(k, v);
    dir.put('anderes/x.json', new Blob(['{}']));
    dir.put('notiz.txt', new Blob(['x']));
    const files = await readDirectory(dir);
    expect(Array.from(files.keys()).sort()).toEqual(Array.from(leseOrdner('ordner-v1').keys()).sort());
  });
});

describe('Ordner wählen', () => {
  const picker = (dir: MockDir | Error) => vi.stubGlobal('window', { showDirectoryPicker: async () => { if (dir instanceof Error) throw dir; return dir; } });

  it('Speichern: leerer Ordner → direkt hinein, sonst Unterordner mit Projektnamen', async () => {
    const leer = new MockDir('Leer');
    picker(leer);
    expect(await pickSaveFolder('Meine Reise')).toEqual({ dir: leer, existing: false });

    const voll = new MockDir('Dokumente');
    voll.put('brief.txt', new Blob(['x']));
    picker(voll);
    const r = await pickSaveFolder('Meine Reise');
    expect(r!.existing).toBe(false);
    expect((r!.dir as MockDir).name).toBe('Meine-Reise');
    expect(voll.entries.get('Meine-Reise')).toBe(r!.dir);

    const projekt = new MockDir('Reise');
    projekt.put(MANIFEST, new Blob(['{}']));
    picker(projekt);
    expect(await pickSaveFolder('egal')).toEqual({ dir: projekt, existing: true });

    picker(new Error('abgebrochen'));
    expect(await pickSaveFolder('x')).toBeNull();
  });

  it('Öffnen: Projektdatei direkt oder in einem Unterordner', async () => {
    const root = new MockDir('Fotobuch');
    const sub = await root.getDirectoryHandle('Reise', { create: true });
    sub.put(MANIFEST, new Blob(['{}']));
    picker(root);
    expect(await pickProjectFolder()).toBe(sub);
    picker(new MockDir('Leer'));
    await expect(pickProjectFolder()).rejects.toThrow('Im Ordner „Leer“ wurde keine „cartolina-projekt.json“ gefunden.');
    picker(new Error('abgebrochen'));
    expect(await pickProjectFolder()).toBeNull();
  });
});
