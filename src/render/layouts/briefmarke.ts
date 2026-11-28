/** Layout „Briefmarke“: Große gezähnte Briefmarke mit Motiv, Tag als Wertangabe, Poststempel mit Ort und Datum. */
import { cx, pick, rnd, type Box, type RC } from '../core';
import { arcText, drawText, fitSize } from '../text';
import { erodeStamp, fillBg, paperGrain, withLayer } from '../texture';
import { drawMotif, occupyRect, trackElement } from '../../motifs/draw';
import { mix, rgba } from '../../palettes';
import { dayText, motifList, ornament, softInk, spreadCompanion, textMetrics, type OrnamentKind } from './common';
import { inkOn, paperColor, paperStyle, perforatedPath, withShadow } from './kit';

/**
 * „Briefmarke“ (Francobollo): große gezähnte Briefmarke mit dem Hauptmotiv, Wertangabe = Tag,
 * runder Poststempel mit Ort und Datum. Varianten: Luftpost-Rand, kleine Zusatzmarken, Stempel-Wellen.
 */
export function renderBriefmarke(rc: RC): void {
  const { ctx, box, colors: c, fonts: F, rng: r, u, info } = rc;
  fillBg(rc);
  if (r() < 0.55) airmailBorder(rc);
  paperGrain(rc);

  const landscape = box.w / box.h > 1.15;
  const motifs = motifList(rc);
  const frameCol = pick(r, [c.a1, c.a3, c.a4]);
  const orn = pick(r, ['diamond', 'star', 'leaf', 'dots'] as OrnamentKind[]);

  // ---- Größe und Lage der Hauptmarke
  const sw = landscape ? Math.min(box.h * 0.66, box.w * 0.36) : Math.min(box.w * 0.5, box.h * 0.31);
  const sh = sw * 1.24;
  const sx = landscape ? box.x + box.w * 0.05 : cx(box) - sw / 2;
  const sy = landscape ? box.y + (box.h - sh) / 2 - box.h * 0.02 : box.y + box.h * 0.03;
  const rot = rnd(r, -5, 3);
  bigStamp(rc, { x: sx, y: sy, w: sw, h: sh }, rot, frameCol, motifs[0]);

  // ---- Poststempel überlappend
  const pr = sw * 0.34;
  const pcx = sx + sw * 1.04, pcy = sy + sh * 0.9;
  postmark(rc, pcx, pcy, pr, rnd(r, -18, 12));

  // ---- Textblock
  const tb: Box = landscape
    ? { x: sx + sw + box.w * 0.1, y: box.y, w: box.x + box.w - (sx + sw + box.w * 0.1), h: box.h }
    : { x: box.x, y: sy + sh + box.h * 0.06, w: box.w, h: box.y + box.h - (sy + sh + box.h * 0.06) };
  const tx = cx(tb);
  const titleSize = fitSize(ctx, info.title, F.script, Math.min(tb.h * 0.32, u * (landscape ? 19 : 15)), tb.w * 0.95);
  const subSize = fitSize(ctx, info.subtitle, F.italic, u * 4.4, tb.w * 0.95);
  const capsSize = u * 3;
  const mT = textMetrics(ctx, info.title, F.script, titleSize);
  const small = motifs.length > 1 ? Math.min(tb.w / 4.2, u * 13) : 0;
  const hBlock = capsSize + u * 4 + mT.asc + mT.desc + u * 3 + (info.subtitle ? subSize * 1.4 : 0) + u * 5 + (small ? small * 1.3 + u * 3 : 0) + (info.coords ? u * 4 : 0);
  let y = tb.y + Math.max(0, (tb.h - hBlock) / 2) + capsSize;
  drawText(ctx, [dayText(rc), info.date].filter(Boolean).join(' · '), tx, y, F.caps, capsSize, { key: 'tag', align: 'center', color: softInk(rc, 0.2), maxW: tb.w });
  y += u * 4 + mT.asc;
  drawText(ctx, info.title, tx, y, F.script, titleSize, { key: 'titel', align: 'center', color: c.ink });
  y += mT.desc + u * 3;
  if (info.subtitle) {
    y += subSize;
    drawText(ctx, info.subtitle, tx, y, F.italic, subSize, { key: 'untertitel', align: 'center', color: softInk(rc, 0.15) });
    y += subSize * 0.4;
  }
  y += u * 3;
  ornament(ctx, tx, y, u * 15, mix(frameCol, c.ink, 0.25), u * 0.22, orn);
  y += u * 2;
  // kleine Zusatzmarken mit den Begleitmotiven
  if (small) {
    const extra = motifs.slice(1, 4);
    const gap = small * 0.28;
    const total = extra.length * small + (extra.length - 1) * gap;
    extra.forEach((id, i) => {
      const w = small, h = small * 1.2;
      const x = tx - total / 2 + i * (small + gap);
      miniStamp(rc, { x, y: y + u * 2, w, h }, rnd(r, -7, 7), pick(r, [c.a1, c.a2, c.a3, c.a4]), id, i);
    });
    y += small * 1.2 + u * 4;
  }
  if (info.coords) {
    y += u * 2.5;
    drawText(ctx, info.coords, tx, y, F.caps, u * 2.1, { key: 'koordinaten', align: 'center', color: softInk(rc, 0.35), tracking: 0.25 });
  }
  spreadCompanion(rc, { style: { colors: c, offset: 1.2 } });
}

