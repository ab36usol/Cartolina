/** Layout „Stadtplan“: Historischer Stadtplan (Genua, Lucca, La Spezia) mit eurer gelaufenen Route. */
import { inset, type Box, type RC } from '../core';
import { cityMapOf, type CityMapSettings, type RouteLineStyle } from '../../model';
import { CITY_MAP_MAP, mapImage } from '../../citymaps/catalog';
import { styleColors, styledMap, type MapStyle } from '../../citymaps/styles';
import { drawText, wrapLines } from '../text';
import { fillBg, paperGrain } from '../texture';
import { trackElement } from '../../motifs/draw';
import { mix, rgba, type Colors } from '../../palettes';

// ------------------------------------------------------------------ Ausschnitt

export interface MapViewport {
  rowId: string;
  box: Box;
  /** sichtbarer Bildausschnitt (Bildpixel) */
  sx: number;
  sy: number;
  /** mm pro Bildpixel */
  s: number;
  W: number;
  H: number;
}

let lastViewport: MapViewport | null = null;

/** Lage der Karte auf der zuletzt gezeichneten Seite (für Klicks in der Vorschau). */
export function mapViewport(): MapViewport | null {
  return lastViewport;
}

export function computeView(cm: CityMapSettings, W: number, H: number, box: Box): { sx: number; sy: number; s: number } {
  const s = Math.max(box.w / W, box.h / H) * Math.max(1, cm.zoom);
  const vw = box.w / s, vh = box.h / s;
  const cx = Math.max(vw / 2, Math.min(W - vw / 2, cm.cx * W));
  const cy = Math.max(vh / 2, Math.min(H - vh / 2, cm.cy * H));
  return { sx: cx - vw / 2, sy: cy - vh / 2, s };
}

/** Seiten-mm → Kartenkoordinaten (0–1). */
export function pageToMap(vp: MapViewport, x: number, y: number): { u: number; v: number } {
  return { u: (vp.sx + (x - vp.box.x) / vp.s) / vp.W, v: (vp.sy + (y - vp.box.y) / vp.s) / vp.H };
}

export function mapToPage(vp: { box: Box; sx: number; sy: number; s: number; W: number; H: number }, u: number, v: number): [number, number] {
  return [vp.box.x + (u * vp.W - vp.sx) * vp.s, vp.box.y + (v * vp.H - vp.sy) * vp.s];
}

/** Zoom und Mittelpunkt so wählen, dass die ganze Route mit etwas Rand sichtbar ist. */
export function fitRoute(cm: CityMapSettings, vp: MapViewport): void {
  if (cm.route.length < 1) return;
  const us = cm.route.map((p) => p.u), vs = cm.route.map((p) => p.v);
  const u0 = Math.min(...us), u1 = Math.max(...us), v0 = Math.min(...vs), v1 = Math.max(...vs);
  const s0 = Math.max(vp.box.w / vp.W, vp.box.h / vp.H);
  const needW = Math.max(0.04, (u1 - u0) * 1.35) * vp.W, needH = Math.max(0.04, (v1 - v0) * 1.35) * vp.H;
  const z = Math.min(vp.box.w / (needW * s0), vp.box.h / (needH * s0));
  cm.zoom = Math.max(1, Math.min(6, z));
  cm.cx = (u0 + u1) / 2;
  cm.cy = (v0 + v1) / 2;
}

// ------------------------------------------------------------------ Route

type Pt = [number, number];

/** Catmull-Rom-Kurve durch alle Punkte, fein abgetastet. */
function sampleSpline(pts: Pt[], step: number): Pt[] {
  if (pts.length < 2) return pts.slice();
  const out: Pt[] = [pts[0]];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
    const len = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]);
    const n = Math.max(2, Math.ceil(len / step));
    for (let k = 1; k <= n; k++) {
      const t = k / n, t2 = t * t, t3 = t2 * t;
      const f = (a: number, b: number, c: number, d: number) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      out.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]);
    }
  }
  return out;
}

