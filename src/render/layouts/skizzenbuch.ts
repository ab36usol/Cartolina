/** Layout „Skizzenbuch“: Handschrift, Aquarell-Kleckse, gestrichelte Route. */
import { pick, rnd, type Box, type RC } from '../core';
import { drawText, fitSize } from '../text';
import { fillBg, paperGrain, watercolor } from '../texture';
import { drawMotif, occupyRect, trackElement } from '../../motifs/draw';
import { MOTIF_MAP } from '../../motifs/library';
import type { FontSpec } from '../../fonts';
import { mix, rgba } from '../../palettes';
import { drawMap, hasCoords, routeFor } from '../map';
import { motifList, spreadCompanion, textMetrics } from './common';

const HAND: FontSpec = { family: 'Caveat', weight: 600 };
const HAND_LIGHT: FontSpec = { family: 'Caveat', weight: 400 };

/**
 * „Skizzenbuch“: Handschrift, Motiv groß mit Aquarell-Klecksen, gestrichelte Route, Klebestreifen.
 */
export function renderSkizzenbuch(rc: RC): void {
  const { ctx, box, colors: c, rng: r, u, info, full } = rc;
  fillBg(rc, mix(c.bg, '#fffaf0', 0.35));
  const grid = pick(r, ['dots', 'lines', 'none'] as const);
  paperPattern(rc, grid);
  paperGrain(rc);

  const landscape = box.w / box.h > 1.2;
  const motifs = motifList(rc);
  const ms = landscape ? Math.min(box.h * 0.56, box.w * 0.36) : Math.min(box.w * 0.7, box.h * 0.42);
  const mx = landscape ? box.x + box.w * 0.25 : box.x + box.w * 0.5;
  const my = landscape ? box.y + box.h * 0.5 : box.y + box.h * 0.33;

  // Gestrichelte Route quer über die Seite
  const p0: [number, number] = landscape ? [full.x + full.w * 0.02, full.y + full.h * 0.92] : [full.x + full.w * 0.05, full.y + full.h * 0.97];
  const p3: [number, number] = landscape ? [box.x + box.w * 0.94, box.y + box.h * 0.12] : [box.x + box.w * 0.88, box.y + box.h * 0.06];
  const c1: [number, number] = [mx + rnd(r, -ms, ms * 0.2), my + ms * 0.9];
  const c2: [number, number] = [mx + ms * rnd(r, 0.6, 1.2), my - ms * 0.9];
  ctx.save();
  ctx.strokeStyle = rgba(c.ink, 0.65);
  ctx.lineWidth = u * 0.32;
  ctx.setLineDash([u * 1.6, u * 1.3]);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(...p0);
  ctx.bezierCurveTo(c1[0], c1[1], c2[0], c2[1], p3[0], p3[1]);
  ctx.stroke();
  ctx.setLineDash([]);
  // Kreuz am Ziel
  ctx.strokeStyle = c.a4;
  ctx.lineWidth = u * 0.6;
  const k = u * 1.8;
  ctx.beginPath();
  ctx.moveTo(p3[0] - k, p3[1] - k); ctx.lineTo(p3[0] + k, p3[1] + k);
  ctx.moveTo(p3[0] + k, p3[1] - k); ctx.lineTo(p3[0] - k, p3[1] + k);
  ctx.stroke();
  ctx.restore();

  // Aquarell-Kleckse hinter dem Motiv
  const cols = [c.a1, c.a2, c.a3, c.a4];
  for (let i = 0; i < 3; i++) {
    const col = cols[(i + Math.floor(r() * 4)) % 4];
    watercolor(ctx, mx + rnd(r, -0.32, 0.32) * ms, my + rnd(r, -0.25, 0.3) * ms, ms * rnd(r, 0.5, 0.66), ms * rnd(r, 0.42, 0.56), col, r, 24, 0.04);
  }

  // Hauptmotiv „skizziert“
  const style = { colors: c, sketch: true, weight: 0.9 };
  drawMotif(ctx, motifs[0], mx, my, ms, style, rnd(r, -4, 4));

  // Begleitmotive mit handschriftlicher Beschriftung
  const comps = motifs.slice(1, landscape ? 3 : 3);
  const spots: [number, number][] = landscape
    ? [[box.x + box.w * 0.08, box.y + box.h * 0.14], [box.x + box.w * 0.55, box.y + box.h * 0.84]]
    : [[box.x + box.w * 0.12, box.y + box.h * 0.66], [box.x + box.w * 0.86, box.y + box.h * 0.6]];
  comps.forEach((id, i) => {
    const [x, y] = spots[i];
    const s = ms * 0.3;
    watercolor(ctx, x, y, s * 0.45, s * 0.38, cols[(i + 2) % 4], r, 14, 0.04);
    drawMotif(ctx, id, x, y, s, style, rnd(r, -10, 10));
    const name = MOTIF_MAP[id]?.name.replace(/\s*\(.*\)/, '') ?? '';
    const right = x < box.x + box.w * 0.5;
    drawText(ctx, name, x + (right ? s * 0.62 : -s * 0.62), y + s * 0.42, HAND_LIGHT, u * 3.2, {
      align: right ? 'left' : 'right', color: rgba(c.ink, 0.75), maxW: s * 1.6,
    });
  });

  // Titelblock (handschriftlich, leicht gedreht)
  const tx = landscape ? box.x + box.w * 0.73 : box.x + box.w * 0.5;
  const ty = landscape ? box.y + box.h * 0.42 : box.y + box.h * 0.78;
  const tw = landscape ? box.w * 0.44 : box.w * 0.9;
  const rot = rnd(r, -4, -1.5) * (Math.PI / 180);
  trackElement(ctx, 'obj', 'titel', 'Titel (handschriftlich)', { x: tx - tw / 2, y: ty - u * 17, w: tw, h: u * 29 + box.h * (landscape ? 0.18 : 0.12) }, () => {
  ctx.save();
  ctx.translate(tx, ty);
  ctx.rotate(rot);
  const dayLine = [info.day ? `Tag ${info.day}` : '', info.date].filter(Boolean).join(' · ');
  drawText(ctx, dayLine, 0, -u * 13, HAND, u * 6, { key: 'tag', align: 'center', color: c.a4 });
  const ts = fitSize(ctx, info.title, HAND, landscape ? box.h * 0.22 : box.h * 0.13, tw);
  const mt = textMetrics(ctx, info.title, HAND, ts);
  drawText(ctx, info.title, 0, mt.asc * 0.55, HAND, ts, { key: 'titel', align: 'center', color: c.ink });
  // Unterstreichung (Pinselstrich)
  const uw = Math.min(mt.w, tw) * 0.9;
  ctx.strokeStyle = rgba(c.a1, 0.75);
  ctx.lineWidth = u * 1.1;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-uw / 2, mt.asc * 0.55 + mt.desc + u * 1.5);
  ctx.bezierCurveTo(-uw / 6, mt.asc * 0.55 + mt.desc + u * 0.2, uw / 6, mt.asc * 0.55 + mt.desc + u * 2.8, uw / 2, mt.asc * 0.55 + mt.desc + u * 1);
  ctx.stroke();
  if (info.subtitle) {
    const ss = fitSize(ctx, info.subtitle, HAND_LIGHT, u * 6.2, tw);
    drawText(ctx, info.subtitle, 0, mt.asc * 0.55 + mt.desc + u * 9, HAND_LIGHT, ss, { key: 'untertitel', align: 'center', color: rgba(c.ink, 0.85) });
  }
  ctx.restore();
  });

  // Mini-Karte als eingeklebtes Kärtchen
  if (info.rows[0]?.showMap !== false && hasCoords(rc)) {
    const cw = landscape ? box.w * 0.2 : box.w * 0.3;
    const ch = cw * 0.8;
    const cxp = landscape ? box.x + box.w - cw * 0.55 : box.x + cw * 0.6;
    const cyp = landscape ? box.y + box.h - ch * 0.62 : box.y + ch * 0.62;
    const crot = rnd(r, 3, 7) * (landscape ? 1 : -1);
    trackElement(ctx, 'obj', 'karte', 'Kartenkärtchen', { x: cxp - cw / 2, y: cyp - ch / 2, w: cw, h: ch }, () => {
    ctx.save();
    ctx.translate(cxp, cyp);
    ctx.rotate((crot * Math.PI) / 180);
    occupyRect(ctx, -cw / 2, -ch / 2, cw, ch);
    ctx.fillStyle = rgba('#000000', 0.08);
    ctx.fillRect(-cw / 2 + u * 0.6, -ch / 2 + u * 0.8, cw, ch);
    ctx.fillStyle = mix(c.bg, '#ffffff', 0.6);
    ctx.fillRect(-cw / 2, -ch / 2, cw, ch);
    const inner: Box = { x: -cw / 2 + u * 1.2, y: -ch / 2 + u * 1.2, w: cw - u * 2.4, h: ch - u * 2.4 };
    const { route, doneUntil, current } = routeFor(rc);
    drawMap(rc, { box: inner, zoom: info.rows[0].mapZoom, route, doneUntil, current, style: 'sketch', frame: 'none', showLabels: true, pinColor: c.a4, noGroup: true });
    tape(ctx, 0, -ch / 2, cw * 0.38, u * 3.4, rgba(c.a2, 0.55), -3);
    ctx.restore();
    });
  } else {
    tape(ctx, mx - ms * 0.42, my - ms * 0.48, ms * 0.3, u * 3.4, rgba(c.a2, 0.5), -28);
    tape(ctx, mx + ms * 0.44, my - ms * 0.46, ms * 0.3, u * 3.4, rgba(c.a3, 0.45), 32);
  }
  spreadCompanion(rc, { style, mapStyle: 'sketch' });
}

