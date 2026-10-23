// Erfolge als kleine Abzeichen-Grafiken. Mehrere Stilrichtungen, alle aus denselben Motiven.
// Gezeichnet wird in beliebigen Einheiten (mm auf der Seite, Pixel beim Einzel-Export).
import { drawMotif, type MotifStyle } from '../motifs/draw';
import { MOTIF_MAP } from '../motifs/library';
import { prng } from '../motifs/shapes';
import { mix, rgba, type Colors } from '../palettes';
import { arcText } from '../render/text';
import type { FontSpec } from '../fonts';

export type BadgeStyle = 'buchmalerei' | 'medaille' | 'siegel' | 'majolika';
export type BadgeTint = 'gruen' | 'rot' | 'blau' | 'violett' | 'ocker';

export const BADGE_STYLES: { id: BadgeStyle; name: string; hint: string }[] = [
  { id: 'buchmalerei', name: 'Buchmalerei', hint: 'Goldrahmen, gemusterter Grund, goldene Initiale – wie im Stundenbuch' },
  { id: 'medaille', name: 'Medaille', hint: 'Geprägte Goldmünze mit Emaille-Feld und Schriftband' },
  { id: 'siegel', name: 'Wachssiegel', hint: 'Gepresstes Siegelwachs mit Umschrift' },
  { id: 'majolika', name: 'Majolika-Fliese', hint: 'Handbemalte italienische Fliese in Kobaltblau und Gelb' },
];

export const BADGE_TINTS: { id: BadgeTint; name: string }[] = [
  { id: 'gruen', name: 'Grün' },
  { id: 'rot', name: 'Rot' },
  { id: 'blau', name: 'Blau' },
  { id: 'violett', name: 'Violett' },
  { id: 'ocker', name: 'Ocker' },
];

export interface Achievement {
  id: string;
  title: string;
  /** Kurzer Text fürs Schriftband / die Umschrift (leer = Titel) */
  short: string;
  /** Beschreibung (z. B. wann/wo) */
  note: string;
  /** Initiale (leer = erster Buchstabe des Titels) */
  letter: string;
  motif: string;
  tint: BadgeTint;
  unlocked: boolean;
}

/** Feldfarben je Tönung: [Grund, hell, dunkel] */
const FIELD: Record<BadgeTint, [string, string, string]> = {
  gruen: ['#1F4A2E', '#3A7A4C', '#0B2213'],
  rot: ['#6E1A1E', '#A8363A', '#2E0709'],
  blau: ['#1B3262', '#3A5C9E', '#0A1530'],
  violett: ['#4A2358', '#76448A', '#1F0B27'],
  ocker: ['#6E4A14', '#A9792C', '#2E1D05'],
};

const WAX: Record<BadgeTint, string> = {
  gruen: '#2F5B36', rot: '#9B1F22', blau: '#22407A', violett: '#5B2A6B', ocker: '#A0661B',
};

const GOLD = { hi: '#FFF1BF', light: '#F3D27A', mid: '#D3A23C', dark: '#8A5A14', deep: '#4A2E07' };

const CAPS: FontSpec = { family: 'Josefin Sans', weight: 700, tracking: 0.14 };

export function badgeLetter(a: Achievement): string {
  return (a.letter || a.title.trim().charAt(0) || '?').charAt(0).toLocaleUpperCase('de-DE');
}

export function badgeText(a: Achievement): string {
  return (a.short || a.title).trim();
}

// ------------------------------------------------------------------ Hilfen

function scaleOf(ctx: CanvasRenderingContext2D): number {
  const t = ctx.getTransform();
  return Math.hypot(t.a, t.b) || 1;
}

/** Zeichnet auf eine Zwischenebene (gleiche Einheiten) und gibt sie zurück. */
function layer(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, draw: (g: CanvasRenderingContext2D) => void): HTMLCanvasElement {
  const k = scaleOf(ctx);
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.ceil(w * k));
  c.height = Math.max(1, Math.ceil(h * k));
  const g = c.getContext('2d')!;
  g.setTransform(k, 0, 0, k, -x * k, -y * k);
  g.imageSmoothingQuality = 'high';
  draw(g);
  return c;
}

function goldLinear(ctx: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number): CanvasGradient {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  g.addColorStop(0, GOLD.hi);
  g.addColorStop(0.22, GOLD.light);
  g.addColorStop(0.55, GOLD.mid);
  g.addColorStop(0.8, GOLD.dark);
  g.addColorStop(1, GOLD.light);
  return g;
}

