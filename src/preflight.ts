/**
 * Druckprüfung („Preflight“): findet Stellen, die im gedruckten Fotobuch stören würden – Texte über dem
 * Sicherheitsrand oder im Falz, überlappende Texte, angeschnittene Motive, zu kleine Fotos, fehlender Titel.
 * Arbeitet mit den Positionen, die das Rendern ohnehin liefert (Elemente und Texte in Seiten-mm).
 */
import { geometry, type PageFormat } from './formats';
import { lastTextSpots, placementCorners, type Placement, type TextSpot } from './motifs/draw';
import { buildPages, pageFormat, pageFileName, pageTitle, type Page, type Project } from './model';
import { renderPage } from './render/page';

export interface PreflightIssue {
  /** warn = sollte vor dem Druck behoben werden, info = Hinweis */
  level: 'warn' | 'info';
  text: string;
  /** Betroffene Fläche (Eckpunkte in Seiten-mm), zum Markieren in der Vorschau */
  area?: { x: number; y: number }[];
}

/** Mindestauflösung eines Fotos für den Druck (dpi); darunter Warnung, bis „gut“ ein Hinweis. */
const DPI_WARN = 150;
const DPI_GOOD = 250;
/** Toleranz in mm (Messungenauigkeit, Antialiasing) */
const TOL = 0.6;
/** Abstand zur Schnittkante in mm, unter dem Text beim Schneiden gefährdet ist */
const CUT_RISK = 3;

const short = (t: string) => (t.length > 26 ? t.slice(0, 24) + '…' : t);

function corners(s: TextSpot): { x: number; y: number }[] {
  const { x, y, w, h } = s.rect;
  return [[x, y], [x + w, y], [x + w, y + h], [x, y + h]].map(([px, py]) => {
    const p = s.m.transformPoint(new DOMPoint(px, py));
    return { x: p.x, y: p.y };
  });
}

function bbox(pts: { x: number; y: number }[]) {
  const xs = pts.map((p) => p.x), ys = pts.map((p) => p.y);
  return { x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys) };
}

/**
 * Prüft eine gerenderte Seite.
 * @param placements verschiebbare Elemente (Rückgabe von renderPage)
 * @param spots Texte der Seite (lastTextSpots nach renderPage)
 * @param photo eigenes Foto der Seite (falls verwendet), für die Auflösung
 */
