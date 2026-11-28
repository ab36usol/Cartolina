/** Layout „Reisepass-Stempel“: Doppelter Kreis, Text im Bogen, Stempeltextur. */
import { cx, pick, rnd, type Box, type RC } from '../core';
import { arcText, drawText, fitSize } from '../text';
import { erodeStamp, fillBg, paperGrain, withLayer } from '../texture';
import { drawMotif, occupyRect, trackElement } from '../../motifs/draw';
import { mix, rgba } from '../../palettes';
import { motifList, ornament, softInk, spreadCompanion, star, textMetrics } from './common';

/**
 * „Reisepass-Stempel“: doppelter Kreis, Ort im Bogen oben, Datum im Bogen unten,
 * Motiv in der Mitte, leicht gedreht, mit Stempeltextur.
 */
export function renderStempel(rc: RC): void {
  const { ctx, box, colors: c, fonts: F, rng: r, u, info, full } = rc;
  fillBg(rc);
  guilloche(rc);
  paperGrain(rc);

  const landscape = box.w / box.h > 1.25;
  const stampColor = pick(r, [mix(c.a1, c.ink, 0.25), mix(c.a4, c.ink, 0.15), mix(c.ink, c.a1, 0.15)]);
  const secondColor = pick(r, [mix(c.a4, c.ink, 0.2), mix(c.a3, c.ink, 0.3), mix(c.a1, c.ink, 0.4)]);
  const R = landscape ? Math.min(box.h * 0.32, box.w * 0.2) : Math.min(box.w * 0.32, box.h * 0.22);
  const scx = landscape ? box.x + box.w * 0.27 : cx(box);
  const scy = landscape ? box.y + box.h * 0.45 : box.y + box.h * 0.3;
  const rot = rnd(r, -13, 9);
  const motifs = motifList(rc);

  // Kopfzeile wie im Pass
  drawText(ctx, 'Visti · Visas · Visa', cx(rc.trim), rc.safe.y + u * 3.5, { family: 'Josefin Sans', weight: 600, tracking: 0.5, upper: true }, u * 1.8, {
    align: 'center', color: rgba(c.ink, 0.38),
  });
  drawText(ctx, String(info.day || '').padStart(2, '0'), rc.safe.x + rc.safe.w - u, rc.safe.y + rc.safe.h - u, { family: 'Josefin Sans', weight: 600 }, u * 2.2, {
    align: 'right', color: rgba(c.ink, 0.4),
  });

  // Zweiter Stempel (rechteckig) – darunter liegend
  const sec = pick(r, ['rect', 'oval', 'rect'] as const);
  const s2x = scx - R * 0.55 * (landscape ? 1 : -1), s2y = scy + R * 0.95;
  stampLayer(rc, s2x, s2y, R * 1.15, rnd(r, 8, 18), (g, x, y) => {
    g.strokeStyle = secondColor;
    g.fillStyle = secondColor;
    const w = R * 1.0, h = R * 0.52;
    g.lineWidth = R * 0.03;
    if (sec === 'rect') {
      g.strokeRect(x - w / 2, y - h / 2, w, h);
      g.lineWidth = R * 0.012;
      g.strokeRect(x - w / 2 + R * 0.04, y - h / 2 + R * 0.04, w - R * 0.08, h - R * 0.08);
    } else {
      g.beginPath();
      g.ellipse(x, y, w / 2, h / 2, 0, 0, Math.PI * 2);
      g.stroke();
    }
    drawText(g, `Tag ${String(info.day).padStart(2, '0')}`, x, y + h * 0.12, { family: 'Bebas Neue', weight: 400, tracking: 0.12, upper: true }, h * 0.42, { align: 'center', color: secondColor });
    drawText(g, info.date || info.country || 'Italia', x, y + h * 0.36, { family: 'Josefin Sans', weight: 700, tracking: 0.2, upper: true }, h * 0.13, { align: 'center', color: secondColor, maxW: w * 0.8 });
  }, rc.seed + 3, 'stempel2', 'Zweitstempel', { x: s2x - R * 0.55, y: s2y - R * 0.32, w: R * 1.1, h: R * 0.64 });

  // Hauptstempel
  occupyRect(ctx, scx - R, scy - R, R * 2, R * 2);
  occupyRect(ctx, scx - R * 1.15, scy + R * 0.65, R * 1.2, R * 0.6);
  stampLayer(rc, scx, scy, R * 1.25, rot, (g, x, y) => {
    g.strokeStyle = stampColor;
    g.fillStyle = stampColor;
    g.lineWidth = R * 0.045;
    g.beginPath(); g.arc(x, y, R, 0, Math.PI * 2); g.stroke();
    g.lineWidth = R * 0.014;
    g.beginPath(); g.arc(x, y, R * 0.92, 0, Math.PI * 2); g.stroke();
    g.lineWidth = R * 0.022;
    g.beginPath(); g.arc(x, y, R * 0.6, 0, Math.PI * 2); g.stroke();
    const place = info.title.toUpperCase();
    arcText(g, place, x, y, R * 0.68, -Math.PI / 2, { family: 'Josefin Sans', weight: 700 }, R * 0.17, { tracking: 0.14, maxAngle: Math.PI * 0.82 });
    const bottom = info.date ? info.date.toUpperCase() : `TAG ${info.day} · ${(info.country || 'Italia').toUpperCase()}`;
    arcText(g, bottom, x, y, R * 0.68, Math.PI / 2, { family: 'Josefin Sans', weight: 700 }, R * 0.12, { tracking: 0.2, bottom: true, maxAngle: Math.PI * 0.75 });
    star(g, x - R * 0.76, y, R * 0.055, 5);
    star(g, x + R * 0.76, y, R * 0.055, 5);
    drawMotif(g, motifs[0], x, y, R * 1.0, { colors: c, mono: stampColor, noFrame: true, weight: 1.3, untracked: true });
  }, rc.seed, 'stempel', 'Reisepass-Stempel', { x: scx - R, y: scy - R, w: R * 2, h: R * 2 });

  // Titel
  const tx = landscape ? box.x + box.w * 0.73 : cx(box);
  const tw = landscape ? box.w * 0.44 : box.w * 0.9;
  let y = landscape ? box.y + box.h * 0.3 : scy + R * 1.55;
  const ts = fitSize(ctx, info.title, F.script, landscape ? box.h * 0.2 : box.h * 0.13, tw);
  const mt = textMetrics(ctx, info.title, F.script, ts);
  const cs = u * 3.1;
  drawText(ctx, info.day ? `Tag ${info.day}` : '', tx, y, F.caps, cs, { key: 'tag', align: 'center', color: c.ink });
  y += u * 4 + mt.asc;
  drawText(ctx, info.title, tx, y, F.script, ts, { key: 'titel', align: 'center', color: c.ink });
  y += mt.desc + u * 3.5;
  if (info.subtitle) {
    const ss = fitSize(ctx, info.subtitle, F.italic, u * 4.6, tw);
    const ms = textMetrics(ctx, info.subtitle, F.italic, ss);
    y += ms.asc;
    drawText(ctx, info.subtitle, tx, y, F.italic, ss, { key: 'untertitel', align: 'center', color: softInk(rc, 0.15) });
    y += ms.desc + u * 4;
  }
  ornament(ctx, tx, y, u * 18, stampColor, u * 0.22, 'star');
  if (info.coords) drawText(ctx, info.coords, tx, y + u * 6, F.caps, u * 2.1, { key: 'koordinaten', align: 'center', color: softInk(rc, 0.35), tracking: 0.25 });

  // kleine Begleitmotive als zarte Stempel-Silhouetten
  if (landscape) {
    motifs.slice(1, 4).forEach((id, i) => {
      drawMotif(ctx, id, tx + (i - 1) * u * 14, box.y + box.h - u * 7, u * 11, { colors: c, mono: mix(c.ink, c.bg, 0.45), weight: 1.2 });
    });
  }
  void full;
  spreadCompanion(rc, { mapStyle: 'mono' });
}

