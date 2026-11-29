/** Zeichnet Motive auf das Canvas und merkt sich, wo welches Element liegt (für Drag & Drop und freie Plätze). */
import { MOTIF_MAP, type El, type FillKey, type Motif } from './library';
import { customMotifImage } from './custom';
import { type Colors, hexToRgb, isDark, mix, rgba } from '../palettes';
import type { MotifEdit } from '../model';

// ---------- Erfassung für Drag & Drop ----------
// Während eine Seite gerendert wird, bekommt jedes gezeichnete Motiv eine feste Kennung
// („leuchtturm#0“, „leuchtturm#1“ …). Manuelle Korrekturen werden darüber angewendet und
// die tatsächliche Lage wird für die Trefferprüfung in der Vorschau festgehalten.

export type ElementKind = 'motif' | 'text' | 'obj';

export interface Placement {
  key: string;
  /** Motiv-ID bzw. 'text' / Objektname */
  id: string;
  kind: ElementKind;
  label: string;
  /** Transformation des Elternelements in Seiten-mm (Ursprung = Schnittkante oben links) */
  m: DOMMatrix;
  /** Mittelpunkt und Ausdehnung (lokal, inkl. Anpassung) */
  cx: number;
  cy: number;
  w: number;
  h: number;
  rot: number;
}

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Eigene Texte und Felder für das Bearbeiten von Texten während des Renderns einer Seite. */
export interface TextContext {
  /** Kennung (ursprünglicher Text + Vorkommen) → eigener Wert */
  overrides: Record<string, string>;
  /** Ursprünglicher Text → Feld des Tages bzw. der Übersicht, das ihn liefert (z. B. 'place') */
  fields: Record<string, string>;
}

/** Ein Text des Layouts, wie er gezeichnet wird. */
export interface ResolvedText {
  /** Kennung: ursprünglicher Text + Vorkommen auf der Seite, z. B. „€ 9,90#0“ */
  id: string;
  /** Text, wie ihn das Layout vorsieht */
  original: string;
  /** Angezeigter Text (eigener Wert oder ursprünglicher Text) */
  text: string;
  /** Feld, das den Text liefert (Bearbeiten ändert dann z. B. den Ort des Tages) */
  field?: string;
}

/** Stelle eines gezeichneten Texts in Seiten-mm – für Bearbeiten per Doppelklick und die Textliste im Inspektor. */
export interface TextSpot extends ResolvedText {
  m: DOMMatrix;
  rect: Rect;
  /** Zier- oder Stempeltext (Kartenbeschriftung, Text auf einer Stempel-Ebene, Text im Bogen): darf andere Texte überdecken */
  decor?: boolean;
}

interface Tracker {
  /** Eigene Texte und Felder (fehlt = Texte werden nicht erfasst) */
  text?: TextContext;
  textCounts: Map<string, number>;
  spots: TextSpot[];
  /** Hauptzeichenfläche der Seite (Texte auf anderen Flächen liegen auf Stempel-Ebenen) */
  main?: CanvasRenderingContext2D;
  edits: Record<string, MotifEdit>;
  unit: number;
  placed: Placement[];
  counts: Map<string, number>;
  /** Motive, die das Layout als Inhalt gezeigt hat (ohne reine Deko) */
  contentIds: Set<string>;
  /** Belegte Bereiche in Seiten-mm (Texte, Karten, Schilder …) */
  occupied: Rect[];
  /** > 0: Texte gehören zu einer Gruppe und werden nicht einzeln erfasst */
  suppress: number;
}

let tracker: Tracker | null = null;
const bases = new WeakMap<CanvasRenderingContext2D, DOMMatrix>();

/** Merkt sich die Grundtransformation (mm → Pixel) einer Zeichenfläche. */
export function registerBase(ctx: CanvasRenderingContext2D): void {
  bases.set(ctx, ctx.getTransform());
}

/** Beginnt die Erfassung aller gezeichneten Elemente einer Seite (für Drag & Drop und freie Plätze). */
export function beginTracking(edits: Record<string, MotifEdit>, unit: number, text?: TextContext, main?: CanvasRenderingContext2D): void {
  tracker = { edits, unit, placed: [], counts: new Map(), contentIds: new Set(), occupied: [], suppress: 0, text, textCounts: new Map(), spots: [], main };
}

let lastContent = new Set<string>();
let lastSpots: TextSpot[] = [];

