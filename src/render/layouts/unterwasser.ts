/** Layout „Unterwasser“: Blautöne, Luftblasen, Quallen. */
import { rnd, type RC } from '../core';
import { drawText, fitSize, ruledText } from '../text';
import { linear, paperGrain } from '../texture';
import { drawMotif, leafColor } from '../../motifs/draw';
import { mix, rgba } from '../../palettes';
import { motifList, softInk, spreadCompanion, textMetrics } from './common';

/**
 * „Unterwasser“: Blautöne, Lichtstrahlen, Luftblasen, Quallen und Fische.
 */
export function renderUnterwasser(rc: RC): void {
  const { ctx, full, box, colors: c, fonts: F, rng: r, u, info } = rc;
  const top = mix(c.a1, c.bg, 0.35);
  const deep = mix(c.bg, '#000814', 0.35);
  linear(ctx, full, [[0, top], [0.55, c.bg], [1, deep]]);

  // Lichtstrahlen
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  for (let i = 0; i < 7; i++) {
    const x0 = full.x + full.w * rnd(r, -0.1, 1.0);
    const w0 = full.w * rnd(r, 0.03, 0.08);
    const skew = full.w * rnd(r, 0.05, 0.25);
    const g = ctx.createLinearGradient(0, full.y, 0, full.y + full.h * 0.9);
    g.addColorStop(0, rgba('#ffffff', rnd(r, 0.12, 0.22)));
    g.addColorStop(1, rgba('#ffffff', 0));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(x0, full.y);
    ctx.lineTo(x0 + w0, full.y);
    ctx.lineTo(x0 + w0 * 3 + skew, full.y + full.h);
    ctx.lineTo(x0 + skew, full.y + full.h);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Meeresboden mit Seegras
  const sand = mix(c.a4, c.bg, 0.55);
  ctx.fillStyle = sand;
  ctx.beginPath();
  ctx.moveTo(full.x, full.y + full.h);
  for (let k = 0; k <= 20; k++) {
    const x = full.x + (k / 20) * full.w;
    ctx.lineTo(x, full.y + full.h * 0.93 - Math.sin(k * 0.7 + r()) * full.h * 0.015);
  }
  ctx.lineTo(full.x + full.w, full.y + full.h);
  ctx.fill();
  const weed = mix(leafColor(c), c.bg, 0.25);
  for (let i = 0; i < 14; i++) {
    const x = full.x + full.w * r();
    const h = full.h * rnd(r, 0.12, 0.3);
    seaweed(ctx, x, full.y + full.h * 0.95, h, u * rnd(r, 1.2, 2.2), mix(weed, c.a1, r() * 0.3), r);
  }

  // Luftblasen
  ctx.save();
  for (let col = 0; col < 6; col++) {
    let x = full.x + full.w * r();
    let y = full.y + full.h * rnd(r, 0.6, 1);
    const n = 4 + Math.floor(r() * 7);
    for (let i = 0; i < n; i++) {
      const rad = u * rnd(r, 0.4, 1.6) * (1 - i / (n * 1.6));
      bubble(ctx, x, y, rad, c.ink, u);
      y -= u * rnd(r, 3, 7);
      x += u * rnd(r, -1.4, 1.4);
    }
  }
  ctx.restore();

  const motifs = motifList(rc);
  const landscape = box.w / box.h > 1.2;
  const glowStyle = (alpha: number) => ({ colors: c, alpha });

  // Quallen (Hauptmotiv) mit Leuchten
  const jelly = motifs.includes('qualle') ? 'qualle' : motifs[0];
  const js = landscape ? box.h * 0.5 : box.w * 0.5;
  const jx = landscape ? box.x + box.w * 0.24 : box.x + box.w * 0.3;
  const jy = landscape ? box.y + box.h * 0.42 : box.y + box.h * 0.3;
  ctx.save();
  ctx.shadowColor = rgba(c.a3, 0.75);
  ctx.shadowBlur = js * 0.08 * rc.pxPerMm;
  drawMotif(ctx, jelly, jx, jy, js, glowStyle(0.95), rnd(r, -8, 8));
  drawMotif(ctx, jelly, jx - js * 0.38, jy - js * 0.42, js * 0.34, glowStyle(0.55), rnd(r, -15, 15));
  drawMotif(ctx, jelly, jx - js * 0.25, jy + js * 0.78, js * 0.28, glowStyle(0.45), rnd(r, -15, 15));
  ctx.restore();

  // Begleiter: Fische, Delfin …
  const others = motifs.filter((m) => m !== jelly).slice(0, 3);
  const spots: [number, number, number][] = landscape
    ? [[box.x + box.w * 0.9, box.y + box.h * 0.82, 0.2], [box.x + box.w * 0.52, box.y + box.h * 0.12, 0.16], [box.x + box.w * 0.08, box.y + box.h * 0.88, 0.14]]
    : [[box.x + box.w * 0.82, box.y + box.h * 0.2, 0.28], [box.x + box.w * 0.15, box.y + box.h * 0.9, 0.2], [box.x + box.w * 0.85, box.y + box.h * 0.9, 0.18]];
  others.forEach((id, i) => {
    const [x, y, s] = spots[i];
    drawMotif(ctx, id, x, y, Math.min(box.w, box.h) * s, { colors: c }, rnd(r, -10, 10));
  });

  paperGrain(rc, full, 0.6);

  // Text
  const tx = landscape ? box.x + box.w * 0.68 : box.x + box.w / 2;
  const tw = landscape ? box.w * 0.55 : box.w * 0.92;
  const ts = fitSize(ctx, info.title, F.script, landscape ? box.h * 0.24 : box.h * 0.14, tw);
  const mt = textMetrics(ctx, info.title, F.script, ts);
  const base = landscape ? box.y + box.h * 0.52 : box.y + box.h * 0.66;
  const light = mix(c.ink, '#ffffff', 0.3);
  const glow = { color: rgba(c.a2, 0.65), blur: u * 2 * rc.pxPerMm };
  ruledText(ctx, info.day ? `Tag ${info.day}` : '', tx, base - mt.asc - u * 5, F.caps, u * 3.2, { color: light, lineLen: u * 9, gap: u * 2.4, lw: u * 0.22 });
  drawText(ctx, info.title, tx, base, F.script, ts, { key: 'titel', align: 'center', color: light, shadow: glow });
  if (info.subtitle) {
    const ss = fitSize(ctx, info.subtitle, F.italic, u * 5, tw);
    drawText(ctx, info.subtitle, tx, base + mt.desc + u * 7, F.italic, ss, { key: 'untertitel', align: 'center', color: rgba(light, 0.9) });
  }
  if (info.coords) drawText(ctx, info.coords, tx, base + mt.desc + u * 14, F.caps, u * 2.1, { key: 'koordinaten', align: 'center', color: softInk(rc, 0.3), tracking: 0.25 });
  spreadCompanion(rc, { style: { colors: c }, mapStyle: 'dark' });
}

function bubble(ctx: CanvasRenderingContext2D, x: number, y: number, rad: number, ink: string, u: number): void {
  ctx.strokeStyle = rgba(ink, 0.55);
  ctx.lineWidth = Math.max(0.1, rad * 0.14);
  ctx.fillStyle = rgba(ink, 0.08);
  ctx.beginPath();
  ctx.arc(x, y, rad, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = rgba('#ffffff', 0.7);
  ctx.beginPath();
  ctx.arc(x - rad * 0.35, y - rad * 0.35, rad * 0.22, 0, Math.PI * 2);
  ctx.fill();
  void u;
}

function seaweed(ctx: CanvasRenderingContext2D, x: number, y: number, h: number, w: number, color: string, r: () => number): void {
  const n = 18;
  const ph = r() * 6;
  const left: [number, number][] = [], right: [number, number][] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const yy = y - t * h;
    const xx = x + Math.sin(t * 5 + ph) * w * 1.6 * t;
    const ww = w * (1 - t * 0.85);
    left.push([xx - ww / 2, yy]);
    right.push([xx + ww / 2, yy]);
  }
  ctx.fillStyle = color;
  ctx.beginPath();
  left.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
  for (let i = right.length - 1; i >= 0; i--) ctx.lineTo(right[i][0], right[i][1]);
  ctx.closePath();
  ctx.fill();
}
