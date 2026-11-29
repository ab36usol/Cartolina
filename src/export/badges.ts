/** Export der Erfolge-Abzeichen: einzeln als transparentes PNG oder alle als ZIP. */
import { drawBadge, type Achievement, type BadgeStyle } from '../achievements/badge';
import { slug } from '../model';
import { makeZip, pngWithDpi, type ZipEntry, type Bytes } from './binary';

/** Kantenlänge der exportierten Abzeichen in Pixeln (bei 300 dpi gut 10 cm). */
export const BADGE_PX = 1200;

function canvasToBlob(c: HTMLCanvasElement): Promise<Blob> {
  return new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('Bild konnte nicht erzeugt werden'))), 'image/png'));
}

/** Ein Abzeichen als PNG mit transparentem Hintergrund (inkl. Platz für den Schein). */
export async function renderBadgeFile(a: Achievement, style: BadgeStyle, glow: boolean, px = BADGE_PX): Promise<{ name: string; data: Bytes }> {
  const c = document.createElement('canvas');
  c.width = c.height = px;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingQuality = 'high';
  drawBadge(ctx, a, px / 2, px / 2, px * 0.74, style, { glow });
  const raw = new Uint8Array(await (await canvasToBlob(c)).arrayBuffer());
  c.width = c.height = 0;
  return { name: `Erfolg_${slug(a.title || a.id)}.png`, data: pngWithDpi(raw, 300) };
}

export async function renderBadgesZip(items: Achievement[], style: BadgeStyle, glow: boolean, onProgress: (done: number, total: number) => void): Promise<Blob> {
  const entries: ZipEntry[] = [];
  const used = new Set<string>();
  for (let i = 0; i < items.length; i++) {
    onProgress(i, items.length);
    await new Promise((r) => setTimeout(r, 20));
    const f = await renderBadgeFile(items[i], style, glow);
    let name = `${String(i + 1).padStart(2, '0')}_${f.name}`;
    let k = 2;
    while (used.has(name)) name = name.replace(/(\.png)$/, `_${k++}$1`);
    used.add(name);
    entries.push({ name, data: f.data });
  }
  onProgress(items.length, items.length);
  return makeZip(entries);
}
