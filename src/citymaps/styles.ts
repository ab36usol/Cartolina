// Kartenstile: färben die historischen Pläne neu ein (Pixel für Pixel, Ergebnis wird zwischengespeichert).
import { hexToRgb, mix, type Colors } from '../palettes';
import type { CityMap } from './catalog';

export type MapStyle = 'original' | 'kupferstich' | 'palette' | 'blaupause' | 'nacht' | 'aquarell';

export const MAP_STYLES: { id: MapStyle; name: string; hint: string }[] = [
  { id: 'original', name: 'Original', hint: 'Wie das historische Blatt: altes Papier, originale Farben' },
  { id: 'kupferstich', name: 'Kupferstich', hint: 'Sepia-Tinte auf Pergament – wie auf der Briefmarke' },
  { id: 'aquarell', name: 'Aquarell', hint: 'Stich mit zarten Farbflächen in den Palettenfarben' },
  { id: 'palette', name: 'Seitenfarben', hint: 'Papier und Linien in den Farben der gewählten Palette' },
  { id: 'blaupause', name: 'Blaupause', hint: 'Helle Linien auf Preußischblau' },
  { id: 'nacht', name: 'Nacht & Gold', hint: 'Goldene Linien auf Dunkel – passt zu Krimi/Noir' },
];

/** Papier- und Tintenfarbe eines Stils. */
export function styleColors(style: MapStyle, c: Colors): { paper: string; ink: string } {
  switch (style) {
    case 'kupferstich': return { paper: '#EADBB8', ink: '#3E2614' };
    case 'blaupause': return { paper: '#1D4A86', ink: '#E8F1FF' };
    case 'nacht': return { paper: '#17181D', ink: '#D8BE7E' };
    case 'palette': return { paper: c.bg, ink: c.ink };
    case 'aquarell': return { paper: '#F4ECDB', ink: mix(c.ink, '#2A2018', 0.5) };
    default: return { paper: '#EDE1C4', ink: '#2A1E14' };
  }
}

const lumCache = new Map<string, Uint8ClampedArray>();
const styledCache = new Map<string, HTMLCanvasElement>();

/** Helligkeit 0 (Tinte) … 255 (Papier), auf Papier = 255 normiert. */
function luminance(m: CityMap, img: HTMLImageElement): { w: number; h: number; lum: Uint8ClampedArray; rgba: Uint8ClampedArray } {
  const w = img.naturalWidth, h = img.naturalHeight;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d', { willReadFrequently: true })!;
  g.drawImage(img, 0, 0);
  const data = g.getImageData(0, 0, w, h).data;
  let lum = lumCache.get(m.id);
  if (!lum) {
    lum = new Uint8ClampedArray(w * h);
    if (m.kind === 'ink') {
      for (let i = 0, j = 0; j < lum.length; i += 4, j++) lum[j] = data[i];
    } else {
      // Farbige Pläne: Helligkeit, Papierton (hohes Perzentil) → 255
      const hist = new Uint32Array(256);
      for (let i = 0, j = 0; j < lum.length; i += 4, j++) {
        const v = (data[i] * 0.299 + data[i + 1] * 0.587 + data[i + 2] * 0.114) | 0;
        lum[j] = v;
        hist[v]++;
      }
      const pick = (q: number) => {
        let acc = 0;
        for (let v = 0; v < 256; v++) {
          acc += hist[v];
          if (acc >= q * lum!.length) return v;
        }
        return 255;
      };
      const lo = pick(0.01), hi = Math.max(lo + 10, pick(0.55));
      for (let j = 0; j < lum.length; j++) lum[j] = ((lum[j] - lo) / (hi - lo)) * 255;
    }
    lumCache.set(m.id, lum);
  }
  return { w, h, lum, rgba: data };
}

