// Bereitet die historischen Regionalkarten für die Übersichtsseite auf (einmalig, Ergebnis liegt in assets/maps/).
//
//   node scripts/build-region-maps.mjs <ordner-mit-originalen>
//
// Die Originale (gemeinfrei, Wikimedia Commons / Bibliothèque nationale de France) werden nicht mitgeliefert,
// sondern von Hand heruntergeladen – Quellen siehe REGION_MAPS unten und assets/LIZENZEN.md.
// Bearbeitung: Zuschnitt auf Ligurien bis Lucca/Pisa, Verkleinerung. Strichkarten (Kupferstich) werden zu Graustufen mit
// Papier auf Weiß (wie die Stadtpläne, damit die App sie in allen Kartenstilen einfärben kann); Farbkarten behalten ihre Farben.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { chromium } from '@playwright/test';

export const REGION_MAPS = [
  {
    file: 'chauchard.jpg',
    out: 'assets/maps/italia_chauchard.jpg',
    source: 'https://commons.wikimedia.org/wiki/File:Carte_de_la_partie_septentrionale_de_l%27Italie_-_Par_M._Chauchard_-_btv1b53119255z_(3_of_4).jpg',
    // Ausschnitt als Anteil des Blatts (links, oben, rechts, unten)
    crop: [0.5, 0.2, 0.895, 0.792],
  },
  {
    file: 'kiepert_pol.jpg',
    out: 'assets/maps/italia_kiepert_pol.jpg',
    source: 'https://commons.wikimedia.org/wiki/File:Richard_Kiepert%27s_Schul-Wand-Karte_der_Laender_Europa%27s._Sechste_Lieferung._Politische_Wand-karte_von_Italien_-_btv1b53020885d_(2_of_5).jpg',
    // Ausschnitt in Pixeln des Originals (links, oben, Breite, Höhe)
    cropPx: [2300, 3700, 3500, 2600],
    width: 2600,
    color: true,
  },
  {
    file: 'kiepert_phys.jpg',
    out: 'assets/maps/italia_kiepert_phys.jpg',
    source: 'https://commons.wikimedia.org/wiki/File:Richard_Kiepert%27s_Schul-Wand-karte_der_Laender_Europa%27s._F%C3%BCnfte_Lieferung_Stumme_physikalische_Wand-karte_von_Italien_-_btv1b530209867_(2_of_5).jpg',
    cropPx: [2300, 3700, 3500, 2600],
    width: 2600,
    color: true,
  },
];

// Geprüft, aber nicht übernommen: Delahaye 1747 (Lucca liegt jenseits des Kartenrands) – siehe assets/LIZENZEN.md.

const WIDTH = 2800;
const QUALITY = 0.8;

const dir = process.argv[2];
if (!dir) {
  console.error('Aufruf: node scripts/build-region-maps.mjs <ordner-mit-originalen>');
  process.exit(1);
}

