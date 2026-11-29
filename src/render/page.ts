/** Rendert eine Seite: Format, Beschnitt, Layout, Papierstruktur, verschobene Elemente und Hilfslinien. */
import { geometry, type PageFormat } from '../formats';
import { FONT_SETS } from '../fonts';
import { resolveColors } from '../palettes';
import { formatCoords, isCustomLayoutId, pageFormat, pageTitle, studioOf, type BuiltinLayoutId, type MotifEdit, type Page, type Project, type Row } from '../model';
import { beginTracking, drawMotif, endTracking, placementRect, registerBase, trackerState, type MotifStyle, type Placement, type Rect, type TextContext } from '../motifs/draw';
import { MOTIF_MAP } from '../motifs/library';
import { syncCustomMotifs } from '../motifs/custom';
import { renderEigenesLayout, syncCustomLayouts } from './layouts/eigen';
import { mix } from '../palettes';
import { mulberry32, type Box, type PageInfo, type RC } from './core';
import { LAYOUT_RENDERERS, renderAchievements, renderOverview, renderMotifSheet, renderStudio } from './layouts';

export interface RenderOpts {
  pxPerMm: number;
  preview: boolean;
  photos: Map<string, HTMLImageElement>;
  /** Zusätzlich gewählte Motive nicht automatisch platzieren (nur für die Datenumstellung) */
  noExtras?: boolean;
}

function uniq(arr: string[]): string[] {
  return Array.from(new Set(arr.map((s) => s.trim()).filter(Boolean)));
}

/** Texte und Motive einer (evtl. zusammengefassten) Tagesseite: Titel, Untertitel, Datum, Koordinaten. */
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

