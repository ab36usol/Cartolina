/** Layout „Majolika-Fliesen“: Fliesenwand mit Ornamenten, große Bildfliese und Schriftband. */
import { cx, pick, rnd, type Box, type RC, type Rng } from '../core';
import { drawText, fitSize } from '../text';
import { fillBg } from '../texture';
import { drawMotif, occupyRect, trackElement } from '../../motifs/draw';
import type { Colors } from '../../palettes';
import { mix, rgba } from '../../palettes';
import { dayText, motifList, ornament } from './common';
import { inkOn, paperColor, paperStyle, withShadow } from './kit';

type Pattern = 'rosette' | 'stern' | 'ranken';

/**
 * „Majolika-Fliesen“: handbemalte Fliesenwand mit durchlaufendem Ornament, in der Mitte eine große
 * Bildfliese (Kartusche) mit Hauptmotiv und Schriftband, seitlich kleine Motivfliesen.
 */
export function renderFliesen(rc: RC): void {
  const { ctx, box, full, trim, colors: c, fonts: F, rng: r, u, info } = rc;
  fillBg(rc);
  const pattern = pick(r, ['rosette', 'stern', 'ranken'] as Pattern[]);
  const glaze = paperColor(c, 0.8);
  const T = Math.min(trim.w, trim.h) / rnd(r, 4.6, 5.8);
  // Raster an der Seitenmitte ausrichten
  const ox = trim.x + trim.w / 2 - Math.ceil(trim.w / 2 / T + 1) * T, oy = trim.y + trim.h / 2 - Math.ceil(trim.h / 2 / T + 1) * T;
  for (let y = oy; y < full.y + full.h; y += T) {
    for (let x = ox; x < full.x + full.w; x += T) {
      if (x + T < full.x || y + T < full.y) continue;
      tile(ctx, x, y, T, pattern, c, glaze, r);
    }
  }
  const landscape = box.w / box.h > 1.15;
  const motifs = motifList(rc);

  // ---- Große Bildfliese
  const pw = landscape ? Math.min(box.w * 0.56, box.h * 1.05) : box.w * 0.86;
  const ph = landscape ? box.h * 0.96 : Math.min(box.h * 0.8, pw * 1.35);
  const plaque: Box = { x: cx(box) - pw / 2, y: box.y + (box.h - ph) / 2, w: pw, h: ph };
  occupyRect(ctx, plaque.x, plaque.y, plaque.w, plaque.h);
  const plaqueCol = mix(glaze, '#ffffff', 0.35);
  const ink = inkOn(plaqueCol, c);
  const border = mix(c.a1, c.ink, 0.15);
  trackElement(ctx, 'obj', 'kartusche', 'Bildfliese', plaque, () => {
    withShadow(rc, u * 1.4, 0, u * 0.6, 0.25, () => {
      ctx.fillStyle = plaqueCol;
      ctx.fillRect(plaque.x, plaque.y, plaque.w, plaque.h);
    });
    // breiter bemalter Rand mit Zierlinien und Eckblüten
    const bw = Math.min(pw, ph) * 0.06;
    ctx.save();
    ctx.lineWidth = bw;
    ctx.strokeStyle = rgba(border, 0.9);
    ctx.strokeRect(plaque.x + bw / 2, plaque.y + bw / 2, pw - bw, ph - bw);
    ctx.lineWidth = u * 0.25;
    ctx.strokeStyle = mix(c.a3, c.ink, 0.2);
    ctx.strokeRect(plaque.x + bw * 1.35, plaque.y + bw * 1.35, pw - bw * 2.7, ph - bw * 2.7);
    for (const [fx, fy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
      flower(ctx, plaque.x + bw / 2 + fx * (pw - bw), plaque.y + bw / 2 + fy * (ph - bw), bw * 0.9, c.a2, c.a3);
    }
    // feine Pinselspuren auf dem Rand
    ctx.strokeStyle = rgba('#ffffff', 0.25);
    ctx.lineWidth = u * 0.12;
    for (let i = 0; i < 18; i++) {
      const t = r();
      ctx.beginPath();
      ctx.moveTo(plaque.x + t * pw, plaque.y + bw * 0.25);
      ctx.lineTo(plaque.x + t * pw + bw * rnd(r, 0.6, 1.4), plaque.y + bw * 0.6);
      ctx.stroke();
    }
    ctx.restore();
  });

  // ---- Inhalt der Bildfliese
  const inner: Box = { x: plaque.x + pw * 0.1, y: plaque.y + ph * 0.08, w: pw * 0.8, h: ph * 0.84 };
  let y = inner.y + inner.h * 0.07;
  drawText(ctx, [dayText(rc), info.date].filter(Boolean).join(' · '), cx(inner), y, F.caps, u * 2.9, { key: 'tag', align: 'center', color: mix(ink, c.a1, 0.3), maxW: inner.w });
  const ms = Math.min(inner.w * (landscape ? 0.62 : 0.72), inner.h * (landscape ? 0.42 : 0.47));
  const my = y + u * 2 + ms * 0.55;
  drawMotif(ctx, motifs[0], cx(inner), my, ms, paperStyle(c, plaqueCol, { weight: 1.1 }));
  y = my + ms * 0.47;
  ribbon(rc, cx(inner), y + inner.h * 0.06, Math.min(inner.w * 1.12, pw * 0.95), inner.h * 0.13, info.title);
  y += inner.h * 0.06 + inner.h * 0.13 / 2 + u * 3.5;
  if (info.subtitle) {
    y += u * 3.5;
    drawText(ctx, info.subtitle, cx(inner), y, F.italic, fitSize(ctx, info.subtitle, F.italic, u * 4.4, inner.w), { key: 'untertitel', align: 'center', color: ink });
  }
  y += u * 3.5;
  if (y < inner.y + inner.h) ornament(ctx, cx(inner), y, u * 14, mix(c.a1, ink, 0.3), u * 0.22, pick(r, ['diamond', 'leaf', 'dots'] as const));
  if (info.coords && y + u * 4 < inner.y + inner.h + u * 2) drawText(ctx, info.coords, cx(inner), y + u * 4, F.caps, u * 2, { key: 'koordinaten', align: 'center', color: rgba(ink, 0.6), tracking: 0.25 });

  // ---- kleine Motivfliesen links und rechts (bzw. unten)
  const rest = motifs.slice(1, 5);
  const ts = landscape ? Math.min((box.w - pw) / 2 * 0.78, box.h * 0.3) : Math.min((box.h - ph) * 0.9, box.w * 0.22);
  if (ts > u * 9) {
    rest.forEach((id, i) => {
      let x: number, yy: number;
      if (landscape) {
        const left = i % 2 === 0;
        const row = Math.floor(i / 2);
        x = left ? (box.x + plaque.x) / 2 - ts / 2 : (plaque.x + pw + box.x + box.w) / 2 - ts / 2;
        yy = box.y + box.h * (rest.length > 2 ? (row ? 0.62 : 0.14) : 0.36);
      } else {
        x = cx(box) + (i - (Math.min(rest.length, 4) - 1) / 2) * ts * 1.15 - ts / 2;
        yy = plaque.y + ph + (box.y + box.h - plaque.y - ph - ts) / 2;
      }
      trackElement(ctx, 'obj', `fliese${i + 1}`, 'Motivfliese', { x, y: yy, w: ts, h: ts }, () => {
        withShadow(rc, u * 0.8, 0, u * 0.4, 0.25, () => {
          ctx.fillStyle = plaqueCol;
          ctx.fillRect(x, yy, ts, ts);
        });
        ctx.strokeStyle = border;
        ctx.lineWidth = ts * 0.05;
        ctx.strokeRect(x + ts * 0.06, yy + ts * 0.06, ts * 0.88, ts * 0.88);
        drawMotif(ctx, id, x + ts / 2, yy + ts / 2, ts * 0.68, paperStyle(c, plaqueCol));
      });
    });
  }
}

/** Eine bemalte Fliese: Viertelmuster in den Ecken ergeben über mehrere Fliesen ein durchlaufendes Ornament. */
function tile(ctx: CanvasRenderingContext2D, x: number, y: number, T: number, p: Pattern, c: Colors, glaze: string, r: Rng): void {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, T, T);
  ctx.clip();
  ctx.fillStyle = mix(glaze, r() < 0.5 ? '#ffffff' : c.a2, rnd(r, 0, 0.12));
  ctx.fillRect(x, y, T, T);
  const line = mix(c.a4, c.ink, 0.35);
  ctx.lineWidth = T * 0.012;
  ctx.strokeStyle = line;
  const mx = x + T / 2, my = y + T / 2;
  if (p === 'rosette') {
    // Viertelkreise in den Ecken
    ctx.fillStyle = mix(c.a4, glaze, 0.15);
    for (const [ex, ey] of [[x, y], [x + T, y], [x, y + T], [x + T, y + T]]) {
      ctx.beginPath(); ctx.arc(ex, ey, T * 0.3, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(ex, ey, T * 0.17, 0, Math.PI * 2); ctx.fillStyle = mix(c.a2, glaze, 0.2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = mix(c.a4, glaze, 0.15);
    }
    flower(ctx, mx, my, T * 0.24, c.a1, c.a3);
  } else if (p === 'stern') {
    ctx.fillStyle = mix(c.a1, glaze, 0.1);
    ctx.beginPath();
    for (let i = 0; i < 16; i++) {
      const a = (i * Math.PI) / 8, rr = i % 2 ? T * 0.17 : T * 0.36;
      ctx.lineTo(mx + Math.cos(a) * rr, my + Math.sin(a) * rr);
    }
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = mix(c.a2, glaze, 0.3);
    ctx.beginPath(); ctx.arc(mx, my, T * 0.12, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = mix(c.a3, glaze, 0.15);
    for (const [ex, ey] of [[x, y], [x + T, y], [x, y + T], [x + T, y + T]]) {
      ctx.beginPath();
      ctx.moveTo(ex, ey - T * 0.2); ctx.lineTo(ex + T * 0.2, ey); ctx.lineTo(ex, ey + T * 0.2); ctx.lineTo(ex - T * 0.2, ey);
      ctx.closePath(); ctx.fill(); ctx.stroke();
    }
  } else {
    ctx.strokeStyle = mix(c.a1, c.ink, 0.1);
    ctx.lineWidth = T * 0.03;
    ctx.beginPath(); ctx.arc(mx, my, T * 0.22, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = mix(c.a3, glaze, 0.1);
    ctx.strokeStyle = line;
    ctx.lineWidth = T * 0.012;
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      ctx.save();
      ctx.translate(mx + Math.cos(a) * T * 0.37, my + Math.sin(a) * T * 0.37);
      ctx.rotate(a);
      ctx.beginPath(); ctx.ellipse(0, 0, T * 0.12, T * 0.05, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.restore();
    }
    for (const [ex, ey] of [[x, y], [x + T, y], [x, y + T], [x + T, y + T]]) flower(ctx, ex, ey, T * 0.16, c.a2, c.a4);
    ctx.fillStyle = mix(c.a4, glaze, 0.2);
    ctx.beginPath(); ctx.arc(mx, my, T * 0.07, 0, Math.PI * 2); ctx.fill();
  }
  // Glasur-Glanz
  const g = ctx.createRadialGradient(x + T * 0.3, y + T * 0.25, 0, x + T * 0.3, y + T * 0.25, T * 0.9);
  g.addColorStop(0, 'rgba(255,255,255,0.2)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(x, y, T, T);
  ctx.restore();
  // Fuge
  ctx.strokeStyle = rgba(mix(c.ink, '#888888', 0.5), 0.35);
  ctx.lineWidth = T * 0.02;
  ctx.strokeRect(x, y, T, T);
}

/** Achtblättrige Blüte. */
function flower(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, petal: string, center: string): void {
  ctx.save();
  ctx.fillStyle = petal;
  ctx.strokeStyle = mix(petal, '#000000', 0.35);
  ctx.lineWidth = s * 0.05;
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    ctx.save();
    ctx.translate(x + Math.cos(a) * s * 0.55, y + Math.sin(a) * s * 0.55);
    ctx.rotate(a);
    ctx.beginPath();
    ctx.ellipse(0, 0, s * 0.42, s * 0.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  ctx.fillStyle = center;
  ctx.beginPath(); ctx.arc(x, y, s * 0.28, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.restore();
}

/** Schriftband mit eingeschlagenen Enden. */
function ribbon(rc: RC, x: number, y: number, w: number, h: number, text: string): void {
  const { ctx, colors: c, fonts: F, u } = rc;
  const col = c.a1, dark = mix(c.a1, '#000000', 0.3);
  const tail = h * 0.9;
  trackElement(ctx, 'obj', 'schriftband', 'Schriftband', { x: x - w / 2 - tail, y: y - h / 2, w: w + tail * 2, h: h * 1.3 }, () => {
    ctx.save();
    // Enden
    for (const s of [-1, 1]) {
      ctx.fillStyle = dark;
      ctx.beginPath();
      ctx.moveTo(x + s * (w / 2 - tail * 0.4), y - h * 0.2);
      ctx.lineTo(x + s * (w / 2 + tail), y - h * 0.2);
      ctx.lineTo(x + s * (w / 2 + tail * 0.6), y + h * 0.4);
      ctx.lineTo(x + s * (w / 2 + tail), y + h * 0.8);
      ctx.lineTo(x + s * (w / 2 - tail * 0.4), y + h * 0.8);
      ctx.closePath();
      ctx.fill();
    }
    withShadow(rc, u * 0.8, 0, u * 0.4, 0.25, () => {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.moveTo(x - w / 2, y - h / 2);
      ctx.quadraticCurveTo(x, y - h * 0.75, x + w / 2, y - h / 2);
      ctx.lineTo(x + w / 2, y + h / 2);
      ctx.quadraticCurveTo(x, y + h * 0.25, x - w / 2, y + h / 2);
      ctx.closePath();
      ctx.fill();
    });
    ctx.strokeStyle = rgba('#ffffff', 0.35);
    ctx.lineWidth = u * 0.15;
    ctx.stroke();
    ctx.restore();
    const ts = fitSize(ctx, text, F.display, h * 0.62, w * 0.86);
    drawText(ctx, text, x, y + ts * 0.26, F.display, ts, { key: 'titel', align: 'center', color: inkOn(col, c) });
  });
}
