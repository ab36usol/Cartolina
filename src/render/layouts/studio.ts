/**
 * Motiv-Studio: ein einzelnes Motiv oder Abzeichen auf eigenem Bild – mit Palette, Hintergrund und eigenen Texten.
 * Motiv, Abzeichen und Texte sind wie auf den Seiten verschieb-, dreh- und skalierbar (Anpassungen in studio.edits).
 */
import type { RC } from '../core';
import { drawText } from '../text';
import { drawMotif, trackElement } from '../../motifs/draw';
import { MOTIF_MAP } from '../../motifs/library';
import { drawBadge, type Achievement } from '../../achievements/badge';
import { studioOf, type StudioSettings } from '../../model';
import type { FontSpec } from '../../fonts';

/** Schriften für eigene Texte (alle offline eingebettet) */
export const STUDIO_FONTS: { id: string; name: string; spec: FontSpec }[] = [
  { id: 'playfair', name: 'Playfair Display (fett)', spec: { family: 'Playfair Display', weight: 700 } },
  { id: 'playfair-kursiv', name: 'Playfair Display (kursiv)', spec: { family: 'Playfair Display', weight: 400, style: 'italic' } },
  { id: 'dmserif', name: 'DM Serif Display', spec: { family: 'DM Serif Display', weight: 400 } },
  { id: 'abril', name: 'Abril Fatface', spec: { family: 'Abril Fatface', weight: 400 } },
  { id: 'cormorant', name: 'Cormorant Garamond (kursiv)', spec: { family: 'Cormorant Garamond', weight: 600, style: 'italic', scale: 1.08 } },
  { id: 'greatvibes', name: 'Great Vibes (Schreibschrift)', spec: { family: 'Great Vibes', weight: 400, scale: 1.12 } },
  { id: 'allura', name: 'Allura (Schreibschrift)', spec: { family: 'Allura', weight: 400, scale: 1.18 } },
  { id: 'caveat', name: 'Caveat (Handschrift)', spec: { family: 'Caveat', weight: 700 } },
  { id: 'amatic', name: 'Amatic SC (Handschrift)', spec: { family: 'Amatic SC', weight: 700, scale: 1.2 } },
  { id: 'josefin', name: 'Josefin Sans (Versalien)', spec: { family: 'Josefin Sans', weight: 600, tracking: 0.2, upper: true } },
  { id: 'bebas', name: 'Bebas Neue (Versalien)', spec: { family: 'Bebas Neue', weight: 400, tracking: 0.12, upper: true, scale: 1.2 } },
  { id: 'typewriter', name: 'Special Elite (Schreibmaschine)', spec: { family: 'Special Elite', weight: 400 } },
];

export function studioFont(id: string): FontSpec {
  return (STUDIO_FONTS.find((f) => f.id === id) ?? STUDIO_FONTS[0]).spec;
}

/** Abzeichen des Studios: der gewählte Erfolg mit Stil/Tönung des Studios (fehlt der Erfolg: null). */
export function studioBadge(rc: RC, st: StudioSettings): Achievement | null {
  if (st.item.kind !== 'badge') return null;
  const a = rc.project.achievements.items.find((x) => x.id === st.item.id);
  if (!a) return null;
  return { ...a, tint: st.badgeTint ?? a.tint, unlocked: true };
}

export function renderStudio(rc: RC): void {
  const { ctx, trim, colors: c, preview } = rc;
  const st = studioOf(rc.project);
  // Hintergrund
  if (st.background === 'palette') {
    ctx.fillStyle = c.bg;
    ctx.fillRect(trim.x, trim.y, trim.w, trim.h);
  } else if (st.background === 'white') {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(trim.x, trim.y, trim.w, trim.h);
  } else if (preview) {
    // transparent: in der Vorschau als Schachbrett angedeutet, im Download wirklich durchsichtig
    const q = Math.min(trim.w, trim.h) / 24;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(trim.x, trim.y, trim.w, trim.h);
    ctx.fillStyle = '#e6e6e6';
    for (let y = 0, j = 0; y < trim.h; y += q, j++) for (let x = (j % 2) * q; x < trim.w; x += 2 * q) ctx.fillRect(trim.x + x, trim.y + y, q, q);
  }
  const short = Math.min(trim.w, trim.h);
  // mit eigenen Texten rückt das Motiv etwas nach oben und lässt unten Platz
  const withText = st.texts.some((t) => t.text.trim());
  const cx = trim.x + trim.w / 2, cy = trim.y + trim.h * (withText ? 0.42 : 0.5);
  const scale = withText ? 0.8 : 1;
  // Motiv bzw. Abzeichen
  if (st.item.kind === 'motif' && MOTIF_MAP[st.item.id]) {
    drawMotif(ctx, st.item.id, cx, cy, short * 0.8 * scale, { colors: c });
  } else {
    const a = studioBadge(rc, st);
    if (a) {
      const size = short * 0.62 * scale;
      trackElement(ctx, 'obj', 'abzeichen', a.title || 'Abzeichen', { x: cx - size * 0.6, y: cy - size * 0.6, w: size * 1.2, h: size * 1.2 }, () => {
        drawBadge(ctx, a, cx, cy, size, st.badgeStyle ?? rc.project.achievements.style, { glow: rc.project.achievements.glow });
      });
    }
  }
  // eigene Texte – Startlage unter dem Motiv, weitere darunter bzw. oben (danach frei verschiebbar)
  const slots = [0.84, 0.95, 0.1, 0.2, 0.3, 0.6];
  st.texts.forEach((t, i) => {
    if (!t.text.trim()) return;
    const size = (t.size / 100) * short;
    const y = trim.y + trim.h * (slots[i] ?? 0.5);
    drawText(ctx, t.text, cx, y, studioFont(t.font), size, { key: `studiotext-${t.id}`, align: 'center', color: t.color, edit: null });
  });
}