export function checkPage(page: Page, project: Project, placements: Placement[], spots: TextSpot[], photo?: { width: number; height: number } | null): PreflightIssue[] {
  if (page.kind === 'motifs' || page.kind === 'studio') return [];
  const f: PageFormat = pageFormat(page, project);
  const g = geometry(f);
  const s = Math.min(f.safeMm, g.trimW / 4, g.trimH / 4);
  const issues: PreflightIssue[] = [];

  // Texte: Sicherheitsrand, Schnittkante, Falz
  const seen = new Set<string>();
  // Kurze Zeichen (riesige Zahl, „?“) sind Gestaltung, keine Lesetexte – sie dürfen herausragen und überlappen
  const texts = spots.filter((t) => t.text.trim().length > 3 && !seen.has(t.id) && seen.add(t.id));
  const boxes = texts.map((t) => ({ t, pts: corners(t), b: bbox(corners(t)) }));
  for (const { t, pts, b } of boxes) {
    const edge = Math.min(b.x0, b.y0, g.trimW - b.x1, g.trimH - b.y1);
    if (edge < -TOL) {
      issues.push({ level: 'warn', text: `Text „${short(t.text)}“ ragt über die Schnittkante und wird abgeschnitten.`, area: pts });
    } else if (edge < CUT_RISK) {
      issues.push({ level: 'warn', text: `Text „${short(t.text)}“ liegt sehr nah an der Schnittkante (unter ${CUT_RISK} mm).`, area: pts });
    } else if (edge < s - TOL && !t.decor) {
      issues.push({ level: 'info', text: `Text „${short(t.text)}“ liegt außerhalb des Sicherheitsabstands (${f.safeMm} mm).`, area: pts });
    }
    if (f.spread && !t.decor) {
      const fold = g.trimW / 2;
      if (b.x0 < fold - 3 && b.x1 > fold + 3) issues.push({ level: 'warn', text: `Text „${short(t.text)}“ läuft über den Falz in der Mitte der Doppelseite.`, area: pts });
    }
  }

  // überlappende Texte (Begrenzungsrahmen, etwas verkleinert – Schrift füllt ihren Rahmen nicht ganz)
  const shrink = (b: ReturnType<typeof bbox>) => {
    const dx = (b.x1 - b.x0) * 0.12, dy = (b.y1 - b.y0) * 0.18;
    return { x0: b.x0 + dx, y0: b.y0 + dy, x1: b.x1 - dx, y1: b.y1 - dy };
  };
  for (let i = 0; i < boxes.length; i++) {
    if (boxes[i].t.decor) continue;
    for (let j = i + 1; j < boxes.length; j++) {
      if (boxes[j].t.decor) continue;
      const a = shrink(boxes[i].b), b = shrink(boxes[j].b);
      const w = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0), h = Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0);
      if (w <= 0 || h <= 0) continue;
      const small = Math.min((a.x1 - a.x0) * (a.y1 - a.y0), (b.x1 - b.x0) * (b.y1 - b.y0));
      if (small > 0 && (w * h) / small > 0.25) {
        issues.push({ level: 'warn', text: `Texte überlappen: „${short(boxes[i].t.text)}“ und „${short(boxes[j].t.text)}“.`, area: [...boxes[i].pts, ...boxes[j].pts] });
      }
    }
  }

  // Motive, die über die Schnittkante ragen
  for (const pl of placements) {
    if (pl.kind !== 'motif') continue;
    const pts = placementCorners(pl).map((p) => ({ x: p.x, y: p.y }));
    const b = bbox(pts);
    if (b.x0 < -TOL || b.y0 < -TOL || b.x1 > g.trimW + TOL || b.y1 > g.trimH + TOL) {
      issues.push({ level: 'info', text: `Motiv „${pl.label}“ ragt über die Schnittkante und wird angeschnitten.`, area: pts });
    }
  }

  // Foto: Auflösung bezogen auf die volle Seitenbreite (Foto-Banner) bzw. etwa ein Drittel davon (andere Layouts)
  if (page.kind === 'day' && photo && photo.width > 0) {
    const r = page.rows[0];
    const share = r.layout === 'fotoBanner' ? 1 : 0.35;
    const dpi = Math.round(photo.width / ((g.fullW * share) / 25.4));
    if (dpi < DPI_WARN) issues.push({ level: 'warn', text: `Das Foto hat für diese Größe nur etwa ${dpi} dpi – im Druck wirkt es unscharf (gut: ab ${DPI_GOOD} dpi).` });
    else if (dpi < DPI_GOOD) issues.push({ level: 'info', text: `Das Foto hat für diese Größe etwa ${dpi} dpi – für den Druck reicht das knapp (gut: ab ${DPI_GOOD} dpi).` });
  }

  // fehlender Titel
  if (page.kind === 'day' && !pageTitle(page.rows).trim()) issues.push({ level: 'info', text: 'Diese Seite hat keinen Titel (Ort).' });
  if (page.kind === 'overview' && !project.overview.title.trim()) issues.push({ level: 'info', text: 'Die Übersichtsseite hat keinen Titel.' });

  return issues;
}

export interface PageReport {
  index: number;
  name: string;
  issues: PreflightIssue[];
}

/** Prüft alle Seiten des Projekts (rendert jede Seite klein auf einer unsichtbaren Zeichenfläche). */
export function checkProject(project: Project, photos: Map<string, HTMLImageElement>): PageReport[] {
  const canvas = document.createElement('canvas');
  canvas.width = 200;
  canvas.height = 150;
  const ctx = canvas.getContext('2d')!;
  return buildPages(project).map((page, index) => {
    const placements = renderPage(ctx, page, project, { pxPerMm: 0.5, preview: true, photos });
    const spots = lastTextSpots();
    const photo = page.kind === 'day' && page.rows[0].photoId ? photos.get(page.rows[0].photoId) : null;
    const img = photo ? { width: photo.naturalWidth, height: photo.naturalHeight } : null;
    return { index, name: pageFileName(page, project), issues: checkPage(page, project, placements, spots, img) };
  });
}
