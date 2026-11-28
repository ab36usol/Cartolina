/** Layout „Postkarte“: Ort groß in Schreibschrift, „TAG 3“ gesperrt mit Linien, Motiv darüber. */
import { cx, pick, rnd, type RC } from '../core';
import { drawText, ruledText, arcText, fitSize } from '../text';
import { fillBg, paperGrain } from '../texture';
import { drawMotif, occupyRect, trackElement } from '../../motifs/draw';
import { mix, rgba } from '../../palettes';
import { dayText, frameLines, motifCluster, motifList, ornament, softInk, spreadCompanion, textMetrics, type ClusterVariant, type OrnamentKind } from './common';

/**
 * „Postkarte“: Ort groß in Schreibschrift, darüber „TAG 3“ gesperrt in Versalien mit Linien,
 * Untertitel kursiv, Motiv(e) darüber. Varianten: Rahmen, Briefmarke mit Poststempel, geteiltes Layout.
 */
export function renderPostkarte(rc: RC): void {
  const { ctx, box, colors: c, fonts: F, rng: r, u, info } = rc;
  fillBg(rc);
  paperGrain(rc);

  const frame = pick(r, ['double', 'none', 'stamp', 'stamp'] as const);
  const orn = pick(r, ['diamond', 'star', 'leaf', 'dots', 'wave'] as OrnamentKind[]);
  const cluster = pick(r, ['flank', 'arc', 'flank', 'row'] as ClusterVariant[]);
  const riso = r() < 0.6;
  const landscape = box.w / box.h > 1.3;
  const split = landscape && r() < 0.45;
  const motifs = motifList(rc);
  const style = { colors: c, offset: riso ? 1.6 : 0 };

  if (frame === 'double') {
    frameLines(rc, Math.min(rc.trim.w, rc.trim.h) * 0.035, softInk(rc, 0.25), u * 0.22, true, u * 0.9);
  }

  // ---- Textblock vorbereiten
  const textW = split ? box.w * 0.5 : box.w * 0.86;
  const textX = split ? box.x + box.w * 0.72 : cx(box);
  const capsSize = u * 3.3;
  const titleMax = split ? box.h * 0.2 : box.h * (landscape ? 0.17 : 0.13);
  const titleSize = fitSize(ctx, info.title, F.script, titleMax, textW);
  const subSize = fitSize(ctx, info.subtitle, F.italic, u * 4.6, textW);
  const mDay = textMetrics(ctx, 'TAG', F.caps, capsSize);
  const mTitle = textMetrics(ctx, info.title, F.script, titleSize);
  const mSub = textMetrics(ctx, info.subtitle || 'x', F.italic, subSize);
  const gap = u * 3.2;
  const coordsSize = u * 2.1;
  const hText = mDay.asc + gap * 1.2 + mTitle.asc + mTitle.desc + gap + (info.subtitle ? mSub.asc + mSub.desc + gap * 1.1 : 0) + u * 2 + (info.coords ? gap + coordsSize : 0);

  // ---- Motiv
  const belowF = cluster === 'row' ? 0.62 : cluster === 'flank' ? 0.1 : 0;
  const aboveF = cluster === 'arc' ? 0.35 : 0;
  let motifSize = split ? Math.min(box.h * 0.5, box.w * 0.32) : Math.min(box.h * (landscape ? 0.34 : 0.3), box.w * 0.42);
  if (!split) {
    // Passt alles in den Sicherheitsbereich? Sonst Motiv verkleinern.
    const avail = (box.h - hText - u * 6) / (1 + belowF + aboveF);
    motifSize = Math.max(box.h * 0.14, Math.min(motifSize, avail));
  }
  const companionsBelow = motifSize * belowF;
  const companionsAbove = motifSize * aboveF;
  let y: number;
  if (split) {
    const mx = box.x + box.w * 0.25;
    motifCluster(rc, mx, box.y + box.h * 0.48, motifSize, motifs, style, cluster === 'row' ? 'flank' : cluster, r, 3);
    y = box.y + (box.h - hText) / 2;
  } else {
    const total = companionsAbove + motifSize + companionsBelow + u * 6 + hText;
    const top = box.y + Math.max(0, (box.h - total) / 2);
    motifCluster(rc, cx(box), top + companionsAbove + motifSize / 2, motifSize, motifs, style, cluster, r, cluster === 'arc' ? 3 : 2);
    y = top + companionsAbove + motifSize + companionsBelow + u * 6;
  }

  // ---- Text
  y += mDay.asc;
  ruledText(ctx, dayText(rc), textX, y, F.caps, capsSize, { color: c.ink, lineLen: u * 9, gap: u * 2.4, lw: u * 0.22, double: r() < 0.4 });
  y += gap * 1.2 + mTitle.asc;
  drawText(ctx, info.title, textX, y, F.script, titleSize, { key: 'titel', align: 'center', color: c.ink });
  y += mTitle.desc + gap;
  if (info.subtitle) {
    y += mSub.asc;
    drawText(ctx, info.subtitle, textX, y, F.italic, subSize, { key: 'untertitel', align: 'center', color: softInk(rc, 0.15) });
    y += mSub.desc + gap * 1.1;
  }
  ornament(ctx, textX, y, u * 16, mix(c.a1, c.ink, 0.2), u * 0.22, orn);
  if (info.coords) {
    y += gap + coordsSize;
    drawText(ctx, info.coords, textX, y, F.caps, coordsSize, { key: 'koordinaten', align: 'center', color: softInk(rc, 0.35), tracking: 0.25 });
  }

  if (frame === 'stamp') drawStampCorner(rc);
  spreadCompanion(rc, { style });
}

