/**
 * Eigene Motive aus hochgeladenen Bildern (PNG/JPG).
 *
 * Sie werden zur Laufzeit in MOTIFS/MOTIF_MAP eingetragen (Kategorie „Eigene Motive“). Dadurch funktionieren
 * Auswahl, Namen, Vorschaubilder, alle Layouts, die Übersicht und das Motiv-Studio ohne Sonderfälle;
 * nur drawMotif zeichnet statt der Linien das Bild. Die Bilder selbst liegen wie Fotos in der
 * IndexedDB (gleiche id) und im Projektordner unter eigene-motive/.
 */
import type { CustomMotif } from '../model';
import { CUSTOM_CAT, MOTIFS, MOTIF_MAP, type Motif } from './library';

export const CUSTOM_PREFIX = 'eigen_';
export const isCustomMotifId = (id: string): boolean => id.startsWith(CUSTOM_PREFIX);

/** Bilder der eigenen Motive und Layouts (die Foto-Ablage der App; id → geladenes Bild) */
let images: ReadonlyMap<string, HTMLImageElement> | null = null;

/** Verbindet die Bildablage (App.photos) mit dem Zeichnen der eigenen Motive und Layouts. */
export function bindCustomMotifImages(map: ReadonlyMap<string, HTMLImageElement>): void {
  images = map;
}

/** Geladenes Bild eines eigenen Motivs oder Layouts (undefined, solange es noch lädt oder fehlt). */
export function customImage(id: string): HTMLImageElement | undefined {
  const img = images?.get(id);
  return img && img.naturalWidth > 0 ? img : undefined;
}
export const customMotifImage = customImage;

let lastKey = '[]';

/**
 * Trägt die eigenen Motive des Projekts in die Motiv-Bibliothek ein (vorherige eigene werden entfernt).
 * Liefert true, wenn sich etwas geändert hat. Billig, wenn alles gleich bleibt.
 */
export function syncCustomMotifs(list: CustomMotif[] | undefined): boolean {
  const key = JSON.stringify(list ?? []);
  if (key === lastKey) return false;
  lastKey = key;
  for (let i = MOTIFS.length - 1; i >= 0; i--) {
    if (!MOTIFS[i].image) continue;
    delete MOTIF_MAP[MOTIFS[i].id];
    MOTIFS.splice(i, 1);
  }
  for (const c of list ?? []) {
    if (!isCustomMotifId(c.id) || MOTIF_MAP[c.id]) continue;
    const m: Motif = { id: c.id, name: c.name, cat: CUSTOM_CAT, els: [], image: true };
    MOTIFS.push(m);
    MOTIF_MAP[c.id] = m;
  }
  return true;
}

/** Längste Kante eines eigenen Motivs beim Hochladen (reicht für ganzseitige Motive in 300 dpi) */
const MAX_EDGE = 2000;

/**
 * Hochgeladenes Bild vorbereiten: sehr große Bilder werden verkleinert. PNG bleibt PNG (Transparenz),
 * JPG bleibt JPG. Wirft bei Dateien, die kein lesbares PNG/JPG sind.
 */
export async function prepareMotifFile(file: File, maxEdge = MAX_EDGE): Promise<Blob> {
  const type = file.type === 'image/png' || /\.png$/i.test(file.name) ? 'image/png'
    : file.type === 'image/jpeg' || /\.jpe?g$/i.test(file.name) ? 'image/jpeg' : '';
  if (!type) throw new Error(`„${file.name}“ ist kein PNG- oder JPG-Bild.`);
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    await new Promise<void>((res, rej) => {
      img.onload = () => res();
      img.onerror = () => rej(new Error(`„${file.name}“ konnte nicht gelesen werden.`));
      img.src = url;
    });
    const long = Math.max(img.naturalWidth, img.naturalHeight);
    if (long <= maxEdge && file.type === type) return file;
    const k = Math.min(1, maxEdge / long);
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(img.naturalWidth * k));
    c.height = Math.max(1, Math.round(img.naturalHeight * k));
    const g = c.getContext('2d')!;
    g.imageSmoothingQuality = 'high';
    g.drawImage(img, 0, 0, c.width, c.height);
    return await new Promise<Blob>((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('Fehler beim Verkleinern'))), type, 0.92));
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Name eines eigenen Motivs aus dem Dateinamen („IMG_2041-Strand.jpg“ → „IMG 2041 Strand“). */
export function motifNameFromFile(fileName: string): string {
  const base = fileName.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim();
  return base.slice(0, 60) || 'Eigenes Motiv';
}
