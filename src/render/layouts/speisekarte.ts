/** Layout „Speisekarte“: Trattoria-Karte „Menù del Giorno“ auf kariertem Tischtuch, Motiv auf dem Teller. */
import { cx, pick, rnd, type Box, type RC } from '../core';
import { drawText, fitSize } from '../text';
import { paperGrain } from '../texture';
import { drawMotif, occupyRect, trackElement } from '../../motifs/draw';
import { MOTIF_MAP } from '../../motifs/library';
import { mix, rgba } from '../../palettes';
import { motifList, ornament, textMetrics } from './common';
import { accentOn, inkOn, paperColor, paperStyle, roundRectPath, withShadow } from './kit';

const COURSES = ['Antipasto', 'Primo', 'Secondo', 'Dolce'];
const FALLBACK = ['Bruschetta al pomodoro', 'Spaghetti alle vongole', 'Pesce del giorno', 'Tiramisù della nonna'];

/**
 * „Speisekarte“ (Menù del Giorno): Trattoria-Karte auf rot-weiß kariertem Tischtuch. Die Motive werden zu
 * Gängen, das Hauptmotiv liegt auf dem Teller daneben.
 */
export function renderSpeisekarte(rc: RC): void {
  const { ctx, box, colors: c, rng: r, info } = rc;
  gingham(rc);
  paperGrain(rc, rc.full, 0.8);
  const landscape = box.w / box.h > 1.15;
  const motifs = motifList(rc);

  let card: Box, plate: { x: number; y: number; r: number };
  if (landscape) {
    const w = Math.min(box.w * 0.52, box.h * 0.78);
    const h = Math.min(box.h, w * 1.4);
    card = { x: box.x + box.w * 0.04, y: box.y + (box.h - h) / 2, w, h };
    const pr = Math.min((box.x + box.w - (card.x + w)) * 0.42, box.h * 0.36);
    plate = { x: (card.x + w + box.x + box.w) / 2, y: box.y + box.h * 0.52, r: pr };
  } else {
    const w = box.w * 0.74;
    const h = Math.min(box.h * 0.74, w * 1.42);
    card = { x: box.x, y: box.y, w, h };
    const pr = Math.min(box.w * 0.24, (box.y + box.h - (card.y + h)) * 0.75 + box.w * 0.08);
    plate = { x: box.x + box.w - pr * 1.05, y: box.y + box.h - pr * 1.02, r: pr };
  }
  menuCard(rc, card, rnd(r, -2.5, 1.5), motifs);
  plateWithMotif(rc, plate.x, plate.y, plate.r, motifs[0]);
  // Weinglas daneben (Deko)
  if (!motifs.includes('weinglas')) {
    const gs = plate.r * 0.85;
    drawMotif(ctx, 'weinglas', plate.x + plate.r * 0.95, plate.y - plate.r * 1.05, gs, { colors: c, decor: true }, rnd(r, -6, 6));
  }
  void info;
}

/** Rot-weiß kariertes Tischtuch (Vichy-Karo) in der Akzentfarbe. */
function gingham(rc: RC): void {
  const { ctx, full, trim, colors: c } = rc;
  const g = Math.min(trim.w, trim.h) / 22;
  ctx.save();
  ctx.fillStyle = mix('#fbf8f2', c.bg, 0.25);
  ctx.fillRect(full.x, full.y, full.w, full.h);
  const col = rgba(mix(c.a1, '#c0392b', 0.25), 0.42);
  ctx.fillStyle = col;
  for (let x = full.x; x < full.x + full.w; x += g * 2) ctx.fillRect(x, full.y, g, full.h);
  for (let y = full.y; y < full.y + full.h; y += g * 2) ctx.fillRect(full.x, y, full.w, g);
  // Webstruktur
  ctx.strokeStyle = 'rgba(255,255,255,0.08)';
  ctx.lineWidth = g * 0.06;
  ctx.beginPath();
  for (let x = full.x; x < full.x + full.w; x += g / 4) { ctx.moveTo(x, full.y); ctx.lineTo(x, full.y + full.h); }
  ctx.stroke();
  ctx.restore();
}

