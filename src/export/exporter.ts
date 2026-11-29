/** Export der Seiten in voller Auflösung (300 dpi) als PNG/JPG oder alle Seiten als ZIP. */
import { pixelSize, DPI } from '../formats';
import { buildPages, cityMapOf, pageFileName, pageFormat, type Page, type Project } from '../model';
import { loadMap } from '../citymaps/catalog';
import { renderPage } from '../render/page';
import { jpegWithDpi, makeZip, pngWithDpi, type ZipEntry, type Bytes } from './binary';

export type FileType = 'png' | 'jpg';

function canvasToBlob(c: HTMLCanvasElement, type: string, q?: number): Promise<Blob> {
  return new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('Bild konnte nicht erzeugt werden'))), type, q));
}

/** Rendert eine Seite in voller Auflösung (300 dpi) – mit derselben Funktion wie die Vorschau. */
export async function renderPageFile(page: Page, project: Project, photos: Map<string, HTMLImageElement>, type: FileType = 'png', dpi = DPI): Promise<{ name: string; data: Bytes; w: number; h: number }> {
  // Historische Karte muss vor dem Zeichnen geladen sein
  if (page.kind === 'day' && page.rows[0].layout === 'stadtplan') await loadMap(cityMapOf(page.rows[0]).mapId);
  if (page.kind === 'overview' && project.overview.mapType) await loadMap(project.overview.mapType).catch((e) => console.warn(e));
  const { w, h } = pixelSize(pageFormat(page, project), dpi);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Zeichenfläche zu groß für diesen Browser.');
  renderPage(ctx, page, project, { pxPerMm: dpi / 25.4, preview: false, photos });
  const blob = await canvasToBlob(canvas, type === 'png' ? 'image/png' : 'image/jpeg', 0.95);
  const raw = new Uint8Array(await blob.arrayBuffer());
  const data = type === 'png' ? pngWithDpi(raw, dpi) : jpegWithDpi(raw, dpi);
  // Speicher freigeben
  canvas.width = canvas.height = 0;
  let name = pageFileName(page, project);
  if (type === 'jpg') name = name.replace(/\.png$/, '.jpg');
  return { name, data, w, h };
}

/** Alle Seiten nacheinander rendern und als ZIP packen; onProgress meldet den Fortschritt. */
export async function renderAllZip(
  project: Project,
  photos: Map<string, HTMLImageElement>,
  type: FileType,
  onProgress: (done: number, total: number, name: string) => void,
  includeMotifSheet = false,
): Promise<Blob> {
  const pages: Page[] = buildPages(project);
  if (includeMotifSheet) pages.push({ kind: 'motifs' });
  const entries: ZipEntry[] = [];
  const used = new Set<string>();
  for (let i = 0; i < pages.length; i++) {
    onProgress(i, pages.length, pageFileName(pages[i], project));
    await new Promise((r) => setTimeout(r, 30)); // Oberfläche aktualisieren lassen
    const f = await renderPageFile(pages[i], project, photos, type);
    let name = f.name;
    let k = 2;
    while (used.has(name)) name = f.name.replace(/(\.\w+)$/, `_${k++}$1`);
    used.add(name);
    entries.push({ name, data: f.data });
  }
  onProgress(pages.length, pages.length, '');
  return makeZip(entries);
}
