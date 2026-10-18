// Weitere Motive: Esoterik (Krimidinner), Genua, Italien.
// Gleicher Stil wie library.ts: Raster 0–100, Linien in ink, Flächen in Palettenfarben.
import type { El, FillKey, Motif } from './library';
import { circ, ell, rect, rr, poly, line, blob, wave, leaf } from './shapes';

const S = (d: string, o: Partial<El> = {}): El => ({ d, ...o });
const F = (f: FillKey, d: string, o: Partial<El> = {}): El => ({ d, f, ...o });
const N = (f: FillKey, d: string, o: Partial<El> = {}): El => ({ d, f, s: null, ...o });
const T = (text: string, x: number, y: number, size: number, f: FillKey, o: Partial<El> = {}): El => ({
  text, x, y, size, f, s: null, font: 'Josefin Sans', weight: 700, tracking: 0.12, ...o,
});

/** Vierzackiger Funkelstern */
function sparkle(x: number, y: number, r: number): string {
  return `M${x},${y - r}Q${x},${y} ${x + r},${y}Q${x},${y} ${x},${y + r}Q${x},${y} ${x - r},${y}Q${x},${y} ${x},${y - r}Z`;
}

/** Fünfzackiger Stern */
function star5(x: number, y: number, r: number): string {
  const pts: [number, number][] = [];
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rr2 = i % 2 ? r * 0.45 : r;
    pts.push([x + Math.cos(a) * rr2, y + Math.sin(a) * rr2]);
  }
  return poly(pts);
}

/** Zinnen (ghibellinisch = Schwalbenschwanz) auf einer Oberkante von x0 bis x1 */
function battlement(x0: number, x1: number, top: number, h: number, swallow: boolean): string {
  const n = Math.max(2, Math.round((x1 - x0) / (h * 1.6)));
  const w = (x1 - x0) / (n * 2 - 1);
  let d = `M${x0},${top + h}`;
  for (let i = 0; i < n; i++) {
    const a = x0 + i * 2 * w;
    d += `L${a},${top}`;
    if (swallow) d += `L${a + w / 2},${top + h * 0.45}`;
    d += `L${a + w},${top}L${a + w},${top + h}`;
    if (i < n - 1) d += `L${a + 2 * w},${top + h}`;
  }
  return d + 'Z';
}

/** Querstreifen (z. B. San Lorenzo) in einem Rechteck */
function stripes(x: number, y: number, w: number, h: number, step: number): string {
  let d = '';
  for (let yy = y + step; yy < y + h; yy += step * 2) d += rect(x, yy, w, Math.min(step, y + h - yy));
  return d;
}

