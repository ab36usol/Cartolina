/** Layout „Zugfahrkarte“: Altes Bahnticket „Biglietto“: von gestern nach heute, Abriss, Entwerter-Stempel. */
import { cx, pick, rnd, type Box, type RC } from '../core';
import { drawText, fitSize } from '../text';
import { erodeStamp, fillBg, paperGrain, withLayer } from '../texture';
import { drawMotif, occupyRect, trackElement } from '../../motifs/draw';
import { mix, rgba } from '../../palettes';
import { motifList, softInk, spreadCompanion } from './common';
import { accentOn, barcode, guilloche, inkOn, neighbourPlace, paperColor, paperStyle, withShadow } from './kit';

/**
 * „Zugfahrkarte“ (Biglietto): altes Bahnticket von gestern nach heute, mit Abriss-Abschnitt,
 * Tageszahl, Motiv, Strichcode und Entwerter-Stempel. Darunter Gleise, Untertitel und Begleitmotive.
 */
export function renderFahrkarte(rc: RC): void {
  const { ctx, box, colors: c, fonts: F, rng: r, u, info } = rc;
  fillBg(rc);
  paperGrain(rc);
  const landscape = box.w / box.h > 1.15;
  const motifs = motifList(rc);

  if (r() < 0.7) rails(rc);

  const tw = landscape ? box.w * 0.9 : box.w;
  const th = Math.min(tw / 2.1, box.h * (landscape ? 0.6 : 0.42));
  const tx = cx(box) - tw / 2;
  const ty = box.y + (landscape ? box.h * 0.06 : box.h * 0.16);
  const rot = rnd(r, -3.5, 2.5);
  ticket(rc, { x: tx, y: ty, w: tw, h: th }, rot, motifs[0]);

  // Entwerter-Stempel über der Fahrkarte
  stamp(rc, tx + tw * rnd(r, 0.7, 0.76), ty + th * rnd(r, 0.8, 0.9), th * 0.7, rot + rnd(r, -16, -6));

  // Unter der Fahrkarte: Untertitel + Begleitmotive
  let y = ty + th + box.h * (landscape ? 0.1 : 0.12);
  const rest = motifs.slice(1, 4);
  if (info.subtitle) {
    const s = fitSize(ctx, info.subtitle, F.hand, u * 6, box.w * 0.9);
    drawText(ctx, info.subtitle, cx(box), y, F.hand, s, { key: 'untertitel', align: 'center', color: c.ink });
    y += u * 5;
  }
  if (rest.length) {
    const size = Math.min(u * (landscape ? 15 : 22), (box.y + box.h - y) * 0.7, box.w / (rest.length * 1.6));
    if (size > u * 5) {
      rest.forEach((id, i) => drawMotif(ctx, id, cx(box) + (i - (rest.length - 1) / 2) * size * 1.35, y + size * 0.62, size, { colors: c, offset: 1.1 }, rnd(r, -6, 6)));
      y += size * 1.2;
    }
  }
  if (info.coords) drawText(ctx, info.coords, cx(box), Math.min(y + u * 3, box.y + box.h - u), F.caps, u * 2, { key: 'koordinaten', align: 'center', color: softInk(rc, 0.4), tracking: 0.25 });
  spreadCompanion(rc, { style: { colors: c, offset: 1.1 } });
}

/** Zwei Schienen mit Schwellen quer unten über die Seite. */
function rails(rc: RC): void {
  const { ctx, full, trim, colors: c, u } = rc;
  const col = rgba(c.ink, 0.12);
  const y0 = trim.y + trim.h * 0.9, gap = u * 4.5, tilt = -trim.h * 0.06;
  ctx.save();
  ctx.strokeStyle = col;
  ctx.lineWidth = u * 1.6;
  for (let k = 0; k < Math.hypot(full.w, full.h) / (u * 4); k++) {
    const t = k / (Math.hypot(full.w, full.h) / (u * 4));
    const x = full.x + t * full.w, y = y0 + tilt * t;
    ctx.beginPath();
    ctx.moveTo(x - u * 0.6, y - gap * 0.9);
    ctx.lineTo(x + u * 0.6, y + gap * 0.9);
    ctx.stroke();
  }
  ctx.lineWidth = u * 0.5;
  for (const d of [-gap * 0.55, gap * 0.55]) {
    ctx.beginPath();
    ctx.moveTo(full.x, y0 + d);
    ctx.lineTo(full.x + full.w, y0 + tilt + d);
    ctx.stroke();
  }
  ctx.restore();
}