/** Briefmarke mit Poststempel in der rechten oberen Ecke. */
function drawStampCorner(rc: RC): void {
  const { ctx, trim, colors: c, u, rng: r, info, fonts: F } = rc;
  const s = Math.min(trim.w, trim.h);
  const w = s * 0.12, h = w * 1.22;
  const m = Math.max(rc.format.safeMm, s * 0.045);
  const half = rc.other && rc.format.spreadTextSide === 'left' ? trim.w / 2 : trim.w;
  const x = trim.x + half - m - w, y = trim.y + m;
  const rot = rnd(r, -4, 5) * (Math.PI / 180);
  occupyRect(ctx, x - w * 3.6, y - w * 0.1, w * 4.7, h * 1.6);
  trackElement(ctx, 'obj', 'briefmarke', 'Briefmarke', { x, y, w, h }, () => {
  ctx.save();
  ctx.translate(x + w / 2, y + h / 2);
  ctx.rotate(rot);
  // Schatten
  ctx.fillStyle = rgba(c.ink, 0.08);
  ctx.fillRect(-w / 2 + w * 0.03, -h / 2 + w * 0.04, w, h);
  // Körper mit Zähnung
  const tooth = w / 12;
  ctx.fillStyle = mix(c.bg, '#ffffff', 0.7);
  ctx.fillRect(-w / 2, -h / 2, w, h);
  ctx.fillStyle = c.bg;
  for (let i = 0; i <= 12; i++) {
    for (const yy of [-h / 2, h / 2]) {
      ctx.beginPath();
      ctx.arc(-w / 2 + i * tooth, yy, tooth * 0.32, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const nv = Math.round(h / tooth);
  for (let i = 0; i <= nv; i++) {
    for (const xx of [-w / 2, w / 2]) {
      ctx.beginPath();
      ctx.arc(xx, -h / 2 + (i * h) / nv, tooth * 0.32, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const inner = w * 0.1;
  ctx.fillStyle = mix(c.bg, c.a2, 0.45);
  ctx.fillRect(-w / 2 + inner, -h / 2 + inner, w - 2 * inner, h - 2 * inner);
  ctx.strokeStyle = c.ink;
  ctx.lineWidth = u * 0.12;
  ctx.strokeRect(-w / 2 + inner, -h / 2 + inner, w - 2 * inner, h - 2 * inner);
  const motifs = motifList(rc);
  drawMotif(ctx, motifs[1] ?? motifs[0], 0, -h * 0.06, w * 0.66, { colors: c, weight: 1.3 });
  drawText(ctx, 'ITALIA', 0, h / 2 - inner - h * 0.06, F.caps, w * 0.085, { align: 'center', color: c.ink, tracking: 0.3, upper: true });
  drawText(ctx, '1,30 €', w / 2 - inner - w * 0.04, -h / 2 + inner + w * 0.12, { family: 'Josefin Sans', weight: 700 }, w * 0.08, { align: 'right', color: c.ink });
  ctx.restore();
  });

  // Poststempel überlappend
  const pcx = x - w * 0.05, pcy = y + h * 0.78, pr = w * 0.48;
  trackElement(ctx, 'obj', 'poststempel', 'Poststempel', { x: pcx - pr * 3.45, y: pcy - pr, w: pr * 4.45, h: pr * 2 }, () => {
  ctx.save();
  ctx.globalAlpha = 0.72;
  const col = mix(c.ink, c.bg, 0.15);
  ctx.strokeStyle = col;
  ctx.fillStyle = col;
  ctx.lineWidth = u * 0.16;
  ctx.beginPath();
  ctx.arc(pcx, pcy, pr, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(pcx, pcy, pr * 0.62, 0, Math.PI * 2);
  ctx.stroke();
  const place = (info.rows[0]?.place || 'Italia').toUpperCase();
  arcText(ctx, place, pcx, pcy, pr * 0.72, -Math.PI / 2, { family: 'Josefin Sans', weight: 700 }, pr * 0.2, { tracking: 0.12, maxAngle: Math.PI * 0.95 });
  arcText(ctx, 'ITALIA', pcx, pcy, pr * 0.72, Math.PI / 2, { family: 'Josefin Sans', weight: 700 }, pr * 0.18, { tracking: 0.25, bottom: true });
  const dateTxt = info.date || `TAG ${info.day}`;
  drawText(ctx, dateTxt, pcx, pcy + pr * 0.1, { family: 'Josefin Sans', weight: 700 }, pr * 0.2, { align: 'center', maxW: pr * 1.1 });
  // Wellenlinien
  ctx.lineWidth = u * 0.16;
  for (let k = -2; k <= 2; k++) {
    ctx.beginPath();
    const yy = pcy + k * pr * 0.26;
    const x0 = pcx - pr * 1.15, x1 = pcx - pr * 3.4;
    ctx.moveTo(x0, yy);
    const n = 6, seg = (x0 - x1) / n;
    for (let i = 0; i < n; i++) ctx.quadraticCurveTo(x0 - seg * (i + 0.5), yy + (i % 2 ? 1 : -1) * pr * 0.09, x0 - seg * (i + 1), yy);
    ctx.stroke();
  }
  ctx.restore();
  });
}
