/** Layout „Pinnwand (Krimi)“: Ermittler-Pinnwand: Beweisstücke und Verdächtige, verbunden mit roter Schnur. */
import { cx, cy, pick, rnd, type Box, type RC } from '../core';
import { drawText, fitSize, wrapLines } from '../text';
import { erodeStamp, speckle, vignette, withLayer } from '../texture';
import { drawMotif, editedPoint, occupyRect, trackElement } from '../../motifs/draw';
import { MOTIF_MAP } from '../../motifs/library';
import type { FontSpec } from '../../fonts';
import { isDark, mix, rgba } from '../../palettes';
import { motifList } from './common';
import type { StringPoint, StringThread } from '../../model';
import { coverImage, paperStyle, pushpin, rotPoint, string, tape, withShadow } from './kit';

const TYPE: FontSpec = { family: 'Special Elite', weight: 400 };
const RED_STRING = '#b3261e';
const PAPER = '#f7f3e8';
const TYPE_INK = '#2a2622';

type Kind = 'foto' | 'beutel' | 'verdaechtig' | 'notiz' | 'zeitung';
interface Item {
  kind: Kind;
  key: string;
  label: string;
  motif?: string;
  text?: string;
  w: number;
  h: number;
  x: number;
  y: number;
  rot: number;
}

/**
 * „Pinnwand“ (Krimidinner): Ermittler-Pinnwand aus Kork bzw. dunklem Filz. In der Mitte die Fallkarte,
 * ringsum Beweisstücke, Verdächtige, Notizzettel und ein Zeitungsausschnitt – verbunden mit roter Schnur.
 * Die Schnur hängt an den Reißzwecken und folgt den Zetteln, wenn man sie in der Vorschau verschiebt.
 */
