// Gemeinsame Bausteine für die „Objekt“-Layouts (Briefmarke, Fahrkarte, Polaroid, Pinnwand …):
// Schatten, Klebeband, Reißzwecken, Zähnung, Kontrastfarben.
import type { Box, RC, Rng } from '../core';
import { rnd } from '../core';
import type { Colors } from '../../palettes';
import { luminance, mix, rgba } from '../../palettes';
import type { MotifStyle } from '../../motifs/draw';

/** Kontrast zweier Farben (WCAG). */
export function contrast(a: string, b: string): number {
  const la = luminance(a), lb = luminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

/** Gut lesbare Schriftfarbe auf einer Fläche: Palettenschrift, sonst Hintergrund, sonst Schwarz/Weiß. */
export function inkOn(surface: string, c: Colors): string {
  if (contrast(c.ink, surface) >= 4) return c.ink;
  if (contrast(c.bg, surface) >= 4) return c.bg;
  return luminance(surface) > 0.35 ? '#26231f' : '#f6f1e6';
}

/** Akzentfarbe, die auf der Fläche noch erkennbar ist. */
export function accentOn(surface: string, color: string, min = 2.2): string {
  if (contrast(color, surface) >= min) return color;
  return mix(color, luminance(surface) > 0.35 ? '#000000' : '#ffffff', 0.45);
}

/** Motiv-Stil für helle Papierflächen (Linien gut sichtbar, auch bei dunklen Paletten). */
export function paperStyle(c: Colors, surface: string, extra: Partial<MotifStyle> = {}): MotifStyle {
  return { colors: c, ink: inkOn(surface, c), ...extra };
}

/** Helles Papier, das zur Palette passt (bei dunklen Paletten ein warmes Cremeweiß). */
export function paperColor(c: Colors, t = 0.75): string {
  return luminance(c.bg) > 0.45 ? mix(c.bg, '#ffffff', t * 0.8) : mix(c.a2, '#fbf6ea', t);
}

export function roundRectPath(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

/** Weicher Schlagschatten (Maße in mm, unabhängig von der Auflösung). */
export function withShadow(rc: RC, blur: number, dx: number, dy: number, alpha: number, draw: () => void): void {
  const { ctx } = rc;
  ctx.save();
  // shadow* arbeitet in Gerätepixeln und ignoriert die Transformation → Faktor aus der aktuellen Matrix
  const m = ctx.getTransform();
  const k = Math.hypot(m.a, m.b);
  ctx.shadowColor = `rgba(0,0,0,${alpha})`;
  ctx.shadowBlur = blur * k;
  ctx.shadowOffsetX = dx * k;
  ctx.shadowOffsetY = dy * k;
  draw();
  ctx.restore();
}

/** Rand mit Briefmarken-Zähnung (Halbkreise nach innen). */
export function perforatedPath(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, tooth: number): void {
  const nx = Math.max(3, Math.round(w / tooth)), ny = Math.max(3, Math.round(h / tooth));
  const sx = w / nx, sy = h / ny, r = Math.min(sx, sy) * 0.32;
  ctx.beginPath();
  ctx.moveTo(x, y);
  for (let i = 1; i < nx; i++) { ctx.lineTo(x + i * sx - r, y); ctx.arc(x + i * sx, y, r, Math.PI, 0, true); }
  ctx.lineTo(x + w, y);
  for (let i = 1; i < ny; i++) { ctx.lineTo(x + w, y + i * sy - r); ctx.arc(x + w, y + i * sy, r, -Math.PI / 2, Math.PI / 2, true); }
  ctx.lineTo(x + w, y + h);
  for (let i = nx - 1; i >= 1; i--) { ctx.lineTo(x + i * sx + r, y + h); ctx.arc(x + i * sx, y + h, r, 0, Math.PI, true); }
  ctx.lineTo(x, y + h);
  for (let i = ny - 1; i >= 1; i--) { ctx.lineTo(x, y + i * sy + r); ctx.arc(x, y + i * sy, r, Math.PI / 2, -Math.PI / 2, true); }
  ctx.closePath();
}

/** Halbtransparenter Klebestreifen mit ausgefransten Enden, zentriert bei (x, y). */
export function tape(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, rotDeg: number, color: string, r: Rng): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate((rotDeg * Math.PI) / 180);
  ctx.beginPath();
  const n = 6;
  ctx.moveTo(-w / 2, -h / 2);
  ctx.lineTo(w / 2, -h / 2);
  for (let i = 1; i <= n; i++) ctx.lineTo(w / 2 + (i % 2 ? 1 : -1) * h * rnd(r, 0.03, 0.09), -h / 2 + (h * i) / n);
  ctx.lineTo(-w / 2, h / 2);
  for (let i = n - 1; i >= 0; i--) ctx.lineTo(-w / 2 + (i % 2 ? 1 : -1) * h * rnd(r, 0.03, 0.09), -h / 2 + (h * i) / n);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = h * 0.03;
  ctx.stroke();
  ctx.restore();
}

/** Reißzwecke von oben gesehen. */
export function pushpin(rc: RC, x: number, y: number, rad: number, color: string): void {
  const { ctx } = rc;
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.32)';
  ctx.beginPath();
  ctx.ellipse(x + rad * 0.45, y + rad * 0.55, rad * 1.05, rad * 0.85, 0.5, 0, Math.PI * 2);
  ctx.fill();
  const g = ctx.createRadialGradient(x - rad * 0.35, y - rad * 0.4, rad * 0.1, x, y, rad);
  g.addColorStop(0, mix(color, '#ffffff', 0.55));
  g.addColorStop(0.45, color);
  g.addColorStop(1, mix(color, '#000000', 0.45));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, rad, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  ctx.beginPath();
  ctx.ellipse(x - rad * 0.35, y - rad * 0.4, rad * 0.28, rad * 0.16, -0.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** Bild formatfüllend in einen Bereich (Fokuspunkt 0–1). */
export function coverImage(ctx: CanvasRenderingContext2D, img: HTMLImageElement, b: Box, focus: [number, number]): void {
  const k = Math.max(b.w / img.width, b.h / img.height);
  const w = img.width * k, h = img.height * k;
  ctx.save();
  ctx.beginPath();
  ctx.rect(b.x, b.y, b.w, b.h);
  ctx.clip();
  ctx.drawImage(img, b.x - (w - b.w) * focus[0], b.y - (h - b.h) * focus[1], w, h);
  ctx.restore();
}

/** Feine Wellenlinien wie auf Fahrkarten und Banknoten. */
export function guilloche(ctx: CanvasRenderingContext2D, b: Box, color: string, lw: number, r: Rng, lines = 14): void {
  ctx.save();
  ctx.beginPath();
  ctx.rect(b.x, b.y, b.w, b.h);
  ctx.clip();
  ctx.strokeStyle = color;
  ctx.lineWidth = lw;
  const ph = rnd(r, 0, 6), f1 = rnd(r, 3, 5), f2 = rnd(r, 7, 11);
  for (let i = 0; i < lines; i++) {
    const y0 = b.y + (b.h * (i + 0.5)) / lines;
    ctx.beginPath();
    for (let k = 0; k <= 120; k++) {
      const t = k / 120;
      const x = b.x + t * b.w;
      const y = y0 + Math.sin(t * Math.PI * f1 + ph + i * 0.5) * b.h * 0.05 + Math.sin(t * Math.PI * f2 + i) * b.h * 0.015;
      if (k) ctx.lineTo(x, y);
      else ctx.moveTo(x, y);
    }
    ctx.stroke();
  }
  ctx.restore();
}

/** Schraffur (Kupferstich-Optik) in einem Bereich. */
export function hatch(ctx: CanvasRenderingContext2D, b: Box, color: string, gap: number, lw: number, angleDeg = 45): void {
  ctx.save();
  ctx.beginPath();
  ctx.rect(b.x, b.y, b.w, b.h);
  ctx.clip();
  ctx.translate(b.x + b.w / 2, b.y + b.h / 2);
  ctx.rotate((angleDeg * Math.PI) / 180);
  const d = Math.hypot(b.w, b.h);
  ctx.strokeStyle = color;
  ctx.lineWidth = lw;
  ctx.beginPath();
  for (let x = -d / 2; x <= d / 2; x += gap) { ctx.moveTo(x, -d / 2); ctx.lineTo(x, d / 2); }
  ctx.stroke();
  ctx.restore();
}

/** Strichcode (rein dekorativ, aus der Variante abgeleitet). */
export function barcode(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string, r: Rng): void {
  ctx.save();
  ctx.fillStyle = color;
  let p = x;
  while (p < x + w) {
    const bw = (w / 70) * (1 + Math.floor(r() * 3));
    if (p + bw > x + w) break;
    ctx.fillRect(p, y, bw * 0.75, h);
    p += bw + (w / 70) * (1 + Math.floor(r() * 2));
  }
  ctx.restore();
}

/** Durchhängende Schnur zwischen zwei Punkten (mit Schatten). */
export function string(rc: RC, a: { x: number; y: number }, b: { x: number; y: number }, color: string, lw: number, sag = 0.07): void {
  const { ctx } = rc;
  const len = Math.hypot(b.x - a.x, b.y - a.y);
  const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2 + len * sag;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(0,0,0,0.28)';
  ctx.lineWidth = lw * 1.1;
  ctx.beginPath();
  ctx.moveTo(a.x + lw * 0.9, a.y + lw * 1.4);
  ctx.quadraticCurveTo(mx + lw * 0.9, my + lw * 2.2, b.x + lw * 0.9, b.y + lw * 1.4);
  ctx.stroke();
  ctx.strokeStyle = color;
  ctx.lineWidth = lw;
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.quadraticCurveTo(mx, my, b.x, b.y);
  ctx.stroke();
  // feine Faser-Glanzlinie
  ctx.strokeStyle = rgba('#ffffff', 0.18);
  ctx.lineWidth = lw * 0.3;
  ctx.stroke();
  ctx.restore();
}

/** Punkt (lx, ly) relativ zum Mittelpunkt (cx, cy), gedreht um rotDeg. */
export function rotPoint(cx: number, cy: number, lx: number, ly: number, rotDeg: number): { x: number; y: number } {
  const a = (rotDeg * Math.PI) / 180;
  return { x: cx + lx * Math.cos(a) - ly * Math.sin(a), y: cy + lx * Math.sin(a) + ly * Math.cos(a) };
}

/** Name des Orts der vorherigen bzw. nächsten Zeile im Reiseplan (für Fahrkarte, Wegweiser). */
export function neighbourPlace(rc: RC, d: -1 | 1): string {
  const rows = rc.project.rows;
  const first = rc.info.rows[0], last = rc.info.rows[rc.info.rows.length - 1];
  if (!first) return '';
  const i = rows.indexOf(d < 0 ? first : last);
  const n = i >= 0 ? rows[i + d] : undefined;
  return n?.place.trim() ?? '';
}
