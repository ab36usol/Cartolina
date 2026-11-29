/** Übersichtsseite „Unsere Reise“ mit Karte aller Orte und Motiven der Tage. */
import { roundRect, type Box, type RC } from '../core';
import { drawText, fitSize } from '../text';
import { fillBg, paperGrain } from '../texture';
import { drawMotif, trackElement } from '../../motifs/draw';
import { MOTIF_MAP } from '../../motifs/library';
import { isDark, mix, rgba } from '../../palettes';
import { drawMap, type MapBase } from '../map';
import { mapImage } from '../../citymaps/catalog';
import { REGION_MAP_MAP, defaultRegionStyle, georef } from '../../citymaps/regions';
import { styleColors, styledMap } from '../../citymaps/styles';
import { frameLines, ornament, softInk, textMetrics } from './common';
import type { OverviewSettings, Row } from '../../model';
import type { FontSpec } from '../../fonts';

/**
 * Übersichtsseite „Unsere Reise“: Karte mit kompletter Route, nummerierten Stationen,
 * kleinen Motiven und einer Legende aller Tage.
 */
export function renderOverview(rc: RC): void {
  const { ctx, safe, colors: c, fonts: F, u, project } = rc;
  fillBg(rc);
  paperGrain(rc);
  frameLines(rc, Math.min(rc.trim.w, rc.trim.h) * 0.03, softInk(rc, 0.4), u * 0.18, true, u * 0.8);
  const ov = project.overview;
  const rows = project.rows;
  /** Motiv der Station auf Karte und Legende: eigene Wahl auf der Übersicht, sonst das Hauptmotiv der Zeile */
  const iconOf = (r: Row): string | undefined => overviewIcon(ov, r);
  const stations = rows.filter((r) => r.lat != null && r.lon != null);
  const area = rc.other ? rc.trim : safe;
  const landscape = area.w / area.h > 1.15;

  // Bereiche
  let mapBox: Box, titleBox: Box, legendBox: Box;
  if (landscape) {
    const mw = area.w * 0.58;
    mapBox = { x: area.x + (rc.other ? area.w * 0.04 : 0), y: area.y + u * 2, w: mw, h: area.h - u * 4 };
    const rx = mapBox.x + mw + area.w * 0.04;
    const rw = area.x + area.w - rx - (rc.other ? area.w * 0.04 : 0);
    titleBox = { x: rx, y: area.y, w: rw, h: area.h * 0.3 };
    legendBox = { x: rx, y: area.y + area.h * 0.33, w: rw, h: area.h * 0.67 };
  } else {
    titleBox = { x: area.x, y: area.y, w: area.w, h: area.h * 0.17 };
    mapBox = { x: area.x, y: area.y + area.h * 0.19, w: area.w, h: area.h * 0.5 };
    legendBox = { x: area.x, y: area.y + area.h * 0.72, w: area.w, h: area.h * 0.28 };
  }

  // Titel
  const tcx = titleBox.x + titleBox.w / 2;
  const ts = fitSize(ctx, ov.title, F.script, titleBox.h * 0.62, titleBox.w);
  const mt = textMetrics(ctx, ov.title, F.script, ts);
  const tb = titleBox.y + titleBox.h * 0.12 + mt.asc;
  drawText(ctx, ov.title, tcx, tb, F.script, ts, { key: 'titel', align: 'center', color: c.ink });
  if (ov.subtitle) drawText(ctx, ov.subtitle, tcx, tb + mt.desc + u * 5, F.caps, u * 2.6, { key: 'untertitel', align: 'center', color: softInk(rc, 0.2), maxW: titleBox.w });
  ornament(ctx, tcx, tb + mt.desc + u * 9.5, u * 18, mix(c.a1, c.ink, 0.2), u * 0.22, 'leaf');

  // historische Karte als Grundlage (solange das Bild noch lädt: schlichte Karte)
  const region = ov.mapType ? REGION_MAP_MAP[ov.mapType] : undefined;
  const img = region ? mapImage(region.id) : null;
  const mapStyle = ov.mapStyle ?? defaultRegionStyle(region);
  const base: MapBase | undefined = region && img
    ? { image: styledMap(region, img, mapStyle, c), w: img.naturalWidth, h: img.naturalHeight, geo: georef(region) }
    : undefined;
  /** Bei historischer Karte: Stationen, Motive und Etiketten im Stil des Kupferstichs (Papier und Tinte des Kartenstils) */
  const engraved = base ? styleColors(mapStyle, c) : null;
  // Karte
  trackElement(ctx, 'obj', 'karte', 'Karte mit Stationen', mapBox, () => {
  const proj = drawMap(rc, {
    box: mapBox, zoom: ov.mapZoom, route: stations, frame: 'rect', showLabels: true, showFuture: false, noGroup: true,
    base, routeColor: base ? styleColors(mapStyle, c).ink : undefined,
  });

  // Nummern + Motive mit einfacher Kollisionsvermeidung
  const mmin = Math.min(mapBox.w, mapBox.h);
  const R = mmin * 0.026;
  const pts = stations.map((r) => ({ r, p: proj(r.lon!, r.lat!) }));
  const placed: Box[] = pts.map(({ p }) => ({ x: p[0] - R, y: p[1] - R, w: 2 * R, h: 2 * R }));
  const iconS = mmin * 0.085;
  const nameSize = mmin * 0.026;
  const labelSpec: FontSpec = engraved
    ? { family: 'Cormorant Garamond', weight: 700, style: 'italic', scale: 1.3 }
    : { family: 'Josefin Sans', weight: 700, tracking: 0.1 };
  const labels: { x: number; y: number; w: number; h: number; ax: number; ay: number; r: Row; px: number; py: number }[] = [];
  for (const { r, p } of pts) {
    const tw = textMetrics(ctx, r.place, labelSpec, nameSize).w * 1.1;
    const showIcon = ov.showMotifs && iconOf(r);
    const w = Math.max(tw, showIcon ? iconS : 0);
    const h = (showIcon ? iconS + nameSize * 0.4 : 0) + nameSize * 1.3;
    let best: { x: number; y: number; score: number } | null = null;
    for (const dist of [1.8, 3, 4.4, 6]) {
      for (let k = 0; k < 12; k++) {
        const a = (k / 12) * Math.PI * 2 + 0.3;
        const cxp = p[0] + Math.cos(a) * R * dist * 1.6;
        const cyp = p[1] + Math.sin(a) * R * dist;
        const b = { x: cxp - w / 2, y: cyp - h / 2, w, h };
        let score = dist * 0.6;
        for (const o of placed) score += overlap(b, o) / (R * R) * 3;
        if (b.x < mapBox.x || b.y < mapBox.y || b.x + b.w > mapBox.x + mapBox.w || b.y + b.h > mapBox.y + mapBox.h) score += 50;
        if (!best || score < best.score) best = { x: b.x, y: b.y, score };
      }
    }
    const b = { x: best!.x, y: best!.y, w, h };
    placed.push(b);
    labels.push({ ...b, ax: b.x + w / 2, ay: b.y + h / 2, r, px: p[0], py: p[1] });
  }
  ctx.save();
  // Hilfslinien (historische Karte: fein gepunktet wie auf alten Stichen)
  ctx.strokeStyle = engraved ? rgba(engraved.ink, 0.75) : rgba(c.ink, 0.45);
  ctx.lineWidth = engraved ? u * 0.1 : u * 0.12;
  if (engraved) ctx.setLineDash([u * 0.35, u * 0.45]);
  for (const l of labels) {
    ctx.beginPath();
    ctx.moveTo(l.px, l.py);
    ctx.lineTo(l.ax, l.ay);
    ctx.stroke();
  }
  ctx.setLineDash([]);
  // Etiketten
  for (const l of labels) {
    const box = { x: l.x - u * 0.8, y: l.y - u * 0.6, w: l.w + u * 1.6, h: l.h + u * 1.2 };
    if (engraved) cartouche(ctx, box, engraved.paper, engraved.ink, u);
    else {
      ctx.fillStyle = rgba(mix(c.bg, '#ffffff', 0.5), 0.85);
      roundRect(ctx, box.x, box.y, box.w, box.h, u * 1.2);
      ctx.fill();
    }
    const icon = ov.showMotifs ? iconOf(l.r) : undefined;
    if (icon) drawMotif(ctx, icon, l.x + l.w / 2, l.y + iconS / 2, iconS, engraved ? { colors: c, mono: engraved.ink, weight: 0.95 } : { colors: c, weight: 1.1 });
    drawText(ctx, l.r.place, l.x + l.w / 2, l.y + l.h - nameSize * 0.3, labelSpec, nameSize, { align: 'center', color: engraved ? engraved.ink : c.ink });
  }
  // Nummern
  for (const { r, p } of pts) {
    if (engraved) engravedBadge(ctx, p[0], p[1], R, String(r.day), engraved.paper, engraved.ink, u);
    else numberBadge(ctx, p[0], p[1], R, String(r.day), c.a4, mix(c.bg, '#ffffff', 0.7), c.ink, u);
  }
  ctx.restore();

  });

  // Legende
  trackElement(ctx, 'obj', 'legende', 'Legende', legendBox, () => drawLegend(rc, legendBox, rows, landscape, engraved, iconOf));
}

