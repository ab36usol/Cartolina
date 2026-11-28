/** Fotobuch-Seite „Erfolge“: alle Abzeichen im gewählten Stil. */
import type { RC } from '../core';
import { drawBadge } from '../../achievements/badge';
import { drawText, wrapLines } from '../text';
import { fillBg, paperGrain, vignette } from '../texture';
import { isDark, mix } from '../../palettes';

/** Fotobuch-Seite mit allen Erfolgen als Abzeichen-Raster. */
export function renderAchievements(rc: RC): void {
  const { ctx, colors: c, fonts } = rc;
  const st = rc.project.achievements;
  fillBg(rc);
  paperGrain(rc);
  if (isDark(c.bg)) vignette(rc, 0.4);
  // Bei Doppelseiten die ganze Fläche nutzen
  const b = rc.safe;
  const m = Math.min(b.w, b.h);
  const head = m * 0.17;
  drawText(ctx, st.title, b.x + b.w / 2, b.y + head * 0.62, fonts.script, head * 0.62, { align: 'center', color: c.ink, maxW: b.w * 0.9, key: 'titel' });
  drawText(ctx, st.subtitle, b.x + b.w / 2, b.y + head * 0.95, fonts.caps, head * 0.11, { align: 'center', color: mix(c.ink, c.bg, 0.3), maxW: b.w * 0.9, key: 'untertitel' });

  const items = st.items;
  if (!items.length) return;
  const area = { x: b.x, y: b.y + head * 1.15, w: b.w, h: b.h - head * 1.15 };
  // Zelle: Abzeichen + zwei Textzeilen darunter
  const ratio = 1.32;
  let best = { cols: 1, cw: 0 };
  for (let cols = 1; cols <= 8; cols++) {
    const rows = Math.ceil(items.length / cols);
    const cw = Math.min(area.w / cols, area.h / rows / ratio);
    if (cw > best.cw) best = { cols, cw };
  }
  const { cols, cw } = best;
  const ch = cw * ratio;
  const rows = Math.ceil(items.length / cols);
  const oy = area.y + (area.h - rows * ch) / 2;
  const unlockedCol = c.ink, lockedCol = mix(c.ink, c.bg, 0.5);
  items.forEach((a, i) => {
    const r = Math.floor(i / cols), col = i % cols;
    // Letzte Reihe mittig
    const inRow = r === rows - 1 ? items.length - r * cols : cols;
    const ox = area.x + (area.w - inRow * cw) / 2;
    const x = ox + col * cw + cw / 2;
    const y = oy + r * ch + cw * 0.5;
    drawBadge(ctx, a, x, y, cw * 0.62, st.style, { glow: st.glow });
    const ty = y + cw * 0.5 + cw * 0.08;
    const fs = cw * 0.085;
    const lines = wrapLines(ctx, a.title, fonts.body, fs, cw * 0.92).slice(0, 2);
    lines.forEach((ln, k) => drawText(ctx, ln, x, ty + k * fs * 1.15, fonts.body, fs, { align: 'center', color: a.unlocked ? unlockedCol : lockedCol, maxW: cw * 0.94 }));
    if (a.note) drawText(ctx, a.note, x, ty + lines.length * fs * 1.15 + fs * 0.05, fonts.italic, fs * 0.82, { align: 'center', color: mix(c.ink, c.bg, 0.4), maxW: cw * 0.94 });
  });
}
