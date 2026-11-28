/** Layout „Polaroid-Collage“: Schräg geklebte Sofortbilder mit Klebeband und Handschrift (eigenes Foto im ersten Bild). */
import { cx, rnd, type Box, type RC } from '../core';
import { drawText, fitSize } from '../text';
import { fillBg, paperGrain } from '../texture';
import { drawMotif, occupyRect, trackElement } from '../../motifs/draw';
import { MOTIF_MAP } from '../../motifs/library';
import { mix, rgba } from '../../palettes';
import { dayText, motifList, softInk, spreadCompanion, textMetrics } from './common';
import { coverImage, paperStyle, tape, withShadow } from './kit';

/**
 * „Polaroid-Collage“: zwei bis vier schräg geklebte Sofortbilder mit Klebeband und Handschrift-Beschriftung.
 * Ist ein eigenes Foto gewählt, erscheint es im ersten Bild. Darunter der Ort als Tagebuch-Überschrift.
 */
export function renderPolaroid(rc: RC): void {
  const { ctx, box, colors: c, fonts: F, rng: r, u, info } = rc;
  fillBg(rc);
  paperGrain(rc, rc.full, 1.3);
  const landscape = box.w / box.h > 1.15;
  const motifs = motifList(rc);
  const n = Math.max(2, Math.min(4, motifs.length + (rc.photo ? 1 : 0)));

  // Bereich der Bilder und des Textes
  const textH = box.h * (landscape ? 0.3 : 0.24);
  const area: Box = { x: box.x, y: box.y, w: box.w, h: box.h - textH };
  // Hochformat mit 3–4 Bildern: zwei Reihen
  const rows = !landscape && n >= 3 ? 2 : 1;
  const perRow = Math.ceil(n / rows);
  const pw = Math.min(area.w / (perRow * 0.86 + 0.25), area.h / (rows * 1.2 + 0.12));
  const ph = pw * 1.2;
  const tapeCols = [rgba(c.a2, 0.55), rgba(c.a3, 0.5), rgba('#f3ead2', 0.7), rgba(c.a1, 0.4)];

  const items: { kind: 'photo' | 'motif'; id: string }[] = [];
  if (rc.photo) items.push({ kind: 'photo', id: 'foto' });
  for (const id of motifs) if (items.length < n) items.push({ kind: 'motif', id });
  while (items.length < n) items.push({ kind: 'motif', id: motifs[items.length % motifs.length] });

  items.forEach((it, i) => {
    const row = rows === 2 ? Math.floor(i / perRow) : 0;
    const inRow = rows === 2 ? (row === 0 ? perRow : n - perRow) : n;
    const k = i - row * perRow;
    const span = Math.min(area.w - pw, (inRow - 1) * pw * 0.95);
    const t = inRow === 1 ? 0.5 : k / (inRow - 1);
    const pcx = cx(area) - span / 2 + t * span;
    const rowY = rows === 2 ? area.y + area.h * (row === 0 ? 0.27 : 0.73) : area.y + area.h / 2;
    const pcy = rowY + (i % 2 ? 1 : -1) * area.h * rnd(r, 0.01, rows === 2 ? 0.03 : 0.07);
    const rot = rnd(r, -9, 9) + (i % 2 ? 2 : -2);
    const caption = it.kind === 'photo' ? info.title : (MOTIF_MAP[it.id]?.name ?? '');
    polaroid(rc, { x: pcx - pw / 2, y: pcy - ph / 2, w: pw, h: ph }, rot, it, caption, tapeCols[i % tapeCols.length], i);
  });

  // ---- Überschrift im Tagebuch-Stil
  const ty = box.y + box.h - textH;
  const titleSize = fitSize(ctx, info.title, F.script, textH * 0.42, box.w * 0.9);
  const mT = textMetrics(ctx, info.title, F.script, titleSize);
  const meta = [dayText(rc), info.date].filter(Boolean).join(' · ');
  let y = ty + textH * 0.18 + u * 2.5;
  drawText(ctx, meta, cx(box), y, F.caps, u * 2.8, { key: 'tag', align: 'center', color: softInk(rc, 0.25) });
  y += u * 2 + mT.asc;
  drawText(ctx, info.title, cx(box), y, F.script, titleSize, { key: 'titel', align: 'center', color: c.ink });
  y += mT.desc + u * 1.5;
  if (info.subtitle) {
    y += u * 4;
    drawText(ctx, info.subtitle, cx(box), y, F.hand, u * 5, { key: 'untertitel', align: 'center', color: softInk(rc, 0.1), maxW: box.w * 0.9 });
    // Unterstreichung wie mit Filzstift
    const w = Math.min(box.w * 0.6, textMetrics(ctx, info.subtitle, F.hand, u * 5).w);
    ctx.save();
    ctx.strokeStyle = rgba(c.a1, 0.55);
    ctx.lineWidth = u * 0.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx(box) - w / 2, y + u * 1.4);
    ctx.quadraticCurveTo(cx(box), y + u * 2.4, cx(box) + w / 2, y + u * 1);
    ctx.stroke();
    ctx.restore();
  }
  if (info.coords) drawText(ctx, info.coords, box.x + box.w, box.y + box.h, F.caps, u * 1.9, { key: 'koordinaten', align: 'right', color: softInk(rc, 0.4), tracking: 0.2 });
  spreadCompanion(rc, { style: { colors: c } });
}

