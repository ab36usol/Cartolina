/** Layout „Foto-Banner“: Eigenes Foto als Hintergrund mit Verlauf (ohne Foto: gezeichnete Landschaft). */
import { pick, rnd, type Box, type RC } from '../core';
import { drawText, fitSize } from '../text';
import { linear, paperGrain } from '../texture';
import { drawMotif, leafColor, waterColor } from '../../motifs/draw';
import { mix, rgba } from '../../palettes';
import { motifList, textMetrics } from './common';

/**
 * „Foto-Banner“: eigenes Foto als Hintergrund, Verlauf, großer Text.
 * Ohne Foto wird eine gezeichnete Landschaft in den Palettenfarben verwendet.
 */
export function renderFotoBanner(rc: RC): void {
  const { ctx, full, box, colors: c, fonts: F, rng: r, u, info } = rc;
  if (rc.photo) drawPhotoCover(rc, rc.photo, full);
  else scenicFallback(rc);

  const variant = pick(r, ['bottom', 'band', 'side'] as const);
  const dark = mix(c.ink, '#000000', 0.35);
  const light = mix(c.bg, '#ffffff', 0.75);
  const textBox: Box = rc.other ? box : rc.safe;

  // Verlauf / Band
  if (variant === 'bottom') {
    linear(ctx, { x: full.x, y: full.y + full.h * 0.35, w: full.w, h: full.h * 0.65 }, [[0, rgba(dark, 0)], [0.55, rgba(dark, 0.45)], [1, rgba(dark, 0.78)]]);
  } else if (variant === 'side') {
    const left = rc.other && rc.format.spreadTextSide === 'right' ? false : true;
    const g = ctx.createLinearGradient(left ? full.x : full.x + full.w, 0, left ? full.x + full.w * 0.7 : full.x + full.w * 0.3, 0);
    g.addColorStop(0, rgba(dark, 0.8));
    g.addColorStop(0.6, rgba(dark, 0.35));
    g.addColorStop(1, rgba(dark, 0));
    ctx.fillStyle = g;
    ctx.fillRect(full.x, full.y, full.w, full.h);
  } else {
    const bh = textBox.h * 0.42;
    const by = textBox.y + textBox.h * 0.5;
    ctx.fillStyle = rgba(mix(c.a1, dark, 0.35), 0.82);
    ctx.fillRect(full.x, by, full.w, bh);
    ctx.strokeStyle = rgba(light, 0.8);
    ctx.lineWidth = u * 0.18;
    for (const yy of [by + u * 1.6, by + bh - u * 1.6]) {
      ctx.beginPath();
      ctx.moveTo(full.x, yy);
      ctx.lineTo(full.x + full.w, yy);
      ctx.stroke();
    }
  }
  paperGrain(rc, full, 0.5);

  // Text
  const useScript = r() < 0.5;
  const titleSpec = useScript ? F.script : F.display;
  const align: 'left' | 'center' = variant === 'band' ? 'center' : 'left';
  const tw = variant === 'side' ? textBox.w * 0.55 : textBox.w * 0.9;
  const tx = align === 'center' ? textBox.x + textBox.w / 2 : textBox.x + u * 2;
  const ts = fitSize(ctx, info.title, titleSpec, textBox.h * (useScript ? 0.24 : 0.2), tw);
  const mt = textMetrics(ctx, info.title, titleSpec, ts);
  const shadow = { color: rgba('#000000', 0.35), blur: u * 1.2 };
  let base: number;
  if (variant === 'band') base = textBox.y + textBox.h * 0.5 + textBox.h * 0.42 * 0.62;
  else if (variant === 'side') base = textBox.y + textBox.h * 0.55;
  else base = textBox.y + textBox.h - u * (info.subtitle ? 12 : 4) - mt.desc;
  const capsY = base - mt.asc - u * 4.5;
  const day = info.day ? `Tag ${info.day}` : '';
  drawText(ctx, day, tx, capsY, F.caps, u * 3.2, { key: 'tag', align, color: light, shadow });
  if (align === 'left' && day) {
    const dw = textMetrics(ctx, day, F.caps, u * 3.2).w * (1 + (F.caps.tracking ?? 0) * 0.8);
    ctx.strokeStyle = light;
    ctx.lineWidth = u * 0.2;
    ctx.beginPath();
    ctx.moveTo(tx + dw + u * 3, capsY - u * 1.1);
    ctx.lineTo(tx + dw + u * 18, capsY - u * 1.1);
    ctx.stroke();
  }
  drawText(ctx, info.title, tx, base, titleSpec, ts, { key: 'titel', align, color: light, shadow });
  if (info.subtitle) {
    const ss = fitSize(ctx, info.subtitle, F.italic, u * 5, tw);
    drawText(ctx, info.subtitle, tx + (align === 'left' ? u * 0.4 : 0), base + mt.desc + u * 7, F.italic, ss, { key: 'untertitel', align, color: light, shadow });
  }
  if (info.coords) {
    drawText(ctx, info.coords, textBox.x + textBox.w, textBox.y + u * 2.5, F.caps, u * 2, { key: 'koordinaten', align: 'right', color: rgba(light, 0.85), tracking: 0.25, shadow });
  }
  // kleines Motiv als Signet
  if (!rc.photo) return;
  const motifs = motifList(rc);
  drawMotif(ctx, motifs[0], textBox.x + textBox.w - u * 7, textBox.y + textBox.h - u * 7, u * 12, { colors: { ...c, ink: light }, mono: light, weight: 1.3 });
}

