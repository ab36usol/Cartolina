import { rnd, type RC } from '../core';
import { drawText, fitSize, ruledText } from '../text';
import { erodeStamp, fillBg, linear, paperGrain, withLayer } from '../texture';
import { drawMotif, leafColor, occupyRect, trackElement } from '../../motifs/draw';
import type { FontSpec } from '../../fonts';
import { mix, rgba } from '../../palettes';
import { motifList, softInk, spreadCompanion, textMetrics } from './common';

const SIGN: FontSpec = { family: 'Josefin Sans', weight: 600 };

/**
 * „Roadtrip“: geschwungene Straße quer über die Seite, Auto, Autobahn-Wegweiser und Ortsschild.
 */
export function renderRoadtrip(rc: RC): void {
  const { ctx, full, box, colors: c, fonts: F, rng: r, u, info, project } = rc;
  fillBg(rc);
  const landscape = box.w / box.h > 1.2;
  const allRows = project.rows;
  const idx = allRows.findIndex((x) => x.id === info.rows[0]?.id);
  const isReturn = idx > allRows.length / 2;

  // Himmel + Horizont
  const horizon = full.y + full.h * (landscape ? 0.55 : 0.5);
  linear(ctx, { x: full.x, y: full.y, w: full.w, h: horizon - full.y }, [[0, mix(c.bg, c.a2, 0.18)], [1, mix(c.bg, c.a3, isReturn ? 0.35 : 0.15)]]);
  const sunX = full.x + full.w * (isReturn ? 0.78 : 0.82), sunR = Math.min(full.w, full.h) * 0.09;
  ctx.fillStyle = mix(isReturn ? c.a1 : c.a3, c.bg, 0.25);
  ctx.beginPath();
  ctx.arc(sunX, horizon - sunR * (isReturn ? 0.2 : 1.6), sunR, 0, Math.PI * 2);
  ctx.fill();
  // Ferne Berge / Hügel
  const leaf = leafColor(c);
  hills(ctx, full.x, full.w, horizon, full.h * 0.16, mix(c.a1, c.bg, 0.65), r, !isReturn);
  hills(ctx, full.x, full.w, horizon + full.h * 0.04, full.h * 0.08, mix(leaf, c.bg, 0.45), r, false);
  ctx.fillStyle = mix(leaf, c.bg, 0.62);
  ctx.fillRect(full.x, horizon + full.h * 0.04, full.w, full.y + full.h - horizon);
  // Zypressen-Reihe
  for (let i = 0; i < 9; i++) {
    const x = full.x + full.w * (0.04 + i * 0.05 + (isReturn ? 0.5 : 0));
    drawMotif(ctx, 'zypresse', x, horizon + full.h * 0.01, full.h * 0.1, { colors: c, weight: 1.2, decor: true });
  }
  paperGrain(rc);

  // Straße (geschwungenes Band)
  const p0: [number, number] = [full.x - u * 5, full.y + full.h * 0.93];
  const p3: [number, number] = [full.x + full.w + u * 5, horizon + full.h * 0.12];
  const c1: [number, number] = [full.x + full.w * 0.35, full.y + full.h * rnd(r, 0.6, 0.75)];
  const c2: [number, number] = [full.x + full.w * 0.6, full.y + full.h * rnd(r, 0.95, 1.1)];
  const roadW = Math.min(full.w, full.h) * 0.075;
  const road = () => {
    ctx.beginPath();
    ctx.moveTo(...p0);
    ctx.bezierCurveTo(c1[0], c1[1], c2[0], c2[1], p3[0], p3[1]);
  };
  ctx.save();
  ctx.lineCap = 'butt';
  road();
  ctx.strokeStyle = c.ink;
  ctx.lineWidth = roadW + u * 0.9;
  ctx.stroke();
  road();
  ctx.strokeStyle = mix(c.ink, c.bg, 0.25);
  ctx.lineWidth = roadW;
  ctx.stroke();
  road();
  ctx.strokeStyle = mix(c.bg, '#ffffff', 0.4);
  ctx.lineWidth = u * 0.45;
  ctx.setLineDash([u * 3.5, u * 3]);
  ctx.stroke();
  ctx.restore();

  // Auto auf der Straße
  const bez = (t: number): [number, number, number] => {
    const mt = 1 - t;
    const x = mt ** 3 * p0[0] + 3 * mt * mt * t * c1[0] + 3 * mt * t * t * c2[0] + t ** 3 * p3[0];
    const y = mt ** 3 * p0[1] + 3 * mt * mt * t * c1[1] + 3 * mt * t * t * c2[1] + t ** 3 * p3[1];
    const dx = 3 * mt * mt * (c1[0] - p0[0]) + 6 * mt * t * (c2[0] - c1[0]) + 3 * t * t * (p3[0] - c2[0]);
    const dy = 3 * mt * mt * (c1[1] - p0[1]) + 6 * mt * t * (c2[1] - c1[1]) + 3 * t * t * (p3[1] - c2[1]);
    return [x, y, Math.atan2(dy, dx)];
  };
  const motifs = motifList(rc);
  const car = motifs.find((m) => m === 'auto' || m === 'auto_heim' || m === 'vespa' || m === 'fiat500') ?? (isReturn ? 'auto_heim' : 'auto');
  const ct = landscape ? 0.22 : 0.3;
  const [carX, carY, carA] = bez(ct);
  const carS = Math.min(box.w, box.h) * (landscape ? 0.3 : 0.34);
  // Auto steht auf der Straße: Motiv-Unterkante (y≈77/100) auf die Straßenmitte
  const off = carS * 0.27;
  drawMotif(ctx, car, carX + Math.sin(carA) * off, carY - Math.cos(carA) * off, carS, { colors: c, offset: 1.2 }, (carA * 180) / Math.PI);

  // Wegweiser (Autobahn-Grün)
  const stations = isReturn
    ? allRows.slice(0, Math.max(0, idx)).filter((x) => x.lat != null).map((x) => x.place).reverse()
    : allRows.slice(idx + 1).filter((x) => x.lat != null).map((x) => x.place);
  const lines = Array.from(new Set(stations)).slice(0, isReturn ? 2 : 3);
  if (isReturn) lines.push('Casa');
  const sw = landscape ? box.w * 0.27 : box.w * 0.48;
  const sh = sw * (0.32 + lines.length * 0.13);
  const sx = landscape ? box.x + box.w * 0.7 : box.x + box.w * 0.48;
  const sy = landscape ? box.y + box.h * 0.12 : box.y + box.h * 0.36;
  const green = '#1F6E43';
  trackElement(ctx, 'obj', 'wegweiser', 'Wegweiser', { x: sx, y: sy, w: sw, h: horizon + full.h * 0.06 - sy }, () => {
  ctx.save();
  ctx.fillStyle = mix(c.ink, c.bg, 0.3);
  ctx.fillRect(sx + sw * 0.18, sy + sh * 0.9, sw * 0.035, horizon + full.h * 0.06 - sy - sh * 0.9);
  ctx.fillRect(sx + sw * 0.78, sy + sh * 0.9, sw * 0.035, horizon + full.h * 0.06 - sy - sh * 0.9);
  occupyRect(ctx, sx, sy, sw, horizon + full.h * 0.06 - sy);
  roundRect(ctx, sx, sy, sw, sh, sw * 0.04);
  ctx.fillStyle = isReturn ? '#1D4E89' : green;
  ctx.fill();
  roundRect(ctx, sx + sw * 0.025, sy + sw * 0.025, sw - sw * 0.05, sh - sw * 0.05, sw * 0.03);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = sw * 0.01;
  ctx.stroke();
  const head = isReturn ? 'Arrivederci' : 'Italia';
  drawText(ctx, head, sx + sw / 2, sy + sw * 0.17, SIGN, sw * 0.11, { align: 'center', color: '#ffffff', tracking: 0.08 });
  ctx.strokeStyle = 'rgba(255,255,255,0.7)';
  ctx.lineWidth = sw * 0.006;
  ctx.beginPath();
  ctx.moveTo(sx + sw * 0.08, sy + sw * 0.22);
  ctx.lineTo(sx + sw * 0.92, sy + sw * 0.22);
  ctx.stroke();
  const items = lines.length ? lines : ['Liguria'];
  items.forEach((name, i) => {
    const yy = sy + sw * (0.33 + i * 0.13);
    drawText(ctx, name, sx + sw * 0.1, yy, SIGN, sw * 0.075, { color: '#ffffff', maxW: sw * 0.62 });
    const dir = name === 'Casa' ? -Math.PI / 2 : i === 0 ? -Math.PI / 2 : i === 1 ? -Math.PI / 4 : 0;
    arrow(ctx, sx + sw * 0.84, yy - sw * 0.028, sw * 0.06, isReturn && name !== 'Casa' ? Math.PI : dir, '#ffffff');
  });
  ctx.restore();
  });

  // Titel
  const tx = landscape ? box.x + box.w * 0.02 : box.x + box.w / 2;
  const align: 'left' | 'center' = landscape ? 'left' : 'center';
  const tw = landscape ? box.w * 0.6 : box.w * 0.92;
  const ts = fitSize(ctx, info.title, F.script, landscape ? box.h * 0.2 : box.h * 0.12, tw);
  const mt = textMetrics(ctx, info.title, F.script, ts);
  const ty = box.y + box.h * (landscape ? 0.08 : 0.04) + u * 5 + mt.asc;
  if (landscape) drawText(ctx, info.day ? `Tag ${info.day}` : '', tx, ty - mt.asc - u * 3, F.caps, u * 3.2, { key: 'tag', color: c.ink });
  else ruledText(ctx, info.day ? `Tag ${info.day}` : '', tx, ty - mt.asc - u * 3, F.caps, u * 3.2, { color: c.ink, lineLen: u * 9, gap: u * 2.4, lw: u * 0.22 });
  drawText(ctx, info.title, tx, ty, F.script, ts, { key: 'titel', align, color: c.ink });
  if (info.subtitle) {
    const ss = fitSize(ctx, info.subtitle, F.italic, u * 5, tw);
    drawText(ctx, info.subtitle, tx + (landscape ? u * 0.5 : 0), ty + mt.desc + u * 6.5, F.italic, ss, { key: 'untertitel', align, color: softInk(rc, 0.12) });
  }

  // Ortsschild „ITALIA“ (bei Abreise rot durchgestrichen)
  const ow = landscape ? box.w * 0.2 : box.w * 0.34;
  const oh = ow * 0.42;
  const ox = landscape ? box.x + box.w * 0.08 : box.x + box.w * 0.08;
  const oy = landscape ? box.y + box.h * 0.48 : box.y + box.h * 0.5;
  const signLayerBox = { x: ox - ow * 0.1, y: oy - oh * 0.2, w: ow * 1.2, h: oh * 2.6 };
  occupyRect(ctx, ox, oy, ow, oh * 2.2);
  trackElement(ctx, 'obj', 'ortsschild', 'Ortsschild „ITALIA“', { x: ox, y: oy, w: ow, h: oh * 2.25 }, () => withLayer(rc, signLayerBox, (g) => {
    g.fillStyle = mix(c.ink, c.bg, 0.3);
    g.fillRect(ox + ow * 0.47, oy + oh, ow * 0.06, oh * 1.25);
    g.fillStyle = '#FBFAF6';
    roundRect(g, ox, oy, ow, oh, oh * 0.08);
    g.fill();
    g.strokeStyle = '#1a1a1a';
    g.lineWidth = oh * 0.06;
    roundRect(g, ox + oh * 0.08, oy + oh * 0.08, ow - oh * 0.16, oh - oh * 0.16, oh * 0.05);
    g.stroke();
    drawText(g, 'ITALIA', ox + ow / 2, oy + oh * 0.66, { family: 'Josefin Sans', weight: 700, tracking: 0.14 }, oh * 0.42, { align: 'center', color: '#1a1a1a', maxW: ow * 0.8 });
    if (isReturn) {
      g.strokeStyle = '#C0282D';
      g.lineWidth = oh * 0.1;
      g.beginPath();
      g.moveTo(ox + ow * 0.1, oy + oh * 0.85);
      g.lineTo(ox + ow * 0.9, oy + oh * 0.15);
      g.stroke();
    }
  }, (cv) => erodeStamp(cv, rc.seed + 21, 0.15)));

  // Kilometerstein
  const kx = landscape ? box.x + box.w * 0.48 : box.x + box.w * 0.84;
  const ky = landscape ? box.y + box.h * 0.66 : box.y + box.h * 0.6;
  occupyRect(ctx, kx - u * 5, ky - u * 13, u * 10, u * 13);
  const ks = u * (landscape ? 9 : 10);
  trackElement(ctx, 'obj', 'kilometerstein', 'Kilometerstein', { x: kx - ks / 2, y: ky - ks * 1.3, w: ks, h: ks * 1.3 }, () =>
    milestone(ctx, kx, ky, ks, isReturn ? String(routeKm(allRows.slice(0, idx))) : '0', c));

  // kleine Begleitmotive am Straßenrand
  const extras = motifs.filter((m) => m !== car).slice(0, 2);
  extras.forEach((id, i) => {
    const t = landscape ? 0.62 + i * 0.18 : 0.62 + i * 0.2;
    const [x, y] = bez(t);
    drawMotif(ctx, id, x + (i ? 1 : -1) * u * 2, y - roadW * 0.5 - u * 9, u * 15, { colors: c, offset: 1.2 });
  });
  spreadCompanion(rc, { style: { colors: c } });
}

