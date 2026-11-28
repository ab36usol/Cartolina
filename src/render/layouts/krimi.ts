/** Layout „Krimi“: Noir-Stil, Schreibmaschine, Akte „STRENG GEHEIM“. */
import { pick, rnd, type Box, type RC } from '../core';
import { drawText, fitSize } from '../text';
import { erodeStamp, fillBg, paperGrain, vignette, withLayer } from '../texture';
import { drawMotif, occupyRect, trackElement } from '../../motifs/draw';
import type { FontSpec } from '../../fonts';
import { mix, rgba } from '../../palettes';
import { motifList, spreadCompanion } from './common';

const TYPE: FontSpec = { family: 'Special Elite', weight: 400 };
const TYPE_CAPS: FontSpec = { family: 'Special Elite', weight: 400, tracking: 0.14, upper: true };
const HAND: FontSpec = { family: 'Caveat', weight: 600 };

/**
 * „Krimi“: dunkler Noir-Stil, Akte mit Schreibmaschinentext, Stempel „STRENG GEHEIM“, Fingerabdruck.
 */
export function renderKrimi(rc: RC): void {
  const { ctx, box, full, colors: c, rng: r, u, info } = rc;
  fillBg(rc);
  // Lichtkegel einer Schreibtischlampe
  const lx = box.x + box.w * 0.42, ly = box.y + box.h * 0.32;
  const lg = ctx.createRadialGradient(lx, ly, 0, lx, ly, Math.max(full.w, full.h) * 0.75);
  lg.addColorStop(0, rgba(mix(c.a2, '#ffffff', 0.2), 0.32));
  lg.addColorStop(0.5, rgba(c.a2, 0.08));
  lg.addColorStop(1, rgba(c.a2, 0));
  ctx.fillStyle = lg;
  ctx.fillRect(full.x, full.y, full.w, full.h);
  paperGrain(rc);

  const landscape = box.w / box.h > 1.2;
  const motifs = motifList(rc);
  const paperCol = mix(c.a2, '#fbf6ea', 0.72);
  const typeCol = mix(c.bg, '#000000', 0.1);
  const red = c.a1;

  // Großes Fragezeichen im Hintergrund
  drawText(ctx, '?', box.x + box.w * (landscape ? 0.9 : 0.85), box.y + box.h * 0.62, TYPE, box.h * 0.75, { key: 'fragezeichen', align: 'center', color: rgba(c.ink, 0.05) });

  // Akte
  const fw = landscape ? box.w * 0.6 : box.w * 0.92;
  const fh = landscape ? box.h * 0.88 : box.h * 0.66;
  const fx = landscape ? box.x + box.w * 0.06 : box.x + (box.w - fw) / 2;
  const fy = landscape ? box.y + box.h * 0.08 : box.y + box.h * 0.06;
  const frot = rnd(r, -3.5, -1.5);
  trackElement(ctx, 'obj', 'akte', 'Akte', { x: fx, y: fy - fh * 0.07, w: fw, h: fh * 1.07 }, () => {
  ctx.save();
  ctx.translate(fx + fw / 2, fy + fh / 2);
  ctx.rotate((frot * Math.PI) / 180);
  ctx.translate(-fw / 2, -fh / 2);
  // Schatten
  ctx.fillStyle = rgba('#000000', 0.45);
  ctx.filter = `blur(${Math.max(1, u * 1.5 * rc.pxPerMm)}px)`;
  ctx.fillRect(u * 1.5, u * 2, fw, fh);
  ctx.filter = 'none';
  // Reiter
  const tabW = fw * 0.34, tabH = fh * 0.07;
  ctx.fillStyle = mix(c.a2, '#000000', 0.08);
  ctx.beginPath();
  ctx.moveTo(fw * 0.06, 0);
  ctx.lineTo(fw * 0.06 + tabH * 0.6, -tabH);
  ctx.lineTo(fw * 0.06 + tabW - tabH * 0.6, -tabH);
  ctx.lineTo(fw * 0.06 + tabW, 0);
  ctx.fill();
  drawText(ctx, `Akte Nr. ${String(info.day || 0).padStart(2, '0')}`, fw * 0.06 + tabW / 2, -tabH * 0.3, TYPE_CAPS, tabH * 0.48, { align: 'center', color: typeCol });
  // Mappe
  occupyRect(ctx, 0, -tabH, fw, fh + tabH);
  ctx.fillStyle = c.a2;
  ctx.fillRect(0, 0, fw, fh);
  ctx.strokeStyle = rgba('#000000', 0.18);
  ctx.lineWidth = u * 0.2;
  ctx.strokeRect(0, 0, fw, fh);
  // Kaffeerand
  coffeeRing(ctx, fw * rnd(r, 0.72, 0.86), fh * rnd(r, 0.12, 0.25), fw * 0.09, u, r);

  // Blatt Papier
  const px = fw * 0.06, py = fh * 0.06, pw = fw * 0.86, ph = fh * 0.88;
  ctx.save();
  ctx.translate(px + pw / 2, py + ph / 2);
  ctx.rotate((rnd(r, 1, 2.5) * Math.PI) / 180);
  ctx.translate(-pw / 2, -ph / 2);
  ctx.fillStyle = rgba('#000000', 0.18);
  ctx.fillRect(u * 0.6, u * 0.8, pw, ph);
  ctx.fillStyle = paperCol;
  ctx.fillRect(0, 0, pw, ph);
  // Zeilen der Schreibmaschine
  const m = pw * 0.08;
  let y = ph * 0.12;
  const small = Math.min(pw, ph) * 0.034;
  drawText(ctx, 'Ermittlungsakte · vertraulich', m, y, TYPE_CAPS, small, { color: typeCol });
  y += small * 0.8;
  ctx.strokeStyle = rgba(typeCol, 0.7);
  ctx.lineWidth = u * 0.15;
  ctx.beginPath(); ctx.moveTo(m, y); ctx.lineTo(pw - m, y); ctx.stroke();
  const ts = fitSize(ctx, info.title, TYPE, ph * 0.13, pw - 2 * m);
  y += ts * 1.05;
  drawText(ctx, info.title, m, y, TYPE, ts, { key: 'titel', color: typeCol });
  if (info.subtitle) {
    y += ts * 0.62;
    drawText(ctx, info.subtitle, m, y, TYPE, ts * 0.42, { key: 'untertitel', color: red, maxW: pw - 2 * m });
  }
  y += small * 2.4;
  const fields: [string, string][] = [
    ['Fall', `Tag ${info.day}`],
    ['Datum', info.date],
    ['Tatort', [info.region, info.country].filter(Boolean).join(', ') || 'Italia'],
    ['Verdächtige', 'alle am Tisch'],
    ['Status', 'ungeklärt'],
  ];
  for (const [k, v] of fields) {
    drawText(ctx, `${k}:`, m, y, TYPE, small * 1.1, { color: rgba(typeCol, 0.75) });
    drawText(ctx, v, m + pw * 0.3, y, TYPE, small * 1.1, { color: typeCol, maxW: pw * 0.55 });
    ctx.strokeStyle = rgba(typeCol, 0.25);
    ctx.lineWidth = u * 0.08;
    ctx.beginPath(); ctx.moveTo(m + pw * 0.3, y + small * 0.4); ctx.lineTo(pw - m, y + small * 0.4); ctx.stroke();
    y += small * 2.1;
  }
  // Fingerabdruck auf dem Papier
  drawMotif(ctx, 'fingerabdruck', pw * 0.8, ph * 0.8, Math.min(pw, ph) * 0.3, { colors: c, mono: rgba(typeCol, 0.5), weight: 0.9 }, -18);
  // Büroklammer
  paperClip(ctx, pw * 0.82, -ph * 0.03, u * 3.2, ph * 0.16);
  ctx.restore();

  ctx.restore();
  });

  // Stempel STRENG GEHEIM
  const sw = fw * 0.6, sh = fh * 0.12;
  const scx = fw * 0.55, scy = fh * 0.62;

  // Stempel als eigene Ebene (mit Textur) – in Seitenkoordinaten berechnen
  const ang = ((frot - 13) * Math.PI) / 180;
  const cosF = Math.cos((frot * Math.PI) / 180), sinF = Math.sin((frot * Math.PI) / 180);
  const sx = fx + fw / 2 + (scx - fw / 2) * cosF - (scy - fh / 2) * sinF;
  const sy = fy + fh / 2 + (scx - fw / 2) * sinF + (scy - fh / 2) * cosF;
  const lb: Box = { x: sx - sw * 0.65, y: sy - sw * 0.4, w: sw * 1.3, h: sw * 0.8 };
  trackElement(ctx, 'obj', 'geheim', 'Stempel „STRENG GEHEIM“', { x: sx - sw / 2, y: sy - sw * 0.2, w: sw, h: sw * 0.4 }, () => {
  ctx.save();
  ctx.globalAlpha = 0.9;
  withLayer(rc, lb, (g) => {
    g.translate(sx, sy);
    g.rotate(ang);
    g.strokeStyle = red;
    g.lineWidth = sh * 0.09;
    g.strokeRect(-sw / 2, -sh / 2, sw, sh);
    g.lineWidth = sh * 0.035;
    g.strokeRect(-sw / 2 + sh * 0.14, -sh / 2 + sh * 0.14, sw - sh * 0.28, sh - sh * 0.28);
    drawText(g, 'STRENG GEHEIM', 0, sh * 0.2, { family: 'Bebas Neue', weight: 400, tracking: 0.12 }, sh * 0.62, { align: 'center', color: red, maxW: sw * 0.84 });
  }, (cv) => erodeStamp(cv, rc.seed + 11, 1.2));
  ctx.restore();
  });

  // Lupe und Polaroid mit Beweisstück
  const side: Box = landscape
    ? { x: box.x + box.w * 0.68, y: box.y, w: box.w * 0.32, h: box.h }
    : { x: box.x, y: box.y + box.h * 0.74, w: box.w, h: box.h * 0.26 };
  const evidence = motifs.find((m) => m !== 'fingerabdruck' && m !== 'lupe' && m !== 'fragezeichen') ?? 'kerzenleuchter';
  const pw2 = landscape ? side.w * 0.72 : side.h * 0.85;
  const pcx = landscape ? side.x + side.w * 0.52 : side.x + side.w * 0.72;
  const pcy = landscape ? side.y + side.h * 0.3 : side.y + side.h * 0.5;
  polaroid(rc, pcx, pcy, pw2, evidence, rnd(r, 4, 9), pick(r, ['Beweisstück A', 'Indiz Nr. 1', 'Tatwerkzeug?']));
  const lupeSize = landscape ? side.w * 0.75 : side.h * 0.9;
  drawMotif(ctx, 'lupe', landscape ? side.x + side.w * 0.5 : side.x + side.w * 0.25, landscape ? side.y + side.h * 0.76 : side.y + side.h * 0.5, lupeSize,
    { colors: { ...c, bg: c.bg, a3: mix(c.a2, '#6b4a2b', 0.4) }, weight: 1 }, -20);

  vignette(rc, 0.55);
  spreadCompanion(rc, { style: { colors: c } });
}