function menuCard(rc: RC, b: Box, rot: number, motifs: string[]): void {
  const { ctx, colors: c, fonts: F, rng: r, u, info } = rc;
  occupyRect(ctx, b.x, b.y, b.w, b.h);
  const paper = paperColor(c, 0.85);
  const ink = inkOn(paper, c);
  const acc = accentOn(paper, c.a1, 3);
  const place = info.rows[0]?.place?.trim() || 'Italia';
  const suffix = [`alla ${place}`, 'della casa', 'al forno', 'con vista mare', 'del giorno', 'della nonna'];
  const dishes = COURSES.map((course, i) => {
    const id = motifs[i];
    const name = id && MOTIF_MAP[id] ? `${MOTIF_MAP[id].name} ${pick(r, suffix)}` : FALLBACK[i];
    return { course, name, price: `€ ${(rc.seed * (i + 3)) % 14 + 6}` };
  });
  trackElement(ctx, 'obj', 'speisekarte', 'Speisekarte', b, () => {
    ctx.save();
    ctx.translate(b.x + b.w / 2, b.y + b.h / 2);
    ctx.rotate((rot * Math.PI) / 180);
    const w = b.w, h = b.h, x = -w / 2, y = -h / 2;
    withShadow(rc, u * 2, u * 0.6, u * 1.2, 0.3, () => {
      roundRectPath(ctx, x, y, w, h, u * 0.6);
      ctx.fillStyle = paper;
      ctx.fill();
    });
    ctx.strokeStyle = acc;
    ctx.lineWidth = u * 0.4;
    ctx.strokeRect(x + w * 0.04, y + w * 0.04, w * 0.92, h - w * 0.08);
    ctx.lineWidth = u * 0.15;
    ctx.strokeRect(x + w * 0.06, y + w * 0.06, w * 0.88, h - w * 0.12);

    const k = Math.min(w, h / 1.4) / 100; // Einheit der Karte
    let yy = y + h * 0.1;
    drawText(ctx, 'TRATTORIA', 0, yy, F.caps, k * 3.4, { align: 'center', color: rgba(ink, 0.7), upper: true });
    const ts = fitSize(ctx, place, F.script, k * 15, w * 0.78);
    const mT = textMetrics(ctx, place, F.script, ts);
    yy += k * 3 + mT.asc;
    drawText(ctx, info.title, 0, yy, F.script, fitSize(ctx, info.title, F.script, k * 15, w * 0.78), { key: 'titel', align: 'center', color: ink });
    yy += mT.desc + k * 6;
    drawText(ctx, `Menù del Giorno · Tag ${info.day}`, 0, yy, F.caps, k * 3, { key: 'tag', align: 'center', color: acc, maxW: w * 0.8 });
    yy += k * 3;
    ornament(ctx, 0, yy + k * 2, k * 20, acc, u * 0.18, pick(r, ['diamond', 'leaf', 'dots'] as const));
    yy += k * 9;
    const lineH = Math.min(k * 13.5, (y + h - yy - k * 22) / dishes.length);
    for (const d of dishes) {
      drawText(ctx, d.course, 0, yy, F.caps, k * 2.6, { align: 'center', color: acc, upper: true });
      yy += lineH * 0.42;
      const left = x + w * 0.13, right = x + w * 0.87;
      const ds = fitSize(ctx, d.name, F.italic, k * 4.6, w * 0.6);
      const nw = textMetrics(ctx, d.name, F.italic, ds).w;
      drawText(ctx, d.name, left, yy, F.italic, ds, { color: ink });
      drawText(ctx, d.price, right, yy, F.body, k * 3.4, { align: 'right', color: ink });
      // Punktlinie
      ctx.fillStyle = rgba(ink, 0.45);
      const pw = textMetrics(ctx, d.price, F.body, k * 3.4).w;
      for (let px = left + nw + k * 2; px < right - pw - k * 2; px += k * 1.6) {
        ctx.beginPath(); ctx.arc(px, yy - k * 0.4, k * 0.25, 0, Math.PI * 2); ctx.fill();
      }
      yy += lineH * 0.58;
    }
    if (info.subtitle) {
      yy += k * 2;
      drawText(ctx, `„${info.subtitle}“`, 0, yy, F.italic, fitSize(ctx, `„${info.subtitle}“`, F.italic, k * 4.4, w * 0.78), { key: 'untertitel', align: 'center', color: ink });
    }
    const foot = [info.date, info.coords].filter(Boolean).join(' · ');
    if (foot) drawText(ctx, foot, 0, y + h - w * 0.1, F.caps, k * 2.2, { align: 'center', color: rgba(ink, 0.55), maxW: w * 0.8, tracking: 0.2 });
    ctx.restore();
  });
}

