import { describe, expect, it } from 'vitest';
import { REGION_MAPS, georef } from '../../src/citymaps/regions';
import { baseView } from '../../src/render/map';
import { normalizeProject } from '../../src/model';
import { leseJson } from '../helpers/fixtures';

describe('Regionalkarten: Georeferenzierung', () => {
  for (const m of REGION_MAPS) {
    it(`${m.id}: Passpunkte werden auf wenige Pixel genau getroffen`, () => {
      const f = georef(m);
      for (const [lon, lat, x, y] of m.control) {
        const [px, py] = f(lon, lat);
        expect(Math.hypot(px - x, py - y), `${lon},${lat}`).toBeLessThan(m.width * 0.01);
      }
    });
    it(`${m.id}: Orte der Beispielreise liegen auf dem Kartenblatt`, () => {
      const f = georef(m);
      for (const [lon, lat] of [[8.9463, 44.4056], [9.8241, 44.1025], [9.6834, 44.135], [10.0977, 44.0793], [10.5027, 43.8429]]) {
        const [x, y] = f(lon, lat);
        expect(x).toBeGreaterThan(0);
        expect(x).toBeLessThan(m.width);
        expect(y).toBeGreaterThan(0);
        expect(y).toBeLessThan(m.height);
      }
    });
    it(`${m.id}: Osten liegt rechts, Norden oben`, () => {
      const f = georef(m);
      expect(f(10.2, 44)[0]).toBeGreaterThan(f(9.2, 44)[0]);
      expect(f(9.7, 44.3)[1]).toBeLessThan(f(9.7, 43.8)[1]);
    });
  }
});

describe('baseView (Ausschnitt einer historischen Karte)', () => {
  const m = REGION_MAPS[0];
  const base = { image: {} as CanvasImageSource, w: m.width, h: m.height, geo: georef(m) };
  it('passt sich dem Seitenverhältnis an und bleibt auf dem Blatt', () => {
    const box = { x: 10, y: 20, w: 200, h: 100 };
    const v = baseView(box, [9, 43.8, 10.5, 44.4], base);
    expect(v.sw / v.sh).toBeCloseTo(2, 5);
    expect(v.sx).toBeGreaterThanOrEqual(0);
    expect(v.sy).toBeGreaterThanOrEqual(0);
    expect(v.sx + v.sw).toBeLessThanOrEqual(m.width + 1e-6);
    expect(v.sy + v.sh).toBeLessThanOrEqual(m.height + 1e-6);
    const [x, y] = v.proj(9.8241, 44.1025); // La Spezia liegt in der Box
    expect(x).toBeGreaterThan(box.x);
    expect(x).toBeLessThan(box.x + box.w);
    expect(y).toBeGreaterThan(box.y);
    expect(y).toBeLessThan(box.y + box.h);
  });
  it('zu großer Ausschnitt (ganz Italien) zeigt höchstens das ganze Blatt', () => {
    const v = baseView({ x: 0, y: 0, w: 100, h: 100 }, [6, 36, 19, 47.5], base);
    expect(v.sw).toBeLessThanOrEqual(m.width + 1e-6);
    expect(v.sh).toBeLessThanOrEqual(m.height + 1e-6);
  });
});

describe('Übersicht: Kartentyp im Projekt', () => {
  it('bleibt erhalten; ungültige Angaben entfallen', () => {
    const raw = leseJson('browserstand-v3.json');
    raw.overview.mapType = 'italia_chauchard';
    raw.overview.mapStyle = 'nacht';
    expect(normalizeProject(JSON.parse(JSON.stringify(raw))).overview).toMatchObject({ mapType: 'italia_chauchard', mapStyle: 'nacht' });
    raw.overview.mapType = 5;
    raw.overview.mapStyle = null;
    const o = normalizeProject(raw).overview;
    expect(o).not.toHaveProperty('mapType');
    expect(o).not.toHaveProperty('mapStyle');
  });
});