function caruggioEls(): El[] {
  const els: El[] = [N('light', rect(0, 0, 100, 100))];
  // Ferne Fassade am Ende der Gasse
  els.push(F('a2', rect(40, 18, 20, 64), { w: 0.7 }));
  els.push(N('ink', rect(44, 24, 3, 5) + rect(53, 24, 3, 5) + rect(44, 36, 3, 5) + rect(53, 36, 3, 5) + rect(44, 48, 3, 5) + rect(53, 48, 3, 5), { op: 0.7 }));
  // Pflaster
  els.push(F('soft', 'M-2,102L40,82L60,82L102,102Z', { w: 0.7 }));
  els.push(S('M50,82L50,102M45,82L30,102M55,82L70,102M42,86L58,86M36,91L64,91M28,97L72,97', { w: 0.4 }));
  // Hauswände in Fluchtperspektive
  els.push(F('a3', 'M-2,-2L40,18L40,82L-2,102Z'));
  els.push(F('a1', 'M102,-2L60,18L60,82L102,102Z'));
  // Fenster mit grünen Läden (perspektivisch)
  const yT = (x: number, left: boolean) => (left ? -2 + (20 * (x + 2)) / 42 : -2 + (20 * (102 - x)) / 42);
  const yB = (x: number, left: boolean) => (left ? 102 - (20 * (x + 2)) / 42 : 102 - (20 * (102 - x)) / 42);
  const win = (x0: number, x1: number, v0: number, v1: number, left: boolean) => {
    const p = (x: number, v: number): [number, number] => [x, yT(x, left) + (yB(x, left) - yT(x, left)) * v];
    return poly([p(x0, v0), p(x1, v0), p(x1, v1), p(x0, v1)]);
  };
  for (const [x0, x1] of [[4, 12], [20, 26], [31, 36]] as [number, number][]) {
    for (const [v0, v1] of [[0.12, 0.26], [0.38, 0.52], [0.64, 0.76]] as [number, number][]) {
      els.push(F('leaf', win(x0, x1, v0, v1, true), { w: 0.5 }));
    }
  }
  for (const [x0, x1] of [[64, 69], [74, 80], [88, 96]] as [number, number][]) {
    for (const [v0, v1] of [[0.12, 0.26], [0.38, 0.52], [0.64, 0.76]] as [number, number][]) {
      els.push(F('leaf', win(x0, x1, v0, v1, false), { w: 0.5 }));
    }
  }
  // Wäscheleinen
  els.push(S('M2,30Q50,42 98,30M10,56Q50,64 90,56', { w: 0.5 }));
  const shirt = (x: number, y: number, f: FillKey) =>
    F(f, `M${x - 4},${y}L${x + 4},${y}L${x + 6},${y + 2.5}L${x + 4},${y + 3.5}L${x + 3.5},${y + 9}L${x - 3.5},${y + 9}L${x - 4},${y + 3.5}L${x - 6},${y + 2.5}Z`, { w: 0.5 });
  els.push(shirt(30, 36.5, 'light'), shirt(46, 38.6, 'a4'), F('a2', rect(57, 37.8, 7, 10), { w: 0.5 }), shirt(72, 36, 'water2'));
  els.push(F('a4', rect(26, 59, 6, 8), { w: 0.5 }), shirt(44, 60.5, 'a2'), F('light', rect(58, 60, 8, 6), { w: 0.5 }));
  return els;
}

