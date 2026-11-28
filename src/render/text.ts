/** Text auf dem Canvas: messen, einpassen, im Bogen, mit Linien und Zeilenumbruch. */
import { fontStr, type FontSpec } from '../fonts';
import { noteTextSpot, resolveText, trackElement, type ResolvedText } from '../motifs/draw';

export interface TextOpts {
  align?: 'left' | 'center' | 'right';
  color?: string;
  /** Sperrung in em (überschreibt die des Schrift-Sets) */
  tracking?: number;
  /** Maximale Breite – Schrift wird bei Bedarf verkleinert */
  maxW?: number;
  baseline?: CanvasTextBaseline;
  stroke?: { color: string; width: number };
  shadow?: { color: string; blur: number; dx?: number; dy?: number };
  upper?: boolean;
  /** Feste Kennung für Drag & Drop (z. B. 'titel'), damit Anpassungen auch bei geändertem Text bleiben */
  key?: string;
  /** Bereits aufgelöster Text (intern, z. B. aus ruledText) – sonst löst drawText selbst auf */
  edit?: ResolvedText | null;
  /** Zier-Text (z. B. Kartenbeschriftung): darf andere Texte überdecken und über den Falz laufen (Druckprüfung) */
  decor?: boolean;
}

function prep(text: string, spec: FontSpec, o: TextOpts): string {
  const up = o.upper ?? spec.upper;
  return up ? text.toLocaleUpperCase('de-DE') : text;
}

export function measure(ctx: CanvasRenderingContext2D, text: string, spec: FontSpec, size: number, o: TextOpts = {}): number {
  const t = prep(text, spec, o);
  ctx.font = fontStr(spec, size);
  const tr = (o.tracking ?? spec.tracking ?? 0) * size * (spec.scale ?? 1);
  if (!tr) return ctx.measureText(t).width;
  const chars = Array.from(t);
  let w = 0;
  for (const ch of chars) w += ctx.measureText(ch).width;
  return w + tr * (chars.length - 1);
}

/** Größte Schriftgröße ≤ maxSize, bei der der Text in maxW passt. */
export function fitSize(ctx: CanvasRenderingContext2D, text: string, spec: FontSpec, maxSize: number, maxW: number, o: TextOpts = {}): number {
  const w = measure(ctx, text, spec, maxSize, o);
  if (w <= maxW || w === 0) return maxSize;
  return maxSize * (maxW / w);
}

/** Zeichnet Text (optional gesperrt) und liefert Breite und tatsächliche Größe. Jeder Text ist in der Vorschau verschiebbar. */
export function drawText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  spec: FontSpec,
  size: number,
  o: TextOpts = {},
): { w: number; size: number } {
  if (!text) return { w: 0, size };
  // eigener Wert des Nutzers statt des Layout-Texts (falls hinterlegt)
  const ed = o.edit !== undefined ? o.edit : resolveText(text);
  if (ed) text = ed.text;
  if (o.maxW) size = fitSize(ctx, text, spec, size, o.maxW, o);
  const t = prep(text, spec, o);
  const tr = (o.tracking ?? spec.tracking ?? 0) * size * (spec.scale ?? 1);
  const align = o.align ?? 'left';
  const baseline = o.baseline ?? 'alphabetic';
  ctx.save();
  ctx.font = fontStr(spec, size);
  const chars = Array.from(t);
  const widths = tr ? chars.map((ch) => ctx.measureText(ch).width) : [];
  const total = tr ? widths.reduce((a, b) => a + b, 0) + tr * (chars.length - 1) : ctx.measureText(t).width;
  ctx.restore();
  const left = align === 'center' ? x - total / 2 : align === 'right' ? x - total : x;
  const k = size * (spec.scale ?? 1);
  const top = baseline === 'top' ? y : baseline === 'middle' ? y - k * 0.55 : y - k * 0.82;
  const label = t.length > 28 ? t.slice(0, 26) + '…' : t;
  trackElement(ctx, 'text', o.key, `„${label}“`, { x: left, y: top, w: total, h: k * 1.1 }, () => {
    if (ed) noteTextSpot(ctx, ed, { x: left, y: top, w: total, h: k * 1.1 }, o.decor);
    ctx.save();
    ctx.font = fontStr(spec, size);
    ctx.textBaseline = baseline;
    if (o.color) ctx.fillStyle = o.color;
    if (o.shadow) {
      ctx.shadowColor = o.shadow.color;
      ctx.shadowBlur = o.shadow.blur;
      ctx.shadowOffsetX = o.shadow.dx ?? 0;
      ctx.shadowOffsetY = o.shadow.dy ?? 0;
    }
    if (!tr) {
      ctx.textAlign = align;
      if (o.stroke) {
        ctx.strokeStyle = o.stroke.color;
        ctx.lineWidth = o.stroke.width;
        ctx.lineJoin = 'round';
        ctx.strokeText(t, x, y);
      }
      ctx.fillText(t, x, y);
    } else {
      let px = left;
      ctx.textAlign = 'left';
      chars.forEach((ch, i) => {
        if (o.stroke) {
          ctx.strokeStyle = o.stroke.color;
          ctx.lineWidth = o.stroke.width;
          ctx.strokeText(ch, px, y);
        }
        ctx.fillText(ch, px, y);
        px += widths[i] + tr;
      });
    }
    ctx.restore();
  });
  return { w: total, size };
}

