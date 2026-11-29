// Historische Stadtpläne (gemeinfrei, Wikimedia Commons). Liegen lokal in assets/maps,
// im Build werden sie in die HTML-Datei eingebettet. Quellen: assets/LIZENZEN.md.
import lucca1820 from '../../assets/maps/lucca1820.jpg?url';
import lucca1720 from '../../assets/maps/lucca1720.jpg?url';
import genova1766 from '../../assets/maps/genova1766.jpg?url';
import speziaGolf from '../../assets/maps/spezia_golf.jpg?url';
import spezia1893 from '../../assets/maps/spezia1893.jpg?url';
import { REGION_MAP_MAP } from './regions';

export interface CityMap {
  id: string;
  city: string;
  title: string;
  year: string;
  /** ink = Kupferstich als Graustufen (Papier weiß), color = farbiges Original */
  kind: 'ink' | 'color';
  url: string;
  /** Suchbegriffe für die automatische Auswahl anhand des Ortsnamens */
  keys: string[];
  credit: string;
}

export const CITY_MAPS: CityMap[] = [
  {
    id: 'genova1766', city: 'Genua', title: 'Genova nel solo giro delle sue mura vecchie', year: '1766', kind: 'ink', url: genova1766,
    keys: ['genua', 'genova', 'genoa', 'gênes'], credit: 'Giacomo Brusco, 1766 · Wikimedia Commons, gemeinfrei',
  },
  {
    id: 'lucca1820', city: 'Lucca', title: 'Pianta della Città di Lucca', year: '1820', kind: 'ink', url: lucca1820,
    keys: ['lucca'], credit: 'Kupferstich um 1820 · Bibliothèque nationale de France (Gallica), gemeinfrei',
  },
  {
    id: 'lucca1720', city: 'Lucca', title: 'Pianta della Città di Lucca divisa in Parrocchie', year: '1720', kind: 'color', url: lucca1720,
    keys: ['lucca'], credit: 'Kolorierter Plan um 1720 · Bibliothèque nationale de France (Gallica), gemeinfrei',
  },
  {
    id: 'spezia1893', city: 'La Spezia', title: 'Golfo della Spezia', year: '1893', kind: 'color', url: spezia1893,
    keys: ['spezia', 'la spezia', 'portovenere', 'porto venere', 'lerici'], credit: 'Baedeker, Italy (Northern Italy), 1893 · Internet Archive Book Images, gemeinfrei',
  },
  {
    id: 'spezia_golf', city: 'La Spezia', title: 'Golfe de La Spezia (Especia)', year: 'um 1740', kind: 'ink', url: speziaGolf,
    keys: ['spezia', 'la spezia', 'portovenere', 'porto venere', 'lerici', 'palmaria'], credit: 'Joseph Roux nach Jacques Ayrouard · Wikimedia Commons, gemeinfrei',
  },
];

export const CITY_MAP_MAP: Record<string, CityMap> = Object.fromEntries(CITY_MAPS.map((m) => [m.id, m]));

/** Stadtpläne und Regionalkarten (für das Laden der Bilder) */
const ANY_MAP: Record<string, CityMap> = { ...CITY_MAP_MAP, ...REGION_MAP_MAP };

/** Passende Karte zu einem Ortsnamen (erste Übereinstimmung) – sonst die erste Karte. */
export function mapForPlace(place: string): CityMap {
  const p = place.toLocaleLowerCase('de-DE');
  return CITY_MAPS.find((m) => m.keys.some((k) => p.includes(k))) ?? CITY_MAPS[0];
}

// ------------------------------------------------------------------ Laden

const images = new Map<string, HTMLImageElement>();
const pending = new Map<string, Promise<HTMLImageElement>>();
const listeners = new Set<() => void>();

/** Wird aufgerufen, sobald eine Karte fertig geladen ist (z. B. Vorschau neu zeichnen). */
export function onMapLoaded(cb: () => void): void {
  listeners.add(cb);
}

export function loadMap(id: string): Promise<HTMLImageElement> {
  const hit = images.get(id);
  if (hit) return Promise.resolve(hit);
  let p = pending.get(id);
  if (!p) {
    const m = ANY_MAP[id];
    if (!m) return Promise.reject(new Error('Unbekannte Karte: ' + id));
    p = new Promise<HTMLImageElement>((res, rej) => {
      const img = new Image();
      img.onload = () => {
        images.set(id, img);
        pending.delete(id);
        res(img);
        listeners.forEach((cb) => cb());
      };
      img.onerror = () => {
        pending.delete(id);
        rej(new Error('Karte konnte nicht geladen werden: ' + m.title));
      };
      img.src = m.url;
    });
    pending.set(id, p);
  }
  return p;
}

/** Geladenes Bild oder null (startet dann das Laden). */
export function mapImage(id: string): HTMLImageElement | null {
  const img = images.get(id);
  if (!img) loadMap(id).catch((e) => console.warn(e));
  return img ?? null;
}
