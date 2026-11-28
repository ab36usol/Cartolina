/** Papierstruktur, Aquarell-Flecken, Stempel-Abrieb und andere Oberflächen. */
import type { Box, RC, Rng } from './core';
import { mulberry32, rnd } from './core';
import { hexToRgb, isDark, rgba } from '../palettes';
import { registerBase } from '../motifs/draw';

const grainCache = new Map<string, HTMLCanvasElement>();

function grainTile(px: number, dark: boolean, seed: number): HTMLCanvasElement {
  const key = `${px}|${dark}|${seed}`;
  const hit = grainCache.get(key);
  if (hit) return hit;
  const c = document.createElement('canvas');
  c.width = c.height = px;
  const g = c.getContext('2d')!;
  const img = g.createImageData(px, px);
  const r = mulberry32(seed);
  // Spärliche Körnchen in wenigen Stufen: wirkt wie Papier, lässt sich aber gut komprimieren
  for (let i = 0; i < img.data.length; i += 4) {
    const v = r();
    if (v > 0.16) continue;
    const light = v < 0.07;
    const val = light ? 255 : dark ? 0 : 70;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = val;
    img.data[i + 3] = (v < 0.035 || v > 0.13 ? 2 : 1) * (dark ? 9 : 11);
  }
  g.putImageData(img, 0, 0);
  if (grainCache.size > 12) grainCache.clear();
  grainCache.set(key, c);
  return c;
}

/** Feine Papierstruktur über einen Bereich (Pixel 1:1 im Ausgabegerät). */
export function paperGrain(rc: RC, b: Box = rc.full, strength = 1): void {
  if (!rc.texture) return;
  const { ctx, pxPerMm } = rc;
  const tileMm = 24;
  // Körnung ca. 0,2 mm (statt Einzelpixel): im Druck gleich, aber viel kleinere Dateien
  const px = Math.max(32, Math.min(256, Math.round(tileMm * Math.min(pxPerMm, 4.2))));
  const tile = grainTile(px, isDark(rc.colors.bg), 7);
  const pat = ctx.createPattern(tile, 'repeat');
  if (!pat) return;
  const s = tileMm / px;
  pat.setTransform(new DOMMatrix([s, 0, 0, s, 0, 0]));
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.globalAlpha = Math.min(1, strength);
  ctx.fillStyle = pat;
  ctx.fillRect(b.x, b.y, b.w, b.h);
  ctx.restore();

  // Fasern / Sprenkel
  const r = mulberry32(rc.seed + 99);
  ctx.save();
  ctx.lineCap = 'round';
  const n = Math.round((b.w * b.h) / 900);
  for (let i = 0; i < n; i++) {
    const x = b.x + r() * b.w, y = b.y + r() * b.h;
    const len = 0.6 + r() * 2.2, a = r() * Math.PI;
    ctx.strokeStyle = isDark(rc.colors.bg) ? 'rgba(255,255,255,0.05)' : `rgba(90,70,40,${0.04 + r() * 0.05})`;
    ctx.lineWidth = 0.08 + r() * 0.1;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + Math.cos(a) * len * 0.5 + r() - 0.5, y + Math.sin(a) * len * 0.5 + r() - 0.5, x + Math.cos(a) * len, y + Math.sin(a) * len);
    ctx.stroke();
  }
  ctx.restore();
}

export function fillBg(rc: RC, color = rc.colors.bg): void {
  const { ctx, full } = rc;
  ctx.fillStyle = color;
  ctx.fillRect(full.x, full.y, full.w, full.h);
}

export function vignette(rc: RC, strength = 0.35, color = '#000000'): void {
  const { ctx, full } = rc;
  const cxp = full.x + full.w / 2, cyp = full.y + full.h / 2;
  const r = Math.hypot(full.w, full.h) / 2;
  const g = ctx.createRadialGradient(cxp, cyp, r * 0.35, cxp, cyp, r);
  g.addColorStop(0, rgba(color, 0));
  g.addColorStop(1, rgba(color, strength));
  ctx.fillStyle = g;
  ctx.fillRect(full.x, full.y, full.w, full.h);
}

// ---------- Aquarell ----------

type Pt = [number, number];

function deform(pts: Pt[], r: Rng, depth: number, variance: number): Pt[] {
  let cur = pts;
  for (let d = 0; d < depth; d++) {
    const next: Pt[] = [];
    for (let i = 0; i < cur.length; i++) {
      const a = cur[i], b = cur[(i + 1) % cur.length];
      next.push(a);
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
      const g = (r() + r() + r() - 1.5) * len * variance;
      const ang = r() * Math.PI * 2;
      next.push([mx + Math.cos(ang) * g, my + Math.sin(ang) * g]);
    }
    cur = next;
  }
  return cur;
}