export const EXTRA_MOTIFS: Motif[] = [
  // ===== Krimi & Esoterik
  {
    id: 'kristallkugel', name: 'Kristallkugel', cat: 'Krimi & Esoterik',
    els: [
      S(circ(50, 46, 33), { w: 0.4, dash: [1.2, 2.4] }),
      F('a3', rr(22, 86, 56, 7, 2.5)),
      F('a3', 'M30,86L36,72L64,72L70,86Z'),
      S('M38,79L62,79', { w: 0.5 }),
      F('a2', circ(50, 45, 28)),
      N('light', 'M30,52Q36,34 52,34Q62,34 66,42Q58,38 50,42Q40,46 30,52Z', { op: 0.55 }),
      S('M33,55Q42,40 56,44Q66,48 62,58', { s: 'light', w: 0.7 }),
      N('light', sparkle(44, 52, 3) + sparkle(58, 33, 2.2) + circ(52, 58, 0.9) + circ(38, 42, 0.8)),
      S('M34,30Q40,22 50,21', { s: 'light', w: 1.2 }),
      N('a4', sparkle(84, 18, 5) + sparkle(14, 26, 3.6) + sparkle(86, 64, 3)),
    ],
  },
  {
    id: 'tarotkarten', name: 'Tarotkarten', cat: 'Krimi & Esoterik',
    els: [
      F('a1', rr(36, 18, 28, 46, 3), { rot: [-20, 50, 92] }),
      S(rr(39, 21, 22, 40, 2), { s: 'light', w: 0.5, rot: [-20, 50, 92] }),
      S('M50,26L57,41L50,56L43,41Z', { s: 'light', w: 0.6, rot: [-20, 50, 92] }),
      F('light', rr(36, 18, 28, 46, 3), { rot: [20, 50, 92] }),
      S(rr(39, 21, 22, 40, 2), { w: 0.5, rot: [20, 50, 92] }),
      F('a2', 'M54,30A10,10 0 1,0 54,52A8,8 0 1,1 54,30Z', { w: 0.7, rot: [20, 50, 92] }),
      N('a4', star5(46, 36, 2), { rot: [20, 50, 92] }),
      F('light', rr(36, 16, 28, 46, 3)),
      S(rr(39, 19, 22, 40, 2), { w: 0.5 }),
      F('a4', circ(50, 37, 6), { w: 0.7 }),
      S(Array.from({ length: 12 }, (_, i) => {
        const a = (i / 12) * Math.PI * 2;
        return line(50 + Math.cos(a) * 8, 37 + Math.sin(a) * 8, 50 + Math.cos(a) * 11, 37 + Math.sin(a) * 11);
      }).join(''), { w: 0.5 }),
      T('XIX', 50, 54.5, 4, 'ink', { tracking: 0.2 }),
      S('M42,57L58,57', { w: 0.5 }),
    ],
  },
  {
    id: 'mond_sterne', name: 'Mond & Sterne', cat: 'Krimi & Esoterik',
    els: [
      F('a2', 'M58,10A38,38 0 1,0 90,66A30,30 0 1,1 58,10Z'),
      S('M30,40Q30,30 36,24', { s: 'light', w: 1 }),
      N('soft', circ(32, 56, 3) + circ(44, 74, 2.2) + circ(26, 70, 1.6), { op: 0.7 }),
      F('a4', star5(72, 26, 7), { w: 0.6 }),
      F('a1', star5(86, 44, 4.5), { w: 0.6 }),
      N('a4', sparkle(70, 82, 4) + sparkle(14, 18, 3)),
      N('ink', circ(84, 12, 1) + circ(92, 28, 0.8) + circ(60, 92, 0.9)),
    ],
  },
  {
    id: 'raeucherstaebchen', name: 'Räucherstäbchen', cat: 'Krimi & Esoterik',
    els: [
      S('M40,30Q34,24 40,18Q46,12 40,4M60,34Q66,28 60,22Q54,16 60,8', { w: 0.6, op: 0.8 }),
      S('M50,26Q46,20 50,14', { w: 0.5, op: 0.6 }),
      S('M46,80L40,32M54,80L60,36M50,80L50,28', { s: 'a3', w: 1.3 }),
      F('a4', circ(40, 31.5, 1.6), { w: 0.4 }), F('a4', circ(60, 35.5, 1.6), { w: 0.4 }), F('a4', circ(50, 27.5, 1.6), { w: 0.4 }),
      F('a1', 'M16,80Q50,72 84,80Q80,90 50,92Q20,90 16,80Z'),
      S('M24,84Q50,88 76,84', { s: 'light', w: 0.6 }),
      N('a2', circ(50, 79, 2.4)),
    ],
  },
  {
    id: 'esoterik_laden', name: 'Esoterik-Laden', cat: 'Krimi & Esoterik',
    els: (() => {
      const els: El[] = [S('M4,95L96,95', { w: 0.6 }), F('soft', rect(10, 12, 80, 83))];
      els.push(F('a1', rr(18, 16, 64, 13, 2)));
      els.push(T('ESOTERIK', 50, 25.5, 7.4, 'light', { tracking: 0.22 }));
      let awn = 'M12,33L88,33L92,45';
      const n = 8, w = 84 / n;
      for (let i = 0; i < n; i++) awn += `Q${92 - w * (i + 0.5)},${50} ${92 - w * (i + 1)},45`;
      els.push(F('a4', awn + 'Z'));
      let st = '';
      for (let i = 1; i < n; i += 2) st += poly([[12 + (76 / n) * i, 33], [12 + (76 / n) * (i + 1), 33], [8 + w * (i + 1), 45], [8 + w * i, 45]]);
      els.push(N('light', st, { op: 0.75 }));
      els.push(S(awn + 'Z', { w: 0.8 }));
      // Schaufenster bei Nacht mit Kristallkugel und Kerze
      els.push(F('ink', rect(16, 52, 44, 32), { op: 0.9 }));
      els.push(N('a2', circ(33, 70, 7)));
      els.push(F('a3', 'M27,80L39,80L37,76L29,76Z', { s: 'light', w: 0.4 }));
      els.push(N('light', rect(47, 70, 3, 9) + sparkle(48.5, 66, 2.4) + sparkle(24, 58, 1.6) + sparkle(54, 57, 1.4)));
      els.push(S(rect(16, 52, 44, 32), { w: 1 }));
      // Tür mit Mond
      els.push(F('a1', rect(66, 52, 18, 43)));
      els.push(F('a2', 'M77,60A5,5 0 1,0 77,70A4,4 0 1,1 77,60Z', { w: 0.5 }));
      els.push(N('ink', circ(70, 76, 1.2)));
      return els;
    })(),
  },

  // ===== Genua
  {
    id: 'kathedrale', name: 'Kathedrale San Lorenzo', cat: 'Genua',
    els: [
      F('soft', rect(14, 92, 72, 5), { w: 0.7 }),
      // Türme
      F('light', rect(8, 42, 14, 50), { w: 0.8 }),
      N('ink', stripes(8, 42, 14, 50, 3), { op: 0.8 }),
      S(rect(8, 42, 14, 50), { w: 0.8 }),
      F('light', rect(78, 22, 14, 70), { w: 0.8 }),
      N('ink', stripes(78, 34, 14, 58, 3), { op: 0.8 }),
      S(rect(78, 22, 14, 70), { w: 0.8 }),
      N('ink', rr(80.5, 25, 3, 7, 1.5) + rr(86.5, 25, 3, 7, 1.5)),
      F('a2', 'M77,22Q85,10 93,22Z', { w: 0.8 }),
      S('M85,12L85,7', { w: 0.7 }),
      // Fassade
      F('light', rect(22, 30, 56, 62)),
      N('ink', stripes(22, 30, 56, 62, 3), { op: 0.8 }),
      S(rect(22, 30, 56, 62)),
      F('light', 'M20,30L80,30L80,26L20,26Z', { w: 0.8 }),
      N('ink', poly([[24, 26], [26, 21], [28, 26]]) + poly([[72, 26], [74, 21], [76, 26]]) + poly([[48, 26], [50, 20], [52, 26]])),
      // Rosette
      F('light', circ(50, 44, 7.5)),
      S(Array.from({ length: 8 }, (_, i) => {
        const a = (i / 8) * Math.PI * 2;
        return line(50, 44, 50 + Math.cos(a) * 7, 44 + Math.sin(a) * 7);
      }).join('') + circ(50, 44, 2.5), { w: 0.5 }),
      // Portale (gotisch)
      F('light', 'M40,92L40,70Q50,52 60,70L60,92Z', { w: 0.8 }),
      F('ink', 'M43,92L43,72Q50,59 57,72L57,92Z'),
      F('light', 'M25,92L25,77Q31,66 37,77L37,92Z', { w: 0.8 }),
      F('ink', 'M27.5,92L27.5,78Q31,71 34.5,78L34.5,92Z'),
      F('light', 'M63,92L63,77Q69,66 75,77L75,92Z', { w: 0.8 }),
      F('ink', 'M65.5,92L65.5,78Q69,71 72.5,78L72.5,92Z'),
    ],
  },
  {
    id: 'dudelsackspieler', name: 'Dudelsackspieler', cat: 'Genua',
    els: [
      S('M18,94L82,94', { w: 0.6 }),
      // Bordunpfeifen
      S('M58,40L76,8M61,41L86,16M56,39L66,6', { w: 1.6 }),
      F('a3', circ(76, 8, 2.4), { w: 0.6 }), F('a3', circ(86, 16, 2.4), { w: 0.6 }), F('a3', circ(66, 6, 2.2), { w: 0.6 }),
      S('M70,20L74,26M80,24L84,30', { s: 'a4', w: 0.8 }),
      // Beine und Schuhe
      S('M41,74L40,90M52,74L53,90', { w: 1.8 }),
      F('ink', ell(37.5, 91, 4.5, 2.2)), F('ink', ell(55.5, 91, 4.5, 2.2)),
      // Umhang
      F('a1', 'M37,33Q46,28 55,33L64,75L28,75Z'),
      S('M46,34L46,74', { s: 'light', w: 0.5 }),
      // Sack unter dem Arm
      F('a4', blob(60, 47, 11, 8.5, 4, 0.1)),
      S('M53,44Q56,40 60,40', { w: 0.5 }),
      // Arme
      S('M40,38Q36,50 46,56M54,37Q66,42 62,52', { w: 1.5 }),
      // Spielpfeife
      S('M49,29L54,64', { w: 1.6 }),
      F('a3', 'M52.5,62L56,62L57.5,68L51.5,68Z', { w: 0.6 }),
      N('light', circ(51.5, 45, 0.7) + circ(52.2, 50, 0.7) + circ(52.9, 55, 0.7)),
      // Kopf mit Hut
      F('light', circ(46, 23, 7)),
      F('ink', ell(46, 17, 11, 2.6)),
      F('ink', 'M39.5,17L40.5,8Q46,4.5 51.5,8L52.5,17Z'),
      F('a4', 'M51,9Q58,4 60,-1Q54,3 50,8Z', { w: 0.5 }),
      S('M47,27Q50,28 52,27', { w: 0.5 }),
      F('ink', circ(49, 22, 0.9)),
    ],
  },
  {
    id: 'castello', name: 'Burg (Castello d’Albertis)', cat: 'Genua',
    els: [
      F('leaf', 'M-2,98Q30,80 50,84Q72,80 102,96L102,100L-2,100Z'),
      // Hauptbau
      F('a3', 'M16,86L16,50L66,50L66,86Z'),
      F('a3', battlement(15, 67, 44, 6, true)),
      N('ink', 'M24,66L24,58Q27,54 30,58L30,66ZM38,66L38,58Q41,54 44,58L44,66ZM52,66L52,58Q55,54 58,58L58,66Z'),
      F('ink', 'M37,86L37,74Q41,68 45,74L45,86Z'),
      S('M16,70L66,70', { w: 0.5 }),
      // Turm
      F('a1', rect(64, 26, 18, 60)),
      F('a1', battlement(62.5, 83.5, 19, 7, true)),
      N('ink', rr(70.5, 34, 5, 9, 2.5) + rr(70.5, 52, 5, 9, 2.5)),
      S('M64,46L82,46M64,66L82,66', { w: 0.5 }),
      // Fahne Genua (rotes Kreuz auf Weiß)
      S('M73,19L73,4', { w: 0.8 }),
      F('light', rect(73, 4, 12, 8), { w: 0.6 }),
      N('a4', rect(73, 7, 12, 2) + rect(78, 4, 2, 8)),
    ],
  },
  {
    id: 'porta_soprana', name: 'Porta Soprana (Stadttor)', cat: 'Genua',
    els: [
      S('M4,95L96,95', { w: 0.6 }),
      // Verbindungsmauer mit Spitzbogen
      F('soft', rect(32, 40, 36, 55)),
      F('ink', 'M41,95L41,66Q50,50 59,66L59,95Z'),
      S('M38,95L38,64Q50,44 62,64L62,95', { w: 0.6 }),
      F('soft', battlement(31, 69, 34, 6, false)),
      // Rundtürme
      F('a3', rect(12, 26, 22, 69)),
      F('a3', rect(66, 26, 22, 69)),
      F('a3', battlement(11, 35, 19, 7, false)),
      F('a3', battlement(65, 89, 19, 7, false)),
      S('M14,40Q23,42 32,40M14,56Q23,58 32,56M14,72Q23,74 32,72M68,40Q77,42 86,40M68,56Q77,58 86,56M68,72Q77,74 86,72', { w: 0.5 }),
      N('ink', rr(21, 46, 4, 8, 2) + rr(75, 46, 4, 8, 2) + rr(21.5, 78, 3, 6, 1.5) + rr(75.5, 78, 3, 6, 1.5)),
      // Wappen über dem Tor
      F('light', 'M46,42L54,42L54,48Q50,52 46,48Z', { w: 0.6 }),
      S('M50,43L50,49M47,45.5L53,45.5', { s: 'a4', w: 0.8 }),
    ],
  },
  { id: 'altstadt_gasse', name: 'Altstadtgasse (Caruggio)', cat: 'Genua', frame: 'circle', els: caruggioEls() },
  {
    id: 'pesto_moerser', name: 'Pesto-Mörser', cat: 'Genua',
    els: [
      F('a3', rr(42, 6, 13, 50, 6.5), { rot: [28, 50, 50] }),
      F('soft', rr(32, 86, 36, 6, 2)),
      F('light', 'M16,52L84,52Q82,82 50,87Q18,82 16,52Z'),
      S('M24,64Q50,72 76,64', { s: 'soft', w: 0.8 }),
      F('light', ell(50, 52, 34, 6.5)),
      N('leaf', ell(50, 52.5, 29, 4.5)),
      N('light', circ(42, 52, 0.9) + circ(55, 53, 0.8) + circ(60, 51.5, 0.7)),
      F('leaf', leaf([82, 70], -0.3, 16, 5.5), { w: 0.7 }),
      F('leaf', leaf([84, 74], 0.5, 13, 4.5), { w: 0.7 }),
      F('leaf', leaf([18, 74], Math.PI + 0.4, 14, 5), { w: 0.7 }),
      F('light', ell(12, 86, 4, 3), { w: 0.6 }), F('light', ell(88, 88, 2.4, 1.6), { w: 0.5 }),
    ],
  },

  // ===== Italien
  {
    id: 'moka', name: 'Moka-Kanne', cat: 'Dolce Vita',
    els: [
      S('M44,15Q41,12 44,9Q47,6 44,2M55,15Q52,12 55,9Q58,6 55,2', { w: 0.6 }),
      F('ink', 'M66,34L79,35Q84,36 83,42L77,58Q76,61 72,60L69,58L74,44Q75,40 70,40L66,40Z'),
      F('soft', 'M34,33L26,26L28,24L36,30Z', { w: 0.7 }),
      F('soft', 'M38,60L62,60L67,30L33,30Z'),
      S('M44,30L42,60M56,30L58,60', { w: 0.5 }),
      F('soft', 'M33,30L67,30L60,22L40,22Z'),
      F('ink', circ(50, 19.5, 3.2)),
      F('ink', rect(36, 60, 28, 3.5)),
      F('soft', 'M36,63.5L64,63.5L70,92L30,92Z'),
      S('M44,63.5L42,92M56,63.5L58,92', { w: 0.5 }),
      S('M38,70L36.5,86', { s: 'light', w: 1 }),
    ],
  },
  {
    id: 'turm_pisa', name: 'Schiefer Turm (Pisa)', cat: 'Italien',
    els: (() => {
      const r: [number, number, number] = [7, 50, 92];
      const els: El[] = [S('M10,93L90,93', { w: 0.6 }), N('soft', ell(52, 93, 22, 2.4))];
      els.push(F('light', rect(36, 18, 28, 74), { rot: r }));
      let arches = '';
      for (let lv = 0; lv < 6; lv++) {
        const y = 24 + lv * 11.3;
        for (let k = 0; k < 5; k++) {
          const x = 38.5 + k * 5;
          arches += `M${x},${y + 8}L${x},${y + 3}Q${x + 1.5},${y + 1} ${x + 3},${y + 3}L${x + 3},${y + 8}`;
        }
      }
      els.push(S(arches, { w: 0.4, rot: r }));
      let bands = '';
      for (let lv = 0; lv <= 6; lv++) bands += line(35, 23 + lv * 11.3, 65, 23 + lv * 11.3);
      els.push(S(bands, { w: 0.9, rot: r }));
      els.push(F('light', rect(41, 9, 18, 9), { rot: r }));
      els.push(S('M44,17L44,12Q45.5,10 47,12L47,17M53,17L53,12Q54.5,10 56,12L56,17', { w: 0.4, rot: r }));
      els.push(F('soft', rect(34, 86, 32, 6), { rot: r }));
      return els;
    })(),
  },
  {
    id: 'chianti', name: 'Chianti-Flasche', cat: 'Dolce Vita',
    els: [
      F('a4', rect(45, 6, 10, 6), { w: 0.8 }),
      F('leaf', 'M46,12L54,12L55,40L45,40Z'),
      F('leaf', circ(50, 64, 27)),
      S('M34,52Q36,44 42,41', { s: 'light', w: 1.1 }),
      F('a3', 'M23.5,66A27,27 0 0,0 76.5,66Z'),
      S('M27,72L73,72M30,78L70,78M35,84L65,84M42,89L58,89', { w: 0.5 }),
      S('M30,66L36,88M40,66L43,91M50,66L50,91M60,66L57,91M70,66L64,88', { w: 0.35 }),
      F('light', rr(38, 48, 24, 12, 2), { w: 0.6 }),
      S('M42,53L58,53M44,56.5L56,56.5', { w: 0.45 }),
      S('M45,40Q50,43 55,40', { s: 'a3', w: 1.2 }),
    ],
  },
  {
    id: 'ape', name: 'Ape (Dreirad)', cat: 'Unterwegs',
    els: [
      S('M2,82L98,82', { w: 0.5 }),
      F('a3', rect(8, 50, 48, 22)),
      S('M8,57L56,57M8,64L56,64', { w: 0.45 }),
      F('soft', rect(11, 38, 16, 12), { w: 0.7 }),
      F('soft', rect(29, 40, 14, 10), { w: 0.7 }),
      N('a2', circ(15, 37, 2.6) + circ(20, 36.5, 2.6) + circ(25, 37.2, 2.6) + circ(33, 39.5, 2.4) + circ(38, 39, 2.4)),
      S(circ(15, 37, 2.6) + circ(20, 36.5, 2.6) + circ(25, 37.2, 2.6) + circ(33, 39.5, 2.4) + circ(38, 39, 2.4), { w: 0.5 }),
      F('a1', 'M56,72L56,38Q56,28 66,28L78,28Q90,30 92,46L94,72Z'),
      F('light', 'M62,34L78,34Q86,36 87,46L62,46Z', { w: 0.8 }),
      S('M60,50L60,66', { w: 0.5 }),
      F('light', circ(91, 54, 2.6), { w: 0.6 }),
      F('ink', circ(80, 74, 7.5)), F('light', circ(80, 74, 3), { w: 0.5 }),
      F('ink', circ(26, 74, 7.5)), F('light', circ(26, 74, 3), { w: 0.5 }),
    ],
  },
  {
    id: 'zug', name: 'Regionalzug', cat: 'Unterwegs',
    els: [
      S('M0,84L100,84M0,88L100,88', { w: 0.6 }),
      S(Array.from({ length: 12 }, (_, i) => line(4 + i * 8.4, 84, 4 + i * 8.4, 88)).join(''), { w: 0.6 }),
      F('soft', 'M-2,26L22,26L22,84L-2,84Z'),
      F('ink', 'M4,84L4,46Q4,34 13,34Q22,34 22,46L22,84Z'),
      F('light', 'M14,78L14,40Q14,32 24,32L86,32Q96,32 96,44L96,78Z'),
      F('a1', 'M14,62L96,62L96,70L14,70Z'),
      F('water2', rect(26, 40, 14, 12), { w: 0.6 }), F('water2', rect(44, 40, 14, 12), { w: 0.6 }), F('water2', rect(62, 40, 14, 12), { w: 0.6 }),
      F('water2', 'M82,40L90,40Q93,41 93,45L93,52L82,52Z', { w: 0.6 }),
      S('M60,56L60,78M66,56L66,78', { w: 0.5 }),
      F('a4', rect(14, 70, 82, 3), { s: null }),
      F('ink', circ(32, 80, 3.6)), F('ink', circ(44, 80, 3.6)), F('ink', circ(72, 80, 3.6)), F('ink', circ(84, 80, 3.6)),
      F('a2', circ(91, 66, 1.8), { w: 0.5 }),
    ],
  },
  {
    id: 'pasta', name: 'Pasta', cat: 'Dolce Vita',
    els: [
      F('light', ell(50, 72, 42, 15)),
      F('soft', ell(50, 70, 31, 10), { w: 0.6 }),
      F('a3', 'M26,70Q24,56 40,54Q50,48 62,54Q76,56 74,70Q50,78 26,70Z'),
      S('M30,66Q40,58 52,62Q62,66 70,62M32,62Q44,54 56,58M36,70Q48,64 60,68Q66,70 70,67M40,58Q52,52 64,58', { w: 0.6 }),
      F('a4', blob(50, 58, 10, 5, 3, 0.18), { w: 0.6 }),
      F('leaf', leaf([52, 55], -0.5, 9, 3), { w: 0.5 }),
      F('soft', 'M70,48L86,8L89,9L74,50Z', { w: 0.7 }),
      S('M82,8L86,0M85,9L89,1M88,10L92,2', { w: 0.6 }),
      S('M78,26Q84,30 80,36Q76,40 82,44', { s: 'a3', w: 1.1 }),
    ],
  },
];