function figureColors(style: BadgeStyle): Colors {
  switch (style) {
    case 'majolika':
      return { bg: '#F4EEDD', ink: '#1C3A86', a1: '#D9662A', a2: '#EBB935', a3: '#2C62B8', a4: '#7E4A9E' };
    default:
      return { bg: '#F0E4C6', ink: '#1A110A', a1: '#C0392B', a2: '#E2A72E', a3: '#2F5DA8', a4: '#7B3F8C' };
  }
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** Motiv auf eigene Ebene zeichnen und mit Schlagschatten einsetzen. */
function figure(ctx: CanvasRenderingContext2D, id: string, cx: number, cy: number, size: number, st: MotifStyle, shadow?: { color: string; blur: number; dx: number; dy: number }): void {
  if (!MOTIF_MAP[id]) return;
  const pad = size * 0.15;
  const x = cx - size / 2 - pad, y = cy - size / 2 - pad, w = size + 2 * pad;
  const c = layer(ctx, x, y, w, w, (g) => drawMotif(g, id, cx, cy, size, { ...st, untracked: true }));
  ctx.save();
  if (shadow) {
    const k = scaleOf(ctx);
    ctx.shadowColor = shadow.color;
    ctx.shadowBlur = shadow.blur * k;
    ctx.shadowOffsetX = shadow.dx * k;
    ctx.shadowOffsetY = shadow.dy * k;
  }
  ctx.drawImage(c, x, y, w, w);
  ctx.restore();
}

/** Goldener Schein hinter freigeschalteten Abzeichen. */
function halo(ctx: CanvasRenderingContext2D, s: number, shape: () => void): void {
  const k = scaleOf(ctx);
  ctx.save();
  ctx.shadowColor = 'rgba(255,198,64,0.95)';
  ctx.fillStyle = 'rgba(255,214,110,1)';
  for (const blur of [0.22, 0.12, 0.05]) {
    ctx.shadowBlur = s * blur * k;
    shape();
    ctx.fill();
  }
  ctx.restore();
}

function padlock(ctx: CanvasRenderingContext2D, x: number, y: number, s: number): void {
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.fillStyle = '#2A2A2E';
  ctx.strokeStyle = '#BFC3C9';
  ctx.lineWidth = s * 0.07;
  ctx.beginPath();
  ctx.arc(x, y - s * 0.12, s * 0.22, Math.PI, 0);
  ctx.lineTo(x + s * 0.22, y + 0.02 * s);
  ctx.moveTo(x - s * 0.22, y + 0.02 * s);
  ctx.lineTo(x - s * 0.22, y - s * 0.12);
  ctx.stroke();
  roundRect(ctx, x - s * 0.34, y, s * 0.68, s * 0.5, s * 0.08);
  ctx.fill();
  ctx.lineWidth = s * 0.05;
  ctx.stroke();
  ctx.fillStyle = '#BFC3C9';
  ctx.beginPath();
  ctx.arc(x, y + s * 0.2, s * 0.06, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(x - s * 0.025, y + s * 0.2, s * 0.05, s * 0.16);
  ctx.restore();
}

// ------------------------------------------------------------------ Hauptfunktion

export interface BadgeOpts {
  /** Schein / Strahlen bei freigeschalteten Erfolgen (Standard: an) */
  glow?: boolean;
  /** Gesperrte Erfolge mit Schloss zeigen (Standard: an) */
  lockIcon?: boolean;
}

/**
 * Zeichnet ein Abzeichen zentriert bei (cx, cy). size = Kantenlänge des Abzeichens selbst;
 * der Schein ragt bis ca. 25 % darüber hinaus.
 */
export function drawBadge(ctx: CanvasRenderingContext2D, a: Achievement, cx: number, cy: number, size: number, style: BadgeStyle, o: BadgeOpts = {}): void {
  const glow = (o.glow ?? true) && a.unlocked;
  const ext = size * 1.6;
  const draw = (g: CanvasRenderingContext2D) => {
    g.lineCap = 'round';
    g.lineJoin = 'round';
    if (style === 'medaille') medaille(g, a, cx, cy, size, glow);
    else if (style === 'siegel') siegel(g, a, cx, cy, size, glow);
    else if (style === 'majolika') majolika(g, a, cx, cy, size, glow);
    else buchmalerei(g, a, cx, cy, size, glow);
  };
  if (a.unlocked) {
    ctx.save();
    draw(ctx);
    ctx.restore();
    return;
  }
  // Gesperrt: entsättigt und abgedunkelt
  const c = layer(ctx, cx - ext / 2, cy - ext / 2, ext, ext, draw);
  ctx.save();
  ctx.filter = 'grayscale(0.9) brightness(0.62) contrast(0.92)';
  ctx.drawImage(c, cx - ext / 2, cy - ext / 2, ext, ext);
  ctx.restore();
  if (o.lockIcon ?? true) padlock(ctx, cx + size * 0.34, cy + size * 0.24, size * 0.2);
}

// ------------------------------------------------------------------ Buchmalerei

function buchmalerei(ctx: CanvasRenderingContext2D, a: Achievement, cx: number, cy: number, s: number, glow: boolean): void {
  const x0 = cx - s / 2, y0 = cy - s / 2;
  const [base, light, dark] = FIELD[a.tint] ?? FIELD.gruen;
  if (glow) halo(ctx, s, () => { ctx.beginPath(); ctx.rect(x0, y0, s, s); });

  // Äußerer Rand + Goldleiste mit Fase
  ctx.fillStyle = GOLD.deep;
  ctx.fillRect(x0, y0, s, s);
  const b1 = s * 0.018, b2 = s * 0.085;
  ctx.fillStyle = goldLinear(ctx, x0, y0, x0 + s, y0 + s);
  ctx.beginPath();
  ctx.rect(x0 + b1, y0 + b1, s - 2 * b1, s - 2 * b1);
  ctx.rect(x0 + b2, y0 + b2, s - 2 * b2, s - 2 * b2);
  ctx.fill('evenodd');
  const bevel = (pts: number[][], col: string) => {
    ctx.fillStyle = col;
    ctx.beginPath();
    pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.closePath();
    ctx.fill();
  };
  const o1 = b1, o2 = b2, e = s;
  bevel([[x0 + o1, y0 + o1], [x0 + e - o1, y0 + o1], [x0 + e - o2, y0 + o2], [x0 + o2, y0 + o2]], 'rgba(255,250,220,0.35)');
  bevel([[x0 + o1, y0 + o1], [x0 + o2, y0 + o2], [x0 + o2, y0 + e - o2], [x0 + o1, y0 + e - o1]], 'rgba(255,250,220,0.18)');
  bevel([[x0 + o1, y0 + e - o1], [x0 + o2, y0 + e - o2], [x0 + e - o2, y0 + e - o2], [x0 + e - o1, y0 + e - o1]], 'rgba(60,30,0,0.35)');
  bevel([[x0 + e - o1, y0 + o1], [x0 + e - o1, y0 + e - o1], [x0 + e - o2, y0 + e - o2], [x0 + e - o2, y0 + o2]], 'rgba(60,30,0,0.22)');
  // Punzierte Perlen in der Goldleiste
  ctx.fillStyle = 'rgba(90,55,5,0.45)';
  const mid = (b1 + b2) / 2, n = 14;
  for (let i = 0; i <= n; i++) {
    const t = b2 + ((s - 2 * b2) * i) / n;
    for (const [px, py] of [[x0 + t, y0 + mid], [x0 + t, y0 + s - mid], [x0 + mid, y0 + t], [x0 + s - mid, y0 + t]]) {
      ctx.beginPath();
      ctx.arc(px, py, s * 0.0085, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Dunkle Zierleiste mit Würfelmuster
  const b3 = s * 0.115;
  ctx.fillStyle = dark;
  ctx.fillRect(x0 + b2, y0 + b2, s - 2 * b2, s - 2 * b2);
  const cell = (b3 - b2) / 2;
  ctx.fillStyle = rgba(light, 0.55);
  for (let i = 0; i * cell < s - 2 * b2; i++) {
    const t = b2 + i * cell;
    for (let j = 0; j < 2; j++) {
      if ((i + j) % 2) continue;
      ctx.fillRect(x0 + t, y0 + b2 + j * cell, cell, cell);
      ctx.fillRect(x0 + t, y0 + s - b2 - (j + 1) * cell, cell, cell);
      ctx.fillRect(x0 + b2 + j * cell, y0 + t, cell, cell);
      ctx.fillRect(x0 + s - b2 - (j + 1) * cell, y0 + t, cell, cell);
    }
  }
  ctx.strokeStyle = GOLD.mid;
  ctx.lineWidth = s * 0.006;
  ctx.strokeRect(x0 + b3, y0 + b3, s - 2 * b3, s - 2 * b3);

  // Gemusterter Grund (Rautenmuster mit Vierpass)
  const fx = x0 + b3, fy = y0 + b3, fw = s - 2 * b3;
  ctx.save();
  ctx.beginPath();
  ctx.rect(fx, fy, fw, fw);
  ctx.clip();
  ctx.fillStyle = base;
  ctx.fillRect(fx, fy, fw, fw);
  const step = fw / 5;
  ctx.strokeStyle = rgba(light, 0.55);
  ctx.lineWidth = s * 0.006;
  ctx.beginPath();
  for (let i = -6; i <= 6; i++) {
    ctx.moveTo(fx + i * step, fy);
    ctx.lineTo(fx + i * step + fw, fy + fw);
    ctx.moveTo(fx + i * step, fy + fw);
    ctx.lineTo(fx + i * step + fw, fy);
  }
  ctx.stroke();
  for (let i = 0; i <= 5; i++) {
    for (let j = 0; j <= 5; j++) {
      // Vierpass an den Kreuzungen
      const px = fx + i * step, py = fy + j * step;
      ctx.fillStyle = rgba(GOLD.light, 0.5);
      for (let q = 0; q < 4; q++) {
        const ang = (q * Math.PI) / 2;
        ctx.beginPath();
        ctx.arc(px + Math.cos(ang) * step * 0.07, py + Math.sin(ang) * step * 0.07, step * 0.06, 0, Math.PI * 2);
        ctx.fill();
      }
      // Punkt in der Raute
      ctx.fillStyle = rgba(light, 0.6);
      ctx.beginPath();
      ctx.arc(px + step / 2, py + step / 2, step * 0.045, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const vg = ctx.createRadialGradient(cx, cy, fw * 0.2, cx, cy, fw * 0.75);
  vg.addColorStop(0, 'rgba(0,0,0,0)');
  vg.addColorStop(1, rgba(dark, 0.75));
  ctx.fillStyle = vg;
  ctx.fillRect(fx, fy, fw, fw);

  // Ranken in den Ecken
  ctx.strokeStyle = rgba(GOLD.light, 0.85);
  ctx.fillStyle = rgba(GOLD.light, 0.85);
  ctx.lineWidth = s * 0.01;
  for (const [sx, sy] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) {
    const ox = sx > 0 ? fx : fx + fw, oy = sy > 0 ? fy : fy + fw;
    ctx.beginPath();
    ctx.moveTo(ox + sx * fw * 0.03, oy + sy * fw * 0.03);
    ctx.bezierCurveTo(ox + sx * fw * 0.2, oy + sy * fw * 0.02, ox + sx * fw * 0.24, oy + sy * fw * 0.16, ox + sx * fw * 0.14, oy + sy * fw * 0.17);
    ctx.bezierCurveTo(ox + sx * fw * 0.08, oy + sy * fw * 0.18, ox + sx * fw * 0.08, oy + sy * fw * 0.1, ox + sx * fw * 0.13, oy + sy * fw * 0.11);
    ctx.stroke();
    for (const t of [0.4, 0.7]) {
      const lx = ox + sx * fw * (0.05 + t * 0.14), ly = oy + sy * fw * (0.02 + t * 0.05);
      ctx.beginPath();
      ctx.ellipse(lx, ly + sy * fw * 0.035, fw * 0.03, fw * 0.012, sx * sy * 0.9, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();

  // Goldene Initiale
  const letter = badgeLetter(a);
  const lsize = fw * 0.92;
  const lc = layer(ctx, fx, fy, fw, fw, (g) => {
    g.font = `900 ${lsize}px "Playfair Display"`;
    g.textAlign = 'center';
    g.textBaseline = 'alphabetic';
    const m = g.measureText(letter);
    const asc = m.actualBoundingBoxAscent, desc = m.actualBoundingBoxDescent;
    // Optisch mittig: Glyphen-Ausdehnung statt Vorschubbreite
    const lx = cx - fw * 0.06 + (m.actualBoundingBoxLeft - m.actualBoundingBoxRight) / 2;
    const ly = cy + (asc - desc) / 2 - fw * 0.02;
    g.lineJoin = 'round';
    g.strokeStyle = GOLD.deep;
    g.lineWidth = fw * 0.05;
    g.strokeText(letter, lx, ly);
    const gr = g.createLinearGradient(0, ly - asc, 0, ly + desc);
    gr.addColorStop(0, GOLD.hi);
    gr.addColorStop(0.35, GOLD.light);
    gr.addColorStop(0.6, GOLD.mid);
    gr.addColorStop(1, GOLD.dark);
    g.fillStyle = gr;
    g.fillText(letter, lx, ly);
    g.globalCompositeOperation = 'source-atop';
    g.strokeStyle = 'rgba(255,248,215,0.7)';
    g.lineWidth = fw * 0.012;
    g.strokeText(letter, lx - fw * 0.008, ly - fw * 0.008);
  });
  ctx.save();
  const k = scaleOf(ctx);
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = fw * 0.03 * k;
  ctx.shadowOffsetX = fw * 0.012 * k;
  ctx.shadowOffsetY = fw * 0.018 * k;
  ctx.drawImage(lc, fx, fy, fw, fw);
  ctx.restore();

  // Figur vor der Initiale
  ctx.save();
  ctx.beginPath();
  ctx.rect(fx, fy, fw, fw);
  ctx.clip();
  figure(ctx, a.motif, cx + fw * 0.04, cy + fw * 0.05, fw * 0.84, { colors: figureColors('buchmalerei'), weight: 0.95 },
    { color: 'rgba(0,0,0,0.6)', blur: fw * 0.025, dx: fw * 0.01, dy: fw * 0.016 });
  ctx.restore();
}

// ------------------------------------------------------------------ Medaille

function medaille(ctx: CanvasRenderingContext2D, a: Achievement, cx: number, cy: number, s: number, glow: boolean): void {
  const r = s * 0.42;
  const my = cy - s * 0.06;
  const [base, light, dark] = FIELD[a.tint] ?? FIELD.gruen;

  // Bandenden hinter der Münze
  ctx.save();
  for (const sx of [-1, 1]) {
    ctx.fillStyle = sx < 0 ? base : mix(base, '#000000', 0.25);
    ctx.beginPath();
    ctx.moveTo(cx + sx * r * 0.18, my + r * 0.4);
    ctx.lineTo(cx + sx * r * 0.62, my + r * 0.3);
    ctx.lineTo(cx + sx * r * 0.78, cy + s * 0.5);
    ctx.lineTo(cx + sx * r * 0.52, cy + s * 0.42);
    ctx.lineTo(cx + sx * r * 0.32, cy + s * 0.5);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = rgba(GOLD.light, 0.8);
    ctx.lineWidth = s * 0.006;
    ctx.stroke();
  }
  ctx.restore();

  if (glow) {
    // Strahlenkranz
    ctx.save();
    const rays = 24;
    for (let i = 0; i < rays; i++) {
      const a0 = (i / rays) * Math.PI * 2, a1 = a0 + Math.PI / rays;
      const gr = ctx.createRadialGradient(cx, my, r, cx, my, r * 1.5);
      gr.addColorStop(0, 'rgba(255,214,110,0.9)');
      gr.addColorStop(1, 'rgba(255,214,110,0)');
      ctx.fillStyle = gr;
      ctx.beginPath();
      ctx.moveTo(cx, my);
      ctx.arc(cx, my, r * (i % 2 ? 1.32 : 1.5), a0, a1);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
    halo(ctx, s * 0.7, () => { ctx.beginPath(); ctx.arc(cx, my, r, 0, Math.PI * 2); });
  }

  // Geriffelter Goldrand
  const teeth = 60;
  ctx.beginPath();
  for (let i = 0; i <= teeth * 2; i++) {
    const ang = (i / (teeth * 2)) * Math.PI * 2;
    const rr2 = i % 2 ? r : r * 0.965;
    const px = cx + Math.cos(ang) * rr2, py = my + Math.sin(ang) * rr2;
    i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = goldLinear(ctx, cx - r, my - r, cx + r, my + r);
  ctx.fill();
  ctx.strokeStyle = GOLD.deep;
  ctx.lineWidth = s * 0.006;
  ctx.stroke();
  // Innerer, vertiefter Ring
  ctx.beginPath();
  ctx.arc(cx, my, r * 0.86, 0, Math.PI * 2);
  ctx.fillStyle = goldLinear(ctx, cx + r, my + r, cx - r, my - r);
  ctx.fill();
  // Emaille-Feld
  const er = r * 0.8;
  const eg = ctx.createRadialGradient(cx - er * 0.3, my - er * 0.35, er * 0.1, cx, my, er);
  eg.addColorStop(0, light);
  eg.addColorStop(0.65, base);
  eg.addColorStop(1, dark);
  ctx.beginPath();
  ctx.arc(cx, my, er, 0, Math.PI * 2);
  ctx.fillStyle = eg;
  ctx.fill();
  ctx.strokeStyle = GOLD.dark;
  ctx.lineWidth = s * 0.01;
  ctx.stroke();
  // Punktkranz
  ctx.fillStyle = rgba(GOLD.light, 0.75);
  for (let i = 0; i < 36; i++) {
    const ang = (i / 36) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(cx + Math.cos(ang) * er * 0.92, my + Math.sin(ang) * er * 0.92, s * 0.006, 0, Math.PI * 2);
    ctx.fill();
  }
  // Figur
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, my, er * 0.97, 0, Math.PI * 2);
  ctx.clip();
  figure(ctx, a.motif, cx, my - er * 0.04, er * 1.55, { colors: figureColors('medaille'), weight: 1 },
    { color: 'rgba(0,0,0,0.45)', blur: s * 0.012, dx: s * 0.004, dy: s * 0.008 });
  // Glanz
  const sh = ctx.createLinearGradient(cx - er, my - er, cx + er * 0.2, my + er * 0.2);
  sh.addColorStop(0, 'rgba(255,255,255,0.28)');
  sh.addColorStop(0.5, 'rgba(255,255,255,0)');
  ctx.fillStyle = sh;
  ctx.fillRect(cx - er, my - er, er * 2, er * 2);
  ctx.restore();

  // Schriftband
  const by = my + r * 0.82, bh = s * 0.13, bw = s * 0.86;
  ctx.save();
  ctx.fillStyle = mix(GOLD.dark, '#000000', 0.2);
  for (const sx of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(cx + sx * bw * 0.42, by - bh * 0.3);
    ctx.lineTo(cx + sx * bw * 0.56, by - bh * 0.1);
    ctx.lineTo(cx + sx * bw * 0.5, by + bh * 0.35);
    ctx.lineTo(cx + sx * bw * 0.56, by + bh * 0.8);
    ctx.lineTo(cx + sx * bw * 0.42, by + bh * 0.62);
    ctx.closePath();
    ctx.fill();
  }
  ctx.beginPath();
  ctx.moveTo(cx - bw * 0.46, by - bh * 0.5);
  ctx.quadraticCurveTo(cx, by - bh * 0.95, cx + bw * 0.46, by - bh * 0.5);
  ctx.lineTo(cx + bw * 0.46, by + bh * 0.5);
  ctx.quadraticCurveTo(cx, by + bh * 0.05, cx - bw * 0.46, by + bh * 0.5);
  ctx.closePath();
  const bg = ctx.createLinearGradient(0, by - bh, 0, by + bh);
  bg.addColorStop(0, '#FBF3DC');
  bg.addColorStop(1, '#E2D0A4');
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.strokeStyle = GOLD.dark;
  ctx.lineWidth = s * 0.008;
  ctx.stroke();
  // Text im Bogen auf dem Band
  const text = badgeText(a).toLocaleUpperCase('de-DE');
  const R = bw * 1.2;
  arcText(ctx, text, cx, by - bh * 0.48 + R + bh * 0.12, R, -Math.PI / 2, CAPS, bh * 0.42, { color: '#3A240C', maxAngle: (bw * 0.82) / R, tracking: 0.08 });
  ctx.restore();
}

// ------------------------------------------------------------------ Wachssiegel

function siegel(ctx: CanvasRenderingContext2D, a: Achievement, cx: number, cy: number, s: number, glow: boolean): void {
  const r = s * 0.46;
  const wax = WAX[a.tint] ?? WAX.rot;
  const rnd = prng(a.id.split('').reduce((h, ch) => h * 31 + ch.charCodeAt(0), 7));
  // Unregelmäßiger Wachsrand
  const pts: [number, number][] = [];
  const n = 26;
  for (let i = 0; i < n; i++) {
    const ang = (i / n) * Math.PI * 2;
    const k = 0.93 + rnd() * 0.07 + (rnd() < 0.12 ? 0.05 : 0);
    pts.push([cx + Math.cos(ang) * r * k, cy + Math.sin(ang) * r * k]);
  }
  const blobPath = () => {
    ctx.beginPath();
    for (let i = 0; i < n; i++) {
      const p = pts[i], q = pts[(i + 1) % n];
      const mx = (p[0] + q[0]) / 2, my2 = (p[1] + q[1]) / 2;
      if (!i) ctx.moveTo(mx, my2);
      else ctx.quadraticCurveTo(p[0], p[1], mx, my2);
    }
    const p = pts[0], q = pts[1];
    ctx.quadraticCurveTo(p[0], p[1], (p[0] + q[0]) / 2, (p[1] + q[1]) / 2);
    ctx.closePath();
  };
  if (glow) halo(ctx, s * 0.7, blobPath);
  // Wachs mit Schatten
  ctx.save();
  const k = scaleOf(ctx);
  ctx.shadowColor = 'rgba(0,0,0,0.45)';
  ctx.shadowBlur = s * 0.03 * k;
  ctx.shadowOffsetY = s * 0.015 * k;
  blobPath();
  const wg = ctx.createRadialGradient(cx - r * 0.35, cy - r * 0.4, r * 0.05, cx, cy, r * 1.05);
  wg.addColorStop(0, mix(wax, '#ffffff', 0.32));
  wg.addColorStop(0.45, wax);
  wg.addColorStop(1, mix(wax, '#000000', 0.45));
  ctx.fillStyle = wg;
  ctx.fill();
  ctx.restore();
  // Gepresste Mulde
  const ir = r * 0.76;
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, ir, 0, Math.PI * 2);
  const ig = ctx.createRadialGradient(cx + ir * 0.2, cy + ir * 0.25, ir * 0.2, cx, cy, ir);
  ig.addColorStop(0, mix(wax, '#ffffff', 0.08));
  ig.addColorStop(1, mix(wax, '#000000', 0.18));
  ctx.fillStyle = ig;
  ctx.fill();
  ctx.lineWidth = s * 0.018;
  ctx.strokeStyle = rgba(mix(wax, '#000000', 0.6), 0.75);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx + s * 0.004, cy + s * 0.006, ir + s * 0.012, -Math.PI * 0.1, Math.PI * 0.75);
  ctx.strokeStyle = rgba(mix(wax, '#ffffff', 0.5), 0.55);
  ctx.lineWidth = s * 0.008;
  ctx.stroke();
  ctx.restore();
  // Umschrift
  const ring = (ir + r * 0.92) / 2;
  const fsz = (r * 0.92 - ir) * 0.62;
  const embossText = (text: string, center: number, bottom: boolean, maxA: number) => {
    arcText(ctx, text, cx + s * 0.003, cy + s * 0.004, ring + (bottom ? -fsz * 0.45 : -fsz * 0.38), center, CAPS, fsz, { color: rgba(mix(wax, '#ffffff', 0.55), 0.7), bottom, maxAngle: maxA, tracking: 0.12 });
    arcText(ctx, text, cx, cy, ring + (bottom ? -fsz * 0.45 : -fsz * 0.38), center, CAPS, fsz, { color: mix(wax, '#000000', 0.55), bottom, maxAngle: maxA, tracking: 0.12 });
  };
  embossText(badgeText(a).toLocaleUpperCase('de-DE'), -Math.PI / 2, false, Math.PI * 1.15);
  embossText('✦ ERFOLG ✦', Math.PI / 2, true, Math.PI * 0.5);
  // Geprägtes Motiv: heller Grat + dunkle Vertiefung
  const st: MotifStyle = { colors: figureColors('siegel'), mono: mix(wax, '#000000', 0.55), weight: 1.1 };
  const size = ir * 1.5;
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, ir * 0.97, 0, Math.PI * 2);
  ctx.clip();
  figure(ctx, a.motif, cx, cy, size, { ...st, mono: mix(wax, '#ffffff', 0.45) });
  ctx.globalAlpha = 1;
  figure(ctx, a.motif, cx - s * 0.005, cy - s * 0.006, size, st);
  ctx.restore();
}

// ------------------------------------------------------------------ Majolika

function majolika(ctx: CanvasRenderingContext2D, a: Achievement, cx: number, cy: number, s: number, glow: boolean): void {
  const x0 = cx - s / 2, y0 = cy - s / 2, rad = s * 0.06;
  const cobalt = '#1C3A86', yellow = '#E9B436', orange = '#D9662A';
  const accent = { gruen: '#3E8E5A', rot: '#C2412E', blau: '#2C62B8', violett: '#7E4A9E', ocker: orange }[a.tint] ?? orange;
  if (glow) halo(ctx, s, () => roundRect(ctx, x0, y0, s, s, rad));
  // Glasierte Fliese
  ctx.save();
  const k = scaleOf(ctx);
  ctx.shadowColor = 'rgba(0,0,0,0.35)';
  ctx.shadowBlur = s * 0.025 * k;
  ctx.shadowOffsetY = s * 0.01 * k;
  roundRect(ctx, x0, y0, s, s, rad);
  const tg = ctx.createRadialGradient(cx - s * 0.2, cy - s * 0.25, s * 0.1, cx, cy, s * 0.75);
  tg.addColorStop(0, '#FBF7EC');
  tg.addColorStop(1, '#E9DFC6');
  ctx.fillStyle = tg;
  ctx.fill();
  ctx.restore();
  ctx.save();
  roundRect(ctx, x0, y0, s, s, rad);
  ctx.clip();
  // Rand: Kobaltlinie + gelbe Punkte
  ctx.strokeStyle = cobalt;
  ctx.lineWidth = s * 0.03;
  roundRect(ctx, x0 + s * 0.05, y0 + s * 0.05, s * 0.9, s * 0.9, rad * 0.6);
  ctx.stroke();
  ctx.lineWidth = s * 0.008;
  roundRect(ctx, x0 + s * 0.085, y0 + s * 0.085, s * 0.83, s * 0.83, rad * 0.4);
  ctx.stroke();
  // Eckblüten (Viertelrosetten)
  for (const [ox, oy] of [[x0, y0], [x0 + s, y0], [x0, y0 + s], [x0 + s, y0 + s]]) {
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2;
      ctx.save();
      ctx.translate(ox, oy);
      ctx.rotate(ang);
      ctx.fillStyle = i % 2 ? yellow : accent;
      ctx.beginPath();
      ctx.ellipse(s * 0.1, 0, s * 0.075, s * 0.03, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = cobalt;
      ctx.lineWidth = s * 0.006;
      ctx.stroke();
      ctx.restore();
    }
    ctx.fillStyle = cobalt;
    ctx.beginPath();
    ctx.arc(ox, oy, s * 0.045, 0, Math.PI * 2);
    ctx.fill();
  }
  // Mittelfeld: gelber Ring mit Blattkranz
  const r = s * 0.34;
  ctx.fillStyle = '#FBF5E4';
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = yellow;
  ctx.lineWidth = s * 0.035;
  ctx.stroke();
  ctx.strokeStyle = cobalt;
  ctx.lineWidth = s * 0.007;
  ctx.beginPath();
  ctx.arc(cx, cy, r + s * 0.019, 0, Math.PI * 2);
  ctx.moveTo(cx + r - s * 0.019, cy);
  ctx.arc(cx, cy, r - s * 0.019, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 16; i++) {
    const ang = (i / 16) * Math.PI * 2 + Math.PI / 16;
    ctx.save();
    ctx.translate(cx + Math.cos(ang) * (r + s * 0.06), cy + Math.sin(ang) * (r + s * 0.06));
    ctx.rotate(ang + Math.PI / 2);
    ctx.fillStyle = i % 2 ? cobalt : accent;
    ctx.beginPath();
    ctx.ellipse(0, 0, s * 0.012, s * 0.024, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  // Figur (leicht versetzt gemalt)
  ctx.beginPath();
  ctx.arc(cx, cy, r - s * 0.02, 0, Math.PI * 2);
  ctx.save();
  ctx.clip();
  figure(ctx, a.motif, cx, cy + s * 0.01, r * 1.75, { colors: figureColors('majolika'), offset: 1.3, weight: 1.05 });
  ctx.restore();
  // Glanz der Glasur
  const sh = ctx.createLinearGradient(x0, y0, x0 + s * 0.6, y0 + s * 0.6);
  sh.addColorStop(0, 'rgba(255,255,255,0.45)');
  sh.addColorStop(0.35, 'rgba(255,255,255,0.08)');
  sh.addColorStop(0.36, 'rgba(255,255,255,0)');
  ctx.fillStyle = sh;
  ctx.fillRect(x0, y0, s, s);
  ctx.restore();
  ctx.strokeStyle = 'rgba(80,60,30,0.35)';
  ctx.lineWidth = s * 0.006;
  roundRect(ctx, x0, y0, s, s, rad);
  ctx.stroke();
}
