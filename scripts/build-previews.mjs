// Erzeugt die Vorschaubilder in Beispiele/ direkt aus der App (npm run previews).
//
// Ablauf: Vite-Dev-Server starten → jede Seite über die Test-Ansicht (src/debug.ts) mit 300 dpi rendern →
// im Browser auf 1600 px Breite verkleinern → als WebP speichern. Dazu ein Titelbild (Collage) für die README.
// Es wird nichts aus dem Internet geladen; nötig ist nur Chromium für Playwright (npx playwright install chromium).
//
//   npm run previews                 alle Bilder neu erzeugen
//   npm run previews -- Tag03 Layout nur Bilder, deren Name einen der Begriffe enthält
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { chromium } from '@playwright/test';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'Beispiele');
const BREITE = 1600;
const QUALITAET = 0.86;
const PORT = 5199;

/** Name → Hash-Parameter der Test-Ansicht. Seitennummern: 0 = Übersicht, 1–12 = Zeilen der Beispielreise. */
export const BILDER = [
  ['00_Unsere-Reise', 'page=0'],
  ['Tag01_Anreise', 'page=1'],
  ['Tag02_La-Spezia', 'page=2'],
  ['Tag03_Cinque-Terre', 'page=3'],
  ['Tag04_Pool-Tag', 'page=4'],
  ['Tag05_Carrara', 'page=5'],
  ['Tag05_Lucca', 'page=6'],
  ['Tag06_Fluss-Joggen', 'page=7'],
  ['Tag07_Krimidinner', 'page=8'],
  ['Tag08_Genua', 'page=9'],
  ['Tag09_Klamm', 'page=10'],
  ['Tag10_Kiesstrand', 'page=11'],
  ['Tag11_Abreise', 'page=12'],
  ['Layout_Briefmarke', 'page=2&layout=briefmarke'],
  ['Layout_Fahrkarte', 'page=3&layout=fahrkarte'],
  ['Layout_Fliesen', 'page=5&layout=fliesen'],
  ['Layout_Kofferlabel', 'page=12&layout=kofferlabel'],
  // Krimidinner mit Layout Pinnwand und dem Seed des Tages (wie das bisherige Beispielbild;
  // das Design „Pinnwand“ der Beispielreise nutzt Seed + 3, siehe withExampleDesigns in src/model.ts)
  ['Layout_Pinnwand', 'page=8&layout=pinnwand'],
  ['Layout_Polaroid', 'page=9&layout=polaroid'],
  ['Layout_Reisefuehrer', 'page=6&layout=reisefuehrer'],
  ['Layout_Speisekarte', 'page=4&layout=speisekarte'],
  ['Layout_Wegweiser', 'page=10&layout=wegweiser'],
  ['Motiv-Uebersicht', 'page=motifs'],
  ['Erfolge-Stile', 'erfolge=1'],
];

/** Bilder für das Titelbild der README (3 × 2). */
export const COLLAGE = ['Tag03_Cinque-Terre', 'Layout_Pinnwand', 'Layout_Briefmarke', 'Tag08_Genua', 'Layout_Speisekarte', 'Layout_Kofferlabel'];

/** Öffnet die Test-Ansicht und wartet, bis Schriften geladen sind und das Canvas fertig gezeichnet ist. */
async function oeffne(page, base, hash) {
  await page.goto('about:blank');
  await page.goto(`${base}#${hash}`);
  await page.waitForFunction(() => window.__ready === true, null, { timeout: 120_000 });
  await page.evaluate(() => document.fonts.ready);
  await page.locator('#app canvas').waitFor({ state: 'attached', timeout: 120_000 });
}

