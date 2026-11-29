/**
 * Historische Regionalkarten für die Übersichtsseite (Ligurien bis Lucca), gemeinfrei, Quellen in assets/LIZENZEN.md.
 * Damit die Stationen der Reise an der richtigen Stelle erscheinen, ist jede Karte über Passpunkte georeferenziert:
 * eine lineare Umrechnung (kleinste Quadrate) plus eine weiche, lokale Korrektur der Restfehler – alte Karten sind
 * verzerrt, an den Passpunkten sitzen die Orte damit nahezu exakt, dazwischen gibt es einen glatten Übergang.
 */
import italiaChauchard from '../../assets/maps/italia_chauchard.jpg?url';
import italiaKiepertPhys from '../../assets/maps/italia_kiepert_phys.jpg?url';
import italiaKiepertPol from '../../assets/maps/italia_kiepert_pol.jpg?url';
import type { CityMap } from './catalog';
import type { MapStyle } from './styles';

/** Passpunkt: Länge, Breite (Grad) → Bildpixel x, y */
export type ControlPoint = [lon: number, lat: number, x: number, y: number];

export interface RegionMap extends CityMap {
  /** Bildgröße in Pixeln (für die Passpunkte) */
  width: number;
  height: number;
  control: ControlPoint[];
}

export const REGION_MAPS: RegionMap[] = [
  {
    id: 'italia_chauchard',
    city: 'Ligurien & Toskana',
    title: 'Carte de la partie septentrionale de l’Italie',
    year: '18. Jh.',
    kind: 'ink',
    url: italiaChauchard,
    keys: [],
    credit: 'M. Chauchard, Paris (Dezauche), 18. Jh. · Bibliothèque nationale de France, gemeinfrei',
    width: 2800,
    height: 3072,
    // abgelesen auf der aufbereiteten Karte (scripts/build-region-maps.mjs)
    control: [
      [8.934, 44.4071, 726, 1016], // Genua
      [9.8241, 44.1025, 1494, 1445], // La Spezia
      [10.0977, 44.0793, 1966, 1597], // Carrara
      [10.505, 43.843, 2418, 1899], // Lucca
      [10.3966, 43.7167, 2267, 2151], // Pisa
      [10.3106, 43.5483, 2157, 2402], // Livorno
      [8.481, 44.308, 287, 1153], // Savona
      [9.3964, 44.2717, 1122, 1262], // Sestri Levante
      [9.8786, 44.376, 1592, 1060], // Pontremoli
      [10.9177, 43.933, 2744, 1800], // Pistoia
      [9.611, 44.17, 1303, 1368], // Levanto
      [9.684, 44.135, 1374, 1450], // Vernazza
      [9.709, 44.1196, 1372, 1468], // Corniglia
      [9.728, 44.107, 1389, 1492], // Manarola
      [9.737, 44.099, 1405, 1519], // Riomaggiore
      [9.836, 44.05, 1471, 1583], // Porto Venere
      [9.96, 44.112, 1749, 1510], // Sarzana
      [10.141, 44.035, 2009, 1687], // Massa
      [10.227, 43.959, 2143, 1832], // Pietrasanta
      [9.911, 44.076, 1663, 1567], // Lerici
      [9.231, 44.35, 993, 1122], // Rapallo
      [9.322, 44.317, 1068, 1152], // Chiavari
      [9.209, 44.303, 957, 1186], // Portofino
      [9.071, 44.379, 822, 1070], // Bogliasco
    ],
  },
  {
    id: 'italia_kiepert_pol',
    city: 'Ligurien & Toskana',
    title: 'Politische Wand-Karte von Italien',
    year: '1883',
    kind: 'color',
    url: italiaKiepertPol,
    keys: [],
    credit: 'Richard Kiepert, Schul-Wand-Karte von Italien, Berlin 1883 · Bibliothèque nationale de France, gemeinfrei',
    width: 2600,
    height: 1931,
    // Ortssignaturen, abgelesen im Original und auf den Ausschnitt umgerechnet
    control: [
      [8.934, 44.4071, 768, 768], // Genua
      [8.481, 44.308, 464, 852], // Savona
      [9.322, 44.317, 1047, 878], // Chiavari
      [9.8241, 44.1025, 1394, 1098], // La Spezia
      [10.0977, 44.0793, 1587, 1112], // Carrara
      [10.141, 44.035, 1622, 1157], // Massa
      [10.505, 43.843, 1871, 1368], // Lucca
      [10.3966, 43.7167, 1791, 1479], // Pisa
      [10.3106, 43.5483, 1733, 1649], // Livorno
      [11.255, 43.77, 2393, 1431], // Florenz
      [10.9177, 43.933, 2180, 1287], // Pistoia
      [11.097, 43.88, 2292, 1318], // Prato
      [8.213, 44.049, 264, 1080], // Albenga
      [8.615, 44.913, 585, 301], // Alessandria
      [10.328, 44.8015, 1751, 433], // Parma
    ],
  },
  {
    id: 'italia_kiepert_phys',
    city: 'Ligurien & Toskana',
    title: 'Physikalische Wand-Karte von Italien',
    year: '1883',
    kind: 'color',
    url: italiaKiepertPhys,
    keys: [],
    credit: 'Richard Kiepert, Stumme physikalische Wand-Karte von Italien, Berlin 1883 · Bibliothèque nationale de France, gemeinfrei',
    width: 2600,
    height: 1931,
    // stumme Karte (ohne Ortsnamen): Ortssignaturen an denselben Stellen wie auf der politischen Karte
    control: [
      [8.934, 44.4071, 745, 773], // Genua
      [8.481, 44.308, 446, 847], // Savona
      [9.322, 44.317, 1028, 874], // Chiavari
      [9.8241, 44.1025, 1376, 1099], // La Spezia
      [10.0977, 44.0793, 1568, 1114], // Carrara
      [10.141, 44.035, 1604, 1157], // Massa
      [10.505, 43.843, 1845, 1368], // Lucca
      [10.3966, 43.7167, 1772, 1478], // Pisa
      [10.3106, 43.5483, 1714, 1651], // Livorno
      [11.255, 43.77, 2372, 1436], // Florenz
      [10.9177, 43.933, 2158, 1287], // Pistoia
      [11.097, 43.88, 2263, 1321], // Prato
      [8.213, 44.049, 242, 1075], // Albenga
      [8.615, 44.913, 566, 301], // Alessandria
      [10.328, 44.8015, 1738, 433], // Parma
    ],
  },
];

