import { geometry } from '../formats';
import { FONT_SETS } from '../fonts';
import { resolveColors } from '../palettes';
import { formatCoords, pageTitle, type MotifEdit, type Page, type Project, type Row } from '../model';
import { beginTracking, endTracking, registerBase, type Placement } from '../motifs/draw';
import { mulberry32, type Box, type PageInfo, type RC } from './core';
import { LAYOUT_RENDERERS, renderOverview, renderMotifSheet } from './layouts';

export interface RenderOpts {
  pxPerMm: number;
  preview: boolean;
  photos: Map<string, HTMLImageElement>;
}

function uniq(arr: string[]): string[] {
  return Array.from(new Set(arr.map((s) => s.trim()).filter(Boolean)));
}

export function pageInfo(rows: Row[]): PageInfo {
  const motifs: string[] = [];
  const lists = rows.map((r) => r.motifs.filter(Boolean));
  const maxLen = Math.max(0, ...lists.map((l) => l.length));
  for (let i = 0; i < maxLen; i++) for (const l of lists) if (l[i] && !motifs.includes(l[i])) motifs.push(l[i]);
  const first = rows[0];
  return {
    title: pageTitle(rows),
    day: first.day,
    subtitle: uniq(rows.map((r) => r.subtitle)).join(' · '),
    date: uniq(rows.map((r) => r.date)).join(' / '),
    country: uniq(rows.map((r) => r.country)).join(' & '),
    region: uniq(rows.map((r) => r.region)).join(' & '),
    coords: first.showCoords ? formatCoords(first.lat, first.lon) : '',
    motifs,
    rows,
  };
}

export function buildRC(ctx: CanvasRenderingContext2D, page: Page, project: Project, o: RenderOpts): RC {
  const g = geometry(project.format);
  const full: Box = { x: -g.bleed, y: -g.bleed, w: g.fullW, h: g.fullH };
  const trim: Box = { x: 0, y: 0, w: g.trimW, h: g.trimH };
  const s = Math.min(project.format.safeMm, g.trimW / 4, g.trimH / 4);
  const safe: Box = { x: s, y: s, w: g.trimW - 2 * s, h: g.trimH - 2 * s };
  let box = safe;
  let other: Box | null = null;
  if (project.format.spread) {
    const half = g.trimW / 2;
    const left: Box = { x: s, y: s, w: half - 2 * s, h: g.trimH - 2 * s };
    const right: Box = { x: half + s, y: s, w: half - 2 * s, h: g.trimH - 2 * s };
    box = project.format.spreadTextSide === 'left' ? left : right;
    other = project.format.spreadTextSide === 'left' ? right : left;
  }
  let rows: Row[] = [];
  let paletteId = project.overview.palette;
  let overrides = project.overview.colors;
  let fontSet = project.overview.fontSet;
  let seed = project.overview.seed;
  let photo: HTMLImageElement | null = null;
  let focus: [number, number] = [0.5, 0.5];
  if (page.kind === 'day') {
    rows = page.rows;
    const r0 = rows[0];
    paletteId = r0.palette;
    overrides = r0.colors;
    fontSet = r0.fontSet;
    seed = r0.seed;
    photo = (r0.photoId && o.photos.get(r0.photoId)) || null;
    focus = [r0.photoFocusX, r0.photoFocusY];
  }
  const info: PageInfo = rows.length
    ? pageInfo(rows)
    : { title: project.overview.title, day: 0, subtitle: project.overview.subtitle, date: '', country: 'Italien', region: '', coords: '', motifs: [], rows: [] };
  return {
    ctx, g, full, trim, safe, box, other,
    colors: resolveColors(paletteId, overrides),
    fonts: (FONT_SETS[fontSet] ?? FONT_SETS.elegant).roles,
    rng: mulberry32(seed * 7919 + 13),
    seed,
    pxPerMm: o.pxPerMm,
    preview: o.preview,
    texture: project.paperTexture,
    project,
    info,
    photo,
    photoFocus: focus,
    u: Math.min(box.w, box.h) / 100,
  };
}