/** Grobe Streckenlänge (Luftlinie zwischen den Stationen, +25 % für Straßen) in km. */
function routeKm(rows: { lat: number | null; lon: number | null }[]): number {
  const pts = rows.filter((x) => x.lat != null && x.lon != null);
  let km = 0;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i];
    const dLat = ((b.lat! - a.lat!) * Math.PI) / 180, dLon = ((b.lon! - a.lon!) * Math.PI) / 180;
    const h = Math.sin(dLat / 2) ** 2 + Math.cos((a.lat! * Math.PI) / 180) * Math.cos((b.lat! * Math.PI) / 180) * Math.sin(dLon / 2) ** 2;
    km += 2 * 6371 * Math.asin(Math.sqrt(h));
  }
  return Math.round((km * 1.25) / 10) * 10;
}

function hills(ctx: CanvasRenderingContext2D, x0: number, w: number, base: number, amp: number, color: string, r: () => number, peaks: boolean): void {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x0, base + amp);
  const n = 40;
  const ph = r() * 6;
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    let y = base - (Math.sin(t * 7 + ph) * 0.5 + 0.5) * amp * 0.6 - (Math.sin(t * 17 + ph * 2) * 0.5 + 0.5) * amp * 0.25;
    if (peaks) y -= Math.max(0, Math.sin(t * 11 + ph)) ** 3 * amp * 0.9;
    ctx.lineTo(x0 + t * w, y);
  }
  ctx.lineTo(x0 + w, base + amp);
  ctx.closePath();
  ctx.fill();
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