/** Feine Sicherheitslinien wie auf einer Passseite. */
function guilloche(rc: RC): void {
  const { ctx, full, colors: c, u } = rc;
  ctx.save();
  ctx.strokeStyle = rgba(c.a1, 0.09);
  ctx.lineWidth = Math.max(0.08, u * 0.08);
  const n = 34;
  for (let i = 0; i < n; i++) {
    ctx.beginPath();
    const base = full.y + (i / n) * full.h * 1.2 - full.h * 0.1;
    for (let x = full.x; x <= full.x + full.w; x += u * 0.8) {
      const t = (x - full.x) / full.w;
      const y = base + Math.sin(t * Math.PI * 6 + i * 0.35) * u * 3 + Math.sin(t * Math.PI * 2 + i * 0.1) * u * 4;
      if (x === full.x) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  ctx.restore();
}

/** Zeichnet einen gedrehten Stempel in eine eigene Ebene, raut sie auf und legt sie „multiplizierend“ auf. */
function stampLayer(rc: RC, x: number, y: number, half: number, rotDeg: number, draw: (g: CanvasRenderingContext2D, x: number, y: number) => void, seed: number, key: string, label: string, rect: Box): void {
  trackElement(rc.ctx, 'obj', key, label, rect, () => stampLayerRaw(rc, x, y, half, rotDeg, draw, seed));
}

function stampLayerRaw(rc: RC, x: number, y: number, half: number, rotDeg: number, draw: (g: CanvasRenderingContext2D, x: number, y: number) => void, seed: number): void {
  const b: Box = { x: x - half * 1.15, y: y - half * 1.15, w: half * 2.3, h: half * 2.3 };
  const { ctx } = rc;
  ctx.save();
  ctx.globalAlpha = 0.88;
  ctx.globalCompositeOperation = 'multiply';
  withLayer(
    rc,
    b,
    (g) => {
      g.translate(x, y);
      g.rotate((rotDeg * Math.PI) / 180);
      g.translate(-x, -y);
      draw(g, x, y);
    },
    (cv) => erodeStamp(cv, seed, 1),
  );
  ctx.restore();
}