function ticket(rc: RC, b: Box, rot: number, motif: string): void {
  const { ctx, colors: c, fonts: F, u, info, seed, rng: r } = rc;
  occupyRect(ctx, b.x, b.y, b.w, b.h);
  trackElement(ctx, 'obj', 'fahrkarte', 'Fahrkarte', b, () => {
    ctx.save();
    ctx.translate(b.x + b.w / 2, b.y + b.h / 2);
    ctx.rotate((rot * Math.PI) / 180);
    const w = b.w, h = b.h, x = -w / 2, y = -h / 2;
    const paper = paperColor(c, 0.7);
    const ink = inkOn(paper, c);
    const acc = accentOn(paper, c.a1);
    const px = x + w * 0.73, nr = h * 0.055;
    const outline = () => {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(px - nr, y);
      ctx.arc(px, y, nr, Math.PI, 0, true);
      ctx.lineTo(x + w, y);
      ctx.lineTo(x + w, y + h);
      ctx.lineTo(px + nr, y + h);
      ctx.arc(px, y + h, nr, 0, Math.PI, true);
      ctx.lineTo(x, y + h);
      ctx.closePath();
    };
    withShadow(rc, u * 1.8, u * 0.6, u * 1.1, 0.28, () => {
      outline();
      ctx.fillStyle = paper;
      ctx.fill();
    });
    ctx.save();
    outline();
    ctx.clip();
    guilloche(ctx, { x, y: y + h * 0.17, w, h: h * 0.83 }, rgba(acc, 0.13), u * 0.12, r, 16);
    // Kopfband
    const bandH = h * 0.17;
    ctx.fillStyle = acc;
    ctx.fillRect(x, y, w, bandH);
    const bandInk = inkOn(acc, c);
    drawText(ctx, 'FERROVIE ITALIANE', x + w * 0.035, y + bandH * 0.66, F.caps, bandH * 0.36, { color: bandInk, maxW: w * 0.33, upper: true });
    drawText(ctx, 'BIGLIETTO · FAHRKARTE', px - w * 0.03, y + bandH * 0.62, { family: 'Josefin Sans', weight: 600 }, bandH * 0.24, { align: 'right', color: bandInk, maxW: w * 0.27, tracking: 0.15 });
    drawText(ctx, 'TAG', x + w - (w - (px - x)) / 2, y + bandH * 0.66, F.caps, bandH * 0.36, { align: 'center', color: bandInk, upper: true });
    ctx.restore();

    // Felder
    const lab = (t: string, lx: number, ly: number) => drawText(ctx, t, lx, ly, { family: 'Josefin Sans', weight: 600 }, h * 0.042, { color: rgba(ink, 0.6), tracking: 0.18 });
    const mx = x + w * 0.04, mw = px - mx - w * 0.04;
    const from = neighbourPlace(rc, -1) || 'Partenza';
    let yy = y + h * 0.27;
    lab('DA · VON', mx, yy);
    yy += h * 0.1;
    drawText(ctx, from, mx, yy, F.display, fitSize(ctx, from, F.display, h * 0.085, mw * 0.8), { key: 'von', color: ink });
    yy += h * 0.1;
    lab('A · NACH', mx, yy);
    const ts = fitSize(ctx, info.title, F.display, h * 0.2, mw * 0.8);
    yy += ts * 0.95;
    drawText(ctx, info.title, mx, yy, F.display, ts, { key: 'titel', color: ink });
    // Kästchen
    yy += h * 0.08;
    const cells: [string, string][] = [
      ['DATA · DATUM', info.date || '—'],
      ['CLASSE', '1'],
      ['CARROZZA', String(info.day || 1).padStart(2, '0')],
      ['POSTO', String((seed % 78) + 11)],
    ];
    const cw = mw * 0.8 / cells.length, ch = Math.min(h * 0.16, y + h - yy - h * 0.06);
    ctx.strokeStyle = rgba(ink, 0.45);
    ctx.lineWidth = u * 0.12;
    cells.forEach(([k, v], i) => {
      const cx0 = mx + i * cw;
      ctx.strokeRect(cx0, yy, cw, ch);
      drawText(ctx, k, cx0 + cw * 0.08, yy + ch * 0.32, { family: 'Josefin Sans', weight: 600 }, ch * 0.2, { color: rgba(ink, 0.6), maxW: cw * 0.86 });
      drawText(ctx, v, cx0 + cw * 0.08, yy + ch * 0.8, { family: 'Josefin Sans', weight: 700 }, ch * 0.36, { color: ink, maxW: cw * 0.86 });
    });
    const price = `€ ${((seed % 9) + 2)},${pick(r, ['30', '60', '90', '10'])}`;
    drawText(ctx, price, px - w * 0.035, yy + ch * 0.8, F.number, ch * 0.62, { align: 'right', color: acc });

    // Perforation
    ctx.strokeStyle = rgba(ink, 0.4);
    ctx.lineWidth = u * 0.18;
    ctx.setLineDash([u * 0.7, u * 0.7]);
    ctx.beginPath(); ctx.moveTo(px, y + nr); ctx.lineTo(px, y + h - nr); ctx.stroke();
    ctx.setLineDash([]);

    // Abschnitt: Tageszahl, Motiv, Strichcode
    const sx = px + (x + w - px) / 2, sw2 = x + w - px;
    drawText(ctx, String(info.day || 1), sx, y + h * 0.44, F.number, h * 0.26, { key: 'tag', align: 'center', color: acc });
    drawMotif(ctx, motif, sx, y + h * 0.64, Math.min(sw2 * 0.62, h * 0.3), paperStyle(c, paper, { weight: 1.1 }));
    barcode(ctx, px + sw2 * 0.14, y + h * 0.84, sw2 * 0.72, h * 0.09, ink, r);
    // Lochung
    ctx.fillStyle = c.bg;
    ctx.beginPath();
    ctx.arc(x + w - sw2 * 0.12, y + h * 0.27, h * 0.028, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });
}

/** Violetter Entwerter-Stempel (Rechteck, zwei Zeilen, abgenutzt). */
function stamp(rc: RC, x: number, y: number, w: number, rot: number): void {
  const { ctx, colors: c, u, info, seed } = rc;
  const h = w * 0.34;
  const col = mix('#5b3b8c', c.a4, 0.3);
  const lb: Box = { x: x - w * 0.7, y: y - w * 0.45, w: w * 1.4, h: w * 0.9 };
  trackElement(ctx, 'obj', 'entwerter', 'Entwerter-Stempel', { x: x - w / 2, y: y - h / 2, w, h }, () => {
    ctx.save();
    ctx.globalAlpha = 0.8;
    withLayer(rc, lb, (g) => {
      g.translate(x, y);
      g.rotate((rot * Math.PI) / 180);
      g.strokeStyle = col;
      g.lineWidth = u * 0.3;
      g.strokeRect(-w / 2, -h / 2, w, h);
      const time = `${String((seed % 11) + 7).padStart(2, '0')}:${String((seed * 7) % 60).padStart(2, '0')}`;
      drawText(g, `CONVALIDA · ${info.date || 'TAG ' + info.day}`, 0, -h * 0.05, { family: 'Josefin Sans', weight: 700 }, h * 0.3, { align: 'center', color: col, maxW: w * 0.9, tracking: 0.08 });
      drawText(g, `${time} · ${(info.rows[0]?.place || 'Italia').toUpperCase()}`, 0, h * 0.33, { family: 'Josefin Sans', weight: 700 }, h * 0.24, { align: 'center', color: col, maxW: w * 0.9, tracking: 0.12 });
    }, (cv) => erodeStamp(cv, seed + 3, 0.8));
    ctx.restore();
  });
}