function drawLegend(rc: RC, b: Box, rows: Row[], landscape: boolean, engraved: { paper: string; ink: string } | null, iconOf: (r: Row) => string | undefined): void {
  const { ctx, colors: c, fonts: F, u } = rc;
  const cols = landscape ? 1 : 2;
  const perCol = Math.ceil(rows.length / cols);
  const lineH = Math.min(b.h / perCol, u * 6.5);
  const colW = b.w / cols;
  const R = lineH * 0.3;
  rows.forEach((r, i) => {
    const col = Math.floor(i / perCol), row = i % perCol;
    const x = b.x + col * colW;
    const y = b.y + row * lineH + lineH / 2;
    if (engraved) engravedBadge(ctx, x + R, y, R, String(r.day), engraved.paper, r.lat != null ? engraved.ink : mix(engraved.ink, engraved.paper, 0.5), u);
    else numberBadge(ctx, x + R, y, R, String(r.day), r.lat != null ? c.a4 : mix(c.ink, c.bg, 0.55), mix(c.bg, '#ffffff', 0.7), c.ink, u);
    const icon = iconOf(r);
    if (icon) drawMotif(ctx, icon, x + R * 2 + lineH * 0.55, y, lineH * 0.85, engraved ? { colors: c, mono: isDark(engraved.paper) ? c.ink : engraved.ink, weight: 1 } : { colors: c, weight: 1.2 });
    const tx = x + R * 2 + lineH * 1.15;
    const name = r.place || '…';
    const ns = lineH * 0.4;
    drawText(ctx, name, tx, y + ns * 0.1, F.display.family === 'Amatic SC' ? { family: 'DM Serif Display', weight: 400 } : F.display, ns, { color: c.ink, maxW: colW * 0.45 });
    const nw = Math.min(textMetrics(ctx, name, F.display, ns).w, colW * 0.45);
    if (r.subtitle) drawText(ctx, r.subtitle, tx + nw + u * 2, y + ns * 0.1, F.italic, ns * 0.85, { color: softInk(rc, 0.25), maxW: colW - (tx - x) - nw - u * 3 });
  });
}