/** Beendet die Erfassung und liefert die Positionen aller verschiebbaren Elemente. */
export function endTracking(): Placement[] {
  const p = tracker?.placed ?? [];
  lastContent = tracker?.contentIds ?? new Set();
  lastSpots = tracker?.spots ?? [];
  tracker = null;
  return p;
}

/** Texte des zuletzt gerenderten Blatts mit ihrer Lage (für Bearbeiten in der Vorschau). */
export function lastTextSpots(): TextSpot[] {
  return lastSpots;
}

/**
 * Ein Text des Layouts: liefert den eigenen Wert, falls hinterlegt, und die Kennung zum Bearbeiten.
 * Gleiche Texte werden nach Vorkommen auf der Seite unterschieden. Ohne laufende Erfassung: null.
 */
export function resolveText(original: string): ResolvedText | null {
  const tr = tracker;
  if (!tr?.text) return null;
  const n = tr.textCounts.get(original) ?? 0;
  tr.textCounts.set(original, n + 1);
  const id = `${original}#${n}`;
  const field = tr.text.fields[original];
  if (field) return { id, original, text: original, field };
  const own = tr.text.overrides[id];
  return { id, original, text: own ? own : original };
}

/** Merkt sich, wo ein Text gezeichnet wurde (rect in aktuellen Zeichenkoordinaten). */
export function noteTextSpot(ctx: CanvasRenderingContext2D, r: ResolvedText, rect: Rect, decor = false): void {
  if (!tracker) return;
  const layer = !!tracker.main && ctx !== tracker.main;
  tracker.spots.push({ ...r, m: toPageMatrix(ctx), rect, ...(decor || layer ? { decor: true } : {}) });
}

/** Inhalts-Motive des zuletzt gerenderten Blatts (auch ausgeblendete). */
export function lastContentIds(): Set<string> {
  return lastContent;
}

/** Zwischenstand der laufenden Erfassung (null außerhalb des Renderns). */
export function trackerState(): { placed: Placement[]; occupied: Rect[]; contentIds: Set<string> } | null {
  return tracker ? { placed: tracker.placed, occupied: tracker.occupied, contentIds: tracker.contentIds } : null;
}

function toPageMatrix(ctx: CanvasRenderingContext2D): DOMMatrix {
  const base = bases.get(ctx);
  return base ? base.inverse().multiply(ctx.getTransform()) : ctx.getTransform();
}

/** Meldet einen belegten Bereich (aktuelle Zeichenkoordinaten), damit Zusatzmotive ihn meiden. */
export function occupyRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number): void {
  if (!tracker) return;
  const m = toPageMatrix(ctx);
  const pts = [[x, y], [x + w, y], [x + w, y + h], [x, y + h]].map(([px, py]) => m.transformPoint(new DOMPoint(px, py)));
  const xs = pts.map((p) => p.x), ys = pts.map((p) => p.y);
  const x0 = Math.min(...xs), y0 = Math.min(...ys);
  tracker.occupied.push({ x: x0, y: y0, w: Math.max(...xs) - x0, h: Math.max(...ys) - y0 });
}

/** Eckpunkte eines Elements in Seiten-mm. */
export function placementCorners(pl: Placement, pad = 1): DOMPoint[] {
  const w2 = (pl.w / 2) * pad, h2 = (pl.h / 2) * pad, a = (pl.rot * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a);
  return [[-w2, -h2], [w2, -h2], [w2, h2], [-w2, h2]].map(([x, y]) => pl.m.transformPoint(new DOMPoint(pl.cx + x * c - y * s, pl.cy + x * s + y * c)));
}

/**
 * Macht einen beliebigen Zeichenblock (Text, Schild, Stempel, Karte …) verschieb-, skalier- und drehbar.
 * rect = Ausdehnung in den aktuellen Zeichenkoordinaten. Die Kennung bleibt stabil: key#n.
 */
