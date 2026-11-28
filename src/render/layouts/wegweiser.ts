/** Layout „Wegweiser“: Wanderwegweiser mit rot-weißer Markierung, Pfeilschildern und Höhenprofil. */
import { rnd, type Box, type RC } from '../core';
import { drawText, fitSize } from '../text';
import { linear, paperGrain } from '../texture';
import { occupyRect, trackElement } from '../../motifs/draw';
import { mix, rgba } from '../../palettes';
import { motifCluster, motifList, spreadCompanion } from './common';
import { neighbourPlace, withShadow } from './kit';

const CAI_RED = '#c7352b';
const SIGN = '#f7f4ec';
const SIGN_INK = '#2b2925';

/**
 * „Wegweiser“ (Sentiero): Holzpfosten mit rot-weißer Wegmarkierung und Pfeilschildern
 * (Ort, Tag, nächstes Ziel, Weg-Nr.), dahinter Berge, unten ein Höhenprofil.
 */
export function renderWegweiser(rc: RC): void {
  const { ctx, box, full, trim, colors: c, fonts: F, rng: r, u, info } = rc;
  // Himmel und Berge
  linear(ctx, full, [[0, mix(c.a2, c.bg, 0.45)], [0.7, c.bg], [1, c.bg]]);
  paperGrain(rc);
  hills(rc);

  const landscape = box.w / box.h > 1.15;
  const motifs = motifList(rc);
  const poleX = box.x + box.w * (landscape ? 0.36 : 0.5);
  const poleW = u * 3.2;
  const top = box.y + box.h * 0.06;
  const wood = mix('#8a5a30', c.a4, 0.15);

  // Pfosten
  trackElement(ctx, 'obj', 'pfosten', 'Pfosten', { x: poleX - poleW / 2, y: top, w: poleW, h: trim.y + trim.h - top }, () => {
    withShadow(rc, u * 1, u * 0.6, u * 0.4, 0.25, () => {
      ctx.fillStyle = wood;
      ctx.fillRect(poleX - poleW / 2, top, poleW, full.y + full.h - top);
    });
    ctx.strokeStyle = rgba('#000000', 0.18);
    ctx.lineWidth = u * 0.12;
    for (let i = 0; i < 4; i++) {
      const x = poleX - poleW / 2 + poleW * (0.2 + i * 0.2);
      ctx.beginPath(); ctx.moveTo(x, top + u); ctx.bezierCurveTo(x + u * 0.3, top + box.h * 0.3, x - u * 0.3, top + box.h * 0.6, x, full.y + full.h); ctx.stroke();
    }
    // Dach
    ctx.fillStyle = mix(wood, '#000000', 0.25);
    ctx.beginPath();
    ctx.moveTo(poleX - poleW * 0.8, top + u * 0.4);
    ctx.lineTo(poleX, top - u * 1.6);
    ctx.lineTo(poleX + poleW * 0.8, top + u * 0.4);
    ctx.closePath();
    ctx.fill();
  });

  // Schilder
  const next = neighbourPlace(rc, 1);
  const km = ((rc.seed % 90) / 10 + 1.2).toLocaleString('de-DE', { maximumFractionDigits: 1 });
  const hours = `${(rc.seed % 3) + 1} h ${String(((rc.seed * 7) % 4) * 15).padStart(2, '0')}'`;
  const signs: { a: string; b: string; big?: boolean; key: string }[] = [
    { a: info.title, b: info.subtitle, big: true, key: 'titel' },
    { a: [`Tag ${info.day}`, info.date].filter(Boolean).join(' · '), b: `Sentiero n° ${100 + (info.day || 1)}`, key: 'tag' },
    next ? { a: next, b: `${km} km · ${hours}`, key: 'ziel' } : { a: 'Belvedere', b: `${hours}`, key: 'ziel' },
  ];
  if (info.coords) signs.push({ a: info.coords, b: '', key: 'koordinaten' });
  const bw = landscape ? box.w * 0.34 : box.w * 0.48;
  let y = top + u * 3;
  signs.forEach((s, i) => {
    const bh = s.big ? u * (landscape ? 15 : 13) : u * 9;
    const dir = i % 2 === 0 ? 1 : -1;
    const x = dir > 0 ? poleX - poleW * 0.8 : poleX + poleW * 0.8 - bw;
    sign(rc, { x, y, w: bw, h: bh }, dir as 1 | -1, s.a, s.b, rnd(r, -2.5, 2.5), i + 1, !!s.big);
    y += bh + u * 3;
  });
  // rot-weiß-rote Markierung am Pfosten
  const my = y + u * 2;
  ctx.fillStyle = CAI_RED;
  ctx.fillRect(poleX - poleW / 2, my, poleW, u * 1.4);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(poleX - poleW / 2, my + u * 1.4, poleW, u * 1.4);
  ctx.fillStyle = CAI_RED;
  ctx.fillRect(poleX - poleW / 2, my + u * 2.8, poleW, u * 1.4);

  // Motive auf der anderen Seite
  const mx = landscape ? box.x + box.w * 0.8 : box.x + box.w * 0.26;
  const myc = landscape ? box.y + box.h * 0.3 : box.y + box.h * 0.6;
  const ms = landscape ? Math.min(box.h * 0.38, box.w * 0.24) : box.w * 0.3;
  motifCluster(rc, mx, myc, ms, motifs, { colors: c, offset: 1.2 }, 'row', r, 3);

  // Höhenprofil
  const pb: Box = landscape
    ? { x: box.x + box.w * 0.58, y: box.y + box.h * 0.78, w: box.w * 0.4, h: box.h * 0.2 }
    : { x: box.x + box.w * 0.5, y: box.y + box.h * 0.86, w: box.w * 0.5, h: box.h * 0.13 };
  profile(rc, pb);
  spreadCompanion(rc, { style: { colors: c, offset: 1.2 } });
  void F;
}

