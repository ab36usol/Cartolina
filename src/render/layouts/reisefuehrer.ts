/** Layout „Reiseführer“: Seite aus einem alten Reiseführer: Spaltensatz, Initiale, Kupferstich-Tafel, Karte. */
import { cx, type Box, type RC, type Rng } from '../core';
import { drawText, fitSize } from '../text';
import { paperGrain, speckle, vignette } from '../texture';
import { drawMotif, occupyRect, trackElement } from '../../motifs/draw';
import { MOTIF_MAP } from '../../motifs/library';
import { fontStr, type FontSpec } from '../../fonts';
import { luminance, mix, rgba } from '../../palettes';
import { drawMap, hasCoords, routeFor } from '../map';
import { motifList, textMetrics } from './common';
import { hatch, inkOn } from './kit';

const BODY: FontSpec = { family: 'Playfair Display', weight: 400 };
const BODY_IT: FontSpec = { family: 'Playfair Display', weight: 400, style: 'italic' };

const FILLER = [
  'Gasthöfe bescheiden, aber reinlich; man bedinge die Preise im Voraus.',
  'Die Aussicht vom höchsten Punkt lohnt den Aufstieg (½ St.).',
  'Für Fußgänger empfiehlt sich der Weg am Wasser entlang, besonders gegen Abend.',
  'Trinkgelder sind landesüblich; dem Kellner gibt man einige Centesimi.',
  'Die Einwohner sind gegen Fremde freundlich und gesprächig.',
  'Nach Sonnenuntergang belebt sich der Platz; Erfrischungen in den Cafés.',
  'Der Wein der Gegend ist leicht und angenehm.',
  'Von der Mole schöner Blick auf die Küste und die Berge.',
  'Kirchen sind gewöhnlich vormittags geöffnet; man achte auf angemessene Kleidung.',
  'Die Gassen sind eng, aber überaus malerisch.',
  'Wer Zeit hat, versäume nicht einen Abstecher in die Umgebung.',
  'Bei großer Hitze unternehme man Ausflüge am frühen Morgen.',
  'Märkte am Vormittag; Obst und Gemüse von vorzüglicher Güte.',
  'Bäder und Badeplätze sind in der Saison gut besucht.',
];

/**
 * „Reiseführer“: Seite aus einem alten Reiseführer – Kolumnentitel, Kapitelüberschrift, Blocksatz in
 * zwei Spalten mit Initiale, Kupferstich-Tafel mit dem Hauptmotiv, Karte und Fußnote.
 */