function coffeeRing(ctx: CanvasRenderingContext2D, x: number, y: number, rad: number, u: number, r: () => number): void {
  ctx.save();
  for (let i = 0; i < 3; i++) {
    ctx.strokeStyle = rgba('#5a3a1a', 0.12 + r() * 0.08);
    ctx.lineWidth = u * (0.5 + r() * 0.8);
    ctx.beginPath();
    const start = r() * Math.PI * 2;
    ctx.arc(x + (r() - 0.5) * u, y + (r() - 0.5) * u, rad * (0.96 + r() * 0.06), start, start + Math.PI * (1.4 + r() * 0.6));
    ctx.stroke();
  }
  ctx.restore();
}

function paperClip(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number): void {
  ctx.save();
  ctx.strokeStyle = '#B9BCC2';
  ctx.lineWidth = w * 0.18;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - w * 0.25, y + h * 0.75);
  ctx.lineTo(x - w * 0.25, y + w * 0.25);
  ctx.arc(x, y + w * 0.25, w * 0.25, Math.PI, 0);
  ctx.lineTo(x + w * 0.25, y + h * 0.85);
  ctx.arc(x - w * 0.05, y + h * 0.85, w * 0.3, 0, Math.PI);
  ctx.lineTo(x - w * 0.35, y + w * 0.6);
  ctx.stroke();
  ctx.restore();
}