/** Render-Kontext einer Seite: Boxen für Beschnitt, Endformat, Sicherheitsabstand und Textseite, Farben, Schriften, Zufall. */
export function buildRC(ctx: CanvasRenderingContext2D, page: Page, project: Project, o: RenderOpts): RC {
  const format = pageFormat(page, project);
  const g = geometry(format);
  const full: Box = { x: -g.bleed, y: -g.bleed, w: g.fullW, h: g.fullH };
  const trim: Box = { x: 0, y: 0, w: g.trimW, h: g.trimH };
  const s = Math.min(format.safeMm, g.trimW / 4, g.trimH / 4);
  const safe: Box = { x: s, y: s, w: g.trimW - 2 * s, h: g.trimH - 2 * s };
  let box = safe;
  let other: Box | null = null;
  if (format.spread) {
    const half = g.trimW / 2;
    const left: Box = { x: s, y: s, w: half - 2 * s, h: g.trimH - 2 * s };
    const right: Box = { x: half + s, y: s, w: half - 2 * s, h: g.trimH - 2 * s };
    box = format.spreadTextSide === 'left' ? left : right;
    other = format.spreadTextSide === 'left' ? right : left;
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
  } else if (page.kind === 'achievements') {
    const a = project.achievements;
    paletteId = a.palette;
    overrides = a.colors;
    fontSet = a.fontSet;
  } else if (page.kind === 'studio') {
    const st = studioOf(project);
    paletteId = st.palette;
    overrides = st.colors;
  }
  const info: PageInfo = rows.length
    ? pageInfo(rows)
    : { title: project.overview.title, day: 0, subtitle: project.overview.subtitle, date: '', country: 'Italien', region: '', coords: '', motifs: [], rows: [] };
  return {
    ctx, format, g, full, trim, safe, box, other,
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
  if (page.kind === 'studio') return (studioOf(project).edits ??= {});
  return null;
}

/**
 * Zentrale Render-Funktion – identisch für Vorschau und Export.
 * Liefert die Lage aller gezeichneten Motive (für Drag & Drop in der Vorschau).
 */
export function renderPage(ctx: CanvasRenderingContext2D, page: Page, project: Project, o: RenderOpts): Placement[] {
  syncCustomMotifs(project.customMotifs);
  syncCustomLayouts(project.customLayouts);
  const format = pageFormat(page, project);
  const g = geometry(format);
  ctx.save();
  ctx.setTransform(o.pxPerMm, 0, 0, o.pxPerMm, g.bleed * o.pxPerMm, g.bleed * o.pxPerMm);
  registerBase(ctx);
  ctx.imageSmoothingQuality = 'high';
  const rc = buildRC(ctx, page, project, o);
  const edits = editsFor(page, project);
  if (edits) beginTracking(edits, motifUnit(format), textContext(page, project), ctx);
  try {
    if (page.kind === 'overview') renderOverview(rc);
    else if (page.kind === 'motifs') renderMotifSheet(rc);
    else if (page.kind === 'achievements') renderAchievements(rc);
    else if (page.kind === 'studio') renderStudio(rc);
    else {
      const layout = page.rows[0].layout;
      const own = isCustomLayoutId(layout) ? project.customLayouts?.find((l) => l.id === layout) : undefined;
      if (own) renderEigenesLayout(rc, own);
      else (LAYOUT_RENDERERS[layout as BuiltinLayoutId] ?? LAYOUT_RENDERERS.postkarte)(rc);
      // Auf dem Stadtplan stehen keine Motive – die Karte ist das Bild
      if (!o.noExtras && layout !== 'stadtplan') placeExtras(rc, layout);
    }
  } finally {
    ctx.restore();
  }
  return edits ? endTracking() : [];
}

/**
 * Eigene Texte der Seite und welche Texte direkt aus Feldern kommen (Bearbeiten ändert dann das Feld):
 * Tagesseite mit einem Ort → Ort, Untertitel, Datum, Region; Übersicht → Titel und Untertitel.
 */
export function textContext(page: Page, project: Project): TextContext | undefined {
  const fields: Record<string, string> = {};
  const add = (value: string, field: string) => { if (value && value.trim()) fields[value] = field; };
  if (page.kind === 'overview') {
    add(project.overview.subtitle, 'subtitle');
    add(project.overview.title, 'title');
    return { overrides: project.overview.texts ?? {}, fields };
  }
  if (page.kind !== 'day') return undefined;
  const r = page.rows[0];
  if (page.rows.length === 1) {
    add(r.region, 'region');
    add(r.date, 'date');
    add(r.subtitle, 'subtitle');
    add(r.place, 'place');
  }
  return { overrides: r.texts?.[r.layout] ?? {}, fields };
}

/** Bezugsgröße für Verschiebungen: 1 % der kürzeren Kante des Endformats (passt sich Formatwechseln an). */
export function motifUnit(format: PageFormat): number {
  const g = geometry(format);
  return Math.min(g.trimW, g.trimH) / 100;
}

/** Hilfslinien nur für die Vorschau: Beschnitt, Sicherheitsabstand, Bundmitte. */
export function drawGuides(ctx: CanvasRenderingContext2D, format: PageFormat, pxPerMm: number): void {
  const g = geometry(format);
  const s = Math.min(format.safeMm, g.trimW / 4, g.trimH / 4);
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
  const boxes = format.spread
    ? [
        { x: s, y: s, w: g.trimW / 2 - 2 * s, h: g.trimH - 2 * s },
        { x: g.trimW / 2 + s, y: s, w: g.trimW / 2 - 2 * s, h: g.trimH - 2 * s },
      ]
    : [{ x: s, y: s, w: g.trimW - 2 * s, h: g.trimH - 2 * s }];
  for (const b of boxes) ctx.strokeRect(b.x, b.y, b.w, b.h);
  if (format.spread) {
    ctx.strokeStyle = 'rgba(120,120,120,0.9)';
    ctx.setLineDash([lw * 8, lw * 4, lw * 2, lw * 4]);
    ctx.beginPath();
    ctx.moveTo(g.trimW / 2, -g.bleed);
    ctx.lineTo(g.trimW / 2, g.trimH + g.bleed);
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * Zusätzlich gewählte Motive, die das Layout selbst nicht zeigt, an freie Stellen setzen.
 * Sie lassen sich anschließend wie alle Motive per Drag & Drop verschieben.
 */
function placeExtras(rc: RC, layout: string): void {
  const st = trackerState();
  if (!st) return;
  const extras = rc.info.motifs.filter((id, i) => i > 0 && MOTIF_MAP[id] && !st.contentIds.has(id));
  if (!extras.length) return;
  const { ctx, u, colors: c } = rc;
  // Größe: wie die vorhandenen Begleitmotive
  const sizes = st.placed.filter((p) => p.kind === 'motif').map((p) => p.w * Math.sqrt(Math.abs(p.m.a * p.m.d - p.m.b * p.m.c))).sort((a, b) => a - b);
  const comp = sizes.length > 1 ? sizes[Math.floor((sizes.length - 1) / 2)] : u * 14;
  const s = Math.max(u * 9, Math.min(u * 20, comp));
  const style: MotifStyle =
    layout === 'skizzenbuch' ? { colors: c, sketch: true, weight: 0.9 }
    : layout === 'stempel' ? { colors: c, mono: mix(c.ink, c.bg, 0.45), weight: 1.2 }
    : layout === 'reisefuehrer' ? { colors: c, mono: c.ink, weight: 0.9 }
    : layout === 'krimi' || layout === 'unterwasser' || layout === 'fotoBanner' || layout === 'pinnwand' || layout === 'kofferlabel' ? { colors: c }
    : { colors: c, offset: 1.2 };
  const occ: Rect[] = [...st.occupied, ...st.placed.map((p) => placementRect(p))];
  const areas: Box[] = [rc.box, ...(rc.other ? [rc.other] : [])];
  const centers = st.placed.map((p) => p.m.transformPoint(new DOMPoint(p.cx, p.cy)));
  const pad = s * 0.08;
  const overlap = (a: Rect, b: Rect) => {
    const w = Math.min(a.x + a.w, b.x + b.w + pad) - Math.max(a.x, b.x - pad);
    const h = Math.min(a.y + a.h, b.y + b.h + pad) - Math.max(a.y, b.y - pad);
    return w > 0 && h > 0 ? w * h : 0;
  };
  for (const id of extras) {
    let best: { x: number; y: number; score: number } | null = null;
    for (const a of areas) {
      if (a.w < s || a.h < s) continue;
      const step = s / 3;
      for (let y = a.y + s / 2; y <= a.y + a.h - s / 2 + 0.01; y += step) {
        for (let x = a.x + s / 2; x <= a.x + a.w - s / 2 + 0.01; x += step) {
          const cand = { x: x - s * 0.45, y: y - s * 0.45, w: s * 0.9, h: s * 0.9 };
          let ov = 0;
          for (const o of occ) ov += overlap(cand, o);
          let near = 0;
          if (centers.length) near = Math.min(...centers.map((p) => Math.hypot(p.x - x, p.y - y))) / Math.hypot(a.w, a.h);
          const score = (ov / (s * s)) * 1000 + near;
          if (!best || score < best.score) best = { x, y, score };
        }
      }
    }
    if (!best) continue;
    const rot = (rc.rng() - 0.5) * 10;
    drawMotif(ctx, id, best.x, best.y, s, style, rot);
    occ.push({ x: best.x - s * 0.41, y: best.y - s * 0.41, w: s * 0.82, h: s * 0.82 });
    centers.push(new DOMPoint(best.x, best.y));
  }
}