export function renderReisefuehrer(rc: RC): void {
  const { ctx, box, full, colors: c, fonts: F, rng: r, u, info } = rc;
  const paper = luminance(c.bg) > 0.45 ? mix(c.bg, '#eadcbc', 0.45) : mix(c.a2, '#efe4c9', 0.75);
  const ink = inkOn(paper, c);
  const red = mix(c.a1, '#000000', luminance(c.a1) > 0.4 ? 0.3 : 0);
  ctx.fillStyle = paper;
  ctx.fillRect(full.x, full.y, full.w, full.h);
  speckle(ctx, full, mix(paper, '#8a6a3a', 0.6), r, 160, u * 0.35);
  paperGrain(rc, full, 1.4);
  vignette(rc, 0.18, '#6b4a1e');

  const landscape = box.w / box.h > 1.15;
  const motifs = motifList(rc);
  const body = { ...BODY };
  const fs = u * (landscape ? 2.15 : 2.3);

  // ---- Kolumnentitel
  const headY = box.y + u * 2;
  drawText(ctx, (info.region || info.country || 'Italien').toUpperCase(), box.x, headY, F.caps, u * 2, { color: rgba(ink, 0.75), maxW: box.w * 0.4, upper: true });
  drawText(ctx, String(40 + (info.day || 1) * 7), box.x + box.w, headY, BODY, u * 2.6, { align: 'right', color: rgba(ink, 0.75) });
  drawText(ctx, `Route ${info.day}`, cx(box), headY, BODY_IT, u * 2.4, { align: 'center', color: rgba(ink, 0.75) });
  ctx.strokeStyle = rgba(ink, 0.6);
  ctx.lineWidth = u * 0.15;
  ctx.beginPath(); ctx.moveTo(box.x, headY + u * 1.4); ctx.lineTo(box.x + box.w, headY + u * 1.4); ctx.stroke();

  // ---- Überschrift
  let y = headY + u * 6;
  const tSize = fitSize(ctx, info.title, F.display, u * (landscape ? 9 : 10), box.w * (landscape ? 0.6 : 0.95));
  const mT = textMetrics(ctx, info.title, F.display, tSize);
  const headW = landscape ? box.w * 0.6 : box.w;
  y += mT.asc;
  drawText(ctx, info.title, box.x + headW / 2, y, F.display, tSize, { key: 'titel', align: 'center', color: ink });
  y += mT.desc + u * 3.6;
  if (info.subtitle) {
    drawText(ctx, info.subtitle, box.x + headW / 2, y, BODY_IT, u * 3.2, { key: 'untertitel', align: 'center', color: red, maxW: headW });
    y += u * 2.5;
  }
  // Begleitmotive als kleine Stiche neben der Überschrift
  const vs = Math.min(u * 10, tSize * 1.1);
  motifs.slice(1, 3).forEach((id, i) => {
    const vx = box.x + headW / 2 + (i ? 1 : -1) * (textMetrics(ctx, info.title, F.display, tSize).w / 2 + vs * 0.9);
    if (vx - vs / 2 > box.x && vx + vs / 2 < box.x + headW) drawMotif(ctx, id, vx, headY + u * 6 + mT.asc * 0.55, vs, { colors: c, mono: ink, weight: 0.9 });
  });
  // kleine Zierlinie
  ctx.strokeStyle = rgba(ink, 0.6);
  ctx.beginPath(); ctx.moveTo(box.x + headW / 2 - u * 8, y); ctx.lineTo(box.x + headW / 2 + u * 8, y); ctx.stroke();
  y += u * 3;

  // ---- Bereiche
  const footH = info.coords ? u * 6 : u * 1;
  let textBox: Box, plate: Box, mapBox: Box | null = null;
  const wantMap = info.rows[0]?.showMap !== false && hasCoords(rc);
  if (landscape) {
    textBox = { x: box.x, y, w: box.w * 0.6, h: box.y + box.h - y - footH };
    const rx = box.x + box.w * 0.65, rw = box.w * 0.35;
    if (wantMap) {
      plate = { x: rx, y: box.y + u * 5, w: rw, h: box.h * 0.5 };
      mapBox = { x: rx, y: plate.y + plate.h + u * 6, w: rw, h: box.y + box.h - (plate.y + plate.h + u * 6) - footH - u * 4 };
    } else plate = { x: rx, y: box.y + u * 5, w: rw, h: box.h - u * 5 - footH - u * 4 };
  } else {
    plate = { x: box.x + box.w * 0.08, y, w: box.w * 0.84, h: box.h * 0.32 };
    textBox = { x: box.x, y: plate.y + plate.h + u * 7, w: box.w, h: box.y + box.h - (plate.y + plate.h + u * 7) - footH };
  }

  // ---- Tafel (Kupferstich)
  occupyRect(ctx, plate.x, plate.y, plate.w, plate.h + u * 4);
  trackElement(ctx, 'obj', 'tafel', 'Kupferstich-Tafel', plate, () => {
    ctx.strokeStyle = ink;
    ctx.lineWidth = u * 0.3;
    ctx.strokeRect(plate.x, plate.y, plate.w, plate.h);
    ctx.lineWidth = u * 0.1;
    ctx.strokeRect(plate.x + u * 0.8, plate.y + u * 0.8, plate.w - u * 1.6, plate.h - u * 1.6);
    hatch(ctx, { x: plate.x + u * 0.8, y: plate.y + u * 0.8, w: plate.w - u * 1.6, h: plate.h - u * 1.6 }, rgba(ink, 0.13), u * 0.7, u * 0.08, -35);
    drawText(ctx, `Tafel ${info.day}. ${MOTIF_MAP[motifs[0]]?.name ?? ''}`, cx(plate), plate.y + plate.h + u * 3.4, BODY_IT, u * 2.2, { align: 'center', color: rgba(ink, 0.85), maxW: plate.w });
  });
  drawMotif(ctx, motifs[0], cx(plate), plate.y + plate.h / 2, Math.min(plate.w, plate.h) * 0.78, { colors: c, mono: ink, weight: 0.85 });

  // ---- Karte
  if (mapBox && mapBox.h > u * 12) {
    const { route, doneUntil, current } = routeFor(rc);
    drawMap(rc, { box: mapBox, zoom: info.rows[0].mapZoom, route, doneUntil, current, frame: 'rect', style: 'mono', monoColor: ink, pinColor: red, routeColor: red, labelCurrent: true });
    drawText(ctx, 'Karte der Umgebung', cx(mapBox), mapBox.y + mapBox.h + u * 3.2, BODY_IT, u * 2.1, { align: 'center', color: rgba(ink, 0.85) });
  }

  // ---- Fließtext
  const text = guideText(rc, motifs, r);
  occupyRect(ctx, textBox.x, textBox.y, textBox.w, textBox.h);
  trackElement(ctx, 'obj', 'fliesstext', 'Fließtext', textBox, () => {
    flowText(ctx, text, textBox, body, fs, ink, red, u);
  });

  // ---- Fußnote
  if (info.coords) {
    const fy = box.y + box.h - u * 1;
    ctx.strokeStyle = rgba(ink, 0.6);
    ctx.lineWidth = u * 0.12;
    ctx.beginPath(); ctx.moveTo(box.x, fy - u * 3.2); ctx.lineTo(box.x + u * 14, fy - u * 3.2); ctx.stroke();
    drawText(ctx, `¹ Lage: ${info.coords}${info.date ? ` · besucht am ${info.date}` : ''}.`, box.x, fy, BODY_IT, u * 2, { key: 'koordinaten', color: rgba(ink, 0.8), maxW: box.w });
  }
}

