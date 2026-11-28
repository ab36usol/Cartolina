/** Layout „Große Zahl“: Riesige Tageszahl in zarter Farbe, Ort überlappend. */
import { cx, pick, type RC } from '../core';
import { drawText, fitSize, ruledText } from '../text';
import { fillBg, paperGrain } from '../texture';
import { drawMotif, trackElement } from '../../motifs/draw';
import { fontStr } from '../../fonts';
import { mix } from '../../palettes';
import { motifList, ornament, softInk, spreadCompanion, textMetrics } from './common';

/**
 * „Große Zahl“: riesige Tageszahl in zarter Farbe, Ort in Schreibschrift überlappend.
 */
export function renderGrosseZahl(rc: RC): void {
  const { ctx, box, colors: c, fonts: F, rng: r, u, info } = rc;
  fillBg(rc);
  paperGrain(rc);

  const landscape = box.w / box.h > 1.3;
  const pad = r() < 0.45 && info.day < 10;
  const num = pad ? String(info.day).padStart(2, '0') : String(info.day || '');
  const outline = r() < 0.35;
  const numColor = mix(pick(r, [c.a1, c.a2, c.a3]), c.bg, outline ? 0.2 : 0.5);
  const motifs = motifList(rc);
  const style = { colors: c, offset: r() < 0.5 ? 1.6 : 0 };

  // Zahl so groß wie möglich
  const spec = F.number;
  const probe = textMetrics(ctx, num, spec, 100);
  const maxW = landscape ? box.w * 0.58 : box.w * 0.92;
  const maxH = landscape ? box.h * 0.86 : box.h * 0.58;
  const size = Math.min((maxH / probe.asc) * 100, (maxW / probe.w) * 100);
  const m = textMetrics(ctx, num, spec, size);
  const numX = landscape ? box.x + m.w / 2 + box.w * 0.02 : cx(box);
  const numBase = landscape ? box.y + (box.h + m.asc) / 2 : box.y + box.h * 0.06 + m.asc;

  trackElement(ctx, 'obj', 'zahl', 'Große Zahl', { x: numX - m.w / 2, y: numBase - m.asc, w: m.w, h: m.asc + Math.max(0, m.desc) }, () => {
  ctx.save();
  ctx.font = fontStr(spec, size);
  ctx.textAlign = 'center';
  if (outline) {
    ctx.fillStyle = mix(numColor, c.bg, 0.75);
    ctx.fillText(num, numX + u * 1.2, numBase + u * 1.2);
    ctx.strokeStyle = numColor;
    ctx.lineWidth = u * 0.45;
    ctx.lineJoin = 'round';
    ctx.strokeText(num, numX, numBase);
  } else {
    ctx.fillStyle = numColor;
    ctx.fillText(num, numX, numBase);
  }
  ctx.restore();
  });

  // Text-Spalte
  const tx = landscape ? box.x + m.w * 0.62 + box.w * 0.02 : cx(box);
  const tw = landscape ? box.x + box.w - tx : box.w * 0.92;
  const align: 'left' | 'center' = landscape ? 'left' : 'center';
  const titleSize = fitSize(ctx, info.title, F.script, landscape ? box.h * 0.2 : box.h * 0.15, tw);
  const mt = textMetrics(ctx, info.title, F.script, titleSize);
  const titleBase = landscape ? box.y + box.h * 0.6 : numBase - m.asc * 0.12 + mt.asc * 0.45;

  // „TAG“ über dem Titel
  const capsSize = u * 3.2;
  const tagY = titleBase - mt.asc - u * 5;
  if (landscape) {
    trackElement(ctx, 'obj', 'tag', '„TAG“ mit Linie', { x: tx, y: tagY - capsSize * 1.1, w: Math.min(tw, u * 60), h: capsSize * 1.5 }, () => {
    drawText(ctx, info.day ? 'Tag' : '', tx + u * 0.5, tagY, F.caps, capsSize, { key: 'tag', color: c.ink });
    ctx.save();
    ctx.strokeStyle = c.ink;
    ctx.lineWidth = u * 0.22;
    const tagW = textMetrics(ctx, 'TAG', F.caps, capsSize).w * (1 + (F.caps.tracking ?? 0));
    ctx.beginPath();
    ctx.moveTo(tx + tagW + u * 3, tagY - capsSize * 0.36);
    ctx.lineTo(tx + Math.min(tw, u * 60), tagY - capsSize * 0.36);
    ctx.stroke();
    ctx.restore();
    });
  } else {
    ruledText(ctx, info.day ? 'Tag' : '', tx, tagY, F.caps, capsSize, { color: c.ink, lineLen: u * 10, gap: u * 2.4, lw: u * 0.22 });
  }

  drawText(ctx, info.title, tx, titleBase, F.script, titleSize, { key: 'titel', align, color: c.ink, stroke: { color: c.bg, width: titleSize * 0.06 } });
  let y = titleBase + mt.desc + u * 4;
  if (info.subtitle) {
    const ss = fitSize(ctx, info.subtitle, F.italic, u * 4.8, tw);
    const ms = textMetrics(ctx, info.subtitle, F.italic, ss);
    y += ms.asc;
    drawText(ctx, info.subtitle, tx + (landscape ? u * 0.5 : 0), y, F.italic, ss, { key: 'untertitel', align, color: softInk(rc, 0.12) });
    y += ms.desc + u * 4;
  }
  if (landscape) ornament(ctx, tx + u * 8.5, y, u * 16, mix(c.a1, c.ink, 0.2), u * 0.22, 'diamond');
  else ornament(ctx, tx, y, u * 16, mix(c.a1, c.ink, 0.2), u * 0.22, 'diamond');
  if (info.coords) drawText(ctx, info.coords, landscape ? tx + u * 0.5 : tx, y + u * 6, F.caps, u * 2.1, { key: 'koordinaten', align, color: softInk(rc, 0.35), tracking: 0.25 });

  // Motive
  const msize = landscape ? Math.min(box.h * 0.3, box.w * 0.22) : box.h * 0.2;
  if (landscape) {
    drawMotif(ctx, motifs[0], box.x + box.w - msize * 0.62, box.y + msize * 0.62, msize, style, -4);
    const rest = motifs.slice(1, 4);
    const rs = msize * 0.42;
    rest.forEach((id, i) => drawMotif(ctx, id, tx + rs * 0.6 + i * rs * 1.3, box.y + box.h - rs * 0.55, rs, style));
  } else {
    drawMotif(ctx, motifs[0], numX + m.w * 0.42, numBase - m.asc * 0.86, msize, style, 5);
    const rest = motifs.slice(1, 4);
    const rs = msize * 0.5;
    const n = rest.length;
    rest.forEach((id, i) => drawMotif(ctx, id, cx(box) + (i - (n - 1) / 2) * rs * 1.4, box.y + box.h - rs * 0.55, rs, style));
  }
  spreadCompanion(rc, { style });
}