function hash(x: number, y: number): number {
  let n = (x * 374761393 + y * 668265263) | 0;
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

/** Weiche Wertrauschen-Fläche 0…1 (für Aquarell-Wolken). */
function noise(x: number, y: number): number {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const s = (t: number) => t * t * (3 - 2 * t);
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
  return a + (b - a) * s(xf) + (c - a) * s(yf) + (a - b - c + d) * s(xf) * s(yf);
}

/** Eingefärbte Karte in voller Auflösung (zwischengespeichert). */
export function styledMap(m: CityMap, img: HTMLImageElement, style: MapStyle, c: Colors): HTMLCanvasElement | HTMLImageElement {
  if (style === 'original' && m.kind === 'color') return img;
  const { paper, ink } = styleColors(style, c);
  const key = `${m.id}|${style}|${paper}|${ink}|${style === 'aquarell' ? c.a1 + c.a2 + c.a3 + c.a4 : ''}`;
  const hit = styledCache.get(key);
  if (hit) return hit;
  const { w, h, lum } = luminance(m, img);
  const out = document.createElement('canvas');
  out.width = w;
  out.height = h;
  const g = out.getContext('2d')!;
  const id = g.createImageData(w, h);
  const d = id.data;
  const P = hexToRgb(paper), I = hexToRgb(ink);
  if (style === 'aquarell') {
    // Farbwolken in den Akzentfarben, nur auf dem Papier (unter der Tinte)
    const acc = [c.a1, c.a2, c.a3, c.a4].map((x) => hexToRgb(mix(x, paper, 0.3)));
    const sc = 1 / Math.max(w, h) * 7;
    for (let y = 0, j = 0; y < h; y++) {
      for (let x = 0; x < w; x++, j++) {
        const n1 = noise(x * sc, y * sc), n2 = noise(x * sc * 2.3 + 17, y * sc * 2.3 + 5);
        // Farbton wandert weich zwischen den Akzentfarben
        const f = Math.min(2.999, Math.max(0, noise(x * sc * 0.6 + 40, y * sc * 0.6 + 9) * 4 - 0.5));
        const k = Math.floor(f), ft = f - k;
        const A0 = acc[k], A1 = acc[k + 1];
        const wash = Math.max(0, Math.min(1, (n1 * 0.7 + n2 * 0.3 - 0.36) * 2.6)) * 0.85;
        const A = [A0[0] + (A1[0] - A0[0]) * ft, A0[1] + (A1[1] - A0[1]) * ft, A0[2] + (A1[2] - A0[2]) * ft];
        const pr = P[0] + (A[0] - P[0]) * wash, pg = P[1] + (A[1] - P[1]) * wash, pb = P[2] + (A[2] - P[2]) * wash;
        const t = lum[j] / 255;
        const i = j * 4;
        d[i] = I[0] + (pr - I[0]) * t;
        d[i + 1] = I[1] + (pg - I[1]) * t;
        d[i + 2] = I[2] + (pb - I[2]) * t;
        d[i + 3] = 255;
      }
    }
  } else if (style === 'original') {
    // Kupferstich im Original: altes Papier mit leichter Fleckigkeit
    const sc = 1 / Math.max(w, h) * 9;
    for (let y = 0, j = 0; y < h; y++) {
      for (let x = 0; x < w; x++, j++) {
        const stain = (noise(x * sc, y * sc) - 0.5) * 16;
        const t = lum[j] / 255;
        const i = j * 4;
        d[i] = I[0] + (P[0] + stain - I[0]) * t;
        d[i + 1] = I[1] + (P[1] + stain - I[1]) * t;
        d[i + 2] = I[2] + (P[2] + stain * 1.2 - I[2]) * t;
        d[i + 3] = 255;
      }
    }
  } else {
    for (let j = 0, i = 0; j < lum.length; j++, i += 4) {
      const t = lum[j] / 255;
      d[i] = I[0] + (P[0] - I[0]) * t;
      d[i + 1] = I[1] + (P[1] - I[1]) * t;
      d[i + 2] = I[2] + (P[2] - I[2]) * t;
      d[i + 3] = 255;
    }
  }
  g.putImageData(id, 0, 0);
  if (styledCache.size > 6) styledCache.delete(styledCache.keys().next().value!);
  styledCache.set(key, out);
  return out;
}
