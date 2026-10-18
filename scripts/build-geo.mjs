// Einmaliges Setup-Skript (läuft NICHT in der App):
// Wandelt Natural Earth "ne_50m_admin_0_countries.geojson" (Public Domain)
// in ein kompaktes JSON mit Italien und Nachbarländern um.
//
// Aufruf: node scripts/build-geo.mjs <pfad/zur/ne_50m_admin_0_countries.geojson>
// Quelle: https://github.com/nvkelso/natural-earth-vector (geojson/ne_50m_admin_0_countries.geojson)

import fs from 'fs';
import path from 'path';

const input = process.argv[2];
if (!input) {
  console.error('Bitte Pfad zur GeoJSON-Datei angeben.');
  process.exit(1);
}

// Ausschnitt (Längengrad/Breitengrad): Italien + Umgebung
const BBOX = { minX: 2.5, minY: 35.3, maxX: 21.0, maxY: 48.8 };
const TOLERANCE = 0.006; // Grad, Douglas-Peucker
const DECIMALS = 3;

const NAMES_DE = {
  ITA: 'Italien', FRA: 'Frankreich', CHE: 'Schweiz', AUT: 'Österreich', SVN: 'Slowenien',
  HRV: 'Kroatien', SMR: 'San Marino', VAT: 'Vatikanstadt', MCO: 'Monaco', DEU: 'Deutschland',
  LIE: 'Liechtenstein', MLT: 'Malta', TUN: 'Tunesien', DZA: 'Algerien', BIH: 'Bosnien und Herzegowina',
  MNE: 'Montenegro', ALB: 'Albanien', HUN: 'Ungarn', CZE: 'Tschechien', SRB: 'Serbien', SVK: 'Slowakei',
  GRC: 'Griechenland', MKD: 'Nordmazedonien', ESP: 'Spanien', AND: 'Andorra', KOS: 'Kosovo',
};

const geo = JSON.parse(fs.readFileSync(input, 'utf8'));

function clipRing(ring) {
  // Sutherland-Hodgman gegen Rechteck
  const edges = [
    (p) => p[0] >= BBOX.minX, (p) => p[0] <= BBOX.maxX,
    (p) => p[1] >= BBOX.minY, (p) => p[1] <= BBOX.maxY,
  ];
  const inter = [
    (a, b) => lerpX(a, b, BBOX.minX), (a, b) => lerpX(a, b, BBOX.maxX),
    (a, b) => lerpY(a, b, BBOX.minY), (a, b) => lerpY(a, b, BBOX.maxY),
  ];
  let out = ring;
  for (let e = 0; e < 4; e++) {
    const inp = out;
    out = [];
    if (!inp.length) break;
    let prev = inp[inp.length - 1];
    for (const cur of inp) {
      const ci = edges[e](cur), pi = edges[e](prev);
      if (ci) {
        if (!pi) out.push(inter[e](prev, cur));
        out.push(cur);
      } else if (pi) {
        out.push(inter[e](prev, cur));
      }
      prev = cur;
    }
  }
  return out;
}
function lerpX(a, b, x) { const t = (x - a[0]) / (b[0] - a[0]); return [x, a[1] + t * (b[1] - a[1])]; }
function lerpY(a, b, y) { const t = (y - a[1]) / (b[1] - a[1]); return [a[0] + t * (b[0] - a[0]), y]; }

function simplify(pts, tol) {
  if (pts.length < 4) return pts;
  const keep = new Uint8Array(pts.length);
  keep[0] = keep[pts.length - 1] = 1;
  const stack = [[0, pts.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop();
    let maxD = 0, idx = -1;
    for (let i = a + 1; i < b; i++) {
      const d = segDist(pts[i], pts[a], pts[b]);
      if (d > maxD) { maxD = d; idx = i; }
    }
    if (maxD > tol && idx > 0) {
      keep[idx] = 1;
      stack.push([a, idx], [idx, b]);
    }
  }
  return pts.filter((_, i) => keep[i]);
}
function segDist(p, a, b) {
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const l2 = dx * dx + dy * dy;
  let t = l2 ? ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2 : 0;
  t = Math.max(0, Math.min(1, t));
  const x = a[0] + t * dx - p[0], y = a[1] + t * dy - p[1];
  return Math.sqrt(x * x + y * y);
}
function ringArea(r) {
  let s = 0;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) s += (r[j][0] - r[i][0]) * (r[j][1] + r[i][1]);
  return Math.abs(s / 2);
}

const f = Math.pow(10, DECIMALS);
const countries = [];
for (const feat of geo.features) {
  const p = feat.properties;
  const id = p.ADM0_A3 || p.ISO_A3;
  const g = feat.geometry;
  if (!g) continue;
  const polys = g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates : [];
  const rings = [];
  for (const poly of polys) {
    const outer = poly[0]; // Löcher (z. B. San Marino in Italien) werden als eigene Länder gezeichnet
    let r = clipRing(outer);
    if (r.length < 3) continue;
    r = simplify(r, TOLERANCE);
    if (r.length < 3 || ringArea(r) < 0.0004) continue;
    const flat = [];
    let lx = null, ly = null;
    for (const [x, y] of r) {
      const qx = Math.round(x * f) / f, qy = Math.round(y * f) / f;
      if (qx === lx && qy === ly) continue;
      flat.push(qx, qy);
      lx = qx; ly = qy;
    }
    if (flat.length >= 6) rings.push(flat);
  }
  if (!rings.length) continue;
  countries.push({ id, name: NAMES_DE[id] || p.NAME_DE || p.NAME, rings });
}
// Italien zuerst? Nein: Italien zuletzt, damit es oben liegt; San Marino/Vatikan danach
const order = (c) => (c.id === 'ITA' ? 2 : c.id === 'SMR' || c.id === 'VAT' ? 3 : 1);
countries.sort((a, b) => order(a) - order(b));

const out = {
  source: 'Natural Earth 1:50m Admin 0 – Countries (Public Domain), vereinfacht',
  bbox: [BBOX.minX, BBOX.minY, BBOX.maxX, BBOX.maxY],
  countries,
};
const target = path.resolve('src/data/countries.json');
fs.mkdirSync(path.dirname(target), { recursive: true });
fs.writeFileSync(target, JSON.stringify(out));
const pts = countries.reduce((s, c) => s + c.rings.reduce((t, r) => t + r.length / 2, 0), 0);
console.log(`OK: ${countries.length} Länder, ${pts} Punkte, ${(fs.statSync(target).size / 1024).toFixed(0)} KB -> ${target}`);
console.log(countries.map((c) => c.id).join(' '));