/**
 * Text im Bogen um (cx, cy). centerAngle in Radiant (−π/2 = oben).
 * bottom = true: Text unten, aufrecht lesbar (läuft gegen den Uhrzeigersinn).
 */
export function arcText(
  ctx: CanvasRenderingContext2D,
  text: string,
  cx: number,
  cy: number,
  r: number,
  centerAngle: number,
  spec: FontSpec,
  size: number,
  o: { tracking?: number; bottom?: boolean; color?: string; maxAngle?: number; upper?: boolean } = {},
): void {
  const ed = resolveText(text);
  const t = prep(ed ? ed.text : text, spec, { upper: o.upper });
  ctx.save();
  let fsize = size;
  ctx.font = fontStr(spec, fsize);
  const trk = o.tracking ?? spec.tracking ?? 0;
  const measureAll = () => {
    const chars = Array.from(t);
    const widths = chars.map((ch) => ctx.measureText(ch).width);
    const tr = trk * fsize * (spec.scale ?? 1);
    const total = widths.reduce((a, b) => a + b, 0) + tr * (chars.length - 1);
    return { chars, widths, tr, total };
  };
  let m = measureAll();
  if (o.maxAngle && m.total / r > o.maxAngle) {
    fsize *= o.maxAngle / (m.total / r);
    ctx.font = fontStr(spec, fsize);
    m = measureAll();
  }
  if (o.color) ctx.fillStyle = o.color;
  ctx.textAlign = 'center';
  ctx.textBaseline = o.bottom ? 'top' : 'alphabetic';
  const dir = o.bottom ? -1 : 1;
  let a = centerAngle - (dir * m.total) / r / 2;
  const xs: number[] = [], ys: number[] = [];
  m.chars.forEach((ch, i) => {
    const half = m.widths[i] / 2;
    a += (dir * half) / r;
    xs.push(cx + Math.cos(a) * r);
    ys.push(cy + Math.sin(a) * r);
    ctx.save();
    ctx.translate(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
    ctx.rotate(a + (dir * Math.PI) / 2);
    ctx.fillText(ch, 0, 0);
    ctx.restore();
    a += (dir * (half + m.tr)) / r;
  });
  if (ed && xs.length) {
    const pad = fsize * 0.6;
    const x0 = Math.min(...xs) - pad, y0 = Math.min(...ys) - pad;
    noteTextSpot(ctx, ed, { x: x0, y: y0, w: Math.max(...xs) + pad - x0, h: Math.max(...ys) + pad - y0 }, true);
  }
  ctx.restore();
}

/** „—— TAG 3 ——“: Text mittig mit Linien links und rechts (als eine verschiebbare Gruppe). */
export function ruledText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  spec: FontSpec,
  size: number,
  o: { color: string; lineLen: number; gap: number; lw: number; double?: boolean; tracking?: number; align?: 'center' | 'left'; key?: string },
): number {
  const ed = text ? resolveText(text) : null;
  if (ed) text = ed.text;
  const w = measure(ctx, text, spec, size, { tracking: o.tracking });
  if (!text) return 0;
  const left = o.align === 'left' ? x + o.lineLen + o.gap : x - w / 2;
  const k = size * (spec.scale ?? 1);
  const rect = { x: left - o.gap - o.lineLen, y: y - k * 0.82, w: w + 2 * (o.gap + o.lineLen), h: k * 1.1 };
  trackElement(ctx, 'obj', o.key ?? 'tag', `„${prep(text, spec, {})}“ mit Linien`, rect, () => {
    drawText(ctx, text, left, y, spec, size, { color: o.color, tracking: o.tracking, edit: ed });
    const midY = y - k * 0.36;
    ctx.save();
    ctx.strokeStyle = o.color;
    ctx.lineWidth = o.lw;
    ctx.lineCap = 'round';
    const seg = (x1: number, x2: number) => {
      ctx.beginPath();
      if (o.double) {
        ctx.moveTo(x1, midY - o.lw * 1.4);
        ctx.lineTo(x2, midY - o.lw * 1.4);
        ctx.moveTo(x1, midY + o.lw * 1.4);
        ctx.lineTo(x2, midY + o.lw * 1.4);
      } else {
        ctx.moveTo(x1, midY);
        ctx.lineTo(x2, midY);
      }
      ctx.stroke();
    };
    seg(left - o.gap - o.lineLen, left - o.gap);
    seg(left + w + o.gap, left + w + o.gap + o.lineLen);
    ctx.restore();
  });
  return w;
}

/** Bricht Text in Zeilen um (für Untertitel). */
export function wrapLines(ctx: CanvasRenderingContext2D, text: string, spec: FontSpec, size: number, maxW: number, o: TextOpts = {}): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let cur = '';
  for (const w of words) {
    const test = cur ? cur + ' ' + w : w;
    if (measure(ctx, test, spec, size, o) <= maxW || !cur) cur = test;
    else {
      lines.push(cur);
      cur = w;
    }
  }
  if (cur) lines.push(cur);
  return lines;
}
