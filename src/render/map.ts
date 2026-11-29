/** Mini-Karte aus Natural-Earth-Umrissen: Projektion, Ausschnitt, Orte und Route. */
import geo from '../data/countries.json';
import type { Box, RC } from './core';
import type { MapZoom, Row } from '../model';
import { isDark, mix, rgba } from '../palettes';
import { drawText, measure } from './text';
import { fixedFont } from '../fonts';
import { occupyRect, trackElement, waterColor } from '../motifs/draw';

interface Country {
  id: string;
  name: string;
  rings: number[][];
}
const COUNTRIES = (geo as { countries: Country[] }).countries;

export type Proj = (lon: number, lat: number) => [number, number];

export const VIEW_BOUNDS: Record<Exclude<MapZoom, 'auto'>, [number, number, number, number]> = {
  land: [6.4, 36.5, 18.7, 47.2],
  region: [7.5, 43.15, 11.8, 44.8],
};

const LABELS: { text: string; lon: number; lat: number; kind: 'region' | 'sea' | 'country' }[] = [
  { text: 'Liguria', lon: 8.15, lat: 44.28, kind: 'region' },
  { text: 'Toscana', lon: 11.15, lat: 43.3, kind: 'region' },
  { text: 'Mar Ligure', lon: 8.95, lat: 43.72, kind: 'sea' },
  { text: 'Mar Tirreno', lon: 11.2, lat: 41.2, kind: 'sea' },
  { text: 'Mare Adriatico', lon: 14.6, lat: 43.2, kind: 'sea' },
  { text: 'Italia', lon: 12.9, lat: 42.35, kind: 'country' },
];

/** Historische Karte als Grundlage (statt Meer, Umrissen und Beschriftungen) */
export interface MapBase {
  /** eingefärbtes Kartenbild */
  image: CanvasImageSource;
  /** Bildgröße in Pixeln */
  w: number;
  h: number;
  /** Länge/Breite → Bildpixel */
  geo: (lon: number, lat: number) => [number, number];
}

export interface MapOpts {
  box: Box;
  /** Historische Karte als Grundlage (fehlt = schlichte Umrisskarte) */
  base?: MapBase;
  zoom: MapZoom;
  /** Stationen der Route (in Reihenfolge) */
  route: Row[];
  /** Index (exklusiv) bis zu dem die Route als „bisher“ gilt; Rest wird zart gezeigt */
  doneUntil?: number;
  /** IDs der aktuellen Seite (bekommen den großen Pin) */
  current?: Set<string>;
  style?: 'clean' | 'sketch' | 'dark' | 'mono';
  frame?: 'rect' | 'circle' | 'none';
  showLabels?: boolean;
  showFuture?: boolean;
  labelCurrent?: boolean;
  /** Linienfarbe der Route */
  routeColor?: string;
  pinColor?: string;
  monoColor?: string;
  lineScale?: number;
  numbered?: boolean;
  /** nicht als eigenes verschiebbares Element erfassen (Teil einer größeren Gruppe) */
  noGroup?: boolean;
}

function routePoints(rows: Row[]): Row[] {
  return rows.filter((r) => r.lat != null && r.lon != null);
}

export function computeBounds(o: MapOpts): [number, number, number, number] {
  if (o.zoom !== 'auto') return VIEW_BOUNDS[o.zoom];
  const pts = routePoints(o.route);
  if (!pts.length) return VIEW_BOUNDS.region;
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const r of pts) {
    minX = Math.min(minX, r.lon!); maxX = Math.max(maxX, r.lon!);
    minY = Math.min(minY, r.lat!); maxY = Math.max(maxY, r.lat!);
  }
  const span = Math.max(maxX - minX, maxY - minY, 1.0);
  const cxv = (minX + maxX) / 2, cyv = (minY + maxY) / 2;
  const pad = span * 0.32;
  return [cxv - span / 2 - pad, cyv - span / 2 - pad, cxv + span / 2 + pad, cyv + span / 2 + pad];
}

export function makeProjection(box: Box, b: [number, number, number, number]): { proj: Proj; scale: number } {
  const minY = b[1];
  let [minX, , maxX, maxY] = b;
  const lat0 = ((minY + maxY) / 2) * (Math.PI / 180);
  const kx = Math.cos(lat0);
  const dataW = (maxX - minX) * kx, dataH = maxY - minY;
  const boxAsp = box.w / box.h;
  if (dataW / dataH < boxAsp) {
    const newW = dataH * boxAsp;
    const extra = (newW - dataW) / kx / 2;
    minX -= extra; maxX += extra;
  } else {
    const newH = dataW / boxAsp;
    const extra = (newH - dataH) / 2;
    maxY += extra; // minY wird danach nicht mehr gebraucht (Projektion rechnet von maxY aus)
  }
  const s = box.w / ((maxX - minX) * kx);
  return { proj: (lon, lat) => [box.x + (lon - minX) * kx * s, box.y + (maxY - lat) * s], scale: s };
}

