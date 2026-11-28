/** Layout „Editorial“: Magazin-Stil, große Serif-Kursive, Mini-Karte. */
import { pick, type Box, type RC } from '../core';
import { drawText, fitSize } from '../text';
import { fillBg, paperGrain } from '../texture';
import { drawMotif, trackElement } from '../../motifs/draw';
import type { FontSpec } from '../../fonts';
import { mix, rgba } from '../../palettes';
import { drawMap, routeFor } from '../map';
import { motifCluster, motifList, softInk, spreadCompanion, textMetrics } from './common';

/**
 * „Editorial“: Magazin-Stil mit großer Serif-Kursive, Rubrikzeile, Linien und Mini-Karte.
 */
export function renderEditorial(rc: RC): void {
  const { ctx, box, colors: c, fonts: F, rng: r, u, info, full, trim } = rc;
  fillBg(rc);
  const landscape = box.w / box.h > 1.15;
  const accentBlock = r() < 0.6;
  const motifs = motifList(rc);
  const italic: FontSpec = F.italic.family === 'Caveat' ? { family: 'Playfair Display', weight: 400, style: 'italic' } : F.italic;
  const serif: FontSpec = F.display.family === 'Amatic SC' ? { family: 'DM Serif Display', weight: 400 } : F.display;
  const caps: FontSpec = { family: 'Josefin Sans', weight: 600, tracking: 0.38, upper: true };
  const row0 = info.rows[0];
  const route = routeFor(rc);
  const showMap = row0?.showMap !== false && route.route.length > 0;

  // Spalten
  const colL: Box = landscape ? { x: box.x, y: box.y, w: box.w * 0.56, h: box.h } : { x: box.x, y: box.y, w: box.w, h: box.h * 0.56 };
  const colR: Box = landscape
    ? { x: box.x + box.w * 0.64, y: box.y, w: box.w * 0.36, h: box.h }
    : { x: box.x, y: box.y + box.h * 0.6, w: box.w, h: box.h * 0.4 };

  if (accentBlock) {
    ctx.fillStyle = mix(c.bg, c.a2, 0.32);
    if (landscape) {
      const x0 = colR.x - box.w * 0.035;
      const right = rc.other && rc.format.spreadTextSide === 'left' ? trim.w / 2 : full.x + full.w;
      ctx.fillRect(x0, full.y, right - x0, full.h);
    } else {
      const y0 = colR.y - box.h * 0.03;
      ctx.fillRect(full.x, y0, full.w, full.y + full.h - y0);
    }
  }
  paperGrain(rc);

  // Rubrikzeile
  trackElement(ctx, 'obj', 'rubrik', 'Rubrikzeile', { x: colL.x, y: box.y, w: landscape ? colL.w : box.w, h: u * 6 }, () => {
  const ry = box.y + u * 2.6;
  const kap = info.day ? `Kapitel ${String(info.day).padStart(2, '0')}` : 'Kapitel';
  drawText(ctx, kap, colL.x, ry, caps, u * 2.2, { color: c.ink });
  const reg = [info.region, info.country].filter(Boolean).join(' · ');
  drawText(ctx, reg || 'Italia', landscape ? colL.x + colL.w : box.x + box.w, ry, caps, u * 2.2, { align: 'right', color: softInk(rc, 0.3) });
  ctx.strokeStyle = c.ink;
  ctx.lineWidth = u * 0.16;
  ctx.beginPath();
  ctx.moveTo(colL.x, ry + u * 2.2);
  ctx.lineTo(landscape ? colL.x + colL.w : box.x + box.w, ry + u * 2.2);
  ctx.stroke();
  ctx.lineWidth = u * 0.06;
  ctx.beginPath();
  ctx.moveTo(colL.x, ry + u * 2.9);
  ctx.lineTo(landscape ? colL.x + colL.w : box.x + box.w, ry + u * 2.9);
  ctx.stroke();

  });

  // Titel (ggf. zweizeilig)
  const maxW = colL.w;
  const single = fitSize(ctx, info.title, italic, box.h * (landscape ? 0.26 : 0.2), maxW);
  let lines = [info.title];
  let tsize = single;
  if (single < box.h * 0.15 && info.title.includes(' ')) {
    const words = info.title.split(' ');
    let best = { lines, size: single };
    for (let i = 1; i < words.length; i++) {
      const l = [words.slice(0, i).join(' '), words.slice(i).join(' ')];
      const s = Math.min(...l.map((t) => fitSize(ctx, t, italic, box.h * 0.24, maxW)));
      if (s > best.size) best = { lines: l, size: s };
    }
    lines = best.lines;
    tsize = best.size;
  }
  const lm = lines.map((l) => textMetrics(ctx, l, italic, tsize));
  const lineH = tsize * 0.98;
  const blockTop = landscape ? box.y + box.h * 0.2 : box.y + box.h * 0.1;
  // große Kapitelnummer zart hinter dem Titel
  if (info.day) {
    drawText(ctx, String(info.day).padStart(2, '0'), colL.x + colL.w, blockTop + tsize * 0.55, F.number, tsize * 1.25, {
      align: 'right', color: rgba(c.a1, 0.16),
    });
  }
  let y = blockTop + lm[0].asc;
  lines.forEach((l, i) => {
    drawText(ctx, l, colL.x - tsize * 0.02, y, italic, tsize, { key: 'titel', color: c.ink });
    if (i < lines.length - 1) y += lineH;
  });
  y += lm[lm.length - 1].desc + u * 4;
  ctx.strokeStyle = c.a4;
  ctx.lineWidth = u * 0.5;
  ctx.beginPath();
  ctx.moveTo(colL.x, y);
  ctx.lineTo(colL.x + u * 12, y);
  ctx.stroke();
  y += u * 7;
  if (info.subtitle) {
    const ss = fitSize(ctx, info.subtitle, serif, u * 5.4, maxW);
    drawText(ctx, info.subtitle, colL.x, y, serif, ss, { key: 'untertitel', color: c.ink });
    y += u * 6.5;
  }
  const meta = [info.date, info.coords].filter(Boolean).join('  ·  ');
  if (meta) drawText(ctx, meta, colL.x, y, caps, u * 1.9, { key: 'koordinaten', color: softInk(rc, 0.3), maxW });

  // Motiv-Vignette unten links
  const vs = landscape ? Math.min(box.h * 0.22, colL.w * 0.3) : Math.min(colR.h * 0.6, box.w * 0.3);
  const style = { colors: c, offset: 1.4 };
  if (landscape) {
    drawMotif(ctx, motifs[0], colL.x + vs / 2, box.y + box.h - vs / 2, vs, style);
    motifs.slice(1, 3).forEach((id, i) => drawMotif(ctx, id, colL.x + vs * (1.25 + i * 0.75), box.y + box.h - vs * 0.32, vs * 0.55, style));
  }

  // rechte Spalte: Karte mit Bildunterschrift
  if (landscape) {
    const mw = colR.w;
    const mh = Math.min(box.h * 0.78, mw * 1.08);
    const mb: Box = { x: colR.x, y: box.y + (box.h - mh) * 0.42, w: mw, h: mh };
    if (showMap) {
      drawMap(rc, { box: mb, zoom: row0.mapZoom, route: route.route, doneUntil: route.doneUntil, current: route.current, frame: 'rect', labelCurrent: true, showFuture: false });
      drawText(ctx, `Karte · ${zoomName(row0.mapZoom, info.region)}`, mb.x, mb.y + mb.h + u * 4, caps, u * 1.8, { color: softInk(rc, 0.25) });
    } else {
      motifCluster(rc, colR.x + colR.w / 2, box.y + box.h * 0.42, colR.w * 0.62, motifs.slice(1).concat(motifs[0]), style, 'row', r, 3);
    }
  } else {
    const mw = box.w * 0.52, mh = colR.h * 0.92;
    const mb: Box = { x: box.x + box.w - mw, y: colR.y + (colR.h - mh) / 2, w: mw, h: mh };
    if (showMap) {
      drawMap(rc, { box: mb, zoom: row0.mapZoom, route: route.route, doneUntil: route.doneUntil, current: route.current, frame: 'rect', labelCurrent: true });
      drawText(ctx, `Karte · ${zoomName(row0.mapZoom, info.region)}`, mb.x, mb.y + mb.h + u * 3.5, caps, u * 1.7, { color: softInk(rc, 0.25) });
    }
    const left = showMap ? box.x + (box.w - mw) / 2 - u * 2 : box.x + box.w / 2;
    motifCluster(rc, left, colR.y + colR.h * 0.42, Math.min(vs, (box.w - mw) * 0.6), motifs, style, 'row', r, 2);
  }
  spreadCompanion(rc, { style, preferMap: false });
  void pick;
}

function zoomName(z: string, region: string): string {
  if (z === 'land') return 'Italien';
  if (z === 'region') return 'Ligurien & Toskana';
  return region || 'Region';
}