function arrow(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, ang: number, color: string): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ang + Math.PI / 2);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, -s * 0.6);
  ctx.lineTo(s * 0.45, 0);
  ctx.lineTo(s * 0.16, 0);
  ctx.lineTo(s * 0.16, s * 0.6);
  ctx.lineTo(-s * 0.16, s * 0.6);
  ctx.lineTo(-s * 0.16, 0);
  ctx.lineTo(-s * 0.45, 0);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function milestone(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, label: string, c: { ink: string; bg: string; a1: string }): void {
  const w = s, h = s * 1.3;
  ctx.save();
  ctx.fillStyle = rgba('#000000', 0.15);
  ctx.beginPath();
  ctx.ellipse(x, y + h * 0.02, w * 0.7, h * 0.08, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x - w / 2, y);
  ctx.lineTo(x - w / 2, y - h * 0.7);
  ctx.arc(x, y - h * 0.7, w / 2, Math.PI, 0);
  ctx.lineTo(x + w / 2, y);
  ctx.closePath();
  ctx.fillStyle = '#F7F5EE';
  ctx.fill();
  ctx.strokeStyle = c.ink;
  ctx.lineWidth = s * 0.05;
  ctx.stroke();
  ctx.save();
  ctx.clip();
  ctx.fillStyle = '#C0282D';
  ctx.fillRect(x - w / 2, y - h * 1.3, w, h * 0.42);
  ctx.restore();
  drawText(ctx, 'km', x, y - h * 0.42, { family: 'Josefin Sans', weight: 700 }, s * 0.22, { align: 'center', color: '#1a1a1a' });
  drawText(ctx, label, x, y - h * 0.14, { family: 'Josefin Sans', weight: 700 }, s * 0.32, { align: 'center', color: '#1a1a1a' });
  ctx.restore();
}