// Die Originale sind zu groß für eine data:-URL – ein kleiner lokaler Server liefert sie aus (gleiche Herkunft wie die Seite).
const server = http.createServer((req, res) => {
  const name = decodeURIComponent((req.url ?? '/').slice(1));
  const file = path.join(dir, path.basename(name));
  if (!name || !fs.existsSync(file)) { res.writeHead(200, { 'content-type': 'text/html' }); res.end('<!doctype html><title>x</title>'); return; }
  res.writeHead(200, { 'content-type': 'image/jpeg' });
  fs.createReadStream(file).pipe(res);
}).listen(0, '127.0.0.1');
await new Promise((r) => server.once('listening', r));
const port = server.address().port;
const browser = await chromium.launch();
const page = await browser.newPage();
await page.goto(`http://127.0.0.1:${port}/`);
for (const m of REGION_MAPS) {
  const res = await page.evaluate(async ({ file, crop, cropPx, width, quality, color }) => {
    // Sehr große JPEGs (100 Megapixel) dekodiert Chromium nicht als <img>; createImageBitmap schneidet aus und verkleinert direkt.
    const blob = await (await fetch('/' + encodeURIComponent(file))).blob();
    // Bildgröße aus dem JPEG-Kopf (SOF-Block) lesen
    const head = new Uint8Array(await blob.slice(0, 200000).arrayBuffer());
    let natW = 0, natH = 0;
    for (let o = 2; o < head.length - 9;) {
      if (head[o] !== 0xff) { o++; continue; }
      const mk = head[o + 1], len = (head[o + 2] << 8) | head[o + 3];
      if (mk >= 0xc0 && mk <= 0xc3) { natH = (head[o + 5] << 8) | head[o + 6]; natW = (head[o + 7] << 8) | head[o + 8]; break; }
      o += 2 + len;
    }
    let sx, sy, sw, sh;
    if (cropPx) [sx, sy, sw, sh] = cropPx;
    else {
      const [x0, y0, x1, y1] = crop;
      sx = Math.round(natW * x0); sy = Math.round(natH * y0);
      sw = Math.round(natW * (x1 - x0)); sh = Math.round(natH * (y1 - y0));
    }
    const c = document.createElement('canvas');
    c.width = width;
    c.height = Math.round((width * sh) / sw);
    const bmp = await createImageBitmap(blob, sx, sy, sw, sh, { resizeWidth: c.width, resizeHeight: c.height, resizeQuality: 'high' });
    const g = c.getContext('2d', { willReadFrequently: true });
    g.drawImage(bmp, 0, 0);
    bmp.close();
    const d = g.getImageData(0, 0, c.width, c.height);
    const px = d.data;
    // Helligkeit und Verteilung
    const n = c.width * c.height;
    const lum = new Float32Array(n);
    const hist = new Uint32Array(256);
    for (let i = 0, j = 0; j < n; i += 4, j++) {
      const v = px[i] * 0.299 + px[i + 1] * 0.587 + px[i + 2] * 0.114;
      lum[j] = v;
      hist[v | 0]++;
    }
    const pick = (q) => { let acc = 0; for (let v = 0; v < 256; v++) { acc += hist[v]; if (acc >= q * n) return v; } return 255; };
    let lo, hi;
    if (color) {
      // Farbkarten: Farben bleiben, nur eine leichte Tonwertspreizung gegen den Grauschleier des Scans
      lo = pick(0.005); hi = Math.max(lo + 10, pick(0.995));
      for (let i = 0; i < px.length; i += 4) {
        for (let k = 0; k < 3; k++) px[i + k] = Math.max(0, Math.min(255, ((px[i + k] - lo) / (hi - lo)) * 255));
        px[i + 3] = 255;
      }
    } else {
      // Tinte (dunkelstes Prozent) → 0, Papier (Median aufwärts) → 255
      lo = pick(0.01); hi = Math.max(lo + 10, pick(0.6));
      for (let i = 0, j = 0; j < n; i += 4, j++) {
        const v = Math.max(0, Math.min(255, ((lum[j] - lo) / (hi - lo)) * 255));
        px[i] = px[i + 1] = px[i + 2] = v;
        px[i + 3] = 255;
      }
    }
    g.putImageData(d, 0, 0);
    return { url: c.toDataURL('image/jpeg', quality), w: c.width, h: c.height, lo, hi };
  }, { file: m.file, crop: m.crop, cropPx: m.cropPx, width: m.width ?? WIDTH, quality: QUALITY, color: !!m.color });
  const bytes = Buffer.from(res.url.split(',')[1], 'base64');
  fs.writeFileSync(m.out, bytes);
  console.log(`${m.out}: ${res.w} × ${res.h} px, ${(bytes.length / 1e6).toFixed(2)} MB (Tonwerte ${res.lo}–${res.hi})`);
}
await browser.close();
server.close();