/** Wo die Drag-&-Drop-Korrekturen einer Seite gespeichert sind (null = nicht bearbeitbar). */
export function editsFor(page: Page, project: Project): Record<string, MotifEdit> | null {
  if (page.kind === 'day') return (page.rows[0].motifEdits ??= {});
  if (page.kind === 'overview') return (project.overview.motifEdits ??= {});
  return null;
}

/**
 * Zentrale Render-Funktion – identisch für Vorschau und Export.
 * Liefert die Lage aller gezeichneten Motive (für Drag & Drop in der Vorschau).
 */
export function renderPage(ctx: CanvasRenderingContext2D, page: Page, project: Project, o: RenderOpts): Placement[] {
  const g = geometry(project.format);
  ctx.save();
  ctx.setTransform(o.pxPerMm, 0, 0, o.pxPerMm, g.bleed * o.pxPerMm, g.bleed * o.pxPerMm);
  registerBase(ctx);
  ctx.imageSmoothingQuality = 'high';
  const rc = buildRC(ctx, page, project, o);
  const edits = editsFor(page, project);
  if (edits) beginTracking(edits, motifUnit(project));
  try {
    if (page.kind === 'overview') renderOverview(rc);
    else if (page.kind === 'motifs') renderMotifSheet(rc);
    else {
      const layout = page.rows[0].layout;
      (LAYOUT_RENDERERS[layout] ?? LAYOUT_RENDERERS.postkarte)(rc);
    }
  } finally {
    ctx.restore();
  }
  return edits ? endTracking() : [];
}

/** Bezugsgröße für Verschiebungen: 1 % der kürzeren Kante des Endformats (passt sich Formatwechseln an). */
export function motifUnit(project: Project): number {
  const g = geometry(project.format);
  return Math.min(g.trimW, g.trimH) / 100;
}

/** Hilfslinien nur für die Vorschau: Beschnitt, Sicherheitsabstand, Bundmitte. */
export function drawGuides(ctx: CanvasRenderingContext2D, project: Project, pxPerMm: number): void {
  const g = geometry(project.format);
  const s = Math.min(project.format.safeMm, g.trimW / 4, g.trimH / 4);
  ctx.save();
  ctx.setTransform(pxPerMm, 0, 0, pxPerMm, g.bleed * pxPerMm, g.bleed * pxPerMm);
  const lw = 1 / pxPerMm;
  // Beschnittzone abdunkeln
  if (g.bleed > 0) {
    ctx.fillStyle = 'rgba(220,40,60,0.18)';
    ctx.beginPath();
    ctx.rect(-g.bleed, -g.bleed, g.fullW, g.fullH);
    ctx.rect(0, 0, g.trimW, g.trimH);
    ctx.fill('evenodd');
  }
  ctx.lineWidth = lw * 1.2;
  ctx.strokeStyle = 'rgba(220,40,60,0.9)';
  ctx.setLineDash([lw * 6, lw * 4]);
  ctx.strokeRect(0, 0, g.trimW, g.trimH);
  ctx.strokeStyle = 'rgba(30,120,220,0.9)';
  ctx.setLineDash([lw * 3, lw * 4]);
  const boxes = project.format.spread
    ? [
        { x: s, y: s, w: g.trimW / 2 - 2 * s, h: g.trimH - 2 * s },
        { x: g.trimW / 2 + s, y: s, w: g.trimW / 2 - 2 * s, h: g.trimH - 2 * s },
      ]
    : [{ x: s, y: s, w: g.trimW - 2 * s, h: g.trimH - 2 * s }];
  for (const b of boxes) ctx.strokeRect(b.x, b.y, b.w, b.h);
  if (project.format.spread) {
    ctx.strokeStyle = 'rgba(120,120,120,0.9)';
    ctx.setLineDash([lw * 8, lw * 4, lw * 2, lw * 4]);
    ctx.beginPath();
    ctx.moveTo(g.trimW / 2, -g.bleed);
    ctx.lineTo(g.trimW / 2, g.trimH + g.bleed);
    ctx.stroke();
  }
  ctx.restore();
}