function numberBadge(ctx: CanvasRenderingContext2D, x: number, y: number, R: number, text: string, fill: string, textCol: string, stroke: string, u: number): void {
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, R, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = Math.max(u * 0.15, R * 0.1);
  ctx.strokeStyle = stroke;
  ctx.stroke();
  drawText(ctx, text, x, y + R * 0.38, { family: 'Josefin Sans', weight: 700 }, R * 1.1, { align: 'center', color: textCol });
  ctx.restore();
}

/** Stationsnummer im Stil alter Karten: doppelter Ring in Tinte auf Papier, Ziffer in Antiqua. */
function engravedBadge(ctx: CanvasRenderingContext2D, x: number, y: number, R: number, text: string, paper: string, ink: string, u: number): void {
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, R, 0, Math.PI * 2);
  ctx.fillStyle = paper;
  ctx.fill();
  ctx.strokeStyle = ink;
  ctx.lineWidth = Math.max(u * 0.12, R * 0.08);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x, y, R * 0.8, 0, Math.PI * 2);
  ctx.lineWidth = Math.max(u * 0.05, R * 0.035);
  ctx.stroke();
  drawText(ctx, text, x, y + R * 0.36, { family: 'Playfair Display', weight: 700 }, R * 1.05, { align: 'center', color: ink });
  ctx.restore();
}

/** Kleine Kartusche: Papierfläche mit doppelter Rahmenlinie (wie Beschriftungsfelder auf alten Karten). */
function cartouche(ctx: CanvasRenderingContext2D, b: Box, paper: string, ink: string, u: number): void {
  ctx.save();
  ctx.fillStyle = rgba(paper, 0.9);
  ctx.fillRect(b.x, b.y, b.w, b.h);
  ctx.strokeStyle = ink;
  ctx.lineWidth = u * 0.1;
  ctx.strokeRect(b.x, b.y, b.w, b.h);
  ctx.lineWidth = u * 0.05;
  const i = u * 0.35;
  ctx.strokeRect(b.x + i, b.y + i, b.w - 2 * i, b.h - 2 * i);
  ctx.restore();
}

function overlap(a: Box, b: Box): number {
  const w = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
  const h = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
  return w > 0 && h > 0 ? w * h : 0;
}

/** Motiv einer Station auf der Übersicht: eigene Wahl (falls es das Motiv gibt), sonst das Hauptmotiv der Zeile. */
export function overviewIcon(ov: OverviewSettings, r: Row): string | undefined {
  const own = ov.icons?.[r.id];
  if (own && MOTIF_MAP[own]) return own;
  return r.motifs[0] && MOTIF_MAP[r.motifs[0]] ? r.motifs[0] : undefined;
}