/** Luftpost-Rand: rot-blaue Schrägstreifen am Seitenrand. */
function airmailBorder(rc: RC): void {
  const { ctx, full, trim, colors: c } = rc;
  const w = Math.min(trim.w, trim.h) * 0.028;
  const inner = { x: trim.x + w * 1.6, y: trim.y + w * 1.6, w: trim.w - w * 3.2, h: trim.h - w * 3.2 };
  ctx.save();
  ctx.beginPath();
  ctx.rect(full.x, full.y, full.w, full.h);
  ctx.rect(inner.x, inner.y, inner.w, inner.h);
  ctx.clip('evenodd');
  const cols = [mix(c.a1, c.bg, 0.15), mix(c.bg, '#ffffff', 0.5), mix(c.a4, c.bg, 0.1), mix(c.bg, '#ffffff', 0.5)];
  const step = w * 1.4;
  const d = full.w + full.h;
  for (let i = 0, k = 0; i < d * 2; i += step, k++) {
    ctx.fillStyle = cols[k % 4];
    ctx.beginPath();
    ctx.moveTo(full.x + i - full.h, full.y + full.h);
    ctx.lineTo(full.x + i, full.y);
    ctx.lineTo(full.x + i + step, full.y);
    ctx.lineTo(full.x + i + step - full.h, full.y + full.h);
    ctx.fill();
  }
  ctx.restore();
}

function bigStamp(rc: RC, b: Box, rot: number, frameCol: string, motif: string): void {
  const { ctx, colors: c, fonts: F, u, info } = rc;
  occupyRect(ctx, b.x, b.y, b.w, b.h);
  trackElement(ctx, 'obj', 'briefmarke', 'Briefmarke', b, () => {
    ctx.save();
    ctx.translate(b.x + b.w / 2, b.y + b.h / 2);
    ctx.rotate((rot * Math.PI) / 180);
    const w = b.w, h = b.h;
    const paper = mix(paperColor(c, 0.85), '#ffffff', 0.3);
    withShadow(rc, u * 1.6, u * 0.5, u * 0.9, 0.25, () => {
      perforatedPath(ctx, -w / 2, -h / 2, w, h, w / 13);
      ctx.fillStyle = paper;
      ctx.fill();
    });
    // Bildfeld
    const m = w * 0.085;
    const img: Box = { x: -w / 2 + m, y: -h / 2 + m, w: w - 2 * m, h: h - 2 * m - h * 0.16 };
    const sky = ctx.createLinearGradient(0, img.y, 0, img.y + img.h);
    sky.addColorStop(0, mix(c.a2, '#ffffff', 0.35));
    sky.addColorStop(1, mix(frameCol, '#ffffff', 0.55));
    ctx.fillStyle = sky;
    ctx.fillRect(img.x, img.y, img.w, img.h);
    // feine Rahmenlinien und Wertleiste unten
    ctx.strokeStyle = mix(frameCol, '#000000', 0.25);
    ctx.lineWidth = u * 0.25;
    ctx.strokeRect(img.x, img.y, img.w, img.h);
    const band: Box = { x: img.x, y: img.y + img.h, w: img.w, h: h - 2 * m - img.h };
    ctx.fillStyle = frameCol;
    ctx.fillRect(band.x, band.y, band.w, band.h);
    const bandInk = inkOn(frameCol, c);
    drawText(ctx, (info.country || 'Italia').toUpperCase() === 'ITALIEN' ? 'ITALIA' : (info.country || 'Italia'), band.x + band.w * 0.06, band.y + band.h * 0.66, F.caps, band.h * 0.38, { color: bandInk, maxW: band.w * 0.55, upper: true });
    // Wertangabe: Tageszahl
    const num = String(info.day || 1);
    drawText(ctx, num, band.x + band.w * 0.94, band.y + band.h * 0.78, F.number, band.h * 0.85, { align: 'right', color: bandInk });
    drawText(ctx, 'TAG', band.x + band.w * 0.94 - textMetrics(ctx, num, F.number, band.h * 0.85).w - band.h * 0.12, band.y + band.h * 0.62, F.caps, band.h * 0.26, { align: 'right', color: bandInk, upper: true });
    // Motiv (bleibt einzeln verschiebbar)
    ctx.save();
    ctx.beginPath();
    ctx.rect(img.x, img.y, img.w, img.h);
    ctx.clip();
    drawMotif(ctx, motif, 0, img.y + img.h * 0.52, Math.min(img.w, img.h) * 0.86, paperStyle(c, paper, { weight: 1.15, offset: 1 }));
    ctx.restore();
    ctx.restore();
  });
}