export function renderPinnwand(rc: RC): void {
  const { colors: c, rng: r, u, info } = rc;
  // Bei Doppelseiten wird die Pinnwand über beide Seiten verteilt
  const o = rc.other;
  const box: Box = o
    ? { x: Math.min(rc.box.x, o.x), y: rc.box.y, w: Math.max(rc.box.x + rc.box.w, o.x + o.w) - Math.min(rc.box.x, o.x), h: rc.box.h }
    : rc.box;
  board(rc);
  const landscape = box.w / box.h > 1.15;
  const motifs = motifList(rc).slice(0, 5);
  const s = Math.min(box.w, box.h);

  // ---- Elemente zusammenstellen
  const letters = 'ABCDEFG';
  const kinds: Kind[] = ['foto', 'verdaechtig', 'beutel'];
  const sats: Item[] = [];
  let suspect = 0, evidence = 0;
  motifs.forEach((m, i) => {
    let kind = kinds[i % 3];
    if (i === 0 && rc.photo) kind = 'foto';
    const size = s * (landscape ? 0.27 : 0.3);
    const label = kind === 'verdaechtig' ? `Verdächtige/r #${++suspect}` : `Beweisstück ${letters[evidence++]}`;
    const dims = kind === 'foto' ? [size * 0.84, size] : kind === 'verdaechtig' ? [size * 0.8, size * 0.98] : [size * 0.8, size * 0.9];
    sats.push({ kind, key: `beweis${i + 1}`, label, motif: m, w: dims[0], h: dims[1], x: 0, y: 0, rot: 0 });
  });
  const notes = ["Wer war's?", 'Alibi?', 'Motiv?', `Tatzeit: ${(rc.seed % 4) + 20}:${String((rc.seed * 13) % 60).padStart(2, '0')} Uhr`, 'Spur führt zum Dessert!'];
  // Notizen: nie zweimal derselbe Text, Untertitel steht schon auf der Fallkarte
  const pool = notes.filter((n) => n !== info.subtitle);
  const takeNote = () => pool.splice(Math.floor(r() * pool.length), 1)[0] ?? '?';
  sats.push({ kind: 'notiz', key: 'notiz1', label: 'Notizzettel', text: takeNote(), w: s * 0.2, h: s * 0.2, x: 0, y: 0, rot: 0 });
  sats.push({ kind: 'zeitung', key: 'zeitung', label: 'Zeitungsausschnitt', w: s * (landscape ? 0.32 : 0.36), h: s * 0.24, x: 0, y: 0, rot: 0 });
  if (motifs.length < 4) sats.push({ kind: 'notiz', key: 'notiz2', label: 'Notizzettel', text: takeNote(), w: s * 0.17, h: s * 0.17, x: 0, y: 0, rot: 0 });
  // Notizen und Zeitung zwischen die Beweisstücke mischen
  const order: Item[] = [];
  const ev = sats.filter((x) => x.kind !== 'notiz' && x.kind !== 'zeitung');
  const ex = sats.filter((x) => x.kind === 'notiz' || x.kind === 'zeitung');
  while (ev.length || ex.length) {
    if (ev.length) order.push(ev.shift()!);
    if (ex.length && (order.length % 2 === 0 || !ev.length)) order.push(ex.shift()!);
  }

  // ---- Fallkarte in der Mitte, Rest auf einer Ellipse
  const card: Item = {
    kind: 'notiz', key: 'fallkarte', label: 'Fallkarte',
    w: Math.min(landscape ? box.w * 0.3 : box.w * 0.52, box.h * 0.66), h: Math.min(landscape ? box.w * 0.3 : box.w * 0.52, box.h * 0.66) * 0.64,
    x: cx(box), y: cy(box), rot: rnd(r, -3, 3),
  };
  const rx = box.w * (landscape ? 0.36 : 0.32), ry = box.h * (landscape ? 0.32 : 0.36);
  const a0 = rnd(r, 0, Math.PI * 2);
  order.forEach((it, i) => {
    const a = a0 + (i / order.length) * Math.PI * 2 + rnd(r, -0.15, 0.15);
    let x = cx(box) + Math.cos(a) * rx, y = cy(box) + Math.sin(a) * ry;
    const hw = it.w * 0.55, hh = it.h * 0.55;
    x = Math.max(box.x + hw, Math.min(box.x + box.w - hw, x));
    y = Math.max(box.y + hh, Math.min(box.y + box.h - hh, y));
    it.x = x; it.y = y; it.rot = rnd(r, -9, 9);
  });

  // Fallkarte zuerst: verschobene Zettel liegen obenauf
  drawCaseCard(rc, card);
  for (const it of order) drawItem(rc, it);

  // ---- Reißzwecken-Positionen (folgen manuellen Verschiebungen; null = ausgeblendet)
  const pinOf = (it: Item) => {
    // Beutel und Zeitung haben oben eine Kopfzeile – dort sitzt die Reißzwecke an der Oberkante, damit sie nichts verdeckt
    const top = it.kind === 'beutel' || it.kind === 'zeitung' ? 0 : it.h * 0.07;
    const p = rotPoint(it.x, it.y, 0, -it.h / 2 + top, it.rot);
    return editedPoint(it.key, { x: it.x - it.w / 2, y: it.y - it.h / 2, w: it.w, h: it.h }, p.x, p.y);
  };
  const pins: Record<string, { x: number; y: number } | null> = { [card.key]: pinOf(card) };
  for (const it of order) pins[it.key] = pinOf(it);

  // ---- Schnüre: eigene (bearbeitet) oder automatisch zwischen Fallkarte und Zetteln
  const auto: StringThread[] = [];
  order.forEach((it, i) => {
    const a = (k: string): StringPoint => ({ anchor: k, u: 0.5, v: 0.5 });
    if (it.kind === 'zeitung' || it.kind === 'notiz' ? r() < 0.5 : true) auto.push({ points: [a(card.key), a(it.key)] });
    if (r() < 0.45 && order.length > 2) auto.push({ points: [a(it.key), a(order[(i + 1) % order.length].key)] });
  });
  if (!auto.some((t) => t.points[0].anchor === card.key) && order[0]) auto.push({ points: [{ anchor: card.key, u: 0.5, v: 0.5 }, { anchor: order[0].key, u: 0.5, v: 0.5 }] });
  const sags = auto.map(() => rnd(r, 0.03, 0.08));
  const own = info.rows[0]?.pinboard;
  const threads = own ? own.threads : auto;
  const { trim } = rc;
  const resolve = (pt: StringPoint) => {
    if (pt.anchor) return pt.anchor in pins ? pins[pt.anchor] : { x: trim.x + pt.u * trim.w, y: trim.y + pt.v * trim.h };
    return { x: trim.x + pt.u * trim.w, y: trim.y + pt.v * trim.h };
  };
  const lw = u * 0.32;
  const strCol = mix(RED_STRING, c.a1, 0.15);
  const geo: PinboardGeometry = { rowId: info.rows[0]?.id ?? '', trim, pins, items: [card, ...order].map((it) => ({ key: it.key, label: it.label })), threads: [], auto: !own };
  const tied = new Set<string>();
  threads.forEach((t, ti) => {
    const pts = t.points.map((pt, i) => ({ i, p: resolve(pt), anchor: pt.anchor }));
    geo.threads.push(pts.map(({ i, p, anchor }) => ({ x: p?.x ?? NaN, y: p?.y ?? NaN, i, anchor, hidden: !p })));
    const vis = pts.filter((q) => q.p) as { i: number; p: { x: number; y: number }; anchor?: string }[];
    for (let k = 1; k < vis.length; k++) string(rc, vis[k - 1].p, vis[k].p, strCol, lw, own ? 0.05 : sags[ti]);
    if (vis.length > 1) for (const q of vis) if (q.anchor) tied.add(q.anchor);
  });
  // ---- Reißzwecken obenauf: an jedem Zettel, dazu an jedem freien Schnurpunkt
  const pinCols = [c.a1, '#e2b33c', '#3f78b5', '#4f9a5a', c.a3];
  for (const it of order) {
    const p = pins[it.key];
    const col = pick(r, pinCols);
    if (p) pushpin(rc, p.x, p.y, u * 1.25, tied.has(it.key) ? RED_STRING : col);
  }
  const cp = pins[card.key];
  if (cp) pushpin(rc, cp.x, cp.y, u * 1.4, RED_STRING);
  for (const t of geo.threads) for (const q of t) if (!q.anchor && !q.hidden) pushpin(rc, q.x, q.y, u * 1.05, RED_STRING);
  if (rc.preview) lastGeometry = geo;
}

