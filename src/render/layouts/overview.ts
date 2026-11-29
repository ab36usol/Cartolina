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
import { APPROACH_MAP, type ApproachRoute } from '../../data/approach';
import type { Proj } from '../map';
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
  // Stationen auf der Karte (ausgeblendete stehen nur in der Legende)
  const stations = rows.filter((r) => r.lat != null && r.lon != null && !ov.hidden?.includes(r.id));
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

  const mmin = Math.min(mapBox.w, mapBox.h);
  const R = mmin * 0.026;
  const ink = engraved ? engraved.ink : c.ink;
  // An- und Abreiseweg von außerhalb der Karte (z. B. über den Brenner)
  const approach = ov.approach ? APPROACH_MAP[ov.approach] : undefined;
  const approachPath = approach && stations.length ? drawApproach(rc, mapBox, proj, approach, stations, ink, engraved ? engraved.paper : c.bg, labelFont(engraved), mmin * 0.026) : [];

  // Nummern + Motive mit einfacher Kollisionsvermeidung – lieber übersichtlich als vollständig:
  // - Liegen mindestens drei Tage am selben Ort, ist das die Unterkunft: ein Haus-Zeichen statt vieler Nummern
  //   (die Tage stehen weiter in der Legende).
  // - Nahe beieinanderliegende Stationen teilen sich ein Etikett; ihre Nummern weichen einander aus.
  const at = stations.map((r) => proj(r.lon!, r.lat!));
  const home = homeGroup(at, R);
  const homeP = home ? at[home[0]] : null;
  const shown = stations.map((_, i) => i).filter((i) => !home?.includes(i));
  const spread = spreadBadges([...(homeP ? [homeP] : []), ...shown.map((i) => at[i])], R, homeP ? 1 : 0);
  const badgeAt = new Map<number, [number, number]>(shown.map((i, k) => [i, spread[k + (homeP ? 1 : 0)]]));
  const groups = groupByPlace(shown.map((i) => at[i]), R, 2.6).map((g) => g.map((k) => shown[k]));
  const placed: Box[] = [...badgeAt.values()].map((p) => ({ x: p[0] - R, y: p[1] - R, w: 2 * R, h: 2 * R }));
  if (homeP) placed.push({ x: homeP[0] - R * 1.2, y: homeP[1] - R * 1.2, w: R * 2.4, h: R * 2.4 });
  const iconS = mmin * 0.085;
  const nameSize = mmin * 0.026;
  const labelSpec = labelFont(engraved);
  /** Eintrag im Etikett: Motiv und Name, Lage relativ zur linken oberen Ecke des Etiketts */
  interface Cell { text: string; icon?: string; ns: number; is: number; w: number; h: number; dx: number; dy: number }
  const labels: { x: number; y: number; w: number; h: number; ax: number; ay: number; px: number; py: number; cells: Cell[] }[] = [];
  // Punkte des Anreisewegs als kleine Hindernisse: Etiketten sollen ihn nicht verdecken
  const avoid: Box[] = approachPath.map(([x, y]) => ({ x: x - R * 0.4, y: y - R * 0.4, w: R * 0.8, h: R * 0.8 }));
  const entries: { p: [number, number]; ring: number; items: { text: string; icon?: string }[] }[] = groups.map((g) => {
    const p = at[g[0]];
    return {
      p, ring: Math.max(0, ...g.map((i) => Math.hypot(badgeAt.get(i)![0] - p[0], badgeAt.get(i)![1] - p[1]))),
      items: g.map((i) => ({ text: stations[i].place, icon: ov.showMotifs ? iconOf(stations[i]) : undefined })),
    };
  });
  if (homeP) entries.push({ p: homeP, ring: R * 0.2, items: [{ text: 'Unterkunft', icon: ov.showMotifs ? homeIcon(ov) : undefined }] });
  for (const { p: [px, py], ring, items } of entries) {
    const multi = items.length > 1;
    const ns = multi ? nameSize * 0.85 : nameSize;
    const is = multi ? iconS * 0.8 : iconS;
    const cells: Cell[] = items.map(({ text, icon }) => ({ text, icon, ns, is, w: Math.max(textMetrics(ctx, text, labelSpec, ns).w * 1.1, icon ? is : 0), h: 0, dx: 0, dy: 0 }));
    const ch = (cells.some((cl) => cl.icon) ? is + ns * 0.4 : 0) + ns * 1.3;
    // in Reihen zu höchstens drei (vier als 2 × 2), jede Reihe mittig
    const cols = items.length === 4 ? 2 : Math.min(3, items.length);
    const gap = u * 2.6;
    const rowsOf: Cell[][] = [];
    cells.forEach((cl, i) => (i % cols ? rowsOf[rowsOf.length - 1].push(cl) : rowsOf.push([cl])));
    const rowW = rowsOf.map((row) => row.reduce((sum, cl) => sum + cl.w, 0) + (row.length - 1) * gap);
    const w = Math.max(...rowW);
    const h = rowsOf.length * ch + (rowsOf.length - 1) * gap * 0.4;
    rowsOf.forEach((row, ri) => {
      let x = (w - rowW[ri]) / 2;
      for (const cl of row) {
        cl.dx = x; cl.dy = ri * (ch + gap * 0.4); cl.h = ch;
        x += cl.w + gap;
      }
    });
    let best: { x: number; y: number; score: number } | null = null;
    for (const dist of [1.8, 3, 4.4, 6]) {
      for (let k = 0; k < 12; k++) {
        const a = (k / 12) * Math.PI * 2 + 0.3;
        const cxp = px + Math.cos(a) * (R * dist * 1.6 + ring + Math.max(0, w / 2 - R * 1.6));
        const cyp = py + Math.sin(a) * (R * dist + ring + Math.max(0, h / 2 - R));
        const b = { x: cxp - w / 2, y: cyp - h / 2, w, h };
        let score = dist * 0.6;
        for (const o of placed) score += overlap(b, o) / (R * R) * 3;
        for (const o of avoid) score += overlap(b, o) / (R * R) * 1.5;
        if (b.x < mapBox.x || b.y < mapBox.y || b.x + b.w > mapBox.x + mapBox.w || b.y + b.h > mapBox.y + mapBox.h) score += 50;
        if (!best || score < best.score) best = { x: b.x, y: b.y, score };
      }
    }
    const b = { x: best!.x, y: best!.y, w, h };
    placed.push(b);
    labels.push({ ...b, ax: b.x + w / 2, ay: b.y + h / 2, px, py, cells });
  }
  ctx.save();
  // Hilfslinien (historische Karte: fein gepunktet wie auf alten Stichen); auch zu ausgewichenen Nummern
  ctx.strokeStyle = engraved ? rgba(engraved.ink, 0.75) : rgba(c.ink, 0.45);
  ctx.lineWidth = engraved ? u * 0.1 : u * 0.12;
  if (engraved) ctx.setLineDash([u * 0.35, u * 0.45]);
  const line = (x0: number, y0: number, x1: number, y1: number) => { ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); };
  for (const l of labels) line(l.px, l.py, l.ax, l.ay);
  badgeAt.forEach((p, i) => { if (Math.hypot(p[0] - at[i][0], p[1] - at[i][1]) > R * 0.6) line(at[i][0], at[i][1], p[0], p[1]); });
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
    for (const cl of l.cells) {
      const x = l.x + cl.dx + cl.w / 2, y0 = l.y + cl.dy;
      if (cl.icon) drawMotif(ctx, cl.icon, x, y0 + cl.is / 2, cl.is, engraved ? { colors: c, mono: engraved.ink, weight: 0.95 } : { colors: c, weight: 1.1 });
      drawText(ctx, cl.text, x, y0 + cl.h - cl.ns * 0.3, labelSpec, cl.ns, { align: 'center', color: engraved ? engraved.ink : c.ink });
    }
  }
  // Unterkunft und Nummern
  if (homeP) houseBadge(ctx, homeP[0], homeP[1], R * 1.15, engraved ? engraved.paper : c.a4, engraved ? engraved.ink : mix(c.bg, '#ffffff', 0.7), engraved ? engraved.ink : c.ink, u, !!engraved);
  badgeAt.forEach((p, i) => {
    const r = stations[i];
    if (engraved) engravedBadge(ctx, p[0], p[1], R, String(r.day), engraved.paper, engraved.ink, u);
    else numberBadge(ctx, p[0], p[1], R, String(r.day), c.a4, mix(c.bg, '#ffffff', 0.7), c.ink, u);
  });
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