/** Punkte im festen Abstand entlang einer Polylinie (mit Richtung). */
function along(poly: Pt[], spacing: number, offset = 0): { p: Pt; ang: number }[] {
  const res: { p: Pt; ang: number }[] = [];
  let next = offset;
  let acc = 0;
  for (let i = 1; i < poly.length; i++) {
    const a = poly[i - 1], b = poly[i];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    while (next <= acc + l && l > 0) {
      const t = (next - acc) / l;
      res.push({ p: [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], ang: Math.atan2(b[1] - a[1], b[0] - a[0]) });
      next += spacing;
    }
    acc += l;
  }
  return res;
}

function strokePoly(ctx: CanvasRenderingContext2D, poly: Pt[]): void {
  ctx.beginPath();
  poly.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.stroke();
}

export function routeColor(style: MapStyle, c: Colors): string {
  switch (style) {
    case 'blaupause': return '#FFD24A';
    case 'nacht': return '#E5553B';
    case 'palette': return c.a1;
    case 'aquarell': return mix(c.a1, '#7A1010', 0.35);
    default: return '#B0281F';
  }
}

function footprint(ctx: CanvasRenderingContext2D, x: number, y: number, ang: number, size: number, left: boolean): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ang + Math.PI / 2);
  if (left) ctx.scale(-1, 1);
  // Sohle + Ferse
  ctx.beginPath();
  ctx.ellipse(0, -size * 0.18, size * 0.27, size * 0.42, 0.12, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(-size * 0.03, size * 0.42, size * 0.2, size * 0.22, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawRoute(rc: RC, cm: CityMapSettings, vp: Parameters<typeof mapToPage>[0], c: Colors, paper: string): void {
  const { ctx, u } = rc;
  if (!cm.route.length) return;
  const col = routeColor(cm.style, c);
  const pts: Pt[] = cm.route.map((p) => mapToPage(vp, p.u, p.v));
  const poly = sampleSpline(pts, u * 0.5);
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  if (!cm.routeDone) {
    // Entwurf: dünne Linie, alle Punkte sichtbar
    ctx.strokeStyle = rgba(paper, 0.85);
    ctx.lineWidth = u * 0.7;
    strokePoly(ctx, poly);
    ctx.strokeStyle = col;
    ctx.lineWidth = u * 0.25;
    ctx.setLineDash([u * 0.6, u * 0.6]);
    strokePoly(ctx, poly);
    ctx.setLineDash([]);
  } else {
    drawRouteLine(ctx, poly, cm.lineStyle, col, paper, u);
  }
  // Marker
  let n = 0;
  cm.route.forEach((p, i) => {
    const [x, y] = pts[i];
    if (!p.stop) {
      if (cm.routeDone) return;
      ctx.fillStyle = col;
      ctx.strokeStyle = paper;
      ctx.lineWidth = u * 0.15;
      ctx.beginPath();
      ctx.arc(x, y, u * 0.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      return;
    }
    n++;
    const first = i === 0, last = i === cm.route.length - 1 && cm.routeDone;
    const r = u * (cm.numbers ? 1.45 : 0.85);
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.3)';
    ctx.shadowBlur = u * 0.4 * rc.pxPerMm;
    ctx.shadowOffsetY = u * 0.12 * rc.pxPerMm;
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = paper;
    ctx.lineWidth = u * 0.28;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.stroke();
    if (first || last) {
      ctx.strokeStyle = col;
      ctx.lineWidth = u * 0.18;
      ctx.beginPath();
      ctx.arc(x, y, r + u * 0.5, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (cm.numbers) {
      ctx.fillStyle = paper;
      ctx.font = `700 ${(r * 1.15).toFixed(3)}px "Josefin Sans"`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(n), x, y + r * 0.08);
    }
  });
  ctx.restore();
}

function drawRouteLine(ctx: CanvasRenderingContext2D, poly: Pt[], style: RouteLineStyle, col: string, paper: string, u: number): void {
  if (poly.length < 2) return;
  if (style === 'fussspuren') {
    ctx.fillStyle = col;
    along(poly, u * 2.3, u * 1.6).forEach(({ p, ang }, i) => {
      const side = i % 2 ? 1 : -1;
      const ox = Math.cos(ang + Math.PI / 2) * u * 0.65 * side, oy = Math.sin(ang + Math.PI / 2) * u * 0.65 * side;
      // heller Hof für Lesbarkeit
      ctx.save();
      ctx.fillStyle = rgba(paper, 0.75);
      footprint(ctx, p[0] + ox, p[1] + oy, ang, u * 2.0, side > 0);
      ctx.restore();
      footprint(ctx, p[0] + ox, p[1] + oy, ang, u * 1.6, side > 0);
    });
    return;
  }
  ctx.strokeStyle = rgba(paper, 0.85);
  ctx.lineWidth = u * 1.25;
  strokePoly(ctx, poly);
  ctx.strokeStyle = col;
  ctx.lineWidth = u * 0.55;
  if (style === 'gestrichelt') ctx.setLineDash([u * 1.5, u * 0.9]);
  strokePoly(ctx, poly);
  ctx.setLineDash([]);
  if (style === 'linie') {
    ctx.strokeStyle = rgba(paper, 0.55);
    ctx.lineWidth = u * 0.14;
    strokePoly(ctx, poly);
  }
  // Richtungspfeile
  ctx.fillStyle = col;
  along(poly, u * 14, u * 7).forEach(({ p, ang }) => {
    ctx.save();
    ctx.translate(p[0], p[1]);
    ctx.rotate(ang);
    ctx.beginPath();
    ctx.moveTo(u * 1.1, 0);
    ctx.lineTo(-u * 0.7, -u * 0.85);
    ctx.lineTo(-u * 0.3, 0);
    ctx.lineTo(-u * 0.7, u * 0.85);
    ctx.closePath();
    ctx.strokeStyle = paper;
    ctx.lineWidth = u * 0.2;
    ctx.stroke();
    ctx.fill();
    ctx.restore();
  });
}

// ------------------------------------------------------------------ Seite

export function renderStadtplan(rc: RC): void {
  const { ctx, colors: c, fonts, u, info } = rc;
  const row = info.rows[0];
  const cm = cityMapOf(row);
  const m = CITY_MAP_MAP[cm.mapId] ?? CITY_MAP_MAP[Object.keys(CITY_MAP_MAP)[0]];
  const img = mapImage(m.id);
  const { paper, ink } = styleColors(cm.style, c);
  const frameCol = c.ink;

  fillBg(rc);
  paperGrain(rc);
  const outer = rc.safe;
  const box = inset(outer, u * 1.4);

  // Karte
  ctx.save();
  ctx.beginPath();
  ctx.rect(box.x, box.y, box.w, box.h);
  ctx.clip();
  ctx.fillStyle = paper;
  ctx.fillRect(box.x, box.y, box.w, box.h);
  let vp: MapViewport | null = null;
  if (img) {
    const W = img.naturalWidth, H = img.naturalHeight;
    const v = computeView(cm, W, H, box);
    vp = { rowId: row.id, box, W, H, ...v };
    const src = styledMap(m, img, cm.style, c);
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(src, v.sx, v.sy, box.w / v.s, box.h / v.s, box.x, box.y, box.w, box.h);
    // Ränder leicht abdunkeln (altes Papier)
    const g = ctx.createRadialGradient(box.x + box.w / 2, box.y + box.h / 2, Math.min(box.w, box.h) * 0.35, box.x + box.w / 2, box.y + box.h / 2, Math.hypot(box.w, box.h) / 2);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(1, cm.style === 'blaupause' || cm.style === 'nacht' ? 'rgba(0,0,0,0.35)' : 'rgba(70,40,10,0.22)');
    ctx.fillStyle = g;
    ctx.fillRect(box.x, box.y, box.w, box.h);
    paperGrain(rc, box, 0.8);
  } else {
    drawText(ctx, 'Karte wird geladen …', box.x + box.w / 2, box.y + box.h / 2, fonts.body, u * 3, { align: 'center', color: ink });
  }
  lastViewport = vp;
  if (vp) drawRoute(rc, cm, vp, c, paper);
  ctx.restore();

  // Rahmen: doppelte Linie mit Eckquadraten
  ctx.save();
  ctx.strokeStyle = frameCol;
  ctx.lineWidth = u * 0.35;
  ctx.strokeRect(box.x, box.y, box.w, box.h);
  ctx.lineWidth = u * 0.12;
  const o2 = inset(outer, u * 0.4);
  ctx.strokeRect(o2.x, o2.y, o2.w, o2.h);
  ctx.fillStyle = frameCol;
  for (const [x, y] of [[o2.x, o2.y], [o2.x + o2.w, o2.y], [o2.x, o2.y + o2.h], [o2.x + o2.w, o2.y + o2.h]]) {
    ctx.fillRect(x - u * 0.55, y - u * 0.55, u * 1.1, u * 1.1);
  }
  ctx.restore();

  drawCartouche(rc, cm, box, m.title + ', ' + m.year);
}

function drawCartouche(rc: RC, cm: CityMapSettings, box: Box, credit: string): void {
  const { ctx, colors: c, fonts, u, info } = rc;
  const stops = cm.route.filter((p) => p.stop);
  const named = cm.legend && cm.routeDone ? stops.map((p, i) => ({ n: i + 1, name: p.name.trim() })).filter((s) => s.name) : [];
  const w = Math.min(box.w * 0.42, u * 46);
  const pad = u * 2.2;
  const titleSize = u * 7.5, capsSize = u * 1.9, subSize = u * 2.3, legSize = u * 2.1, creditSize = u * 1.35;
  const sub = wrapLines(ctx, info.subtitle, fonts.italic, subSize, w - pad * 2).slice(0, 2);
  const legRows = named.length;
  const h = pad + titleSize * 0.95 + capsSize * 1.9 + sub.length * subSize * 1.2 + (legRows ? u * 1.6 + legRows * legSize * 1.35 : 0) + creditSize * 1.9 + pad * 0.6;
  const x = box.x + u * 2.5, y = box.y + box.h - h - u * 2.5;
  const paper = mix(c.bg, '#ffffff', 0.15);
  trackElement(ctx, 'obj', 'kartusche', 'Kartusche', { x, y, w, h }, () => {
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.25)';
    ctx.shadowBlur = u * 1.2 * rc.pxPerMm;
    ctx.shadowOffsetY = u * 0.3 * rc.pxPerMm;
    ctx.fillStyle = paper;
    ctx.fillRect(x, y, w, h);
    ctx.restore();
    ctx.strokeStyle = c.ink;
    ctx.lineWidth = u * 0.25;
    ctx.strokeRect(x + u * 0.6, y + u * 0.6, w - u * 1.2, h - u * 1.2);
    ctx.lineWidth = u * 0.08;
    ctx.strokeRect(x + u * 1.0, y + u * 1.0, w - u * 2.0, h - u * 2.0);
    let ty = y + pad + titleSize * 0.72;
    drawText(ctx, info.title, x + w / 2, ty, fonts.script, titleSize, { align: 'center', color: c.ink, maxW: w - pad * 2 });
    ty += capsSize * 1.9;
    const caps = [info.day ? `Tag ${info.day}` : '', info.date].filter(Boolean).join(' · ');
    drawText(ctx, caps, x + w / 2, ty, fonts.caps, capsSize, { align: 'center', color: mix(c.ink, c.bg, 0.25) });
    for (const line of sub) {
      ty += subSize * 1.2;
      drawText(ctx, line, x + w / 2, ty, fonts.italic, subSize, { align: 'center', color: c.ink });
    }
    if (legRows) {
      ty += u * 1.2;
      ctx.strokeStyle = mix(c.ink, c.bg, 0.5);
      ctx.lineWidth = u * 0.08;
      ctx.beginPath();
      ctx.moveTo(x + pad, ty);
      ctx.lineTo(x + w - pad, ty);
      ctx.stroke();
      const col = routeColor(cm.style, c);
      for (const s of named) {
        ty += legSize * 1.35;
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(x + pad + legSize * 0.45, ty - legSize * 0.33, legSize * 0.62, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = paper;
        ctx.font = `700 ${(legSize * 0.82).toFixed(3)}px "Josefin Sans"`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(s.n), x + pad + legSize * 0.45, ty - legSize * 0.26);
        drawText(ctx, s.name, x + pad + legSize * 1.4, ty, fonts.body, legSize, { color: c.ink, maxW: w - pad * 2 - legSize * 1.4 });
      }
    }
    drawText(ctx, credit, x + w / 2, y + h - pad * 0.6 - creditSize * 0.4, fonts.italic, creditSize, { align: 'center', color: mix(c.ink, c.bg, 0.45), maxW: w - pad * 2 });
  });
}