/** Lage der Reißzwecken und Schnurpunkte der zuletzt gezeigten Pinnwand (für den Schnur-Editor). */
export interface PinboardGeometry {
  rowId: string;
  trim: Box;
  pins: Record<string, { x: number; y: number } | null>;
  items: { key: string; label: string }[];
  threads: { x: number; y: number; i: number; anchor?: string; hidden: boolean }[][];
  /** true = automatisch erzeugte Schnüre (noch nicht bearbeitet) */
  auto: boolean;
}

let lastGeometry: PinboardGeometry | null = null;

export function pinboardGeometry(): PinboardGeometry | null {
  return lastGeometry;
}

/** Die Schnüre so, wie sie gerade zu sehen sind, als bearbeitbare Daten (Startpunkt für den Editor). */
export function threadsFromGeometry(g: PinboardGeometry): StringThread[] {
  return g.threads.map((t) => ({
    points: t.map((q) => ({
      ...(q.anchor ? { anchor: q.anchor } : {}),
      u: q.hidden ? 0.5 : (q.x - g.trim.x) / g.trim.w,
      v: q.hidden ? 0.5 : (q.y - g.trim.y) / g.trim.h,
    })),
  }));
}

/** Korkwand bzw. dunkler Filz mit Holzrahmen. */
function board(rc: RC): void {
  const { ctx, full, trim, colors: c, rng: r, u } = rc;
  const dark = isDark(c.bg);
  const base = dark ? mix(c.bg, c.a4, 0.55) : mix('#b98a58', c.a3, 0.2);
  ctx.fillStyle = base;
  ctx.fillRect(full.x, full.y, full.w, full.h);
  // Korkkörnung
  speckle(ctx, full, mix(base, '#000000', 0.35), r, dark ? 900 : 2600, u * 0.25);
  speckle(ctx, full, mix(base, '#ffffff', dark ? 0.12 : 0.3), r, dark ? 500 : 1800, u * 0.22);
  for (let i = 0; i < 14; i++) {
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    const x = full.x + r() * full.w, y = full.y + r() * full.h, rr = u * rnd(r, 8, 22);
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(rr, rr);
    g.addColorStop(0, rgba(mix(base, '#000000', 0.3), 0.18));
    g.addColorStop(1, rgba(base, 0));
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(0, 0, 1, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  // alte Nadellöcher
  ctx.fillStyle = rgba('#000000', 0.35);
  for (let i = 0; i < 40; i++) { ctx.beginPath(); ctx.arc(full.x + r() * full.w, full.y + r() * full.h, u * 0.18, 0, Math.PI * 2); ctx.fill(); }
  vignette(rc, dark ? 0.5 : 0.3);
  // Holzrahmen
  const fw = Math.min(trim.w, trim.h) * 0.03;
  const wood = dark ? '#3a2a1e' : '#7a5232';
  ctx.save();
  ctx.beginPath();
  ctx.rect(full.x, full.y, full.w, full.h);
  ctx.rect(trim.x + fw, trim.y + fw, trim.w - 2 * fw, trim.h - 2 * fw);
  ctx.fillStyle = wood;
  ctx.fill('evenodd');
  ctx.strokeStyle = rgba('#000000', 0.35);
  ctx.lineWidth = fw * 0.25;
  ctx.strokeRect(trim.x + fw, trim.y + fw, trim.w - 2 * fw, trim.h - 2 * fw);
  ctx.strokeStyle = rgba('#ffffff', 0.12);
  ctx.lineWidth = fw * 0.08;
  ctx.strokeRect(trim.x + fw * 0.4, trim.y + fw * 0.4, trim.w - fw * 0.8, trim.h - fw * 0.8);
  ctx.restore();
}

function framed(rc: RC, it: Item, draw: (w: number, h: number) => void): void {
  const { ctx } = rc;
  const rect = { x: it.x - it.w / 2, y: it.y - it.h / 2, w: it.w, h: it.h };
  occupyRect(ctx, rect.x, rect.y, rect.w, rect.h);
  trackElement(ctx, 'obj', it.key, it.label, rect, () => {
    ctx.save();
    ctx.translate(it.x, it.y);
    ctx.rotate((it.rot * Math.PI) / 180);
    draw(it.w, it.h);
    ctx.restore();
  });
}

function drawItem(rc: RC, it: Item): void {
  const { ctx, colors: c, fonts: F, u, rng: r, info } = rc;
  framed(rc, it, (w, h) => {
    const x = -w / 2, y = -h / 2;
    if (it.kind === 'foto') {
      withShadow(rc, u * 1.4, u * 0.5, u * 1, 0.4, () => { ctx.fillStyle = '#fbfaf5'; ctx.fillRect(x, y, w, h); });
      const m = w * 0.07;
      const img: Box = { x: x + m, y: y + m, w: w - 2 * m, h: w - 2 * m };
      if (rc.photo && it.key === 'beweis1') coverImage(ctx, rc.photo, img, rc.photoFocus);
      else {
        ctx.fillStyle = '#3b3d42';
        ctx.fillRect(img.x, img.y, img.w, img.h);
        const g = ctx.createRadialGradient(0, img.y + img.h * 0.45, 0, 0, img.y + img.h * 0.45, img.w * 0.7);
        g.addColorStop(0, 'rgba(255,240,200,0.55)');
        g.addColorStop(1, 'rgba(255,240,200,0)');
        ctx.fillStyle = g;
        ctx.fillRect(img.x, img.y, img.w, img.h);
        drawMotif(ctx, it.motif!, 0, img.y + img.h / 2, img.w * 0.78, { colors: c, ink: '#1e1f22' });
      }
      drawText(ctx, it.label, 0, y + h - (h - img.h - m) * 0.38, F.hand, h * 0.075, { align: 'center', color: TYPE_INK, maxW: w * 0.9 });
    } else if (it.kind === 'verdaechtig') {
      // Polizeifoto mit Messlatte
      withShadow(rc, u * 1.4, u * 0.5, u * 1, 0.4, () => { ctx.fillStyle = PAPER; ctx.fillRect(x, y, w, h); });
      const img: Box = { x: x + w * 0.07, y: y + w * 0.07, w: w * 0.86, h: h * 0.66 };
      ctx.fillStyle = '#d9d6cf';
      ctx.fillRect(img.x, img.y, img.w, img.h);
      ctx.strokeStyle = rgba(TYPE_INK, 0.35);
      ctx.lineWidth = u * 0.1;
      for (let k = 1; k < 8; k++) {
        const ly = img.y + (img.h * k) / 8;
        ctx.beginPath(); ctx.moveTo(img.x, ly); ctx.lineTo(img.x + img.w * (k % 2 ? 0.12 : 0.2), ly); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(img.x + img.w, ly); ctx.lineTo(img.x + img.w * (k % 2 ? 0.88 : 0.8), ly); ctx.stroke();
      }
      drawMotif(ctx, it.motif!, 0, img.y + img.h * 0.52, img.h * 0.78, paperStyle(c, '#d9d6cf'));
      // Namensschild
      ctx.fillStyle = '#1e1f22';
      ctx.fillRect(x + w * 0.12, img.y + img.h - h * 0.11, w * 0.76, h * 0.09);
      drawText(ctx, `Nr. ${String(rc.seed % 900 + 100)}-${info.day}`, 0, img.y + img.h - h * 0.045, TYPE, h * 0.055, { align: 'center', color: '#f0ece2' });
      drawText(ctx, it.label, 0, y + h * 0.84, TYPE, h * 0.065, { align: 'center', color: TYPE_INK, maxW: w * 0.9 });
      drawText(ctx, MOTIF_MAP[it.motif!]?.name ?? '', 0, y + h * 0.94, F.hand, h * 0.07, { align: 'center', color: RED_STRING, maxW: w * 0.9 });
    } else if (it.kind === 'beutel') {
      // Beweismittelbeutel aus Plastik
      withShadow(rc, u * 1.2, u * 0.4, u * 0.8, 0.3, () => { ctx.fillStyle = 'rgba(235,240,245,0.55)'; ctx.fillRect(x, y, w, h); });
      ctx.fillStyle = '#c0392b';
      ctx.fillRect(x, y, w, h * 0.17);
      drawText(ctx, 'BEWEISMITTEL', 0, y + h * 0.125, { family: 'Josefin Sans', weight: 700 }, h * 0.065, { align: 'center', color: '#ffffff', tracking: 0.15, maxW: w * 0.9 });
      ctx.strokeStyle = 'rgba(255,255,255,0.7)';
      ctx.lineWidth = u * 0.2;
      ctx.strokeRect(x + w * 0.04, y + h * 0.2, w * 0.92, h * 0.76);
      drawMotif(ctx, it.motif!, 0, y + h * 0.52, Math.min(w, h) * 0.55, paperStyle(c, '#e9edf1'), rnd(r, -15, 15));
      // Etikett
      ctx.fillStyle = PAPER;
      ctx.fillRect(x + w * 0.1, y + h * 0.78, w * 0.8, h * 0.15);
      drawText(ctx, it.label, 0, y + h * 0.88, TYPE, h * 0.065, { align: 'center', color: TYPE_INK, maxW: w * 0.76 });
      // Glanz
      const g = ctx.createLinearGradient(x, y, x + w, y + h);
      g.addColorStop(0, 'rgba(255,255,255,0)');
      g.addColorStop(0.45, 'rgba(255,255,255,0.35)');
      g.addColorStop(0.55, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.fillRect(x, y + h * 0.17, w, h * 0.83);
    } else if (it.kind === 'notiz') {
      const col = pick(r, ['#f4e07a', '#f7b8c4', '#a9dbe0']);
      withShadow(rc, u * 1, u * 0.3, u * 0.9, 0.3, () => { ctx.fillStyle = col; ctx.fillRect(x, y, w, h); });
      const g = ctx.createLinearGradient(0, y, 0, y + h);
      g.addColorStop(0, 'rgba(0,0,0,0.06)');
      g.addColorStop(0.15, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(x, y, w, h);
      const lines = wrapLines(ctx, it.text ?? '', F.hand, h * 0.2, w * 0.82);
      const fs = lines.length > 3 ? h * 0.15 : h * 0.2;
      const l2 = wrapLines(ctx, it.text ?? '', F.hand, fs, w * 0.82).slice(0, 4);
      l2.forEach((t, k) => drawText(ctx, t, 0, y + h * 0.5 + (k - (l2.length - 1) / 2) * fs * 1.1 + fs * 0.3, F.hand, fs, { align: 'center', color: '#2b2622' }));
    } else {
      // Zeitungsausschnitt
      withShadow(rc, u * 1, u * 0.3, u * 0.8, 0.3, () => {
        ctx.fillStyle = '#ece6d6';
        ctx.beginPath();
        ctx.moveTo(x, y);
        for (let k = 0; k <= 12; k++) ctx.lineTo(x + (w * k) / 12, y + (k % 2 ? 1 : -1) * h * 0.012);
        ctx.lineTo(x + w, y + h);
        for (let k = 12; k >= 0; k--) ctx.lineTo(x + (w * k) / 12, y + h + (k % 2 ? 1 : -1) * h * 0.012);
        ctx.closePath();
        ctx.fill();
      });
      const place = (info.rows[0]?.place || 'Italia').toUpperCase();
      drawText(ctx, 'IL CORRIERE · CRONACA', 0, y + h * 0.12, { family: 'Josefin Sans', weight: 600 }, h * 0.06, { align: 'center', color: rgba(TYPE_INK, 0.6), tracking: 0.2 });
      const hl = `MISTERO A ${place}`;
      drawText(ctx, hl, 0, y + h * 0.3, { family: 'Playfair Display', weight: 900 }, fitSize(ctx, hl, { family: 'Playfair Display', weight: 900 }, h * 0.15, w * 0.9), { align: 'center', color: TYPE_INK });
      drawText(ctx, 'La polizia brancola nel buio', 0, y + h * 0.42, { family: 'Playfair Display', weight: 400, style: 'italic' }, h * 0.07, { align: 'center', color: TYPE_INK, maxW: w * 0.9 });
      // Bild + Textspalten als graue Balken
      ctx.fillStyle = '#8f8a80';
      ctx.fillRect(x + w * 0.06, y + h * 0.5, w * 0.34, h * 0.42);
      ctx.fillStyle = rgba(TYPE_INK, 0.35);
      for (let k = 0; k < 7; k++) ctx.fillRect(x + w * 0.45, y + h * (0.52 + k * 0.058), w * (k === 6 ? 0.3 : 0.49), h * 0.022);
      tape(ctx, x + w * 0.1, y + h * 0.05, w * 0.22, h * 0.12, -30, 'rgba(240,232,210,0.7)', r);
    }
  });
}

function drawCaseCard(rc: RC, it: Item): void {
  const { ctx, colors: c, fonts: F, u, info, seed } = rc;
  framed(rc, it, (w, h) => {
    const x = -w / 2, y = -h / 2;
    withShadow(rc, u * 1.8, u * 0.6, u * 1.2, 0.45, () => { ctx.fillStyle = '#fbfaf4'; ctx.fillRect(x, y, w, h); });
    // Karteikarte: rote Kopflinie, blaue Linien
    ctx.strokeStyle = 'rgba(200,60,60,0.7)';
    ctx.lineWidth = u * 0.15;
    ctx.beginPath(); ctx.moveTo(x, y + h * 0.26); ctx.lineTo(x + w, y + h * 0.26); ctx.stroke();
    ctx.strokeStyle = 'rgba(80,120,190,0.3)';
    ctx.lineWidth = u * 0.08;
    for (let k = 1; k < 6; k++) { ctx.beginPath(); ctx.moveTo(x, y + h * 0.26 + k * h * 0.125); ctx.lineTo(x + w, y + h * 0.26 + k * h * 0.125); ctx.stroke(); }
    const m = w * 0.06;
    drawText(ctx, `FALL Nr. ${String(info.day || 1).padStart(2, '0')}/${String(seed % 90 + 10)}`, x + m, y + h * 0.17, TYPE, h * 0.08, { color: rgba(TYPE_INK, 0.75) });
    drawText(ctx, info.date || `Tag ${info.day}`, x + w - m, y + h * 0.17, TYPE, h * 0.08, { align: 'right', color: rgba(TYPE_INK, 0.75) });
    const title = info.title;
    const ts = fitSize(ctx, title, TYPE, h * 0.2, w - 2 * m);
    drawText(ctx, title, x + m, y + h * 0.26 + h * 0.125 * 2 - h * 0.02, TYPE, ts, { key: 'titel', color: TYPE_INK });
    if (info.subtitle) drawText(ctx, info.subtitle, x + m, y + h * 0.26 + h * 0.125 * 3.2, F.hand, h * 0.12, { key: 'untertitel', color: RED_STRING, maxW: w - 2 * m });
    drawText(ctx, `Tag ${info.day}${info.coords ? ' · ' + info.coords : ''}`, x + m, y + h * 0.26 + h * 0.125 * 4.6, TYPE, h * 0.065, { color: rgba(TYPE_INK, 0.7), maxW: w - 2 * m });
    // Stempel UNGELÖST
    const sw = w * 0.5, sh = h * 0.2;
    const sx = x + w * 0.7, sy = y + h * 0.66;
    const lb: Box = { x: sx - sw * 0.7, y: sy - sw * 0.45, w: sw * 1.4, h: sw * 0.9 };
    ctx.save();
    ctx.globalAlpha = 0.85;
    withLayer(rc, lb, (g) => {
      g.translate(sx, sy);
      g.rotate(-0.22);
      g.strokeStyle = '#b3261e';
      g.lineWidth = u * 0.4;
      g.strokeRect(-sw / 2, -sh / 2, sw, sh);
      drawText(g, 'UNGELÖST', 0, sh * 0.27, { family: 'Josefin Sans', weight: 700 }, sh * 0.62, { align: 'center', color: '#b3261e', maxW: sw * 0.9, tracking: 0.12 });
    }, (cv) => erodeStamp(cv, seed + 11, 0.8));
    ctx.restore();
  });
  void c;
}
