/** Download aus dem Motiv-Studio: das Studio-Bild in wählbarer Auflösung als PNG (auch transparent) oder JPG. */
import { pageFormat, slug, studioOf, type Project } from '../model';
import { geometry } from '../formats';
import { MOTIF_MAP } from '../motifs/library';
import { renderPage } from '../render/page';
import { jpegWithDpi, pngWithDpi, type Bytes } from './binary';

function canvasToBlob(c: HTMLCanvasElement, type: string, q?: number): Promise<Blob> {
  return new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('Bild konnte nicht erzeugt werden'))), type, q));
}

/** Pixelmaße des Studio-Bilds (längere Kante = gewählte Auflösung). */
export function studioPixelSize(project: Project): { w: number; h: number } {
  const st = studioOf(project);
  const g = geometry(pageFormat({ kind: 'studio' }, project));
  const k = st.sizePx / Math.max(g.trimW, g.trimH);
  return { w: Math.round(g.trimW * k), h: Math.round(g.trimH * k) };
}

/** Dateiname, z. B. „Motiv_Lanterna-Genua.png“ oder „Erfolg_Klammsprung.jpg“. */
export function studioFileName(project: Project): string {
  const st = studioOf(project);
  const ext = st.fileType === 'jpg' ? 'jpg' : 'png';
  if (st.item.kind === 'badge') {
    const a = project.achievements.items.find((x) => x.id === st.item.id);
    return `Erfolg_${slug(a?.title || 'Abzeichen')}.${ext}`;
  }
  return `Motiv_${slug(MOTIF_MAP[st.item.id]?.name ?? st.item.id)}.${ext}`;
}

/** Rendert das Studio-Bild mit derselben Funktion wie die Vorschau, nur ohne Vorschau-Hilfen. */
export async function renderStudioFile(project: Project, photos: Map<string, HTMLImageElement>): Promise<{ name: string; data: Bytes; w: number; h: number }> {
  const st = studioOf(project);
  const { w, h } = studioPixelSize(project);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Zeichenfläche zu groß für diesen Browser.');
  // JPG kennt keine Transparenz: durchsichtiger Hintergrund wird dort weiß
  if (st.fileType === 'jpg' && st.background === 'transparent') {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, w, h);
  }
  const g = geometry(pageFormat({ kind: 'studio' }, project));
  renderPage(ctx, { kind: 'studio' }, project, { pxPerMm: w / g.trimW, preview: false, photos });
  const type = st.fileType === 'jpg' ? 'image/jpeg' : 'image/png';
  const raw = new Uint8Array(await (await canvasToBlob(canvas, type, 0.95)).arrayBuffer());
  canvas.width = canvas.height = 0;
  const data = st.fileType === 'jpg' ? jpegWithDpi(raw, 300) : pngWithDpi(raw, 300);
  return { name: studioFileName(project), data, w, h };
}