/** Weißer Teller mit Besteck, darauf das Hauptmotiv. */
function plateWithMotif(rc: RC, x: number, y: number, pr: number, motif: string): void {
  const { ctx, colors: c, u } = rc;
  occupyRect(ctx, x - pr * 1.5, y - pr, pr * 3, pr * 2);
  trackElement(ctx, 'obj', 'teller', 'Teller', { x: x - pr * 1.45, y: y - pr, w: pr * 2.9, h: pr * 2 }, () => {
    // Besteck
    const metal = ctx.createLinearGradient(0, y - pr, 0, y + pr);
    metal.addColorStop(0, '#e9ebee');
    metal.addColorStop(1, '#a7adb5');
    withShadow(rc, u * 0.8, u * 0.3, u * 0.6, 0.3, () => {
      ctx.fillStyle = metal;
      // Gabel
      const fx = x - pr * 1.28;
      roundRectPath(ctx, fx - pr * 0.035, y - pr * 0.25, pr * 0.07, pr * 1.05, pr * 0.03);
      ctx.fill();
      for (let i = -1.5; i <= 1.5; i++) {
        roundRectPath(ctx, fx + i * pr * 0.045 - pr * 0.012, y - pr * 0.72, pr * 0.024, pr * 0.32, pr * 0.012);
        ctx.fill();
      }
      roundRectPath(ctx, fx - pr * 0.09, y - pr * 0.42, pr * 0.18, pr * 0.2, pr * 0.05);
      ctx.fill();
      // Messer
      const kx = x + pr * 1.28;
      roundRectPath(ctx, kx - pr * 0.035, y - pr * 0.05, pr * 0.07, pr * 0.85, pr * 0.03);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(kx - pr * 0.05, y - pr * 0.05);
      ctx.lineTo(kx - pr * 0.05, y - pr * 0.75);
      ctx.quadraticCurveTo(kx + pr * 0.09, y - pr * 0.6, kx + pr * 0.05, y - pr * 0.05);
      ctx.closePath();
      ctx.fill();
    });
    // Teller
    withShadow(rc, u * 2, u * 0.5, u * 1.2, 0.3, () => {
      ctx.fillStyle = '#fdfcf9';
      ctx.beginPath(); ctx.arc(x, y, pr, 0, Math.PI * 2); ctx.fill();
    });
    const rim = ctx.createRadialGradient(x - pr * 0.3, y - pr * 0.3, pr * 0.2, x, y, pr);
    rim.addColorStop(0, '#ffffff');
    rim.addColorStop(1, '#e8e4dc');
    ctx.fillStyle = rim;
    ctx.beginPath(); ctx.arc(x, y, pr, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = mix(c.a1, '#ffffff', 0.2);
    ctx.lineWidth = pr * 0.025;
    ctx.beginPath(); ctx.arc(x, y, pr * 0.92, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(0,0,0,0.08)';
    ctx.lineWidth = pr * 0.02;
    ctx.beginPath(); ctx.arc(x, y, pr * 0.68, 0, Math.PI * 2); ctx.stroke();
  });
  drawMotif(ctx, motif, x, y, pr * 1.1, paperStyle(c, '#ffffff', { weight: 1.05 }));
}

export { cx };
