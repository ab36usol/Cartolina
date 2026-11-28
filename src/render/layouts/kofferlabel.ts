/** Layout „Kofferaufkleber“: Retro-Hotel-Etiketten auf Lederkoffer, dazu ein Gepäckanhänger. */
import { cx, cy, rnd, type Box, type RC } from '../core';
import { arcText, drawText, fitSize } from '../text';
import { speckle } from '../texture';
import { drawMotif, occupyRect, trackElement } from '../../motifs/draw';
import { MOTIF_MAP } from '../../motifs/library';
import { mix, rgba } from '../../palettes';
import { motifList, spreadCompanion } from './common';
import { inkOn, paperStyle, roundRectPath, withShadow } from './kit';

const CREAM = '#f6eedb';

/**
 * „Kofferaufkleber“: Retro-Hotel-Etiketten auf einem Lederkoffer – großes rundes Label mit Ort,
 * kleinere Labels mit Tag und Motiven, dazu ein Gepäckanhänger mit dem Untertitel in Handschrift.
 */
export function renderKofferlabel(rc: RC): void {
  const { ctx, box, full, trim, colors: c, rng: r, u, info } = rc;
  // Leder
  const leather = mix(mix(c.a4, '#6b4426', 0.6), c.ink, 0.08);
  ctx.fillStyle = leather;
  ctx.fillRect(full.x, full.y, full.w, full.h);
  const lg = ctx.createLinearGradient(full.x, 0, full.x + full.w, 0);
  lg.addColorStop(0, 'rgba(0,0,0,0.18)');
  lg.addColorStop(0.45, 'rgba(255,255,255,0.06)');
  lg.addColorStop(1, 'rgba(0,0,0,0.22)');
  ctx.fillStyle = lg;
  ctx.fillRect(full.x, full.y, full.w, full.h);
  speckle(ctx, full, mix(leather, '#000000', 0.4), r, 900, u * 0.22);
  speckle(ctx, full, mix(leather, '#ffffff', 0.25), r, 500, u * 0.15);
  // Naht und Messingecken
  const s = Math.min(trim.w, trim.h);
  ctx.save();
  ctx.strokeStyle = rgba('#f3e2c0', 0.55);
  ctx.lineWidth = u * 0.3;
  ctx.setLineDash([u * 1.2, u * 0.8]);
  ctx.strokeRect(trim.x + s * 0.035, trim.y + s * 0.035, trim.w - s * 0.07, trim.h - s * 0.07);
  ctx.restore();
  for (const [x, y] of [[trim.x, trim.y], [trim.x + trim.w, trim.y], [trim.x, trim.y + trim.h], [trim.x + trim.w, trim.y + trim.h]]) brassCorner(rc, x, y, s * 0.09);

  const landscape = box.w / box.h > 1.15;
  const motifs = motifList(rc);
  const col = (k: number) => [c.a1, c.a2, c.a3, c.a4][k % 4];

  if (landscape) {
    const D = Math.min(box.h * 0.88, box.w * 0.5);
    roundLabel(rc, box.x + box.w * 0.04 + D / 2, cy(box), D, motifs[0], rnd(r, -6, 4));
    const rx = box.x + box.w * 0.04 + D + box.w * 0.05, rw = box.x + box.w - rx;
    rectLabel(rc, { x: rx, y: box.y + box.h * 0.02, w: rw * 0.56, h: box.h * 0.34 }, rnd(r, 3, 8), col(1));
    if (motifs[1]) ovalLabel(rc, { x: rx + rw * 0.5, y: box.y + box.h * 0.3, w: rw * 0.5, h: box.h * 0.26 }, rnd(r, -10, -2), col(2), motifs[1]);
    if (motifs[2]) shieldLabel(rc, { x: rx, y: box.y + box.h * 0.44, w: rw * 0.32, h: box.h * 0.42 }, rnd(r, -6, 6), col(3), motifs[2]);
    luggageTag(rc, { x: rx + rw * 0.36, y: box.y + box.h * 0.62, w: rw * 0.64, h: box.h * 0.36 }, rnd(r, -9, -3));
  } else {
    const D = Math.min(box.w * 0.74, box.h * 0.46);
    roundLabel(rc, cx(box), box.y + D / 2 + box.h * 0.01, D, motifs[0], rnd(r, -6, 4));
    const y0 = box.y + D + box.h * 0.04;
    rectLabel(rc, { x: box.x, y: y0, w: box.w * 0.5, h: box.h * 0.2 }, rnd(r, -8, -3), col(1));
    if (motifs[1]) ovalLabel(rc, { x: box.x + box.w * 0.52, y: y0 + box.h * 0.01, w: box.w * 0.46, h: box.h * 0.17 }, rnd(r, 3, 9), col(2), motifs[1]);
    if (motifs[2]) shieldLabel(rc, { x: box.x + box.w * 0.02, y: y0 + box.h * 0.23, w: box.w * 0.32, h: box.h * 0.26 }, rnd(r, -6, 6), col(3), motifs[2]);
    luggageTag(rc, { x: box.x + box.w * 0.38, y: y0 + box.h * 0.25, w: box.w * 0.62, h: box.h * 0.22 }, rnd(r, -8, -2));
  }
  spreadCompanion(rc, { style: paperStyle(c, CREAM) });
  void info;
}

