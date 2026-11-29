/**
 * SVG-Dateien als eigene Layouts: bereinigen, Platzhalter erkennen und vermessen, fürs Zeichnen entfernen,
 * dazu eine Muster-SVG zum Selbstgestalten. Alles läuft lokal im Browser.
 *
 * Platzhalter sind beliebige Elemente (Rechteck, Gruppe, Text …), deren id, Ebenenname (inkscape:label)
 * oder data-name einer dieser Namen ist: titel, untertitel, tag, datum, koordinaten, motiv-1, motiv-2 …,
 * foto, karte (englisch auch title, subtitle, day, date, coords, motif, photo, map). Sie werden nicht
 * mitgezeichnet – an ihre Stelle setzt die App die Inhalte.
 */
import { normalizeCustomLayouts, type CustomLayout, type LayoutSlot, type SlotBox } from './model';
import { blobToImage } from './photos';
import { motifNameFromFile, prepareMotifFile } from './motifs/custom';

const ALIAS: Record<string, LayoutSlot> = {
  titel: 'titel', title: 'titel', ort: 'titel',
  untertitel: 'untertitel', subtitle: 'untertitel',
  tag: 'tag', day: 'tag',
  datum: 'datum', date: 'datum',
  koordinaten: 'koordinaten', coords: 'koordinaten', coordinates: 'koordinaten',
  motiv: 'motiv', motif: 'motiv',
  foto: 'foto', photo: 'foto', bild: 'foto',
  karte: 'karte', map: 'karte',
};

/** Platzhalter-Name eines Elements, z. B. „motiv-2“ → { slot: 'motiv', n: 2 }; null = kein Platzhalter. */
export function placeholderOf(name: string | null | undefined): { slot: LayoutSlot; n: number } | null {
  if (!name) return null;
  // Illustrator hängt bei doppelten Namen „_1_“ an, Inkscape erlaubt Leerzeichen
  const m = /^([a-zäöü]+)(?:[\s_-]*(\d+))?_*(?:\d+_)?$/i.exec(name.trim());
  const slot = m ? ALIAS[m[1].toLowerCase()] : undefined;
  return slot ? { slot, n: m![2] ? parseInt(m![2], 10) : 1 } : null;
}

function nameOf(el: Element): string | null {
  return placeholderOf(el.getAttribute('id')) ? el.getAttribute('id')
    : placeholderOf(el.getAttribute('inkscape:label')) ? el.getAttribute('inkscape:label')
    : placeholderOf(el.getAttribute('data-name')) ? el.getAttribute('data-name') : null;
}

function parse(text: string): Document {
  const doc = new DOMParser().parseFromString(text, 'image/svg+xml');
  const root = doc.documentElement;
  if (doc.querySelector('parsererror') || root.localName !== 'svg') throw new Error('Die Datei ist keine gültige SVG-Grafik.');
  return doc;
}

/** Abmessungen aus viewBox bzw. width/height (Einheiten wie mm werden als Zahl gelesen). */
function viewBoxOf(root: Element): { x: number; y: number; w: number; h: number } {
  const vb = (root.getAttribute('viewBox') ?? '').trim().split(/[\s,]+/).map(Number);
  if (vb.length === 4 && vb.every(Number.isFinite) && vb[2] > 0 && vb[3] > 0) return { x: vb[0], y: vb[1], w: vb[2], h: vb[3] };
  const w = parseFloat(root.getAttribute('width') ?? ''), h = parseFloat(root.getAttribute('height') ?? '');
  return w > 0 && h > 0 ? { x: 0, y: 0, w, h } : { x: 0, y: 0, w: 300, h: 150 };
}

/**
 * Entfernt alles, was in einer Bilddatei nichts verloren hat: Skripte, eingebettete HTML-Inhalte,
 * Ereignis-Attribute und Verweise auf andere Dateien oder Adressen. Sorgt für viewBox und Pixelgröße,
 * damit der Browser die Grafik in jeder Größe scharf zeichnet.
 */
