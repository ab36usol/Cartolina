/** Gemeinsame Bausteine der Layouts: Tagestexte, Motivliste, Ornamente, Rahmen, Doppelseiten-Begleiter. */
import type { Box, RC, Rng } from '../core';
import { pick, rnd } from '../core';
import { drawMotif, type MotifStyle, trackElement } from '../../motifs/draw';
import { MOTIF_MAP } from '../../motifs/library';
import { fontStr, type FontSpec } from '../../fonts';
import { mix, rgba } from '../../palettes';
import { drawMap, hasCoords, routeFor } from '../map';

export function dayText(rc: RC): string {
  return rc.info.day ? `Tag ${rc.info.day}` : '';
}

export function motifList(rc: RC): string[] {
  const list = rc.info.motifs.filter((m) => MOTIF_MAP[m]);
  return list.length ? list : ['pin'];
}

/** Gemessene Ausdehnung eines Textes (für saubere vertikale Abstände). */
export function textMetrics(ctx: CanvasRenderingContext2D, text: string, spec: FontSpec, size: number): { w: number; asc: number; desc: number } {
  ctx.font = fontStr(spec, size);
  const t = spec.upper ? text.toLocaleUpperCase('de-DE') : text;
  const m = ctx.measureText(t || 'M');
  return { w: m.width, asc: m.actualBoundingBoxAscent, desc: m.actualBoundingBoxDescent };
}

export type ClusterVariant = 'flank' | 'row' | 'arc' | 'solo' | 'scatter';

/**
 * Hauptmotif + kleine Begleitmotive.
 * size = Größe des Hauptmotivs; Begleiter werden darum herum angeordnet.
 */
export function motifCluster(
  rc: RC,
  x: number,
  y: number,
  size: number,
  motifs: string[],
  style: MotifStyle,
  variant: ClusterVariant,
  r: Rng,
  maxCompanions = 2,
): void {
  const { ctx } = rc;
  const [main, ...rest] = motifs;
  const comps = rest.slice(0, maxCompanions);
  const cs = size * 0.42;
  const placements: [number, number, number, number][] = [];
  if (variant === 'flank') {
    const pos: [number, number][] = [[-0.78, 0.22], [0.78, 0.22], [-0.95, -0.25], [0.95, -0.25]];
    comps.forEach((_, i) => placements.push([x + pos[i][0] * size, y + pos[i][1] * size, cs * (i < 2 ? 1 : 0.8), rnd(r, -8, 8)]));
  } else if (variant === 'row') {
    const n = comps.length;
    comps.forEach((_, i) => placements.push([x + (i - (n - 1) / 2) * cs * 1.25, y + size * 0.78, cs * 0.75, 0]));
  } else if (variant === 'arc') {
    const n = comps.length;
    comps.forEach((_, i) => {
      const a = -Math.PI / 2 + (i - (n - 1) / 2) * 0.9;
      placements.push([x + Math.cos(a) * size * 0.78, y + Math.sin(a) * size * 0.62 + size * 0.1, cs * 0.8, rnd(r, -10, 10)]);
    });
  } else if (variant === 'scatter') {
    comps.forEach((_, i) => {
      const a = rnd(r, 0, Math.PI * 2) + i * 2.1;
      placements.push([x + Math.cos(a) * size * 0.85, y + Math.sin(a) * size * 0.6, cs * rnd(r, 0.6, 0.9), rnd(r, -14, 14)]);
    });
  }
  drawMotif(ctx, main, x, y, size, style);
  comps.forEach((id, i) => {
    const p = placements[i];
    if (p) drawMotif(ctx, id, p[0], p[1], p[2], style, p[3]);
  });
}

// ---------- Ornamente ----------

export type OrnamentKind = 'diamond' | 'dots' | 'star' | 'wave' | 'leaf' | 'line';

export function ornament(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, color: string, lw: number, kind: OrnamentKind): void {
  trackElement(ctx, 'obj', 'ornament', 'Ornament', { x: x - w / 2, y: y - w * 0.12, w, h: w * 0.24 }, () => ornamentRaw(ctx, x, y, w, color, lw, kind));
}

