/**
 * Eigene Layouts: ein hochgeladenes Bild (PNG/JPG/SVG) als Hintergrund bzw. Rahmen; darauf setzt die App
 * Titel, Untertitel, Tag, Datum, Koordinaten, Motive, Foto und Karte.
 *
 * Reihenfolge: Hintergrundfarbe → Foto → Bild → Inhalte. So schaut ein Foto durch durchsichtige Stellen
 * eines PNG/SVG-Rahmens, und Texte stehen immer obenauf. In SVG-Dateien bestimmen benannte Platzhalter
 * (titel, untertitel, tag, datum, koordinaten, motiv-1 …, foto, karte) die Stellen; ohne Platzhalter
 * stehen die Inhalte an Standardplätzen und lassen sich wie in jedem Layout verschieben.
 */
import { LAYOUTS, isCustomLayoutId, type CustomLayout, type LayoutSlot, type SlotBox } from '../../model';
import type { Box, RC } from '../core';
import { drawText, fitSize } from '../text';
import { fillBg, paperGrain } from '../texture';
import { drawMotif, occupyRect } from '../../motifs/draw';
import { customImage } from '../../motifs/custom';
import { rgba } from '../../palettes';
import { drawMap, routeFor } from '../map';
import { coverImage } from './kit';
import { dayText, motifList, softInk, spreadCompanion } from './common';

let lastKey = '[]';

/** Trägt die eigenen Layouts des Projekts in die Layout-Liste ein (vorherige eigene werden entfernt). */
export function syncCustomLayouts(list: CustomLayout[] | undefined): boolean {
  const key = JSON.stringify((list ?? []).map((l) => [l.id, l.name, l.kind, l.slots ? Object.keys(l.slots).length : 0]));
  if (key === lastKey) return false;
  lastKey = key;
  for (let i = LAYOUTS.length - 1; i >= 0; i--) if (isCustomLayoutId(LAYOUTS[i].id)) LAYOUTS.splice(i, 1);
  for (const l of list ?? []) {
    if (!isCustomLayoutId(l.id) || LAYOUTS.some((x) => x.id === l.id)) continue;
    LAYOUTS.push({ id: l.id, name: l.name, hint: customLayoutHint(l) });
  }
  return true;
}

/** Kurzbeschreibung eines eigenen Layouts für die Auswahl. */
export function customLayoutHint(l: CustomLayout): string {
  const n = slotNames(l).length;
  return l.kind === 'svg'
    ? `Eigenes Layout (SVG${n ? `, ${n} Platzhalter erkannt` : ', ohne Platzhalter – Inhalte an Standardplätzen'})`
    : 'Eigenes Layout (Bild) – Inhalte an Standardplätzen, per Maus verschiebbar';
}

/** Namen der erkannten Platzhalter (motiv-1, motiv-2 … einzeln). */
export function slotNames(l: CustomLayout): string[] {
  const out: string[] = [];
  for (const [k, list] of Object.entries(l.slots ?? {})) {
    if (k === 'motiv') list.forEach((_, i) => out.push(`motiv-${i + 1}`));
    else out.push(k);
  }
  return out;
}

/** Wo das Bild auf der Seite liegt (mm): füllen = deckt die Seite inkl. Beschnitt, einpassen = ganz im Endformat. */
export function layoutImageRect(l: Pick<CustomLayout, 'aspect' | 'fit'>, full: Box, trim: Box): Box {
  const t = l.fit === 'contain' ? trim : full;
  const a = l.aspect > 0 ? l.aspect : 1;
  const k = l.fit === 'contain' ? Math.min(t.w / a, t.h) : Math.max(t.w / a, t.h);
  const w = a * k, h = k;
  return { x: t.x + (t.w - w) / 2, y: t.y + (t.h - h) / 2, w, h };
}

/** Standardplätze ohne Platzhalter (wie eine schlichte Postkarte: Motiv oben, Texte darunter). */
function defaultSlots(rc: RC): Partial<Record<LayoutSlot, Box[]>> {
  const { box: b } = rc;
  const s = Math.min(b.h * 0.36, b.w * 0.42);
  const row = (y: number, h: number, w = 0.8): Box[] => [{ x: b.x + (b.w * (1 - w)) / 2, y: b.y + b.h * y, w: b.w * w, h: b.h * h }];
  return {
    motiv: [{ x: b.x + b.w / 2 - s / 2, y: b.y + b.h * 0.05, w: s, h: s }],
    tag: row(0.47, 0.06, 0.5),
    titel: row(0.54, 0.2),
    untertitel: row(0.75, 0.08),
    koordinaten: row(0.85, 0.045, 0.5),
  };
}