function polaroid(rc: RC, x: number, y: number, w: number, motif: string, rot: number, caption: string): void {
  const { ctx, colors: c, u } = rc;
  const h = w * 1.18;
  trackElement(ctx, 'obj', 'polaroid', 'Polaroid', { x: x - w / 2, y: y - h / 2, w, h }, () => {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate((rot * Math.PI) / 180);
  ctx.fillStyle = rgba('#000000', 0.4);
  ctx.fillRect(-w / 2 + u, -h / 2 + u * 1.4, w, h);
  occupyRect(ctx, -w / 2, -h / 2, w, h);
  ctx.fillStyle = '#F4F1EA';
  ctx.fillRect(-w / 2, -h / 2, w, h);
  const iw = w * 0.86;
  const photo = mix(c.bg, '#2a2d33', 0.4);
  ctx.fillStyle = photo;
  ctx.fillRect(-iw / 2, -h / 2 + w * 0.07, iw, iw);
  const g = ctx.createRadialGradient(0, -h / 2 + w * 0.07 + iw * 0.45, 0, 0, -h / 2 + w * 0.07 + iw * 0.45, iw * 0.7);
  g.addColorStop(0, rgba(c.a2, 0.35));
  g.addColorStop(1, rgba(c.a2, 0));
  ctx.fillStyle = g;
  ctx.fillRect(-iw / 2, -h / 2 + w * 0.07, iw, iw);
  drawMotif(ctx, motif, 0, -h / 2 + w * 0.07 + iw / 2, iw * 0.78, { colors: { ...c, bg: photo }, ink: c.ink, weight: 1.1 });
  drawText(ctx, caption, 0, h / 2 - w * 0.08, HAND, w * 0.12, { align: 'center', color: '#2a2622' });
  // Klebeband
  ctx.fillStyle = rgba('#ffffff', 0.35);
  ctx.save();
  ctx.translate(0, -h / 2);
  ctx.rotate(-0.08);
  ctx.fillRect(-w * 0.2, -u * 1.6, w * 0.4, u * 3.2);
  ctx.restore();
  ctx.restore();
  });
}