/** Verkleinert das Canvas der Seite schrittweise (gute Qualität) und liefert WebP-Bytes. */
async function verkleinern(page, breite, qualitaet) {
  const dataUrl = await page.evaluate(({ breite, qualitaet }) => {
    let src = document.querySelector('#app canvas');
    // halbieren, solange das Bild mehr als doppelt so breit ist (weniger Treppen als ein einziger Schritt)
    while (src.width / 2 >= breite) {
      const c = document.createElement('canvas');
      c.width = Math.round(src.width / 2);
      c.height = Math.round(src.height / 2);
      const g = c.getContext('2d');
      g.imageSmoothingQuality = 'high';
      g.drawImage(src, 0, 0, c.width, c.height);
      src = c;
    }
    const out = document.createElement('canvas');
    out.width = Math.min(breite, src.width);
    out.height = Math.round((src.height * out.width) / src.width);
    const g = out.getContext('2d');
    g.imageSmoothingQuality = 'high';
    g.drawImage(src, 0, 0, out.width, out.height);
    return out.toDataURL('image/webp', qualitaet);
  }, { breite, qualitaet });
  return Buffer.from(dataUrl.split(',')[1], 'base64');
}

/** Setzt mehrere Bilder als Raster mit schmalem Rand zu einem Titelbild zusammen. */
async function collage(page, dateien, spalten, breite, qualitaet) {
  const bilder = dateien.map((f) => 'data:image/webp;base64,' + fs.readFileSync(f).toString('base64'));
  await page.goto('about:blank');
  const dataUrl = await page.evaluate(async ({ bilder, spalten, breite, qualitaet }) => {
    const imgs = await Promise.all(bilder.map((src) => new Promise((res, rej) => {
      const i = new Image();
      i.onload = () => res(i);
      i.onerror = rej;
      i.src = src;
    })));
    const rand = Math.round(breite * 0.012);
    const zw = (breite - rand * (spalten + 1)) / spalten;
    const zh = (zw * imgs[0].height) / imgs[0].width;
    const zeilen = Math.ceil(imgs.length / spalten);
    const c = document.createElement('canvas');
    c.width = breite;
    c.height = Math.round(zeilen * zh + (zeilen + 1) * rand);
    const g = c.getContext('2d');
    g.fillStyle = '#efe9df';
    g.fillRect(0, 0, c.width, c.height);
    g.imageSmoothingQuality = 'high';
    imgs.forEach((img, i) => {
      const x = rand + (i % spalten) * (zw + rand);
      const y = rand + Math.floor(i / spalten) * (zh + rand);
      g.drawImage(img, Math.round(x), Math.round(y), Math.round(zw), Math.round(zh));
    });
    return c.toDataURL('image/webp', qualitaet);
  }, { bilder, spalten, breite, qualitaet });
  return Buffer.from(dataUrl.split(',')[1], 'base64');
}

async function main() {
  const filter = process.argv.slice(2);
  const auswahl = BILDER.filter(([name]) => !filter.length || filter.some((f) => name.includes(f)));
  const server = await createServer({ root: ROOT, logLevel: 'warn', server: { port: PORT, strictPort: false, host: '127.0.0.1', open: false } });
  await server.listen();
  const base = server.resolvedUrls.local[0];
  const browser = await chromium.launch();
  const page = await browser.newPage({ deviceScaleFactor: 1, locale: 'de-DE' });
  page.on('pageerror', (e) => console.error('Fehler in der Seite:', e.message));
  try {
    for (const [name, hash] of auswahl) {
      const t = Date.now();
      await oeffne(page, base, `${hash}&dpi=300`);
      const webp = await verkleinern(page, BREITE, QUALITAET);
      fs.writeFileSync(path.join(OUT, `${name}.webp`), webp);
      console.log(`${name}.webp  ${(webp.length / 1024).toFixed(0)} KB  (${Date.now() - t} ms)`);
    }
    if (!filter.length || filter.some((f) => 'Titelbild'.includes(f))) {
      const webp = await collage(page, COLLAGE.map((n) => path.join(OUT, `${n}.webp`)), 3, BREITE, QUALITAET);
      fs.writeFileSync(path.join(OUT, '00_Titelbild.webp'), webp);
      console.log(`00_Titelbild.webp  ${(webp.length / 1024).toFixed(0)} KB`);
    }
  } finally {
    await browser.close();
    await server.close();
  }
  const summe = fs.readdirSync(OUT).filter((f) => f.endsWith('.webp')).reduce((s, f) => s + fs.statSync(path.join(OUT, f)).size, 0);
  console.log(`Beispiele/*.webp zusammen: ${(summe / 1024 / 1024).toFixed(1)} MB`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main();