function paperPattern(rc: RC, kind: 'dots' | 'lines' | 'none'): void {
  if (kind === 'none') return;
  const { ctx, full, colors: c } = rc;
  const step = 5;
  ctx.save();
  if (kind === 'dots') {
    ctx.fillStyle = rgba(c.ink, 0.16);
    for (let x = full.x + step / 2; x < full.x + full.w; x += step)
      for (let y = full.y + step / 2; y < full.y + full.h; y += step) {
        ctx.beginPath();
        ctx.arc(x, y, 0.22, 0, Math.PI * 2);
        ctx.fill();
      }
  } else {
    ctx.strokeStyle = rgba(c.a1, 0.12);
    ctx.lineWidth = 0.15;
    for (let y = full.y + step * 1.5; y < full.y + full.h; y += step * 1.4) {
      ctx.beginPath();
      ctx.moveTo(full.x, y);
      ctx.lineTo(full.x + full.w, y);
      ctx.stroke();
    }
  }
  ctx.restore();
}

/** Klebestreifen mit gezackten Enden. */
export function tape(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string, rotDeg: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate((rotDeg * Math.PI) / 180);
  ctx.fillStyle = color;
  ctx.beginPath();
  const z = h / 6;
  ctx.moveTo(-w / 2, -h / 2);
  ctx.lineTo(w / 2, -h / 2);
  for (let i = 0; i < 6; i++) ctx.lineTo(w / 2 + (i % 2 ? 0 : z * 0.8), -h / 2 + (i + 1) * z);
  ctx.lineTo(-w / 2, h / 2);
  for (let i = 0; i < 6; i++) ctx.lineTo(-w / 2 - (i % 2 ? 0 : z * 0.8), h / 2 - (i + 1) * z);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}