/** Aquarell-Klecks: viele transparente, leicht verformte Schichten. */
export function watercolor(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, color: string, r: Rng, layers = 22, alpha = 0.045): void {
  const base: Pt[] = [];
  const n = 10;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const k = 0.8 + r() * 0.35;
    base.push([x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k]);
  }
  const shaped = deform(base, r, 2, 0.35);
  ctx.save();
  ctx.fillStyle = rgba(color, alpha);
  for (let l = 0; l < layers; l++) {
    const p = deform(shaped, r, 3, 0.22);
    ctx.beginPath();
    p.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

// ---------- Stempel-Textur ----------

/** Radiert unregelmäßige, weiche Lücken in eine Stempel-Ebene (Offscreen-Canvas). */
export function erodeStamp(c: HTMLCanvasElement, seed: number, amount = 1): void {
  const g = c.getContext('2d')!;
  const r = mulberry32(seed);
  const W = c.width, H = c.height;
  const k = W / 600;
  g.save();
  g.globalCompositeOperation = 'destination-out';
  // 1) weiche Fehlstellen: grobes Rauschen, weich vergrößert
  const nw = Math.max(8, Math.round(W / 14)), nh = Math.max(8, Math.round(H / 14));
  const n = document.createElement('canvas');
  n.width = nw;
  n.height = nh;
  const ng = n.getContext('2d')!;
  const img = ng.createImageData(nw, nh);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = r();
    img.data[i + 3] = Math.round(Math.pow(v, 3.2) * 255 * Math.min(1, amount));
  }
  ng.putImageData(img, 0, 0);
  g.imageSmoothingEnabled = true;
  g.imageSmoothingQuality = 'high';
  g.globalAlpha = 0.85;
  g.drawImage(n, 0, 0, W, H);
  g.globalAlpha = 1;
  // 2) feine runde Sprenkel
  const dots = Math.round(((W * H) / 700) * amount);
  for (let i = 0; i < dots; i++) {
    g.fillStyle = `rgba(0,0,0,${0.3 + r() * 0.7})`;
    g.beginPath();
    g.arc(r() * W, r() * H, (0.3 + r() * 1.1) * k, 0, Math.PI * 2);
    g.fill();
  }
  // 3) ein schwächer gedruckter Rand (ungleichmäßiger Druck)
  const ang = r() * Math.PI;
  g.translate(W / 2, H / 2);
  g.rotate(ang);
  const grd = g.createLinearGradient(-W / 2, 0, W / 2, 0);
  grd.addColorStop(0, 'rgba(0,0,0,0.4)');
  grd.addColorStop(0.35, 'rgba(0,0,0,0)');
  grd.addColorStop(0.7, 'rgba(0,0,0,0.05)');
  grd.addColorStop(1, 'rgba(0,0,0,0.45)');
  g.fillStyle = grd;
  g.fillRect(-W, -H, W * 2, H * 2);
  g.restore();
}

/** Zeichnet eine Funktion auf eine Offscreen-Ebene (in mm-Koordinaten) und setzt sie zurück. */
export function withLayer(rc: RC, b: Box, draw: (ctx: CanvasRenderingContext2D) => void, post?: (c: HTMLCanvasElement) => void): void {
  const k = rc.pxPerMm;
  const W = Math.max(1, Math.ceil(b.w * k)), H = Math.max(1, Math.ceil(b.h * k));
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d')!;
  g.setTransform(k, 0, 0, k, -b.x * k, -b.y * k);
  registerBase(g);
  draw(g);
  post?.(c);
  rc.ctx.drawImage(c, b.x, b.y, b.w, b.h);
}

/** Ein leichter Farbverlauf (z. B. Himmel). */
export function linear(ctx: CanvasRenderingContext2D, b: Box, stops: [number, string][], vertical = true): void {
  const g = vertical ? ctx.createLinearGradient(0, b.y, 0, b.y + b.h) : ctx.createLinearGradient(b.x, 0, b.x + b.w, 0);
  for (const [o, c] of stops) g.addColorStop(o, c);
  ctx.fillStyle = g;
  ctx.fillRect(b.x, b.y, b.w, b.h);
}

export function speckle(ctx: CanvasRenderingContext2D, b: Box, color: string, r: Rng, count: number, size: number): void {
  const [cr, cg, cb] = hexToRgb(color);
  for (let i = 0; i < count; i++) {
    ctx.fillStyle = `rgba(${cr},${cg},${cb},${rnd(r, 0.15, 0.6)})`;
    const s = rnd(r, 0.3, 1) * size;
    ctx.beginPath();
    ctx.arc(b.x + r() * b.w, b.y + r() * b.h, s, 0, Math.PI * 2);
    ctx.fill();
  }
}