function brassCorner(rc: RC, x: number, y: number, s: number): void {
  const { ctx } = rc;
  const g = ctx.createRadialGradient(x, y, 0, x, y, s);
  g.addColorStop(0, '#f1d58a');
  g.addColorStop(0.7, '#b8892f');
  g.addColorStop(1, '#7a5718');
  ctx.save();
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, s, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#5d4210';
  for (const [dx, dy] of [[0.55, 0.2], [0.2, 0.55], [-0.55, 0.2], [0.2, -0.55], [-0.2, -0.55], [-0.55, -0.2], [0.55, -0.2], [-0.2, 0.55]]) {
    const px = x + dx * s, py = y + dy * s;
    ctx.beginPath(); ctx.arc(px, py, s * 0.05, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

/** Abgewetzte Stellen in der Lederfarbe (innerhalb der aktuellen Clip-Form). */
function wear(rc: RC, b: Box): void {
  const { ctx, rng: r } = rc;
  ctx.save();
  ctx.globalAlpha = 0.18;
  ctx.fillStyle = '#6b4426';
  for (let i = 0; i < 9; i++) {
    const edge = r() < 0.7;
    const x = edge ? (r() < 0.5 ? b.x : b.x + b.w) + rnd(r, -1, 1) * b.w * 0.05 : b.x + r() * b.w;
    const y = b.y + r() * b.h;
    ctx.beginPath();
    ctx.ellipse(x, y, b.w * rnd(r, 0.02, 0.07), b.h * rnd(r, 0.01, 0.03), rnd(r, 0, 3), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function roundLabel(rc: RC, x: number, y: number, D: number, motif: string, rot: number): void {
  const { ctx, colors: c, fonts: F, u, info } = rc;
  const R = D / 2;
  const ring = c.a1;
  const ringInk = inkOn(ring, c);
  occupyRect(ctx, x - R, y - R, D, D);
  trackElement(ctx, 'obj', 'hotellabel', 'Hotel-Label', { x: x - R, y: y - R, w: D, h: D }, () => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate((rot * Math.PI) / 180);
    withShadow(rc, u * 1.6, u * 0.5, u * 1, 0.35, () => {
      ctx.fillStyle = ring;
      ctx.beginPath(); ctx.arc(0, 0, R, 0, Math.PI * 2); ctx.fill();
    });
    ctx.fillStyle = CREAM;
    ctx.beginPath(); ctx.arc(0, 0, R * 0.7, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = CREAM;
    ctx.lineWidth = R * 0.015;
    ctx.beginPath(); ctx.arc(0, 0, R * 0.95, 0, Math.PI * 2); ctx.stroke();
    // Sonnenstrahlen im Innenkreis
    ctx.save();
    ctx.beginPath(); ctx.arc(0, 0, R * 0.7, 0, Math.PI * 2); ctx.clip();
    ctx.fillStyle = rgba(c.a2, 0.25);
    for (let i = 0; i < 24; i += 2) {
      const a0 = (i * Math.PI) / 12, a1 = ((i + 1) * Math.PI) / 12;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, R, a0, a1); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
    const place = (info.rows[0]?.place || 'Italia').toUpperCase();
    arcText(ctx, `HOTEL ${place}`, 0, 0, R * 0.83, -Math.PI / 2, F.caps, R * 0.12, { color: ringInk, maxAngle: Math.PI * 0.95, upper: true });
    arcText(ctx, [info.region, info.country].filter(Boolean).join(' · ') || 'ITALIA', 0, 0, R * 0.83, Math.PI / 2, F.caps, R * 0.09, { color: ringInk, bottom: true, maxAngle: Math.PI * 0.8, upper: true });
    // Sterne
    ctx.fillStyle = ringInk;
    for (const a of [Math.PI, 0]) {
      ctx.save();
      ctx.translate(Math.cos(a) * R * 0.83, Math.sin(a) * R * 0.83);
      ctx.beginPath();
      for (let k = 0; k < 10; k++) {
        const rr = k % 2 ? R * 0.025 : R * 0.06, aa = -Math.PI / 2 + (k * Math.PI) / 5;
        ctx.lineTo(Math.cos(aa) * rr, Math.sin(aa) * rr);
      }
      ctx.closePath(); ctx.fill();
      ctx.restore();
    }
    // Schriftband mit dem Titel
    const bw = R * 1.7, bh = R * 0.3, by = R * 0.3;
    ctx.fillStyle = mix(ring, '#000000', 0.25);
    ctx.fillRect(-bw / 2 - R * 0.06, by - bh / 2 + R * 0.05, bw + R * 0.12, bh);
    ctx.fillStyle = c.a4 === ring ? c.a3 : c.a4;
    ctx.fillRect(-bw / 2, by - bh / 2, bw, bh);
    const bandInk = inkOn(ctx.fillStyle as string, c);
    const ts = fitSize(ctx, info.title, F.display, bh * 0.7, bw * 0.88);
    drawText(ctx, info.title, 0, by + ts * 0.3, F.display, ts, { key: 'titel', align: 'center', color: bandInk });
    drawText(ctx, `TAG ${info.day}`, 0, R * 0.62, F.caps, R * 0.08, { align: 'center', color: inkOn(CREAM, c), upper: true });
    ctx.save();
    ctx.beginPath(); ctx.arc(0, 0, R * 0.7, 0, Math.PI * 2); ctx.clip();
    wear(rc, { x: -R, y: -R, w: D, h: D });
    ctx.restore();
    ctx.restore();
  });
  drawMotif(ctx, motif, x + Math.sin((rot * Math.PI) / 180) * R * 0.2, y - Math.cos((rot * Math.PI) / 180) * R * 0.2, R * 0.6, paperStyle(c, CREAM), rot);
}

function rectLabel(rc: RC, b: Box, rot: number, col: string): void {
  const { ctx, colors: c, fonts: F, u, info } = rc;
  occupyRect(ctx, b.x, b.y, b.w, b.h);
  trackElement(ctx, 'obj', 'taglabel', 'Label mit Tag', b, () => {
    ctx.save();
    ctx.translate(cx(b), cy(b));
    ctx.rotate((rot * Math.PI) / 180);
    const w = b.w, h = b.h;
    withShadow(rc, u * 1.2, u * 0.4, u * 0.8, 0.35, () => {
      roundRectPath(ctx, -w / 2, -h / 2, w, h, h * 0.12);
      ctx.fillStyle = col;
      ctx.fill();
    });
    const ink = inkOn(col, c);
    ctx.strokeStyle = ink;
    ctx.lineWidth = u * 0.25;
    roundRectPath(ctx, -w / 2 + h * 0.07, -h / 2 + h * 0.07, w - h * 0.14, h - h * 0.14, h * 0.08);
    ctx.stroke();
    drawText(ctx, 'GRAND VOYAGE', 0, -h * 0.24, F.caps, h * 0.1, { align: 'center', color: ink, maxW: w * 0.8, upper: true });
    drawText(ctx, String(info.day || 1), -w * 0.04, h * 0.28, F.number, h * 0.52, { key: 'tag', align: 'right', color: ink });
    drawText(ctx, 'TAG', w * 0.02, h * 0.06, F.caps, h * 0.12, { color: ink, upper: true });
    drawText(ctx, info.date || 'ITALIA', w * 0.02, h * 0.26, F.caps, h * 0.1, { color: ink, maxW: w * 0.4, upper: true });
    ctx.save();
    roundRectPath(ctx, -w / 2, -h / 2, w, h, h * 0.12);
    ctx.clip();
    wear(rc, { x: -w / 2, y: -h / 2, w, h });
    ctx.restore();
    ctx.restore();
  });
}

function ovalLabel(rc: RC, b: Box, rot: number, col: string, motif: string): void {
  const { ctx, colors: c, fonts: F, u } = rc;
  occupyRect(ctx, b.x, b.y, b.w, b.h);
  const ink = inkOn(col, c);
  trackElement(ctx, 'obj', 'ovallabel', 'Ovales Label', b, () => {
    ctx.save();
    ctx.translate(cx(b), cy(b));
    ctx.rotate((rot * Math.PI) / 180);
    withShadow(rc, u * 1.2, u * 0.4, u * 0.8, 0.35, () => {
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.ellipse(0, 0, b.w / 2, b.h / 2, 0, 0, Math.PI * 2); ctx.fill();
    });
    ctx.fillStyle = CREAM;
    ctx.beginPath(); ctx.ellipse(-b.w * 0.2, 0, b.h * 0.38, b.h * 0.38, 0, 0, Math.PI * 2); ctx.fill();
    const name = MOTIF_MAP[motif]?.name ?? '';
    drawText(ctx, name, b.w * 0.22, b.h * 0.05, F.caps, fitSize(ctx, name, F.caps, b.h * 0.12, b.w * 0.32, { upper: true }), { align: 'center', color: ink, upper: true });
    drawText(ctx, 'ITALIA', b.w * 0.22, b.h * 0.22, F.italic, b.h * 0.12, { align: 'center', color: ink });
    ctx.save();
    ctx.beginPath(); ctx.ellipse(0, 0, b.w / 2, b.h / 2, 0, 0, Math.PI * 2); ctx.clip();
    wear(rc, { x: -b.w / 2, y: -b.h / 2, w: b.w, h: b.h });
    ctx.restore();
    ctx.restore();
  });
  const a = (rot * Math.PI) / 180;
  drawMotif(ctx, motif, cx(b) - Math.cos(a) * b.w * 0.2, cy(b) - Math.sin(a) * b.w * 0.2, b.h * 0.62, paperStyle(c, CREAM), rot);
}

function shieldLabel(rc: RC, b: Box, rot: number, col: string, motif: string): void {
  const { ctx, colors: c, fonts: F, u } = rc;
  occupyRect(ctx, b.x, b.y, b.w, b.h);
  const ink = inkOn(col, c);
  const w = b.w, h = b.h;
  const path = () => {
    ctx.beginPath();
    ctx.moveTo(-w / 2, -h / 2);
    ctx.lineTo(w / 2, -h / 2);
    ctx.lineTo(w / 2, h * 0.05);
    ctx.quadraticCurveTo(w / 2, h * 0.35, 0, h / 2);
    ctx.quadraticCurveTo(-w / 2, h * 0.35, -w / 2, h * 0.05);
    ctx.closePath();
  };
  trackElement(ctx, 'obj', 'wappenlabel', 'Wappen-Label', b, () => {
    ctx.save();
    ctx.translate(cx(b), cy(b));
    ctx.rotate((rot * Math.PI) / 180);
    withShadow(rc, u * 1.2, u * 0.4, u * 0.8, 0.35, () => { path(); ctx.fillStyle = col; ctx.fill(); });
    ctx.save();
    ctx.scale(0.86, 0.88);
    path();
    ctx.fillStyle = CREAM;
    ctx.fill();
    ctx.restore();
    drawText(ctx, 'RIVIERA', 0, -h * 0.3, F.caps, h * 0.08, { align: 'center', color: inkOn(CREAM, c), maxW: w * 0.7, upper: true });
    ctx.save();
    path();
    ctx.clip();
    wear(rc, { x: -w / 2, y: -h / 2, w, h });
    ctx.restore();
    ctx.restore();
  });
  drawMotif(ctx, motif, cx(b), cy(b) + h * 0.02, Math.min(w, h) * 0.62, paperStyle(c, CREAM), rot);
  void ink;
}

/** Gepäckanhänger aus Karton mit Öse, Schnur und Handschrift. */
function luggageTag(rc: RC, b: Box, rot: number): void {
  const { ctx, colors: c, fonts: F, u, info } = rc;
  occupyRect(ctx, b.x, b.y, b.w, b.h);
  const kraft = '#d8b98a';
  trackElement(ctx, 'obj', 'anhaenger', 'Gepäckanhänger', b, () => {
    ctx.save();
    ctx.translate(cx(b), cy(b));
    ctx.rotate((rot * Math.PI) / 180);
    const w = b.w, h = b.h, x = -w / 2, y = -h / 2, cut = h * 0.25;
    // Schnur
    ctx.strokeStyle = '#efe6d2';
    ctx.lineWidth = u * 0.35;
    ctx.beginPath();
    ctx.moveTo(x + h * 0.32, 0);
    ctx.bezierCurveTo(x - w * 0.12, -h * 0.2, x - w * 0.1, -h * 0.9, x - w * 0.2, -h * 1.1);
    ctx.stroke();
    withShadow(rc, u * 1.2, u * 0.4, u * 0.8, 0.35, () => {
      ctx.beginPath();
      ctx.moveTo(x + cut, y); ctx.lineTo(x + w, y); ctx.lineTo(x + w, y + h); ctx.lineTo(x + cut, y + h); ctx.lineTo(x, y + h - cut); ctx.lineTo(x, y + cut);
      ctx.closePath();
      ctx.fillStyle = kraft;
      ctx.fill();
    });
    // Öse
    ctx.fillStyle = '#efe6d2';
    ctx.beginPath(); ctx.arc(x + h * 0.32, 0, h * 0.12, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#6b4426';
    ctx.beginPath(); ctx.arc(x + h * 0.32, 0, h * 0.06, 0, Math.PI * 2); ctx.fill();
    // Linien und Text
    const tx = x + h * 0.62, tw = w - h * 0.75;
    ctx.strokeStyle = rgba('#5a4026', 0.45);
    ctx.lineWidth = u * 0.1;
    for (const ly of [y + h * 0.42, y + h * 0.68, y + h * 0.9]) { ctx.beginPath(); ctx.moveTo(tx, ly); ctx.lineTo(x + w - h * 0.1, ly); ctx.stroke(); }
    const lab = { family: 'Josefin Sans', weight: 700 };
    drawText(ctx, 'ZIEL', tx, y + h * 0.2, lab, h * 0.09, { color: '#5a4026', tracking: 0.2 });
    drawText(ctx, info.title, tx, y + h * 0.4, F.hand, fitSize(ctx, info.title, F.hand, h * 0.2, tw), { color: '#2b2219' });
    if (info.subtitle) drawText(ctx, info.subtitle, tx, y + h * 0.66, F.hand, fitSize(ctx, info.subtitle, F.hand, h * 0.15, tw), { key: 'untertitel', color: '#2b2219' });
    const foot = [info.date, info.coords].filter(Boolean).join(' · ');
    if (foot) drawText(ctx, foot, tx, y + h * 0.88, F.hand, fitSize(ctx, foot, F.hand, h * 0.12, tw), { color: '#2b2219' });
    ctx.restore();
  });
  void c;
}