export function trackElement(ctx: CanvasRenderingContext2D, kind: 'text' | 'obj', key: string | undefined, label: string, rect: Rect, draw: () => void): void {
  const tr = tracker;
  if (!tr || (kind === 'text' && tr.suppress > 0)) {
    draw();
    return;
  }
  const base = key ?? (kind === 'text' ? 'text' : 'objekt');
  const n = tr.counts.get(base) ?? 0;
  tr.counts.set(base, n + 1);
  const k = `${base}#${n}`;
  const e = tr.edits[k];
  if (e?.hidden) return;
  const cx = rect.x + rect.w / 2, cy = rect.y + rect.h / 2;
  const s = e?.s ?? 1, r = e?.r ?? 0;
  const ox = (e?.dx ?? 0) * tr.unit, oy = (e?.dy ?? 0) * tr.unit;
  tr.placed.push({ key: k, id: base, kind, label, m: toPageMatrix(ctx), cx: cx + ox, cy: cy + oy, w: rect.w * s, h: rect.h * s, rot: r });
  ctx.save();
  if (e) {
    ctx.translate(cx + ox, cy + oy);
    if (r) ctx.rotate((r * Math.PI) / 180);
    if (s !== 1) ctx.scale(s, s);
    ctx.translate(-cx, -cy);
  }
  if (kind === 'obj') tr.suppress++;
  try {
    draw();
  } finally {
    if (kind === 'obj') tr.suppress--;
    ctx.restore();
  }
}

/**
 * Wo landet ein Punkt eines verschiebbaren Elements (key wie bei trackElement, einmal pro Seite) nach der
 * manuellen Anpassung? null = ausgeblendet. Für Verbindungen, die dem Element folgen (z. B. rote Schnur).
 */
export function editedPoint(key: string, rect: Rect, x: number, y: number): { x: number; y: number } | null {
  const e = tracker?.edits[`${key}#0`];
  if (!e) return { x, y };
  if (e.hidden) return null;
  const cx = rect.x + rect.w / 2, cy = rect.y + rect.h / 2;
  const a = ((e.r ?? 0) * Math.PI) / 180, s = e.s ?? 1;
  const px = (x - cx) * s, py = (y - cy) * s;
  return {
    x: cx + (e.dx ?? 0) * tracker!.unit + px * Math.cos(a) - py * Math.sin(a),
    y: cy + (e.dy ?? 0) * tracker!.unit + px * Math.sin(a) + py * Math.cos(a),
  };
}

/** Seitenbereich eines gezeichneten Elements (achsparallel, Motive ohne Innenabstand). */
export function placementRect(pl: Placement, pad = 0.82): Rect {
  const pts = placementCorners(pl, pl.kind === 'motif' ? pad : 1);
  const xs = pts.map((p) => p.x), ys = pts.map((p) => p.y);
  const x0 = Math.min(...xs), y0 = Math.min(...ys);
  return { x: x0, y: y0, w: Math.max(...xs) - x0, h: Math.max(...ys) - y0 };
}

export interface MotifStyle {
  colors: Colors;
  /** Linienstärke-Faktor (1 = Standard) */
  weight?: number;
  /** Farbflächen leicht versetzt (Risographie-Look) */
  offset?: number;
  /** Handgezeichnet: Linien doppelt mit leichtem Versatz */
  sketch?: boolean;
  /** Einfarbig (z. B. Stempel): alle Linien in dieser Farbe, Flächen nur als Tönung */
  mono?: string;
  /** Linienfarbe überschreiben */
  ink?: string;
  /** Rahmen bei Szenen-Motiven weglassen */
  noFrame?: boolean;
  alpha?: number;
  /** Nicht für Drag & Drop erfassen */
  untracked?: boolean;
  /** Reine Dekoration (z. B. Zypressenreihe): zählt nicht als gezeigtes Motiv der Seite */
  decor?: boolean;
}

const pathCache = new Map<string, Path2D>();
function path(d: string): Path2D {
  let p = pathCache.get(d);
  if (!p) {
    p = new Path2D(d);
    pathCache.set(d, p);
  }
  return p;
}

function hsl(hex: string): [number, number, number] {
  const [r, g, b] = hexToRgb(hex).map((v) => v / 255);
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  const h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, s, l];
}

const leafCache = new Map<string, string>();
/** Blattgrün passend zur Palette: grünster Akzent, sonst ein harmonisiertes Salbeigrün. */
export function leafColor(c: Colors): string {
  const key = `${c.a1}${c.a2}${c.a3}${c.a4}${c.bg}`;
  const hit = leafCache.get(key);
  if (hit) return hit;
  let best: string | null = null;
  let bestScore = Infinity;
  for (const k of ['a1', 'a2', 'a3', 'a4'] as const) {
    const [h, s, l] = hsl(c[k]);
    if (h >= 62 && h <= 170 && s > 0.18 && l > 0.18 && l < 0.72) {
      const score = Math.abs(h - 100) + Math.abs(l - 0.42) * 60;
      if (score < bestScore) {
        bestScore = score;
        best = c[k];
      }
    }
  }
  const res = best ?? mix(mix('#6C8C4E', c.a1, 0.12), c.bg, isDark(c.bg) ? 0.25 : 0.05);
  leafCache.set(key, res);
  return res;
}