export const REGION_MAP_MAP: Record<string, RegionMap> = Object.fromEntries(REGION_MAPS.map((m) => [m.id, m]));

/** Voreingestellter Kartenstil, solange keiner gewählt ist: Farbkarten im Original, Strichkarten als Kupferstich. */
export function defaultRegionStyle(m: RegionMap | undefined): MapStyle {
  return m?.kind === 'color' ? 'original' : 'kupferstich';
}

/** Lineares Gleichungssystem (Normalgleichungen) für kleinste Quadrate lösen. */
function leastSquares(rows: number[][], target: number[]): number[] {
  const n = rows[0].length;
  const m = Array.from({ length: n }, () => new Array(n + 1).fill(0));
  rows.forEach((row, k) => {
    for (let i = 0; i < n; i++) {
      m[i][n] += row[i] * target[k];
      for (let j = 0; j < n; j++) m[i][j] += row[i] * row[j];
    }
  });
  for (let i = 0; i < n; i++) {
    let p = i;
    for (let r = i + 1; r < n; r++) if (Math.abs(m[r][i]) > Math.abs(m[p][i])) p = r;
    [m[i], m[p]] = [m[p], m[i]];
    for (let r = 0; r < n; r++) {
      if (r === i) continue;
      const f = m[r][i] / m[i][i];
      for (let c = i; c <= n; c++) m[r][c] -= f * m[i][c];
    }
  }
  return m.map((r, i) => r[n] / r[i]);
}

/** Glättung der lokalen Korrektur (km) und Entfernung, ab der sie abklingt (km). */
const SMOOTH_KM = 2;
const FADE_KM = 30;

const cache = new Map<string, (lon: number, lat: number) => [number, number]>();

/** Umrechnung Länge/Breite → Bildpixel der Karte (wird einmal berechnet und gemerkt). */
export function georef(m: RegionMap): (lon: number, lat: number) => [number, number] {
  const hit = cache.get(m.id);
  if (hit) return hit;
  const cp = m.control;
  const rows = cp.map(([lon, lat]) => [1, lon, lat]);
  const ax = leastSquares(rows, cp.map((p) => p[2]));
  const ay = leastSquares(rows, cp.map((p) => p[3]));
  const base = (lon: number, lat: number): [number, number] => [ax[0] + ax[1] * lon + ax[2] * lat, ay[0] + ay[1] * lon + ay[2] * lat];
  const res = cp.map(([lon, lat, x, y]) => {
    const [bx, by] = base(lon, lat);
    return [x - bx, y - by];
  });
  const kmLon = 111 * Math.cos((44 * Math.PI) / 180);
  const f = (lon: number, lat: number): [number, number] => {
    const [x, y] = base(lon, lat);
    let sw = 0, sx = 0, sy = 0;
    cp.forEach(([plon, plat], i) => {
      const dx = (lon - plon) * kmLon, dy = (lat - plat) * 111;
      const w = 1 / (dx * dx + dy * dy + SMOOTH_KM * SMOOTH_KM);
      sw += w;
      sx += w * res[i][0];
      sy += w * res[i][1];
    });
    const fade = sw / (sw + 1 / (FADE_KM * FADE_KM));
    return [x + (fade * sx) / sw, y + (fade * sy) / sw];
  };
  cache.set(m.id, f);
  return f;
}
