/** Motiv-Übersicht: alle Motive der Bibliothek auf einer Seite. */
import type { RC } from '../core';
import { MOTIFS } from '../../motifs/library';
import { drawMotif } from '../../motifs/draw';
import { drawText } from '../text';
import { fillBg, paperGrain } from '../texture';
import { mix } from '../../palettes';

/** Übersichtsseite aller Motive (für die Auswahl und zum Nachschlagen). */
export function renderMotifSheet(rc: RC): void {
  const { ctx, trim, colors: c, fonts } = rc;
  fillBg(rc);
  paperGrain(rc);
  const pad = Math.min(trim.w, trim.h) * 0.05;
  const head = Math.min(trim.w, trim.h) * 0.1;
  drawText(ctx, 'Motiv-Bibliothek', trim.x + trim.w / 2, trim.y + pad + head * 0.62, fonts.script, head * 0.62, { align: 'center', color: c.ink });
  drawText(ctx, `${MOTIFS.length} Motive · Linien und Flächen übernehmen die Palette`, trim.x + trim.w / 2, trim.y + pad + head * 0.98, fonts.caps, head * 0.12, { align: 'center', color: mix(c.ink, c.bg, 0.35) });

  const area = { x: trim.x + pad, y: trim.y + pad + head * 1.2, w: trim.w - 2 * pad, h: trim.h - 2 * pad - head * 1.2 };
  const n = MOTIFS.length;
  let best = { cols: 1, cell: 0 };
  for (let cols = 4; cols <= 16; cols++) {
    const rows = Math.ceil(n / cols);
    const cell = Math.min(area.w / cols, area.h / rows);
    if (cell > best.cell) best = { cols, cell };
  }
  const { cols, cell } = best;
  const rows = Math.ceil(n / cols);
  const ox = area.x + (area.w - cols * cell) / 2;
  const oy = area.y + (area.h - rows * cell) / 2;
  MOTIFS.forEach((m, i) => {
    const col = i % cols, row = Math.floor(i / cols);
    const x = ox + col * cell + cell / 2, y = oy + row * cell + cell * 0.44;
    drawMotif(ctx, m.id, x, y, cell * 0.7, { colors: c, weight: 1 });
    drawText(ctx, m.name, x, oy + row * cell + cell * 0.93, fonts.body, cell * 0.075, {
      align: 'center', color: mix(c.ink, c.bg, 0.2), maxW: cell * 0.95,
    });
  });
}