function polaroid(rc: RC, b: Box, rot: number, it: { kind: 'photo' | 'motif'; id: string }, caption: string, tapeCol: string, i: number): void {
  const { ctx, colors: c, fonts: F, u, rng: r } = rc;
  occupyRect(ctx, b.x, b.y, b.w, b.h);
  const tapeRot = rnd(r, -12, 12);
  trackElement(ctx, 'obj', `polaroid${i + 1}`, 'Polaroid', b, () => {
    ctx.save();
    ctx.translate(b.x + b.w / 2, b.y + b.h / 2);
    ctx.rotate((rot * Math.PI) / 180);
    const w = b.w, h = b.h, x = -w / 2, y = -h / 2;
    const frame = '#fbfaf5';
    withShadow(rc, u * 1.6, u * 0.4, u * 1, 0.3, () => {
      ctx.fillStyle = frame;
      ctx.fillRect(x, y, w, h);
    });
    const m = w * 0.065;
    const img: Box = { x: x + m, y: y + m, w: w - 2 * m, h: w - 2 * m };
    if (it.kind === 'photo' && rc.photo) {
      coverImage(ctx, rc.photo, img, rc.photoFocus);
    } else {
      const g = ctx.createLinearGradient(0, img.y, 0, img.y + img.h);
      const base = [c.a2, c.a3, c.a1, c.a4][i % 4];
      g.addColorStop(0, mix(base, '#ffffff', 0.55));
      g.addColorStop(1, mix(base, '#ffffff', 0.15));
      ctx.fillStyle = g;
      ctx.fillRect(img.x, img.y, img.w, img.h);
      // leichter Lichteinfall
      const v = ctx.createRadialGradient(img.x + img.w * 0.3, img.y + img.h * 0.25, 0, img.x + img.w / 2, img.y + img.h / 2, img.w * 0.8);
      v.addColorStop(0, 'rgba(255,255,255,0.25)');
      v.addColorStop(1, 'rgba(0,0,0,0.12)');
      ctx.fillStyle = v;
      ctx.fillRect(img.x, img.y, img.w, img.h);
      ctx.save();
      ctx.beginPath();
      ctx.rect(img.x, img.y, img.w, img.h);
      ctx.clip();
      drawMotif(ctx, it.id, 0, img.y + img.h / 2, img.w * 0.8, paperStyle(c, frame, { offset: 0.8 }));
      ctx.restore();
    }
    ctx.strokeStyle = 'rgba(0,0,0,0.12)';
    ctx.lineWidth = u * 0.1;
    ctx.strokeRect(img.x, img.y, img.w, img.h);
    const capY = img.y + img.h + (h - (img.y + img.h - y)) * 0.55;
    drawText(ctx, caption, 0, capY, F.hand, Math.min(h * 0.075, fitSize(ctx, caption, F.hand, h * 0.075, w * 0.86)), { align: 'center', color: '#3a3631' });
    tape(ctx, 0, y + u * 0.3, w * 0.42, w * 0.12, tapeRot, tapeCol, r);
    ctx.restore();
  });
}