function guideText(rc: RC, motifs: string[], r: Rng): string[] {
  const { info } = rc;
  const names = motifs.map((id) => MOTIF_MAP[id]?.name).filter(Boolean) as string[];
  const s: string[] = [];
  s.push(`${info.title}${info.region ? ` (${info.region})` : ''}${info.subtitle ? `, ${info.subtitle.replace(/[.!]$/, '')}` : ''}.${info.coords ? '¹' : ''}`);
  s.push(info.date ? `Ankunft am ${info.date}, am ${info.day}. Tag der Reise.` : `Am ${info.day}. Tag der Reise.`);
  if (names.length) s.push(`Sehenswert: ★${names[0]}${names.length > 1 ? `; ferner ${names.slice(1).join(', ')}` : ''}.`);
  const pool = [...FILLER];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return [...s, ...pool];
}

/** Blocksatz in ein oder zwei Spalten, mit Initiale; nimmt nur ganze Sätze, die noch passen. */
function flowText(ctx: CanvasRenderingContext2D, sentences: string[], b: Box, spec: FontSpec, size: number, ink: string, red: string, u: number): void {
  const cols = b.w > u * 60 ? 2 : 1;
  const gap = u * 4;
  const colW = (b.w - gap * (cols - 1)) / cols;
  const lh = size * 1.42;
  const perCol = Math.max(1, Math.floor(b.h / lh));
  const dropLines = 3;
  const dropSize = lh * dropLines * 0.92;
  ctx.font = fontStr({ family: 'Playfair Display', weight: 700 }, dropSize);
  const first = sentences[0]?.[0] ?? '';
  const dropW = ctx.measureText(first).width + size * 0.5;
  ctx.font = fontStr(spec, size);
  const widthOf = (i: number) => (i < dropLines ? colW - dropW : colW);
  const wrap = (text: string): string[][] => {
    const words = text.slice(1).split(/\s+/).filter(Boolean);
    words[0] = words[0] ?? '';
    const lines: string[][] = [];
    let cur: string[] = [];
    for (const w of words) {
      const test = [...cur, w].join(' ');
      if (!cur.length || ctx.measureText(test).width <= widthOf(lines.length)) cur.push(w);
      else { lines.push(cur); cur = [w]; }
    }
    if (cur.length) lines.push(cur);
    return lines;
  };
  // Sätze hinzufügen, solange sie passen
  let text = sentences[0];
  let lines = wrap(text);
  for (const s of sentences.slice(1)) {
    const l = wrap(text + ' ' + s);
    if (l.length > perCol * cols) break;
    text += ' ' + s;
    lines = l;
  }
  ctx.save();
  // Initiale
  ctx.fillStyle = red;
  ctx.font = fontStr({ family: 'Playfair Display', weight: 700 }, dropSize);
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(first, b.x, b.y + lh * (dropLines - 1) + size * 0.95);
  ctx.font = fontStr(spec, size);
  ctx.fillStyle = ink;
  lines.forEach((words, i) => {
    const col = Math.floor(i / perCol);
    const row = i % perCol;
    const x0 = b.x + col * (colW + gap) + (i < dropLines ? dropW : 0);
    const w = i < dropLines ? colW - dropW : colW;
    const y = b.y + row * lh + size * 0.95;
    const last = i === lines.length - 1;
    const plain = words.join(' ');
    if (last || words.length < 2) {
      ctx.fillText(plain, x0, y);
      return;
    }
    const wordsW = words.reduce((s, wd) => s + ctx.measureText(wd).width, 0);
    const space = (w - wordsW) / (words.length - 1);
    let x = x0;
    for (const wd of words) {
      ctx.fillText(wd, x, y);
      x += ctx.measureText(wd).width + space;
    }
  });
  ctx.restore();
}