function ornamentRaw(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, color: string, lw: number, kind: OrnamentKind): void {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = lw;
  ctx.lineCap = 'round';
  const s = w * 0.06;
  const line = (x1: number, x2: number) => {
    ctx.beginPath();
    ctx.moveTo(x1, y);
    ctx.lineTo(x2, y);
    ctx.stroke();
  };
  switch (kind) {
    case 'diamond':
      line(x - w / 2, x - s * 1.6);
      line(x + s * 1.6, x + w / 2);
      ctx.beginPath();
      ctx.moveTo(x, y - s);
      ctx.lineTo(x + s, y);
      ctx.lineTo(x, y + s);
      ctx.lineTo(x - s, y);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.arc(x - s * 2.6, y, s * 0.28, 0, Math.PI * 2);
      ctx.arc(x + s * 2.6, y, s * 0.28, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 'dots':
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath();
        ctx.arc(x + i * s * 2.2, y, i === 0 ? s * 0.55 : s * 0.32, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    case 'star':
      line(x - w / 2, x - s * 1.8);
      line(x + s * 1.8, x + w / 2);
      star(ctx, x, y, s * 1.2, 4, 0.38);
      break;
    case 'wave': {
      ctx.beginPath();
      const n = 8, seg = w / n;
      ctx.moveTo(x - w / 2, y);
      for (let i = 0; i < n; i++) {
        const x0 = x - w / 2 + i * seg;
        ctx.quadraticCurveTo(x0 + seg / 2, y + (i % 2 ? s : -s) * 0.8, x0 + seg, y);
      }
      ctx.stroke();
      break;
    }
    case 'leaf': {
      line(x - w / 2, x - s * 3.2);
      line(x + s * 3.2, x + w / 2);
      for (const d of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.quadraticCurveTo(x + d * s * 1.4, y - s * 1.1, x + d * s * 2.8, y);
        ctx.quadraticCurveTo(x + d * s * 1.4, y + s * 1.1, x, y);
        ctx.fill();
      }
      break;
    }
    default:
      line(x - w / 2, x + w / 2);
  }
  ctx.restore();
}

export function star(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, points = 5, inner = 0.45): void {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / points;
    const rr = i % 2 ? r * inner : r;
    const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr;
    if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
}

export function softInk(rc: RC, t = 0.35): string {
  return mix(rc.colors.ink, rc.colors.bg, t);
}

// ---------- Doppelseiten: zweite Hälfte ----------

/** Füllt bei Doppelseiten die andere Hälfte mit Karte oder Motiven. */
export function spreadCompanion(rc: RC, o: { style?: MotifStyle; mapStyle?: 'clean' | 'sketch' | 'dark' | 'mono'; preferMap?: boolean } = {}): void {
  const b = rc.other;
  if (!b) return;
  const { ctx } = rc;
  const r = rc.rng;
  const showMap = rc.info.rows[0]?.showMap !== false && hasCoords(rc) && (o.preferMap ?? true);
  if (showMap) {
    const s = Math.min(b.w, b.h) * 0.78;
    const mb: Box = { x: b.x + (b.w - s) / 2, y: b.y + (b.h - s) / 2, w: s, h: s };
    const { route, doneUntil, current } = routeFor(rc);
    drawMap(rc, { box: mb, zoom: rc.info.rows[0].mapZoom, route, doneUntil, current, frame: 'circle', style: o.mapStyle, labelCurrent: true, showFuture: true });
    return;
  }
  const motifs = motifList(rc);
  const style = o.style ?? { colors: rc.colors };
  motifCluster(rc, b.x + b.w / 2, b.y + b.h * 0.45, Math.min(b.w, b.h) * 0.5, motifs, style, 'scatter', r, 4);
  void ctx;
}

/** Rahmen-Linie (einfach oder doppelt) innerhalb des Endformats. */
export function frameLines(rc: RC, inset: number, color: string, lw: number, double = false, gap = 1.6): void {
  const { ctx, trim } = rc;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = lw;
  ctx.strokeRect(trim.x + inset, trim.y + inset, trim.w - 2 * inset, trim.h - 2 * inset);
  if (double) {
    ctx.lineWidth = lw * 0.5;
    ctx.strokeRect(trim.x + inset + gap, trim.y + inset + gap, trim.w - 2 * (inset + gap), trim.h - 2 * (inset + gap));
  }
  ctx.restore();
}

export function alpha(c: string, a: number): string {
  return rgba(c, a);
}

export { pick, rnd };