/** Schrift der Ortsnamen auf der Karte (historische Karte: kursiv wie auf alten Stichen) */
function labelFont(engraved: { paper: string; ink: string } | null): FontSpec {
  return engraved
    ? { family: 'Cormorant Garamond', weight: 700, style: 'italic', scale: 1.3 }
    : { family: 'Josefin Sans', weight: 700, tracking: 0.1 };
}

/** Unterkunft: die größte Gruppe von mindestens drei Stationen am selben Ort (Indizes) oder null. */
export function homeGroup(pts: [number, number][], R: number): number[] | null {
  let best: number[] | null = null;
  for (const g of groupByPlace(pts, R)) if (g.length >= 3 && (!best || g.length > best.length)) best = g;
  return best;
}

/** Stationen gruppieren, die (fast) am selben Ort bzw. bis `near` × R nah beieinander liegen (Indizes, in Tabellenreihenfolge). */
export function groupByPlace(pts: [number, number][], R: number, near = 0.8): number[][] {
  const groups: number[][] = [];
  pts.forEach((p, i) => {
    const g = groups.find((gr) => Math.hypot(pts[gr[0]][0] - p[0], pts[gr[0]][1] - p[1]) < R * near);
    if (g) g.push(i);
    else groups.push([i]);
  });
  return groups;
}