function hills(rc: RC): void {
  const { ctx, full, trim, colors: c, rng: r } = rc;
  const layers = [
    { y: 0.62, amp: 0.1, col: mix(c.a3, c.bg, 0.6) },
    { y: 0.74, amp: 0.07, col: mix(c.a3, c.bg, 0.35) },
    { y: 0.86, amp: 0.05, col: mix(c.a3, c.ink, 0.15) },
  ];
  for (const l of layers) {
    ctx.fillStyle = l.col;
    ctx.beginPath();
    ctx.moveTo(full.x, full.y + full.h);
    const ph = rnd(r, 0, 6), f = rnd(r, 1.2, 2.4);
    for (let k = 0; k <= 60; k++) {
      const t = k / 60;
      const yy = trim.y + trim.h * l.y - Math.abs(Math.sin(t * Math.PI * f + ph)) * trim.h * l.amp - Math.sin(t * 17 + ph) * trim.h * 0.008;
      ctx.lineTo(full.x + t * full.w, yy);
    }
    ctx.lineTo(full.x + full.w, full.y + full.h);
    ctx.closePath();
    ctx.fill();
  }
}

function sign(rc: RC, b: Box, dir: 1 | -1, a: string, sub: string, rot: number, i: number, big: boolean): void {
  const { ctx, fonts: F, u } = rc;
  occupyRect(ctx, b.x, b.y, b.w, b.h);
  trackElement(ctx, 'obj', `schild${i}`, 'Wegweiser-Schild', b, () => {
    ctx.save();
    ctx.translate(b.x + b.w / 2, b.y + b.h / 2);
    ctx.rotate((rot * Math.PI) / 180);
    const w = b.w, h = b.h, x = -w / 2, y = -h / 2;
    const tip = h * 0.45;
    const path = () => {
      ctx.beginPath();
      if (dir > 0) {
        ctx.moveTo(x, y); ctx.lineTo(x + w - tip, y); ctx.lineTo(x + w, 0); ctx.lineTo(x + w - tip, y + h); ctx.lineTo(x, y + h);
      } else {
        ctx.moveTo(x + w, y); ctx.lineTo(x + tip, y); ctx.lineTo(x, 0); ctx.lineTo(x + tip, y + h); ctx.lineTo(x + w, y + h);
      }
      ctx.closePath();
    };
    withShadow(rc, u * 1, u * 0.4, u * 0.7, 0.3, () => { path(); ctx.fillStyle = SIGN; ctx.fill(); });
    ctx.save();
    path();
    ctx.clip();
    // rot-weiß-rote Spitze
    const band = w * 0.13;
    ctx.fillStyle = CAI_RED;
    ctx.fillRect(dir > 0 ? x + w - tip - band : x - u, y, tip + band + u, h);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(dir > 0 ? x + w - tip - band * 0.67 : x + tip + band * 0.33, y, band * 0.34, h);
    ctx.restore();
    ctx.strokeStyle = rgba('#000000', 0.25);
    ctx.lineWidth = u * 0.15;
    path();
    ctx.stroke();
    // Schrauben
    ctx.fillStyle = '#9a958c';
    const nx = dir > 0 ? x + u * 1.5 : x + w - u * 1.5;
    for (const ny of [y + h * 0.25, y + h * 0.75]) { ctx.beginPath(); ctx.arc(nx, ny, u * 0.5, 0, Math.PI * 2); ctx.fill(); }
    const tx0 = dir > 0 ? x + u * 3.2 : x + tip + band + u * 1.5;
    const tw = w - tip - band - u * 4.7;
    if (sub) {
      drawText(ctx, a, tx0, y + h * (big ? 0.5 : 0.52), big ? F.display : { family: 'Josefin Sans', weight: 700 }, fitSize(ctx, a, big ? F.display : { family: 'Josefin Sans', weight: 700 }, h * (big ? 0.46 : 0.38), tw), { color: SIGN_INK });
      drawText(ctx, sub, tx0, y + h * 0.84, { family: 'Josefin Sans', weight: 600 }, h * (big ? 0.18 : 0.22), { color: rgba(SIGN_INK, 0.75), maxW: tw });
    } else {
      drawText(ctx, a, tx0, y + h * 0.62, { family: 'Josefin Sans', weight: 700 }, h * 0.32, { color: SIGN_INK, maxW: tw, tracking: 0.08 });
    }
    ctx.restore();
  });
}