export function sanitizeSvg(text: string): string {
  const doc = parse(text);
  const root = doc.documentElement;
  for (const el of Array.from(doc.querySelectorAll('script, foreignObject, iframe, object, embed, audio, video'))) el.remove();
  for (const el of Array.from(doc.querySelectorAll('*'))) {
    for (const a of Array.from(el.attributes)) {
      const n = a.name.toLowerCase();
      const v = a.value.trim().toLowerCase();
      if (n.startsWith('on')) el.removeAttribute(a.name);
      else if ((n === 'href' || n === 'xlink:href') && !v.startsWith('#') && !/^data:image\/(png|jpe?g|gif|webp);/.test(v)) el.removeAttribute(a.name);
      else if (/url\(\s*['"]?(?!#)/i.test(a.value) && n !== 'id') el.removeAttribute(a.name);
    }
  }
  for (const st of Array.from(doc.querySelectorAll('style'))) {
    st.textContent = (st.textContent ?? '').replace(/@import[^;]*;?/gi, '').replace(/url\(\s*['"]?(?!#)[^)]*\)/gi, 'none');
  }
  const vb = viewBoxOf(root);
  if (!root.getAttribute('viewBox')) root.setAttribute('viewBox', `${vb.x} ${vb.y} ${vb.w} ${vb.h}`);
  // feste Pixelgröße (längere Kante 2000 px) – Seitenverhältnis wie die viewBox
  const k = 2000 / Math.max(vb.w, vb.h);
  root.setAttribute('width', String(Math.round(vb.w * k)));
  root.setAttribute('height', String(Math.round(vb.h * k)));
  root.setAttribute('preserveAspectRatio', 'none');
  return new XMLSerializer().serializeToString(doc);
}

const toHex = (rgb: string): string | undefined => {
  const m = /rgba?\(\s*(\d+)[\s,]+(\d+)[\s,]+(\d+)(?:[\s,/]+([\d.]+))?/.exec(rgb);
  if (!m || (m[4] != null && parseFloat(m[4]) === 0)) return undefined;
  return '#' + [m[1], m[2], m[3]].map((x) => (+x).toString(16).padStart(2, '0')).join('');
};

/**
 * Vermisst eine (bereinigte) SVG: Seitenverhältnis und Lage aller Platzhalter als Anteile der Bildfläche.
 * Bei Texten werden Farbe und Ausrichtung übernommen. Braucht das DOM (Browser).
 */
export function analyzeSvg(text: string): { aspect: number; slots: Partial<Record<LayoutSlot, SlotBox[]>> } {
  const doc = parse(text);
  const vb = viewBoxOf(doc.documentElement);
  const host = document.createElement('div');
  host.style.cssText = 'position:fixed;left:-20000px;top:0;width:1px;height:1px;overflow:hidden;visibility:hidden;pointer-events:none';
  const svg = document.importNode(doc.documentElement, true) as unknown as SVGSVGElement;
  svg.setAttribute('width', String(vb.w));
  svg.setAttribute('height', String(vb.h));
  host.append(svg);
  document.body.append(host);
  const found: { slot: LayoutSlot; n: number; box: SlotBox }[] = [];
  try {
    const rootM = svg.getScreenCTM();
    for (const el of Array.from(svg.querySelectorAll('*'))) {
      const ph = placeholderOf(nameOf(el));
      if (!ph || !(el instanceof SVGGraphicsElement) || !rootM) continue;
      // verschachtelte Platzhalter: nur der äußerste zählt
      if (found.some((f) => f.slot === ph.slot && f.n === ph.n)) continue;
      const bb = el.getBBox();
      const m = rootM.inverse().multiply(el.getScreenCTM() ?? rootM);
      const pts = [[bb.x, bb.y], [bb.x + bb.width, bb.y], [bb.x, bb.y + bb.height], [bb.x + bb.width, bb.y + bb.height]]
        .map(([x, y]) => new DOMPoint(x, y).matrixTransform(m));
      const xs = pts.map((p) => p.x), ys = pts.map((p) => p.y);
      const x0 = Math.min(...xs), y0 = Math.min(...ys), x1 = Math.max(...xs), y1 = Math.max(...ys);
      if (x1 - x0 <= 0 || y1 - y0 <= 0) continue;
      // rootM⁻¹ · elM bildet in Nutzereinheiten der Wurzel ab (= viewBox-Einheiten) → Anteile der Bildfläche
      const box: SlotBox = { x: (x0 - vb.x) / vb.w, y: (y0 - vb.y) / vb.h, w: (x1 - x0) / vb.w, h: (y1 - y0) / vb.h };
      if (el instanceof SVGTextElement) {
        const cs = getComputedStyle(el);
        const col = toHex(cs.fill);
        if (col) box.color = col;
        const anchor = cs.textAnchor || el.getAttribute('text-anchor');
        box.align = anchor === 'middle' ? 'center' : anchor === 'end' ? 'right' : 'left';
      }
      found.push({ slot: ph.slot, n: ph.n, box });
    }
  } finally {
    host.remove();
  }
  const slots: Partial<Record<LayoutSlot, SlotBox[]>> = {};
  for (const f of found.sort((a, b) => a.n - b.n)) (slots[f.slot] ??= []).push(f.box);
  // nur „motiv“ darf mehrfach vorkommen
  for (const k of Object.keys(slots) as LayoutSlot[]) if (k !== 'motiv') slots[k] = slots[k]!.slice(0, 1);
  return { aspect: vb.w / vb.h, slots };
}

/** Platzhalter entfernen (fürs Zeichnen); der Rest der Grafik bleibt unverändert. */
export function stripPlaceholders(text: string): string {
  const doc = parse(text);
  for (const el of Array.from(doc.querySelectorAll('*'))) if (el.isConnected && placeholderOf(nameOf(el))) el.remove();
  return new XMLSerializer().serializeToString(doc);
}

/** Gespeichertes Bild laden; bei SVG ohne die Platzhalter. */
export async function storedImage(blob: Blob): Promise<HTMLImageElement> {
  if (blob.type !== 'image/svg+xml') return blobToImage(blob);
  return blobToImage(new Blob([stripPlaceholders(await blob.text())], { type: 'image/svg+xml' }));
}

/**
 * Muster-SVG im Seitenverhältnis der aktuellen Seite: dezenter Rahmen und alle Platzhalter als
 * beschriftete, gestrichelte Flächen. In Inkscape, Affinity, Illustrator oder Canva weitergestalten –
 * die Gruppen-Namen (id) bestimmen, wo die App was einsetzt.
 */
export function templateSvg(aspect: number): string {
  const W = 1000, H = Math.round(W / aspect);
  const ph = (id: string, x: number, y: number, w: number, h: number, label: string) =>
    `  <g id="${id}">\n    <rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#2f6f8f" fill-opacity="0.08" stroke="#2f6f8f" stroke-dasharray="8 6" stroke-width="2"/>\n` +
    `    <text x="${x + w / 2}" y="${y + h / 2}" font-family="sans-serif" font-size="${Math.min(24, h * 0.35)}" fill="#2f6f8f" text-anchor="middle" dominant-baseline="middle">${label}</text>\n  </g>\n`;
  const m = W * 0.05;
  const land = aspect >= 1;
  const L = land
    ? [ph('foto', m * 1.6, m * 1.6, W * 0.46, H - m * 3.2, 'foto'),
       ph('motiv-1', W * 0.66, H * 0.1, W * 0.18, W * 0.18, 'motiv-1'),
       ph('tag', W * 0.58, H * 0.42, W * 0.34, H * 0.06, 'tag'),
       ph('titel', W * 0.56, H * 0.5, W * 0.38, H * 0.16, 'titel'),
       ph('untertitel', W * 0.56, H * 0.68, W * 0.38, H * 0.07, 'untertitel'),
       ph('motiv-2', W * 0.58, H * 0.79, W * 0.1, W * 0.1, 'motiv-2'),
       ph('karte', W * 0.72, H * 0.74, W * 0.21, H * 0.19, 'karte')]
    : [ph('motiv-1', W * 0.36, H * 0.08, W * 0.28, W * 0.28, 'motiv-1'),
       ph('tag', W * 0.3, H * 0.33, W * 0.4, H * 0.04, 'tag'),
       ph('titel', W * 0.12, H * 0.38, W * 0.76, H * 0.11, 'titel'),
       ph('untertitel', W * 0.15, H * 0.5, W * 0.7, H * 0.05, 'untertitel'),
       ph('foto', W * 0.12, H * 0.58, W * 0.48, H * 0.32, 'foto'),
       ph('karte', W * 0.64, H * 0.66, W * 0.24, H * 0.18, 'karte')];
  return `<?xml version="1.0" encoding="UTF-8"?>
<!-- Cartolina-Muster für ein eigenes Layout.
     Gruppen mit den Namen titel, untertitel, tag, datum, koordinaten, motiv-1, motiv-2 …, foto und karte
     sind Platzhalter: Sie werden nicht gezeichnet, dort setzt Cartolina die Inhalte ein.
     Alles andere (Hintergrund, Rahmen, Verzierungen) erscheint so auf der Seite. -->
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
  <rect width="${W}" height="${H}" fill="#f6efe2"/>
  <rect x="${m * 0.6}" y="${m * 0.6}" width="${W - m * 1.2}" height="${H - m * 1.2}" fill="none" stroke="#7a3b2e" stroke-width="4"/>
  <rect x="${m * 0.9}" y="${m * 0.9}" width="${W - m * 1.8}" height="${H - m * 1.8}" fill="none" stroke="#7a3b2e" stroke-width="1.5"/>
${L.join('')}</svg>
`;
}

/** Längste Kante eines Layout-Bilds (reicht für ganzseitige Doppelseiten in 300 dpi) */
const LAYOUT_MAX_EDGE = 7000;

/** Datei → Bild und Beschreibung eines neuen eigenen Layouts (wirft bei ungeeigneten Dateien). */
export async function readLayoutFile(file: File | Blob, name: string): Promise<{ blob: Blob; def: Omit<CustomLayout, 'id'> }> {
  const isSvg = file.type === 'image/svg+xml' || /\.svg$/i.test(name);
  if (isSvg) {
    const clean = sanitizeSvg(await file.text());
    const { aspect, slots } = analyzeSvg(clean);
    return { blob: new Blob([clean], { type: 'image/svg+xml' }), def: tidy({ name: motifNameFromFile(name), kind: 'svg', aspect, fit: 'cover', slots }) };
  }
  const f = file instanceof File ? file : new File([file], name, { type: file.type });
  const blob = await prepareMotifFile(f, LAYOUT_MAX_EDGE);
  const img = await blobToImage(blob);
  return { blob, def: tidy({ name: motifNameFromFile(name), kind: 'raster', aspect: img.naturalWidth / img.naturalHeight, fit: 'cover' }) };
}

/** In dieselbe Form bringen, die auch das Laden liefert (Reihenfolge der Platzhalter, Grenzen) – Speichern ändert dann nichts. */
function tidy(def: Omit<CustomLayout, 'id'>): Omit<CustomLayout, 'id'> {
  const { id: _id, ...rest } = normalizeCustomLayouts([{ id: 'eigen_layout_neu', ...def }])[0];
  return rest;
}