function miniStamp(rc: RC, b: Box, rot: number, col: string, motif: string, i: number): void {
  const { ctx, colors: c, u } = rc;
  trackElement(ctx, 'obj', `marke${i + 1}`, 'Kleine Briefmarke', b, () => {
    ctx.save();
    ctx.translate(b.x + b.w / 2, b.y + b.h / 2);
    ctx.rotate((rot * Math.PI) / 180);
    const paper = paperColor(c, 0.9);
    withShadow(rc, u * 0.8, u * 0.25, u * 0.45, 0.22, () => {
      perforatedPath(ctx, -b.w / 2, -b.h / 2, b.w, b.h, b.w / 8);
      ctx.fillStyle = paper;
      ctx.fill();
    });
    const m = b.w * 0.1;
    ctx.fillStyle = mix(col, '#ffffff', 0.55);
    ctx.fillRect(-b.w / 2 + m, -b.h / 2 + m, b.w - 2 * m, b.h - 2 * m);
    ctx.strokeStyle = mix(col, '#000000', 0.2);
    ctx.lineWidth = u * 0.15;
    ctx.strokeRect(-b.w / 2 + m, -b.h / 2 + m, b.w - 2 * m, b.h - 2 * m);
    drawMotif(ctx, motif, 0, 0, b.w * 0.72, paperStyle(c, paper));
    ctx.restore();
  });
}

/** Runder Poststempel mit Stempeltextur, Ort oben, Land unten, Datum in der Mitte, Wellenlinien. */
function postmark(rc: RC, pcx: number, pcy: number, pr: number, rot: number): void {
  const { ctx, colors: c, u, info, seed } = rc;
  const col = mix(c.ink, c.a4, 0.25);
  const lb: Box = { x: pcx - pr * 3.6, y: pcy - pr * 1.25, w: pr * 4.9, h: pr * 2.5 };
  trackElement(ctx, 'obj', 'poststempel', 'Poststempel', { x: pcx - pr * 3.4, y: pcy - pr, w: pr * 4.4, h: pr * 2 }, () => {
    ctx.save();
    ctx.globalAlpha = 0.78;
    withLayer(rc, lb, (g) => {
      g.translate(pcx, pcy);
      g.rotate((rot * Math.PI) / 180);
      g.strokeStyle = col;
      g.fillStyle = col;
      g.lineWidth = u * 0.3;
      g.beginPath(); g.arc(0, 0, pr, 0, Math.PI * 2); g.stroke();
      g.lineWidth = u * 0.18;
      g.beginPath(); g.arc(0, 0, pr * 0.64, 0, Math.PI * 2); g.stroke();
      const place = (info.rows[0]?.place || 'Italia').toUpperCase();
      arcText(g, place, 0, 0, pr * 0.74, -Math.PI / 2, { family: 'Josefin Sans', weight: 700 }, pr * 0.2, { tracking: 0.12, maxAngle: Math.PI * 0.9, color: col });
      arcText(g, 'POSTE ITALIANE', 0, 0, pr * 0.74, Math.PI / 2, { family: 'Josefin Sans', weight: 700 }, pr * 0.15, { tracking: 0.18, bottom: true, color: col, maxAngle: Math.PI * 0.8 });
      drawText(g, info.date || `TAG ${info.day}`, 0, pr * 0.02, { family: 'Josefin Sans', weight: 700 }, pr * 0.24, { align: 'center', color: col, maxW: pr * 1.1 });
      drawText(g, `${String((seed % 12) + 8).padStart(2, '0')}–${String((seed % 9) + 12)}`, 0, pr * 0.32, { family: 'Josefin Sans', weight: 600 }, pr * 0.15, { align: 'center', color: col });
      g.lineWidth = u * 0.24;
      for (let k = -2; k <= 2; k++) {
        g.beginPath();
        const yy = k * pr * 0.25, x0 = -pr * 1.12, x1 = -pr * 3.3, n = 6, seg = (x0 - x1) / n;
        g.moveTo(x0, yy);
        for (let i = 0; i < n; i++) g.quadraticCurveTo(x0 - seg * (i + 0.5), yy + (i % 2 ? 1 : -1) * pr * 0.1, x0 - seg * (i + 1), yy);
        g.stroke();
      }
    }, (cv) => erodeStamp(cv, seed, 0.7));
    ctx.restore();
  });
  void rgba;
}
