/**
 * Liest Aufnahmedatum und GPS-Position aus den EXIF-Daten eines JPEG-Fotos – komplett lokal, ohne Bibliothek.
 * Unterstützt die übliche Struktur: APP1-Block „Exif“ mit TIFF-Kopf (Intel oder Motorola), IFD0 → Exif-IFD
 * (DateTimeOriginal) und GPS-IFD (Breite/Länge mit Himmelsrichtung).
 */

export interface PhotoMeta {
  /** Aufnahmedatum (lokale Zeit der Kamera), falls vorhanden */
  date?: { year: number; month: number; day: number };
  lat?: number;
  lon?: number;
}

const TAG_EXIF_IFD = 0x8769;
const TAG_GPS_IFD = 0x8825;
const TAG_DATETIME_ORIGINAL = 0x9003;
const TAG_DATETIME = 0x0132;
const GPS_LAT_REF = 1, GPS_LAT = 2, GPS_LON_REF = 3, GPS_LON = 4;

/** EXIF-Angaben eines JPEG (leeres Objekt, wenn keine oder unlesbar). */
export function readPhotoMeta(buf: ArrayBuffer): PhotoMeta {
  try {
    const tiff = findTiff(new DataView(buf));
    return tiff ? readTiff(tiff) : {};
  } catch {
    return {};
  }
}

/** Sucht den TIFF-Block im APP1-Segment „Exif\0\0“. */
function findTiff(v: DataView): DataView | null {
  if (v.byteLength < 4 || v.getUint16(0) !== 0xffd8) return null;
  let off = 2;
  while (off + 4 <= v.byteLength) {
    if (v.getUint8(off) !== 0xff) return null;
    const marker = v.getUint8(off + 1);
    if (marker === 0xda || marker === 0xd9) return null; // Bilddaten beginnen – kein EXIF davor
    const len = v.getUint16(off + 2);
    if (marker === 0xe1 && len >= 8 && v.getUint32(off + 4) === 0x45786966 && v.getUint16(off + 8) === 0) {
      return new DataView(v.buffer, v.byteOffset + off + 10, Math.min(len - 8, v.byteLength - off - 10));
    }
    off += 2 + len;
  }
  return null;
}

function readTiff(t: DataView): PhotoMeta {
  const order = t.getUint16(0);
  if (order !== 0x4949 && order !== 0x4d4d) return {};
  const le = order === 0x4949;
  const u16 = (o: number) => t.getUint16(o, le);
  const u32 = (o: number) => t.getUint32(o, le);
  if (u16(2) !== 42) return {};

  /** Einträge eines IFD als Tag → Lage des Werts */
  const ifd = (start: number) => {
    const out = new Map<number, { type: number; count: number; at: number }>();
    if (start <= 0 || start + 2 > t.byteLength) return out;
    const n = u16(start);
    for (let i = 0; i < n; i++) {
      const e = start + 2 + i * 12;
      if (e + 12 > t.byteLength) break;
      const type = u16(e + 2), count = u32(e + 4);
      const size = ({ 1: 1, 2: 1, 3: 2, 4: 4, 5: 8, 7: 1, 9: 4, 10: 8 } as Record<number, number>)[type] ?? 1;
      out.set(u16(e), { type, count, at: size * count <= 4 ? e + 8 : u32(e + 8) });
    }
    return out;
  };
  const ascii = (x?: { count: number; at: number }) => {
    if (!x) return '';
    let s = '';
    for (let i = 0; i < x.count && x.at + i < t.byteLength; i++) {
      const c = t.getUint8(x.at + i);
      if (!c) break;
      s += String.fromCharCode(c);
    }
    return s;
  };
  const rational = (at: number) => { const d = u32(at + 4); return d ? u32(at) / d : 0; };
  const dms = (x?: { type: number; count: number; at: number }) =>
    x && x.type === 5 && x.count >= 3 ? rational(x.at) + rational(x.at + 8) / 60 + rational(x.at + 16) / 3600 : undefined;

  const meta: PhotoMeta = {};
  const ifd0 = ifd(u32(4));
  const exifPtr = ifd0.get(TAG_EXIF_IFD);
  const exif = exifPtr ? ifd(u32(exifPtr.at)) : new Map();
  const dt = ascii(exif.get(TAG_DATETIME_ORIGINAL)) || ascii(ifd0.get(TAG_DATETIME));
  const m = /^(\d{4}):(\d{2}):(\d{2})/.exec(dt);
  if (m && +m[1] > 1900) meta.date = { year: +m[1], month: +m[2], day: +m[3] };

  const gpsPtr = ifd0.get(TAG_GPS_IFD);
  if (gpsPtr) {
    const gps = ifd(u32(gpsPtr.at));
    const lat = dms(gps.get(GPS_LAT)), lon = dms(gps.get(GPS_LON));
    if (lat !== undefined && lon !== undefined && (lat !== 0 || lon !== 0) && Math.abs(lat) <= 90 && Math.abs(lon) <= 180) {
      meta.lat = ascii(gps.get(GPS_LAT_REF)) === 'S' ? -lat : lat;
      meta.lon = ascii(gps.get(GPS_LON_REF)) === 'W' ? -lon : lon;
    }
  }
  return meta;
}

/** Datum im Stil der Tabelle, z. B. „12.08.2026“. */
export function formatPhotoDate(d: NonNullable<PhotoMeta['date']>): string {
  return `${String(d.day).padStart(2, '0')}.${String(d.month).padStart(2, '0')}.${d.year}`;
}