export function renderEigenesLayout(rc: RC, l: CustomLayout): void {
  const { ctx, full, trim, colors: c, fonts: F, info } = rc;
  fillBg(rc);
  const ir = layoutImageRect(l, full, trim);
  const toBox = (s: SlotBox): Box => ({ x: ir.x + s.x * ir.w, y: ir.y + s.y * ir.h, w: s.w * ir.w, h: s.h * ir.h });
  const own = l.slots ?? {};
  const hasOwn = Object.keys(own).length > 0;

  // ---- Foto (unter dem Bild)
  const fotoSlot = own.foto?.[0];
  if (rc.photo && fotoSlot) coverImage(ctx, rc.photo, toBox(fotoSlot), rc.photoFocus);
  else if (rc.photo && l.photoUnder) coverImage(ctx, rc.photo, full, rc.photoFocus);

  // ---- Bild
  const img = customImage(l.id);
  ctx.save();
  ctx.beginPath();
  ctx.rect(full.x, full.y, full.w, full.h);
  ctx.clip();
  if (img) {
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, ir.x, ir.y, ir.w, ir.h);
  } else if (rc.preview) hint(rc, ir, 'Bild des Layouts fehlt oder lädt noch');
  ctx.restore();
  if (!img) paperGrain(rc);
  // Foto-Platz frei halten (keine automatisch gesetzten Motive darauf); ohne Foto ein Hinweis in der Vorschau
  if (fotoSlot) {
    const fb = toBox(fotoSlot);
    occupyRect(ctx, fb.x, fb.y, fb.w, fb.h);
    if (!rc.photo && rc.preview) hint(rc, fb, 'Foto');
  }

  // ---- Inhalte
  const slots: Partial<Record<LayoutSlot, Box[]>> = hasOwn
    ? Object.fromEntries(Object.entries(own).map(([k, list]) => [k, list.map(toBox)]))
    : defaultSlots(rc);
  const meta = (k: LayoutSlot): SlotBox | undefined => (hasOwn ? own[k]?.[0] : undefined);

  const text = (k: LayoutSlot, value: string, spec: typeof F.script, color: string, key: string) => {
    const b = slots[k]?.[0];
    if (!b || !value) return;
    const m = meta(k);
    const align = m?.align ?? 'center';
    // Text-Platzhalter (SVG-Text): die Schriftgröße gibt die Höhe vor, die Breite reicht je nach Ausrichtung bis kurz vor den Bildrand
    let maxW = b.w;
    if (m?.align) {
      const lo = Math.max(ir.x, full.x) + ir.w * 0.03, hi = Math.min(ir.x + ir.w, full.x + full.w) - ir.w * 0.03;
      maxW = align === 'left' ? hi - b.x : align === 'right' ? b.x + b.w - lo : 2 * Math.min(b.x + b.w / 2 - lo, hi - b.x - b.w / 2);
      maxW = Math.max(b.w, maxW);
    }
    const size = fitSize(ctx, value, spec, b.h * 0.86, maxW);
    const x = align === 'left' ? b.x : align === 'right' ? b.x + b.w : b.x + b.w / 2;
    drawText(ctx, value, x, b.y + b.h / 2, spec, size, { key, align, baseline: 'middle', color: m?.color ?? color });
  };
  text('tag', dayText(rc), F.caps, c.ink, 'tag');
  text('titel', info.title, F.script, c.ink, 'titel');
  text('untertitel', info.subtitle, F.italic, softInk(rc, 0.15), 'untertitel');
  text('datum', info.date, F.caps, softInk(rc, 0.25), 'datum');
  text('koordinaten', info.coords, F.caps, softInk(rc, 0.35), 'koordinaten');

  // Motive: eines je Platzhalter; weitere setzt die App automatisch an freie Stellen
  const motifs = motifList(rc);
  (slots.motiv ?? []).forEach((b, i) => {
    if (!motifs[i]) return;
    drawMotif(ctx, motifs[i], b.x + b.w / 2, b.y + b.h / 2, Math.min(b.w, b.h), { colors: c });
  });

  // Karte der Route
  const kb = slots.karte?.[0];
  const row0 = info.rows[0];
  if (kb && row0) {
    const route = routeFor(rc);
    if (row0.showMap !== false && route.route.length) {
      drawMap(rc, { box: kb, zoom: row0.mapZoom, route: route.route, doneUntil: route.doneUntil, current: route.current, frame: 'rect', labelCurrent: true });
    } else if (rc.preview) hint(rc, kb, 'Karte (Koordinaten eintragen)');
  }

  // Doppelseite ohne eigene Platzhalter: andere Hälfte wie bei den übrigen Layouts füllen
  if (!hasOwn) spreadCompanion(rc, { style: { colors: c } });
}

/** Gestrichelter Hinweis – nur in der Vorschau, nie im Export. */
function hint(rc: RC, b: Box, label: string): void {
  const { ctx, colors: c, u, fonts: F } = rc;
  ctx.save();
  ctx.fillStyle = rgba(c.ink, 0.05);
  ctx.strokeStyle = rgba(c.ink, 0.35);
  ctx.lineWidth = u * 0.15;
  ctx.setLineDash([u * 0.8, u * 0.6]);
  ctx.fillRect(b.x, b.y, b.w, b.h);
  ctx.strokeRect(b.x, b.y, b.w, b.h);
  ctx.restore();
  drawText(ctx, label, b.x + b.w / 2, b.y + b.h / 2, F.caps, Math.min(u * 2.4, b.h * 0.3), { align: 'center', baseline: 'middle', color: rgba(c.ink, 0.5), maxW: b.w * 0.9, decor: true });
}