/** Zeichnet die Karte (als verschiebbares Element) und liefert die Projektion. */
export function drawMap(rc: RC, o: MapOpts): Proj {
  if (o.noGroup) return drawMapInner(rc, o);
  let proj: Proj | null = null;
  trackElement(rc.ctx, 'obj', 'karte', 'Karte', o.box, () => {
    proj = drawMapInner(rc, o);
  });
  return proj ?? makeProjection(o.box, computeBounds(o)).proj;
}

/**
 * Ausschnitt einer historischen Karte für eine Box: umfasst die gewünschten Grenzen (Länge/Breite), passt sich dem
 * Seitenverhältnis an und bleibt innerhalb des Kartenblatts (ist er zu groß, wird das ganze Blatt gezeigt).
 */
export function baseView(box: Box, b: [number, number, number, number], base: MapBase): { proj: Proj; scale: number; sx: number; sy: number; sw: number; sh: number } {
  const corners = [base.geo(b[0], b[1]), base.geo(b[0], b[3]), base.geo(b[2], b[1]), base.geo(b[2], b[3])];
  const xs = corners.map((p) => p[0]), ys = corners.map((p) => p[1]);
  const x1 = Math.max(...xs), y1 = Math.max(...ys);
  let x0 = Math.min(...xs), y0 = Math.min(...ys);
  let w = x1 - x0, h = y1 - y0;
  const cxp = (x0 + x1) / 2, cyp = (y0 + y1) / 2;
  const asp = box.w / box.h;
  if (w / h < asp) w = h * asp;
  else h = w / asp;
  if (w > base.w) { w = base.w; h = w / asp; }
  if (h > base.h) { h = base.h; w = h * asp; }
  x0 = Math.max(0, Math.min(base.w - w, cxp - w / 2));
  y0 = Math.max(0, Math.min(base.h - h, cyp - h / 2));
  const s = box.w / w;
  // Maßstab in derselben Einheit wie makeProjection (Box-Einheiten pro breitenkorrigiertem Grad), für die Beschriftungslogik
  const [ax, ay] = base.geo(b[0], (b[1] + b[3]) / 2), [bx, by] = base.geo(b[0] + 1, (b[1] + b[3]) / 2);
  const kx = Math.cos((((b[1] + b[3]) / 2) * Math.PI) / 180);
  const scale = (Math.hypot(bx - ax, by - ay) * s) / kx;
  const proj: Proj = (lon, lat) => {
    const [px, py] = base.geo(lon, lat);
    return [box.x + (px - x0) * s, box.y + (py - y0) * s];
  };
  return { proj, scale, sx: x0, sy: y0, sw: w, sh: h };
}

