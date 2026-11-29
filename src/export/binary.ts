// PNG/JPG-Auflösung setzen und ZIP-Archiv erzeugen – ohne externe Bibliotheken.

/** Bytes aus einem normalen (nicht geteilten) Puffer – so, wie Blob und Canvas sie liefern bzw. annehmen. */
export type Bytes = Uint8Array<ArrayBuffer>;

const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

export function crc32(data: Uint8Array, start = 0, end = data.length): number {
  let c = 0xffffffff;
  for (let i = start; i < end; i++) c = CRC_TABLE[(c ^ data[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

/** Fügt einen pHYs-Chunk (Pixel pro Meter) direkt nach dem IHDR-Chunk ein. */
export function pngWithDpi(png: Bytes, dpi: number): Bytes {
  const sig = [137, 80, 78, 71, 13, 10, 26, 10];
  for (let i = 0; i < 8; i++) if (png[i] !== sig[i]) throw new Error('Keine PNG-Datei');
  // vorhandene pHYs-Chunks entfernen und nach IHDR einfügen
  const parts: Bytes[] = [png.subarray(0, 8)];
  let off = 8;
  const ppm = Math.round(dpi / 0.0254);
  const phys = new Uint8Array(4 + 4 + 9 + 4);
  const dv = new DataView(phys.buffer);
  dv.setUint32(0, 9);
  phys.set([0x70, 0x48, 0x59, 0x73], 4); // "pHYs"
  dv.setUint32(8, ppm);
  dv.setUint32(12, ppm);
  phys[16] = 1; // Einheit: Meter
  dv.setUint32(17, crc32(phys, 4, 17));
  while (off < png.length) {
    const len = new DataView(png.buffer, png.byteOffset + off, 4).getUint32(0);
    const type = String.fromCharCode(png[off + 4], png[off + 5], png[off + 6], png[off + 7]);
    const chunkEnd = off + 12 + len;
    if (type !== 'pHYs') parts.push(png.subarray(off, chunkEnd));
    if (type === 'IHDR') parts.push(phys);
    off = chunkEnd;
  }
  const total = parts.reduce((s, p) => s + p.length, 0);
  const out = new Uint8Array(total);
  let p = 0;
  for (const part of parts) {
    out.set(part, p);
    p += part.length;
  }
  return out;
}

/** Setzt die Auflösung im JFIF-Kopf einer JPG-Datei. */
export function jpegWithDpi(jpg: Bytes, dpi: number): Bytes {
  const out = new Uint8Array(jpg);
  // FF D8 FF E0 len(2) 'JFIF\0' ver(2) units dx(2) dy(2)
  if (out[2] === 0xff && out[3] === 0xe0 && out[6] === 0x4a && out[7] === 0x46 && out[8] === 0x49 && out[9] === 0x46) {
    out[13] = 1;
    out[14] = (dpi >> 8) & 0xff;
    out[15] = dpi & 0xff;
    out[16] = (dpi >> 8) & 0xff;
    out[17] = dpi & 0xff;
  }
  return out;
}

/** Liest die dpi aus einem PNG (zum Testen). */
export function readPngDpi(png: Uint8Array): number | null {
  let off = 8;
  while (off < png.length) {
    const dv = new DataView(png.buffer, png.byteOffset + off);
    const len = dv.getUint32(0);
    const type = String.fromCharCode(png[off + 4], png[off + 5], png[off + 6], png[off + 7]);
    if (type === 'pHYs') return Math.round(dv.getUint32(8) * 0.0254);
    off += 12 + len;
  }
  return null;
}

// ---------- ZIP (ohne Kompression – PNG/JPG sind bereits komprimiert) ----------

export interface ZipEntry {
  name: string;
  data: Bytes;
}

export function makeZip(entries: ZipEntry[]): Blob {
  const enc = new TextEncoder();
  const now = new Date();
  const dosTime = (now.getHours() << 11) | (now.getMinutes() << 5) | Math.floor(now.getSeconds() / 2);
  const dosDate = ((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate();
  const chunks: BlobPart[] = [];
  const central: Bytes[] = [];
  let offset = 0;
  for (const e of entries) {
    const name = enc.encode(e.name);
    const crc = crc32(e.data);
    const lh = new Uint8Array(30 + name.length);
    const v = new DataView(lh.buffer);
    v.setUint32(0, 0x04034b50, true);
    v.setUint16(4, 20, true);
    v.setUint16(6, 0x0800, true); // UTF-8
    v.setUint16(8, 0, true); // gespeichert
    v.setUint16(10, dosTime, true);
    v.setUint16(12, dosDate, true);
    v.setUint32(14, crc, true);
    v.setUint32(18, e.data.length, true);
    v.setUint32(22, e.data.length, true);
    v.setUint16(26, name.length, true);
    v.setUint16(28, 0, true);
    lh.set(name, 30);
    chunks.push(lh, e.data);
    const ch = new Uint8Array(46 + name.length);
    const cv = new DataView(ch.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(8, 0x0800, true);
    cv.setUint16(10, 0, true);
    cv.setUint16(12, dosTime, true);
    cv.setUint16(14, dosDate, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, e.data.length, true);
    cv.setUint32(24, e.data.length, true);
    cv.setUint16(28, name.length, true);
    cv.setUint32(42, offset, true);
    ch.set(name, 46);
    central.push(ch);
    offset += lh.length + e.data.length;
  }
  const cdSize = central.reduce((s, c) => s + c.length, 0);
  const end = new Uint8Array(22);
  const ev = new DataView(end.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(8, entries.length, true);
  ev.setUint16(10, entries.length, true);
  ev.setUint32(12, cdSize, true);
  ev.setUint32(16, offset, true);
  return new Blob([...chunks, ...central, end], { type: 'application/zip' });
}

export function downloadBlob(blob: Blob, name: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}