const waterCache = new Map<string, string>();
/** Wasserblau passend zur Palette: blauester Akzent, sonst ein harmonisiertes Meerblau. */
export function waterColor(c: Colors): string {
  const key = `${c.a1}${c.a2}${c.a3}${c.a4}${c.bg}`;
  const hit = waterCache.get(key);
  if (hit) return hit;
  let best: string | null = null;
  let bestScore = Infinity;
  for (const k of ['a1', 'a2', 'a3', 'a4'] as const) {
    const [h, s, l] = hsl(c[k]);
    if (h >= 172 && h <= 235 && s > 0.2 && l > 0.25 && l < 0.7) {
      const score = Math.abs(h - 200) + Math.abs(l - 0.45) * 60;
      if (score < bestScore) {
        bestScore = score;
        best = c[k];
      }
    }
  }
  const res = best ?? mix(mix('#3D88AE', c.a1, 0.1), c.bg, isDark(c.bg) ? 0.2 : 0.05);
  waterCache.set(key, res);
  return res;
}

export function motifColor(key: FillKey, c: Colors): string {
  switch (key) {
    case 'leaf': return leafColor(c);
    case 'water': return waterColor(c);
    case 'water2': return mix(waterColor(c), isDark(c.bg) ? c.ink : '#ffffff', 0.45);
    case 'bg': return c.bg;
    case 'ink': return c.ink;
    case 'soft': return mix(c.bg, c.ink, isDark(c.bg) ? 0.3 : 0.16);
    case 'light': return isDark(c.bg) ? mix(c.bg, c.ink, 0.5) : mix(c.bg, '#ffffff', 0.6);
    default: return c[key];
  }
}

export const BASE_STROKE = 2.3;

/**
 * Zeichnet ein Motiv zentriert bei (cx, cy) mit Kantenlänge size (in der aktuellen Einheit, z. B. mm).
 */