export function drawPhotoCover(rc: RC, img: HTMLImageElement, b: Box): void {
  const { ctx } = rc;
  const s = Math.max(b.w / img.naturalWidth, b.h / img.naturalHeight);
  const w = img.naturalWidth * s, h = img.naturalHeight * s;
  const [fx, fy] = rc.photoFocus;
  const x = b.x + (b.w - w) * fx;
  const y = b.y + (b.h - h) * fy;
  ctx.save();
  ctx.beginPath();
  ctx.rect(b.x, b.y, b.w, b.h);
  ctx.clip();
  ctx.drawImage(img, x, y, w, h);
  ctx.restore();
}

/** Gezeichnete Landschaft (Sonne, Hügel, Zypressen, Fluss/Meer) als Ersatz für ein Foto. */
export function scenicFallback(rc: RC): void {
  const { ctx, full, colors: c, rng: r, u } = rc;
  const leaf = leafColor(c);
  const water = waterColor(c);
  const sky1 = mix(c.a2, '#ffffff', 0.35);
  const sky2 = mix(c.a3, '#ffffff', 0.45);
  linear(ctx, full, [[0, sky1], [0.62, sky2], [1, sky2]]);
  const sunX = full.x + full.w * rnd(r, 0.58, 0.8), sunY = full.y + full.h * 0.38;
  const sr = Math.min(full.w, full.h) * 0.11;
  const glow = ctx.createRadialGradient(sunX, sunY, sr * 0.5, sunX, sunY, sr * 4);
  glow.addColorStop(0, rgba('#ffffff', 0.55));
  glow.addColorStop(1, rgba('#ffffff', 0));
  ctx.fillStyle = glow;
  ctx.fillRect(full.x, full.y, full.w, full.h);
  ctx.fillStyle = mix(c.a3, '#ffffff', 0.25);
  ctx.beginPath();
  ctx.arc(sunX, sunY, sr, 0, Math.PI * 2);
  ctx.fill();
  // Hügel-Schichten (Luftperspektive)
  const layers = 4;
  for (let i = 0; i < layers; i++) {
    const t = i / (layers - 1);
    const base = full.y + full.h * (0.5 + t * 0.14);
    const col = mix(mix(leaf, c.ink, 0.12 + t * 0.3), sky2, 0.62 - t * 0.55);
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(full.x, full.y + full.h);
    const n = 7;
    const amp = full.h * (0.06 + 0.02 * r());
    const ph = r() * 6;
    for (let k = 0; k <= n * 4; k++) {
      const x = full.x + (k / (n * 4)) * full.w;
      const y = base - Math.sin(k / 4 + ph) * amp * 0.6 - Math.sin(k / 9 + ph * 2) * amp;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(full.x + full.w, full.y + full.h);
    ctx.closePath();
    ctx.fill();
    // Zypressen auf der zweiten Ebene
    if (i === 1 || i === 2) {
      const count = 3 + Math.floor(r() * 4);
      for (let k = 0; k < count; k++) {
        const x = full.x + full.w * rnd(r, 0.05, 0.95);
        const h = full.h * rnd(r, 0.08, 0.16) * (i === 2 ? 1.3 : 1);
        const y = base - full.h * 0.03;
        ctx.fillStyle = mix(col, c.ink, 0.25);
        ctx.beginPath();
        ctx.moveTo(x, y - h);
        ctx.quadraticCurveTo(x + h * 0.16, y - h * 0.45, x + h * 0.06, y);
        ctx.lineTo(x - h * 0.06, y);
        ctx.quadraticCurveTo(x - h * 0.16, y - h * 0.45, x, y - h);
        ctx.fill();
      }
    }
  }
  // Fluss
  ctx.fillStyle = mix(water, '#ffffff', 0.2);
  ctx.beginPath();
  const bx = full.x + full.w * 0.55;
  ctx.moveTo(bx - u * 1, full.y + full.h * 0.66);
  ctx.bezierCurveTo(bx - full.w * 0.1, full.y + full.h * 0.78, bx + full.w * 0.15, full.y + full.h * 0.85, bx - full.w * 0.05, full.y + full.h);
  ctx.lineTo(bx + full.w * 0.3, full.y + full.h);
  ctx.bezierCurveTo(bx + full.w * 0.3, full.y + full.h * 0.85, bx + full.w * 0.02, full.y + full.h * 0.78, bx + u * 1, full.y + full.h * 0.66);
  ctx.closePath();
  ctx.fill();
  // Vögel
  ctx.strokeStyle = rgba(c.ink, 0.55);
  ctx.lineWidth = u * 0.22;
  for (let k = 0; k < 3; k++) {
    const x = full.x + full.w * rnd(r, 0.2, 0.5), y = full.y + full.h * rnd(r, 0.15, 0.3), s = u * rnd(r, 1.2, 2);
    ctx.beginPath();
    ctx.moveTo(x - s, y);
    ctx.quadraticCurveTo(x - s / 2, y - s * 0.6, x, y);
    ctx.quadraticCurveTo(x + s / 2, y - s * 0.6, x + s, y);
    ctx.stroke();
  }
}
