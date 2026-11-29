import { describe, expect, it } from 'vitest';
import { formatPhotoDate, readPhotoMeta } from '../../src/exif';

/**
 * Baut ein minimales JPEG mit EXIF: IFD0 → Exif-IFD (DateTimeOriginal) und GPS-IFD (Breite/Länge).
 * le = Intel-Byte-Reihenfolge (sonst Motorola).
 */
function jpegMitExif(o: { le: boolean; date?: string; lat?: [number, number, number]; latRef?: string; lon?: [number, number, number]; lonRef?: string }): ArrayBuffer {
  const t: number[] = [];
  const u16 = (v: number) => (o.le ? [v & 255, v >> 8] : [v >> 8, v & 255]);
  const u32 = (v: number) => (o.le ? [v & 255, (v >> 8) & 255, (v >> 16) & 255, v >>> 24] : [v >>> 24, (v >> 16) & 255, (v >> 8) & 255, v & 255]);
  // Aufbau: Kopf (8) | IFD0 (2 Einträge) | Exif-IFD (1) | GPS-IFD (4) | Datenbereich
  const ifd0 = 8, ifd0Size = 2 + 2 * 12 + 4;
  const exifIfd = ifd0 + ifd0Size, exifSize = 2 + 12 + 4;
  const gpsIfd = exifIfd + exifSize, gpsSize = 2 + 4 * 12 + 4;
  const data = gpsIfd + gpsSize;
  const extra: number[] = [];
  const put = (bytes: number[]) => { const at = data + extra.length; extra.push(...bytes); return at; };
  const entry = (tag: number, type: number, count: number, value: number[]) => [...u16(tag), ...u16(type), ...u32(count), ...value];
  t.push(...(o.le ? [0x49, 0x49] : [0x4d, 0x4d]), ...u16(42), ...u32(ifd0));
  t.push(...u16(2), ...entry(0x8769, 4, 1, u32(exifIfd)), ...entry(0x8825, 4, 1, u32(gpsIfd)), ...u32(0));
  const dateBytes = [...(o.date ?? '').split('').map((c) => c.charCodeAt(0)), 0];
  t.push(...u16(1), ...entry(0x9003, 2, dateBytes.length, u32(put(dateBytes))), ...u32(0));
  const rat = (v: [number, number, number]) => v.flatMap((x) => [...u32(Math.round(x * 100)), ...u32(100)]);
  const ref = (s: string) => [s.charCodeAt(0), 0, 0, 0];
  t.push(...u16(4),
    ...entry(1, 2, 2, ref(o.latRef ?? 'N')), ...entry(2, 5, 3, u32(put(rat(o.lat ?? [0, 0, 0])))),
    ...entry(3, 2, 2, ref(o.lonRef ?? 'E')), ...entry(4, 5, 3, u32(put(rat(o.lon ?? [0, 0, 0])))),
    ...u32(0));
  const tiff = [...t, ...extra];
  const app1 = [0xff, 0xe1, ...[(tiff.length + 8) >> 8, (tiff.length + 8) & 255], 0x45, 0x78, 0x69, 0x66, 0, 0, ...tiff];
  return Uint8Array.from([0xff, 0xd8, ...app1, 0xff, 0xda, 0, 2, 0xff, 0xd9]).buffer;
}

describe('readPhotoMeta', () => {
  it('liest Datum und GPS (Intel-Byte-Reihenfolge)', () => {
    const m = readPhotoMeta(jpegMitExif({ le: true, date: '2026:08:14 10:22:01', lat: [44, 8, 6], lon: [9, 41, 0.24] }));
    expect(m.date).toEqual({ year: 2026, month: 8, day: 14 });
    expect(m.lat).toBeCloseTo(44.135, 3);
    expect(m.lon).toBeCloseTo(9.68340, 4);
    expect(formatPhotoDate(m.date!)).toBe('14.08.2026');
  });

  it('Motorola-Byte-Reihenfolge, Süd/West', () => {
    const m = readPhotoMeta(jpegMitExif({ le: false, date: '2025:01:02 08:00:00', lat: [33, 54, 0], latRef: 'S', lon: [70, 36, 0], lonRef: 'W' }));
    expect(m.date).toEqual({ year: 2025, month: 1, day: 2 });
    expect(m.lat).toBeCloseTo(-33.9, 5);
    expect(m.lon).toBeCloseTo(-70.6, 5);
  });

  it('GPS 0/0 gilt als „keine Position“', () => {
    const m = readPhotoMeta(jpegMitExif({ le: true, date: '2026:08:14 10:22:01' }));
    expect(m.lat).toBeUndefined();
    expect(m.date).toBeDefined();
  });

  it('ohne EXIF oder bei kaputten Daten: leeres Ergebnis statt Fehler', () => {
    expect(readPhotoMeta(Uint8Array.from([0xff, 0xd8, 0xff, 0xda, 0, 2]).buffer)).toEqual({});
    expect(readPhotoMeta(Uint8Array.from([1, 2, 3]).buffer)).toEqual({});
    const kaputt = new Uint8Array(jpegMitExif({ le: true, date: '2026:08:14 10:22:01', lat: [44, 0, 0], lon: [9, 0, 0] }));
    expect(() => readPhotoMeta(kaputt.slice(0, 40).buffer)).not.toThrow();
  });
});