function profile(rc: RC, b: Box): void {
  const { ctx, colors: c, u, rng: r } = rc;
  trackElement(ctx, 'obj', 'hoehenprofil', 'Höhenprofil', b, () => {
    withShadow(rc, u * 0.8, 0, u * 0.4, 0.2, () => {
      ctx.fillStyle = rgba(SIGN, 0.92);
      ctx.fillRect(b.x, b.y, b.w, b.h);
    });
    const p: Box = { x: b.x + b.w * 0.08, y: b.y + b.h * 0.22, w: b.w * 0.86, h: b.h * 0.58 };
    const n = 40, pts: [number, number][] = [];
    let v = 0.2;
    for (let i = 0; i <= n; i++) {
      v = Math.max(0.05, Math.min(0.95, v + rnd(r, -0.12, 0.16) * (i < n * 0.6 ? 1 : -1.1)));
      pts.push([p.x + (i / n) * p.w, p.y + p.h - v * p.h]);
    }
    const g = ctx.createLinearGradient(0, p.y, 0, p.y + p.h);
    g.addColorStop(0, rgba(c.a3, 0.7));
    g.addColorStop(1, rgba(c.a3, 0.1));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y + p.h);
    for (const [x, y] of pts) ctx.lineTo(x, y);
    ctx.lineTo(p.x + p.w, p.y + p.h);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = CAI_RED;
    ctx.lineWidth = u * 0.35;
    ctx.beginPath();
    pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.stroke();
    ctx.strokeStyle = rgba(SIGN_INK, 0.5);
    ctx.lineWidth = u * 0.1;
    ctx.beginPath(); ctx.moveTo(p.x, p.y + p.h); ctx.lineTo(p.x + p.w, p.y + p.h); ctx.stroke();
    const f = { family: 'Josefin Sans', weight: 600 };
    const maxH = Math.max(...pts.map(([, y]) => p.y + p.h - y)) / p.h;
    drawText(ctx, 'HÖHENPROFIL', b.x + b.w * 0.08, b.y + b.h * 0.15, f, b.h * 0.09, { color: rgba(SIGN_INK, 0.7), tracking: 0.2 });
    drawText(ctx, `${Math.round(200 + maxH * 600 + (rc.seed % 300))} m`, b.x + b.w * 0.94, b.y + b.h * 0.15, f, b.h * 0.09, { align: 'right', color: rgba(SIGN_INK, 0.7) });
    drawText(ctx, '0 km', p.x, b.y + b.h * 0.93, f, b.h * 0.08, { color: rgba(SIGN_INK, 0.6) });
    drawText(ctx, `${((rc.seed % 90) / 10 + 1.2).toLocaleString('de-DE', { maximumFractionDigits: 1 })} km`, p.x + p.w, b.y + b.h * 0.93, f, b.h * 0.08, { align: 'right', color: rgba(SIGN_INK, 0.6) });
  });
}