export function drawMotif(
  ctx: CanvasRenderingContext2D,
  id: string,
  cx: number,
  cy: number,
  size: number,
  style: MotifStyle,
  rotationDeg = 0,
): void {
  const m = MOTIF_MAP[id];
  if (!m) return;
  if (tracker && style.untracked) tracker.contentIds.add(id);
  if (tracker && !style.untracked) {
    const n = tracker.counts.get(id) ?? 0;
    tracker.counts.set(id, n + 1);
    const key = `${id}#${n}`;
    if (!style.decor) tracker.contentIds.add(id);
    const e = tracker.edits[key];
    if (e) {
      if (e.hidden) return;
      cx += e.dx * tracker.unit;
      cy += e.dy * tracker.unit;
      size *= e.s;
      rotationDeg += e.r ?? 0;
    }
    tracker.placed.push({ key, id, kind: 'motif', label: m.name, m: toPageMatrix(ctx), cx, cy, w: size, h: size, rot: rotationDeg });
  }
  ctx.save();
  ctx.translate(cx, cy);
  if (rotationDeg) ctx.rotate((rotationDeg * Math.PI) / 180);
  const k = size / 100;
  ctx.scale(k, k);
  ctx.translate(-50, -50);
  if (m.flip) {
    ctx.translate(100, 0);
    ctx.scale(-1, 1);
  }
  if (style.alpha != null) ctx.globalAlpha *= style.alpha;
  if (m.image) {
    drawImageMotif(ctx, m, style);
    ctx.restore();
    return;
  }
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const lw = BASE_STROKE * (style.weight ?? 1);

  const framed = m.frame === 'circle';
  if (framed) {
    ctx.save();
    const clip = path('M50,4a46,46 0 1,0 0.001,0Z');
    ctx.clip(clip);
  }
  for (const el of m.els) drawEl(ctx, el, m, style, lw);
  if (framed) {
    ctx.restore();
    if (!style.noFrame) {
      ctx.strokeStyle = style.mono ?? style.ink ?? style.colors.ink;
      ctx.lineWidth = lw * 1.1;
      ctx.beginPath();
      ctx.arc(50, 50, 46, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  ctx.restore();
}

/** Eigenes Motiv: Bild ins Feld 0–100 einpassen (Seitenverhältnis bleibt); solange es lädt, ein Platzhalter. */
function drawImageMotif(ctx: CanvasRenderingContext2D, m: Motif, st: MotifStyle) {
  const img = customMotifImage(m.id);
  if (img) {
    const k = 100 / Math.max(img.naturalWidth, img.naturalHeight);
    const w = img.naturalWidth * k, h = img.naturalHeight * k;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 50 - w / 2, 50 - h / 2, w, h);
    return;
  }
  ctx.fillStyle = rgba(st.colors.ink, 0.08);
  ctx.strokeStyle = rgba(st.colors.ink, 0.45);
  ctx.lineWidth = BASE_STROKE;
  ctx.setLineDash([6, 5]);
  ctx.beginPath();
  ctx.roundRect(8, 8, 84, 84, 10);
  ctx.fill();
  ctx.stroke();
}

function drawEl(ctx: CanvasRenderingContext2D, el: El, m: Motif, st: MotifStyle, lw: number) {
  const c = st.colors;
  ctx.save();
  if (el.rot) {
    const [deg, rx, ry] = el.rot;
    ctx.translate(rx, ry);
    ctx.rotate((deg * Math.PI) / 180);
    ctx.translate(-rx, -ry);
  }
  if (el.op != null) ctx.globalAlpha *= el.op;

  if (el.text != null) {
    drawTextEl(ctx, el, st, m);
    ctx.restore();
    return;
  }
  if (!el.d) {
    ctx.restore();
    return;
  }
  const p = path(el.d);
  if (el.f) {
    let fill: string | null = motifColor(el.f, c);
    if (st.mono) {
      if (el.f === 'ink') fill = st.mono;
      else if (el.f === 'bg' || el.f === 'light') fill = null;
      else fill = rgba(st.mono, el.f === 'soft' ? 0.12 : 0.22);
    }
    if (fill) {
      ctx.fillStyle = fill;
      const off = st.offset && el.f !== 'bg' && el.f !== 'light' && el.f !== 'ink' ? st.offset : 0;
      if (off) {
        ctx.save();
        ctx.translate(off, off * 0.8);
        ctx.fill(p);
        ctx.restore();
      } else ctx.fill(p);
    }
  }
  const sKey = el.s === undefined ? 'ink' : el.s;
  if (sKey) {
    let col = sKey === 'ink' ? st.ink ?? c.ink : motifColor(sKey, c);
    if (st.mono) col = sKey === 'light' || sKey === 'bg' ? rgba(st.mono, 0.0) : st.mono;
    ctx.strokeStyle = col;
    ctx.lineWidth = lw * (el.w ?? 1);
    if (el.dash) ctx.setLineDash(el.dash);
    ctx.stroke(p);
    if (st.sketch && !el.dash) {
      ctx.globalAlpha *= 0.55;
      ctx.lineWidth *= 0.55;
      ctx.translate(0.7, -0.5);
      ctx.stroke(p);
    }
  }
  ctx.restore();
}

function drawTextEl(ctx: CanvasRenderingContext2D, el: El, st: MotifStyle, m: Motif) {
  const size = el.size ?? 10;
  ctx.font = `${el.weight ?? 700} ${size}px "${el.font ?? 'Josefin Sans'}"`;
  ctx.fillStyle = st.mono ?? motifColor(el.f ?? 'ink', st.colors);
  ctx.textBaseline = 'alphabetic';
  const text = el.text ?? '';
  const tr = (el.tracking ?? 0) * size;
  const chars = Array.from(text);
  const widths = chars.map((ch) => ctx.measureText(ch).width);
  const total = widths.reduce((a, b) => a + b, 0) + tr * (chars.length - 1);
  // Bei gespiegelten Motiven Text wieder lesbar machen
  ctx.save();
  if (m.flip) {
    ctx.translate(el.x ?? 50, 0);
    ctx.scale(-1, 1);
    ctx.translate(-(el.x ?? 50), 0);
  }
  let x = (el.x ?? 50) - total / 2;
  chars.forEach((ch, i) => {
    ctx.fillText(ch, x, el.y ?? 50);
    x += widths[i] + tr;
  });
  ctx.restore();
}