function drawMapInner(rc: RC, o: MapOpts): Proj {
  const { ctx, colors: c } = rc;
  const box = o.box;
  const style = o.style ?? (isDark(c.bg) ? 'dark' : 'clean');
  const bounds = computeBounds(o);
  const view = o.base ? baseView(box, bounds, o.base) : null;
  const { proj, scale } = view ?? makeProjection(box, bounds);
  occupyRect(ctx, box.x, box.y, box.w, box.h);
  const spanDeg = box.w / scale; // sichtbare Breite in (breitenkorrigierten) Grad
  const lw = Math.min(box.w, box.h) * 0.004 * (o.lineScale ?? 1);

  let sea: string, land: string, italy: string, border: string;
  if (style === 'dark') {
    sea = mix(c.bg, c.ink, 0.06); land = mix(c.bg, c.ink, 0.14); italy = mix(c.bg, c.ink, 0.26); border = rgba(c.ink, 0.45);
  } else if (style === 'mono') {
    const m = o.monoColor ?? c.ink;
    sea = 'rgba(0,0,0,0)'; land = rgba(m, 0.06); italy = rgba(m, 0.16); border = rgba(m, 0.8);
  } else if (style === 'sketch') {
    sea = 'rgba(0,0,0,0)'; land = rgba(c.a3, 0.12); italy = rgba(c.a2, 0.35); border = rgba(c.ink, 0.75);
  } else {
    sea = mix(c.bg, waterColor(c), 0.2); land = mix(c.bg, '#ffffff', 0.4); italy = mix(c.bg, c.a3, 0.3); border = rgba(c.ink, 0.55);
  }

  ctx.save();
  ctx.beginPath();
  if (o.frame === 'circle') ctx.arc(box.x + box.w / 2, box.y + box.h / 2, Math.min(box.w, box.h) / 2, 0, Math.PI * 2);
  else ctx.rect(box.x, box.y, box.w, box.h);
  ctx.clip();
  if (view && o.base) {
    // historische Karte: Ausschnitt einpassen, eigene Umrisse und Beschriftungen entfallen
    ctx.drawImage(o.base.image, view.sx, view.sy, view.sw, view.sh, box.x, box.y, box.w, box.h);
  } else {
    ctx.fillStyle = sea;
    ctx.fillRect(box.x, box.y, box.w, box.h);

    // Meer-Schraffur (zarte Wellenlinien) im klassischen Stil
    if (style === 'clean' || style === 'sketch') {
      ctx.strokeStyle = rgba(waterColor(c), style === 'sketch' ? 0.22 : 0.14);
      ctx.lineWidth = lw * 0.6;
      const step = Math.min(box.w, box.h) / 22;
      for (let y = box.y + step / 2; y < box.y + box.h; y += step) {
        ctx.beginPath();
        for (let x = box.x; x <= box.x + box.w; x += step / 4) {
          const yy = y + Math.sin((x - box.x) / step * 1.6 + y) * step * 0.08;
          if (x === box.x) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
        }
        ctx.stroke();
      }
    }

    ctx.lineJoin = 'round';
    for (const country of COUNTRIES) {
      const isIt = country.id === 'ITA' || country.id === 'SMR' || country.id === 'VAT';
      ctx.beginPath();
      for (const ring of country.rings) {
        for (let i = 0; i < ring.length; i += 2) {
          const [x, y] = proj(ring[i], ring[i + 1]);
          if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.closePath();
      }
      ctx.fillStyle = isIt ? italy : land;
      ctx.fill();
      ctx.strokeStyle = isIt ? border : rgba(style === 'dark' ? c.ink : c.ink, style === 'dark' ? 0.2 : 0.25);
      ctx.lineWidth = isIt ? lw : lw * 0.6;
      if (style === 'sketch' && isIt) ctx.setLineDash([]);
      ctx.stroke();
    }

    // Beschriftungen
    if (o.showLabels !== false) {
      for (const l of LABELS) {
        if (l.kind === 'region' && spanDeg > 7) continue;
        if (l.kind === 'country' && spanDeg <= 7) continue;
        const [x, y] = proj(l.lon, l.lat);
        if (x < box.x || x > box.x + box.w || y < box.y || y > box.y + box.h) continue;
        const size = Math.min(box.w, box.h) * (l.kind === 'sea' ? 0.032 : l.kind === 'country' ? 0.05 : 0.036);
        const spec = l.kind === 'sea'
          ? { family: 'Cormorant Garamond', weight: 500, style: 'italic' as const }
          : { family: 'Josefin Sans', weight: 600, tracking: 0.35, upper: true };
        const lw2 = measure(ctx, l.text, spec, size) / 2;
        if (x - lw2 < box.x + size * 0.5 || x + lw2 > box.x + box.w - size * 0.5) continue;
        if (o.frame === 'circle') {
          const ccx = box.x + box.w / 2, ccy = box.y + box.h / 2, cr = Math.min(box.w, box.h) / 2 - size * 0.4;
          if (Math.hypot(x - lw2 - ccx, y - ccy) > cr || Math.hypot(x + lw2 - ccx, y - ccy) > cr) continue;
        }
        drawText(ctx, l.text, x, y, spec, size, { decor: true, align: 'center', color: rgba(style === 'mono' ? o.monoColor ?? c.ink : c.ink, l.kind === 'sea' ? 0.6 : 0.5) });
      }
    }
  }

  // Route
  const pts = routePoints(o.route);
  const doneUntil = o.doneUntil ?? pts.length;
  const xy = pts.map((r) => proj(r.lon!, r.lat!));
  const routeColor = o.routeColor ?? (style === 'mono' ? o.monoColor ?? c.ink : c.ink);
  const drawPath = (from: number, to: number, alpha: number, dash: number[]) => {
    if (to - from < 1) return;
    ctx.save();
    ctx.strokeStyle = rgba(routeColor, alpha);
    ctx.lineWidth = lw * 1.5;
    ctx.lineCap = 'round';
    ctx.setLineDash(dash);
    ctx.beginPath();
    for (let i = from; i <= to; i++) {
      const [x, y] = xy[i];
      if (i === from) ctx.moveTo(x, y);
      else {
        // leicht geschwungen: Kontrollpunkt seitlich versetzt
        const [px, py] = xy[i - 1];
        const mx = (px + x) / 2, my = (py + y) / 2;
        const dx = x - px, dy = y - py;
        const bend = 0.18;
        ctx.quadraticCurveTo(mx - dy * bend, my + dx * bend, x, y);
      }
    }
    ctx.stroke();
    ctx.restore();
  };
  const doneIdx = pts.findIndex((_, i) => i >= doneUntil) ;
  const lastDone = doneIdx === -1 ? pts.length - 1 : doneIdx - 1;
  if (o.showFuture && lastDone < pts.length - 1) drawPath(Math.max(0, lastDone), pts.length - 1, 0.3, [lw * 0.1, lw * 3]);
  drawPath(0, Math.max(0, lastDone), 0.9, [lw * 4, lw * 3]);

  // Punkte & Pins
  const pinColor = o.pinColor ?? c.a4;
  const R = Math.min(box.w, box.h) * 0.022;
  pts.forEach((r, i) => {
    const [x, y] = xy[i];
    const isCur = o.current?.has(r.id);
    if (i > lastDone && !isCur && !o.showFuture) return;
    if (isCur) return;
    ctx.beginPath();
    ctx.arc(x, y, R * 0.42, 0, Math.PI * 2);
    ctx.fillStyle = style === 'dark' ? c.bg : c.bg;
    ctx.fill();
    ctx.lineWidth = lw;
    ctx.strokeStyle = style === 'mono' ? o.monoColor ?? c.ink : c.ink;
    ctx.stroke();
  });
  pts.forEach((r, i) => {
    if (!o.current?.has(r.id)) return;
    const [x, y] = xy[i];
    drawPin(ctx, x, y, R * 2.2, style === 'mono' ? o.monoColor ?? c.ink : pinColor, style === 'mono' ? 'rgba(0,0,0,0)' : c.bg, style === 'mono' ? o.monoColor ?? c.ink : c.ink, lw);
    if (o.labelCurrent) {
      const size = Math.min(box.w, box.h) * 0.05;
      const left = x > box.x + box.w * 0.7;
      drawText(ctx, r.place, x + (left ? -R * 1.8 : R * 1.8), y - R * 0.6, { family: 'Josefin Sans', weight: 700, tracking: 0.12 }, size * 0.62, { decor: true,
        align: left ? 'right' : 'left', color: style === 'mono' ? o.monoColor ?? c.ink : c.ink,
        stroke: { color: style === 'dark' ? c.bg : rgba(c.bg, 0.85), width: size * 0.18 },
      });
    }
  });
  ctx.restore();

  // Rahmen
  if (o.frame !== 'none') {
    ctx.save();
    ctx.strokeStyle = style === 'mono' ? o.monoColor ?? c.ink : c.ink;
    ctx.lineWidth = lw * 1.4;
    ctx.beginPath();
    if (o.frame === 'circle') ctx.arc(box.x + box.w / 2, box.y + box.h / 2, Math.min(box.w, box.h) / 2, 0, Math.PI * 2);
    else ctx.rect(box.x, box.y, box.w, box.h);
    ctx.stroke();
    ctx.restore();
  }
  return proj;
}

/** Klassischer Karten-Pin (Spitze bei x, y). */
export function drawPin(ctx: CanvasRenderingContext2D, x: number, y: number, h: number, fill: string, hole: string, stroke: string, lw: number): void {
  const r = h * 0.36;
  const cyp = y - h + r;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.bezierCurveTo(x - r * 0.35, y - h * 0.25, x - r, cyp + r * 0.75, x - r, cyp);
  ctx.arc(x, cyp, r, Math.PI, 0);
  ctx.bezierCurveTo(x + r, cyp + r * 0.75, x + r * 0.35, y - h * 0.25, x, y);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = lw;
  ctx.strokeStyle = stroke;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x, cyp, r * 0.38, 0, Math.PI * 2);
  ctx.fillStyle = hole;
  ctx.fill();
  ctx.restore();
}

/** Route bis einschließlich der aktuellen Seite (Reihenfolge der Tabelle). */
export function routeFor(rc: RC): { route: Row[]; doneUntil: number; current: Set<string> } {
  const all = rc.project.rows;
  const current = new Set(rc.info.rows.map((r) => r.id));
  const lastIdx = Math.max(...rc.info.rows.map((r) => all.findIndex((a) => a.id === r.id)));
  const pts = all.filter((r) => r.lat != null && r.lon != null);
  const doneUntil = pts.filter((r) => all.indexOf(r) <= lastIdx).length;
  return { route: pts, doneUntil, current };
}

export function hasCoords(rc: RC): boolean {
  return rc.info.rows.some((r) => r.lat != null && r.lon != null);
}

export { fixedFont };
