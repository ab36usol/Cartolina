// Eigene Fotos: werden ausschließlich lokal im Browser verarbeitet (Canvas) und in der
// IndexedDB dieses Browsers abgelegt. Es wird nichts hochgeladen.
import type { Colors } from './palettes';
import { luminance, mix, rgbToHex } from './palettes';

const DB = 'cartolina-fotos';
const STORE = 'fotos';
const MAX_EDGE = 4200;

function openDb(): Promise<IDBDatabase> {
  return new Promise((res, rej) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => res(req.result);
    req.onerror = () => rej(req.error);
  });
}

async function tx<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await openDb();
  return new Promise((res, rej) => {
    const t = db.transaction(STORE, mode);
    const r = fn(t.objectStore(STORE));
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
}

export async function savePhoto(id: string, blob: Blob): Promise<void> {
  try {
    await tx('readwrite', (s) => s.put(blob, id));
  } catch (e) {
    console.warn('Foto konnte nicht gespeichert werden (bleibt bis zum Neuladen erhalten):', e);
  }
}

export async function loadPhotoBlob(id: string): Promise<Blob | null> {
  try {
    return ((await tx('readonly', (s) => s.get(id))) as Blob) ?? null;
  } catch {
    return null;
  }
}

export async function deletePhoto(id: string): Promise<void> {
  try {
    await tx('readwrite', (s) => s.delete(id));
  } catch {
    /* egal */
  }
}

export function blobToImage(blob: Blob): Promise<HTMLImageElement> {
  return new Promise((res, rej) => {
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => res(img);
    img.onerror = () => rej(new Error('Bild konnte nicht gelesen werden'));
    img.src = url;
  });
}

/** Liest eine Bilddatei ein und verkleinert sehr große Fotos (bleibt druckfähig). */
export async function prepareFile(file: File): Promise<Blob> {
  const img = await blobToImage(file);
  const long = Math.max(img.naturalWidth, img.naturalHeight);
  if (long <= MAX_EDGE && file.type === 'image/jpeg') return file;
  const k = Math.min(1, MAX_EDGE / long);
  const c = document.createElement('canvas');
  c.width = Math.round(img.naturalWidth * k);
  c.height = Math.round(img.naturalHeight * k);
  const g = c.getContext('2d')!;
  g.imageSmoothingQuality = 'high';
  g.drawImage(img, 0, 0, c.width, c.height);
  return new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('Fehler beim Verkleinern'))), 'image/jpeg', 0.93));
}

export function blobToDataUrl(b: Blob): Promise<string> {
  return new Promise((res, rej) => {
    const fr = new FileReader();
    fr.onload = () => res(String(fr.result));
    fr.onerror = () => rej(fr.error);
    fr.readAsDataURL(b);
  });
}

export async function dataUrlToBlob(url: string): Promise<Blob> {
  const [head, b64] = url.split(',');
  const mime = /data:([^;]+)/.exec(head)?.[1] ?? 'image/jpeg';
  const bin = atob(b64);
  const arr = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
  return new Blob([arr], { type: mime });
}

// ---------- Palette aus Foto (k-Means auf verkleinertem Bild) ----------

export function paletteFromImage(img: HTMLImageElement): Colors {
  const S = 72;
  const c = document.createElement('canvas');
  c.width = S;
  c.height = Math.max(1, Math.round((S * img.naturalHeight) / img.naturalWidth));
  const g = c.getContext('2d', { willReadFrequently: true })!;
  g.drawImage(img, 0, 0, c.width, c.height);
  const d = g.getImageData(0, 0, c.width, c.height).data;
  const px: [number, number, number][] = [];
  for (let i = 0; i < d.length; i += 4) px.push([d[i], d[i + 1], d[i + 2]]);
  const K = 7;
  let cent = Array.from({ length: K }, (_, i) => px[Math.floor((i + 0.5) * (px.length / K))]);
  let assign = new Array(px.length).fill(0);
  for (let it = 0; it < 12; it++) {
    assign = px.map((p) => {
      let best = 0, bd = Infinity;
      cent.forEach((q, k) => {
        const dd = (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2;
        if (dd < bd) { bd = dd; best = k; }
      });
      return best;
    });
    cent = cent.map((q, k) => {
      let n = 0, r = 0, gg = 0, b = 0;
      px.forEach((p, i) => { if (assign[i] === k) { n++; r += p[0]; gg += p[1]; b += p[2]; } });
      return n ? [r / n, gg / n, b / n] as [number, number, number] : q;
    });
  }
  const counts = cent.map((_, k) => assign.filter((a) => a === k).length);
  const cols = cent.map((q, k) => ({ hex: rgbToHex(q[0], q[1], q[2]), n: counts[k], sat: sat(q) })).filter((x) => x.n > 0);
  const byLum = [...cols].sort((a, b) => luminance(a.hex) - luminance(b.hex));
  const darkest = byLum[0].hex;
  const lightest = byLum[byLum.length - 1].hex;
  const accents = cols.filter((x) => x.hex !== darkest && x.hex !== lightest).sort((a, b) => b.sat * Math.sqrt(b.n) - a.sat * Math.sqrt(a.n));
  const acc = (i: number) => accents[i]?.hex ?? mix(darkest, lightest, 0.3 + i * 0.15);
  return {
    bg: mix(lightest, '#fbf7ef', 0.7),
    ink: mix(darkest, '#151515', 0.45),
    a1: acc(0),
    a2: mix(acc(1), '#ffffff', 0.15),
    a3: acc(2),
    a4: acc(3),
  };
}

function sat(q: [number, number, number]): number {
  const mx = Math.max(...q), mn = Math.min(...q);
  return mx === 0 ? 0 : (mx - mn) / mx;
}