/**
 * Lage der Nummern: Stationen am selben Ort als Kranz um den Ort, danach weichen sich alle Nummern so weit aus,
 * dass keine eine andere verdeckt (feste Zahl von Schritten, damit das Ergebnis immer gleich ist).
 */
export function spreadBadges(pts: [number, number][], R: number, fixed = 0): [number, number][] {
  const out = pts.map((p) => [p[0], p[1]] as [number, number]);
  for (const g of groupByPlace(pts, R)) {
    if (g.length < 2 || g[0] < fixed) continue;
    const [cx, cy] = pts[g[0]];
    const rr = (R * 1.12) / Math.sin(Math.PI / g.length);
    g.forEach((i, k) => {
      const a = -Math.PI / 2 + (k / g.length) * Math.PI * 2;
      out[i] = [cx + Math.cos(a) * rr, cy + Math.sin(a) * rr];
    });
  }
  const min = R * 2.15;
  for (let it = 0; it < 60; it++) {
    let moved = false;
    for (let i = 0; i < out.length; i++) {
      for (let j = i + 1; j < out.length; j++) {
        let dx = out[j][0] - out[i][0], dy = out[j][1] - out[i][1];
        let d = Math.hypot(dx, dy);
        if (d >= min) continue;
        if (d < 1e-6) { dx = 1; dy = 0; d = 1; }
        if (j < fixed) continue;
        // feste Punkte (die ersten `fixed`) bleiben stehen, der andere weicht ganz aus
        const push = i < fixed ? min - d : (min - d) / 2;
        if (i >= fixed) { out[i][0] -= (dx / d) * push; out[i][1] -= (dy / d) * push; }
        out[j][0] += (dx / d) * push; out[j][1] += (dy / d) * push;
        moved = true;
      }
    }
    if (!moved) break;
  }
  return out;
}

/** Schnittpunkt einer Strecke von außen (a) nach innen (b) mit dem Rand der Box. */
function edgePoint(a: [number, number], b: [number, number], box: Box): [number, number] {
  let t = 0;
  const d = [b[0] - a[0], b[1] - a[1]];
  const lim = [[box.x, box.x + box.w], [box.y, box.y + box.h]];
  for (let k = 0; k < 2; k++) {
    if (Math.abs(d[k]) < 1e-9) continue;
    for (const v of lim[k]) {
      const tt = (v - a[k]) / d[k];
      if (tt <= 0 || tt >= 1) continue;
      const o = a[1 - k] + tt * d[1 - k];
      if (o >= lim[1 - k][0] && o <= lim[1 - k][1]) t = Math.max(t, tt);
    }
  }
  return [a[0] + d[0] * t, a[1] + d[1] * t];
}

/**
 * An- und Abreiseweg: Straßenverlauf von außerhalb bis zur ersten (Hinweg) bzw. letzten Station (Rückweg),
 * mit Beschriftung dort, wo die Linie den Kartenrand erreicht. Liefert Punkte entlang der Linie.
 */
