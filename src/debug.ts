// Test-Ansicht (nur für Entwicklung/Prüfung): #page=3&layout=stempel&dpi=100&w=21&h=28&spread=1&seed=5
import { buildPages, defaultProject, type LayoutId, type Page } from './model';
import { pixelSize } from './formats';
import { drawGuides, renderPage } from './render/page';
import { drawMotif } from './motifs/draw';
import { PALETTES, type PaletteId } from './palettes';

export function runDebug(app: HTMLElement, hash: URLSearchParams): boolean {
  if (hash.get('zoom')) {
    const ids = hash.get('zoom')!.split(',');
    const pal = (hash.get('pal') ?? 'meer') as PaletteId;
    const cols = 4, cell = 400;
    const canvas = document.createElement('canvas');
    canvas.width = cols * cell;
    canvas.height = Math.ceil(ids.length / cols) * cell;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = PALETTES[pal].colors.bg;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ids.forEach((id, i) => drawMotif(ctx, id, (i % cols) * cell + cell / 2, Math.floor(i / cols) * cell + cell / 2, cell * 0.86, { colors: PALETTES[pal].colors }));
    app.appendChild(canvas);
    return true;
  }
  if (!hash.has('page')) return false;
  const project = defaultProject();
  if (hash.get('w')) project.format.widthCm = +hash.get('w')!;
  if (hash.get('h')) project.format.heightCm = +hash.get('h')!;
  if (hash.get('spread')) project.format.spread = true;
  if (hash.get('merge')) project.rows[5].mergeWithPrev = true;
  if (hash.get('fs')) project.rows.forEach((r) => (r.fontSet = hash.get('fs') as any));
  const pages = buildPages(project);
  const pi = hash.get('page')!;
  const page: Page = pi === 'motifs' ? { kind: 'motifs' } : pages[+pi];
  if (page.kind === 'day') {
    if (hash.get('layout')) page.rows[0].layout = hash.get('layout') as LayoutId;
    if (hash.get('seed')) page.rows[0].seed = +hash.get('seed')!;
    if (hash.get('pal')) page.rows[0].palette = hash.get('pal') as PaletteId;
  }
  const dpi = +(hash.get('dpi') ?? 100);
  const { w, h } = pixelSize(project.format, dpi);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  const t0 = performance.now();
  renderPage(ctx, page, project, { pxPerMm: dpi / 25.4, preview: false, photos: new Map() });
  if (hash.get('guides')) drawGuides(ctx, project, dpi / 25.4);
  console.log(`render ${Math.round(performance.now() - t0)} ms, ${w}x${h}`);
  app.appendChild(canvas);
  return true;
}