function drawApproach(rc: RC, box: Box, proj: Proj, a: ApproachRoute, stations: Row[], ink: string, paper: string, font: FontSpec, size: number): [number, number][] {
  const { ctx, u } = rc;
  const first = stations[0], last = stations[stations.length - 1];
  const ends = [first];
  if (Math.hypot(first.lon! - last.lon!, first.lat! - last.lat!) > 0.01) ends.push(last);
  ctx.save();
  ctx.beginPath();
  ctx.rect(box.x, box.y, box.w, box.h);
  ctx.clip();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const paths = ends.map((end) => [...a.points.map(([lon, lat]) => proj(lon, lat)), proj(end.lon!, end.lat!)]);
  const stroke = () => paths.forEach((xy) => {
    ctx.beginPath();
    xy.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.stroke();
  });
  // heller Rand, damit die Linie auch auf bunten Karten lesbar bleibt
  ctx.strokeStyle = rgba(paper, 0.75);
  ctx.lineWidth = u * 0.95;
  stroke();
  ctx.strokeStyle = rgba(ink, 0.85);
  ctx.lineWidth = u * 0.34;
  ctx.setLineDash([u * 1.6, u * 0.7, u * 0.25, u * 0.7]);
  stroke();
  ctx.setLineDash([]);
  // Eintrittspunkt am Kartenrand
  const xy = [...a.points.map(([lon, lat]) => proj(lon, lat)), proj(first.lon!, first.lat!)];
  const inside = (p: [number, number]) => p[0] > box.x && p[0] < box.x + box.w && p[1] > box.y && p[1] < box.y + box.h;
  const i = xy.findIndex(inside);
  if (i > 0) {
    const e = edgePoint(xy[i - 1], xy[i], box);
    const dx = xy[i - 1][0] - xy[i][0], dy = xy[i - 1][1] - xy[i][1];
    const len = Math.hypot(dx, dy) || 1;
    const ox = dx / len, oy = dy / len; // Richtung nach außen
    // Beschriftung kurz hinter dem Rand neben der Linie, zur Kartenmitte hin
    const ax = e[0] - ox * size * 2, ay = e[1] - oy * size * 2;
    const ts = size * 0.95;
    const tw = textMetrics(ctx, a.label, font, ts).w;
    const toRight = ax < box.x + box.w / 2;
    const tx = Math.min(box.x + box.w - size * 0.8 - tw, Math.max(box.x + size * 0.8, toRight ? ax + size * 0.9 : ax - size * 0.9 - tw));
    const ty = Math.min(box.y + box.h - size * 0.6, Math.max(box.y + size * 1.4, ay + ts * 0.35));
    drawText(ctx, a.label, tx, ty, font, ts, {
      decor: true, align: 'left', color: ink,
      stroke: { color: rgba(paper, 0.85), width: size * 0.3 },
    });
  }
  ctx.restore();
  // Punkte entlang der Linie (in der Karte), damit die Etiketten ihr ausweichen können
  const samples: [number, number][] = [];
  for (const xy of paths) {
    for (let k = 1; k < xy.length; k++) {
      const [x0, y0] = xy[k - 1], [x1, y1] = xy[k];
      const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / size));
      for (let j = 0; j < n; j++) {
        const p: [number, number] = [x0 + ((x1 - x0) * j) / n, y0 + ((y1 - y0) * j) / n];
        if (inside(p)) samples.push(p);
      }
    }
  }
  return samples;
}

/** Zeichen der Unterkunft: Kreis wie die Nummern, darin ein kleines Haus. */
function houseBadge(ctx: CanvasRenderingContext2D, x: number, y: number, R: number, fill: string, fg: string, ink: string, u: number, engraved: boolean): void {
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, R, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = u * 0.22;
  ctx.strokeStyle = ink;
  ctx.stroke();
  if (engraved) {
    ctx.beginPath();
    ctx.arc(x, y, R * 0.8, 0, Math.PI * 2);
    ctx.lineWidth = u * 0.1;
    ctx.stroke();
  }
  const s = R * 0.5;
  ctx.beginPath();
  ctx.moveTo(x - s * 1.05, y - s * 0.05);
  ctx.lineTo(x, y - s * 0.95);
  ctx.lineTo(x + s * 1.05, y - s * 0.05);
  ctx.lineTo(x + s * 0.72, y - s * 0.05);
  ctx.lineTo(x + s * 0.72, y + s * 0.8);
  ctx.lineTo(x + s * 0.2, y + s * 0.8);
  ctx.lineTo(x + s * 0.2, y + s * 0.3);
  ctx.lineTo(x - s * 0.2, y + s * 0.3);
  ctx.lineTo(x - s * 0.2, y + s * 0.8);
  ctx.lineTo(x - s * 0.72, y + s * 0.8);
  ctx.lineTo(x - s * 0.72, y - s * 0.05);
  ctx.closePath();
  ctx.fillStyle = fg;
  ctx.fill();
  ctx.restore();
}

/** Voreingestelltes Motiv der Unterkunft */
export const DEFAULT_HOME_ICON = 'villa_toskana';

/** Motiv der Unterkunft auf der Übersicht: eigene Wahl (falls es das Motiv gibt), sonst die Villa. */
export function homeIcon(ov: OverviewSettings): string {
  return ov.homeIcon && MOTIF_MAP[ov.homeIcon] ? ov.homeIcon : DEFAULT_HOME_ICON;
}
