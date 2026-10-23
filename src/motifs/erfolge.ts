// Motive für die Erfolge (Abzeichen). Gleicher Stil wie library.ts: Raster 0–100,
// Linien in ink, Flächen in Palettenfarben. Freigestellt (ohne Hintergrundfläche),
// damit sie auf jedem Abzeichen-Grund stehen – und auch als normale Motive nutzbar sind.
import type { El, FillKey, Motif } from './library';
import { circ, ell, rr, blob, wave } from './shapes';

const S = (d: string, o: Partial<El> = {}): El => ({ d, ...o });
const F = (f: FillKey, d: string, o: Partial<El> = {}): El => ({ d, f, ...o });
const N = (f: FillKey, d: string, o: Partial<El> = {}): El => ({ d, f, s: null, ...o });
const T = (text: string, x: number, y: number, size: number, f: FillKey, o: Partial<El> = {}): El => ({
  text, x, y, size, f, s: null, font: 'Josefin Sans', weight: 700, tracking: 0.04, ...o,
});

/** Gliedmaße mit Umriss: dicke Linie in ink, darüber etwas dünner in Farbe. */
function limb(d: string, w: number, f: FillKey): El[] {
  return [S(d, { w }), S(d, { s: f, w: w - 0.75 })];
}

/** Wolkig-flauschiger Umriss (Schafwolle, Staubwolke). */
function fluff(cx: number, cy: number, rx: number, ry: number, n: number, bump = 0.22): string {
  const pts: [number, number][] = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    pts.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]);
  }
  let d = `M${pts[0][0].toFixed(2)},${pts[0][1].toFixed(2)}`;
  for (let i = 0; i < n; i++) {
    const q = pts[(i + 1) % n];
    const ma = ((i + 0.5) / n) * Math.PI * 2;
    const k = 1 + bump;
    d += `Q${(cx + Math.cos(ma) * rx * k).toFixed(2)},${(cy + Math.sin(ma) * ry * k).toFixed(2)} ${q[0].toFixed(2)},${q[1].toFixed(2)}`;
  }
  return d + 'Z';
}

function heart(x: number, y: number, r: number): string {
  return `M${x},${y + r}C${x - r * 1.6},${y - r * 0.1} ${x - r * 0.9},${y - r * 1.3} ${x},${y - r * 0.45}C${x + r * 0.9},${y - r * 1.3} ${x + r * 1.6},${y - r * 0.1} ${x},${y + r}Z`;
}

function sheep(cx: number, cy: number, k: number): El[] {
  const els: El[] = [];
  // Beine
  els.push(S(`M${cx - 9 * k},${cy + 7 * k}L${cx - 9.5 * k},${cy + 17 * k}M${cx - 3 * k},${cy + 8 * k}L${cx - 3 * k},${cy + 17.5 * k}M${cx + 5 * k},${cy + 8 * k}L${cx + 5.5 * k},${cy + 17.5 * k}M${cx + 10 * k},${cy + 7 * k}L${cx + 11 * k},${cy + 17 * k}`, { w: 1.6 * k }));
  // Wolle
  els.push(F('light', fluff(cx, cy, 15 * k, 10 * k, 11, 0.18), { w: 0.8 }));
  els.push(S(`M${cx - 7 * k},${cy - 1 * k}q2,-2 4,0M${cx + 1 * k},${cy + 2 * k}q2,-2 4,0M${cx - 2 * k},${cy - 5 * k}q2,-2 4,0`, { w: 0.45, s: 'soft' }));
  // Kopf
  const hx = cx + 15 * k, hy = cy - 4 * k;
  els.push(F('ink', ell(hx - 1 * k, hy - 3.5 * k, 3.2 * k, 1.6 * k), { rot: [-25, hx - 1 * k, hy - 3.5 * k] }));
  els.push(F('ink', ell(hx + 2 * k, hy, 4.2 * k, 5.6 * k), { rot: [-20, hx + 2 * k, hy] }));
  els.push(F('light', fluff(hx, hy - 4.2 * k, 3.6 * k, 2.4 * k, 6, 0.3), { w: 0.5 }));
  els.push(N('light', circ(hx + 3 * k, hy - 0.4 * k, 0.9 * k)));
  return els;
}

const obstsalatEls: El[] = [
  // Inneres der Schale
  F('soft', 'M12,56Q50,44 88,56Q50,66 12,56Z', { w: 0.7 }),
  // Weintrauben
  F('a4', circ(30, 49, 4.2) + circ(36, 46, 4.2) + circ(34, 52, 4.2) + circ(28, 54, 4), { w: 0.7 }),
  N('light', circ(29, 47.6, 1) + circ(35, 44.6, 1), { op: 0.7 }),
  // Orangenscheibe (aufrecht)
  F('a2', circ(46, 41, 12), { w: 0.9 }),
  F('light', circ(46, 41, 9.6), { w: 0.4 }),
  N('a2', 'M46,41L46,32.5A8.5,8.5 0 0,1 53.4,36.8ZM46,41L54.4,42.5A8.5,8.5 0 0,1 50.4,48.4ZM46,41L45,49.5A8.5,8.5 0 0,1 38.5,45ZM46,41L37.6,40A8.5,8.5 0 0,1 41.5,33.6Z', { op: 0.85 }),
  N('a2', 'M46,41L54,36.4A8.5,8.5 0 0,1 54.5,41.8ZM46,41L49.6,49A8.5,8.5 0 0,1 45.8,49.5ZM46,41L38,44.4A8.5,8.5 0 0,1 37.5,39.5ZM46,41L42.2,33.2A8.5,8.5 0 0,1 45.6,32.5Z', { op: 0.55 }),
  F('light', circ(46, 41, 1.6), { s: null }),
  // Kiwi
  F('leaf', circ(64, 46, 10), { w: 0.9 }),
  N('light', circ(64, 46, 3.6), { op: 0.85 }),
  N('ink', [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => circ(64 + Math.cos(i * 0.628) * 5.4, 46 + Math.sin(i * 0.628) * 5.4, 0.7)).join('')),
  // Erdbeere
  F('a1', 'M74,50Q72,40 80,40Q88,40 86,50Q84,58 80,59Q76,58 74,50Z', { w: 0.8 }),
  F('leaf', 'M76,41L79,37L80,40.5L83,37L84,41Z', { w: 0.6 }),
  N('light', circ(77.5, 46, 0.6) + circ(81.5, 45, 0.6) + circ(79.5, 50, 0.6) + circ(83, 50, 0.6) + circ(78, 54, 0.6), { op: 0.9 }),
  // Bananenscheiben
  F('light', ell(22, 55, 5, 3), { w: 0.6 }),
  F('light', ell(56, 56, 5, 3), { w: 0.6 }),
  // Löffel
  F('soft', ell(85, 23, 4, 6.5), { w: 0.8, rot: [35, 85, 23] }),
  S('M81.5,28.5L68,52', { w: 1.6 }),
  // Schale (Vorderseite)
  F('a3', 'M10,56Q12,80 36,86L64,86Q88,80 90,56Q50,68 10,56Z'),
  S('M15,66Q50,76 85,66', { s: 'light', w: 0.6, dash: [1.6, 2.4] }),
  N('light', 'M17,60Q20,74 32,80Q22,70 21,61Z', { op: 0.35 }),
  F('a3', rr(38, 86, 24, 5, 2)),
];

const klammsprungEls: El[] = [
  // Felswände
  F('soft', 'M2,4L24,4L28,18L20,30L27,46L19,60L24,76L14,96L2,96Z'),
  S('M10,14L18,20M8,36L19,38M7,56L17,66M6,78L16,82', { w: 0.5 }),
  F('soft', 'M98,4L76,4L72,16L80,30L73,44L82,58L75,74L86,96L98,96Z'),
  S('M90,12L82,18M93,34L81,36M92,52L83,58M94,74L84,80', { w: 0.5 }),
  F('leaf', blob(23, 28, 4, 2.6, 3, 0.2), { w: 0.6 }),
  F('leaf', blob(77, 56, 4.5, 2.6, 5, 0.2), { w: 0.6 }),
  // Wasser
  F('water', 'M12,82Q50,76 88,82L90,96L10,96Z'),
  S(wave(18, 89, 8, 1.6, 2) + wave(58, 90, 8, 1.6, 3), { s: 'light', w: 0.6 }),
  // Spritzer
  F('water2', 'M38,82Q36,72 40,68Q42,76 44,80Q46,70 50,64Q52,72 54,80Q57,72 60,69Q63,74 62,82Q50,85 38,82Z', { w: 0.7 }),
  F('water2', circ(34, 66, 1.6) + circ(66, 64, 1.8) + circ(42, 60, 1.2) + circ(59, 58, 1.3), { w: 0.5 }),
  // Springer (Füße voran, Arme hoch)
  ...limb('M46.5,47L45,59M53.5,47L55.5,58.5', 2.6, 'light'),
  ...limb('M46,32L39,19M54,32L61,19', 2.4, 'light'),
  F('a1', 'M44.5,31Q50,29 55.5,31L54.5,45Q50,47.5 45.5,45Z'),
  F('a3', 'M45.3,44Q50,46.5 54.7,44L55,49Q50,51 45,49Z'),
  F('light', circ(50, 25, 5.4)),
  F('ink', 'M44.8,24Q45,19 50,19Q55,19 55.2,24Q53,21.6 50,21.8Q47,21.6 44.8,24Z'),
  N('ink', circ(48, 25.5, 0.8) + circ(52, 25.5, 0.8)),
  F('ink', ell(50, 28.8, 0.9, 0.8)),
  // Bewegungslinien
  S('M40,6L40,12M50,4L50,11M60,6L60,12', { w: 0.6, dash: [1.5, 1.8] }),
];

const schafeEls: El[] = [
  F('leaf', 'M4,86Q30,78 52,82Q74,78 96,86L96,92L4,92Z', { w: 0.7 }),
  S('M14,82l1,-4l1,4M70,80l1,-4l1,4M86,84l1,-4l1,4', { w: 0.5 }),
  // Hirtenstab
  S('M80,90L80,26Q80,14 70,14Q61,14 61,22Q61,26 65,26', { w: 2.4 }),
  S('M80,90L80,26Q80,14 70,14Q61,14 61,22Q61,26 65,26', { s: 'a2', w: 1.4 }),
  // Hinteres Schaf (kleiner)
  ...sheep(56, 54, 0.75),
  // Vorderes Schaf
  ...sheep(32, 64, 1),
  // Sterne der Zufriedenheit
  F('a2', 'M22,26l1.4,3.6l3.6,1.4l-3.6,1.4l-1.4,3.6l-1.4,-3.6l-3.6,-1.4l3.6,-1.4Z', { w: 0.5 }),
];

function stairs(): El[] {
  const els: El[] = [];
  const steps = 7;
  for (let i = steps - 1; i >= 0; i--) {
    const x = 8 + i * 11, y = 84 - i * 10.5;
    els.push(F('soft', 'M' + `${x},${y + 12}L${x},${y + 2}Q${x},${y} ${x + 2},${y}L${x + 22},${y}Q${x + 24},${y} ${x + 24},${y + 2}L${x + 24},${y + 12}Z`, { w: 0.9 }));
    els.push(S(`M${x + 2},${y + 2.6}L${x + 21},${y + 2.6}`, { s: 'light', w: 0.6 }));
    els.push(S(`M${x + 6 + (i % 3) * 3},${y + 5}l3,2.5M${x + 15 - (i % 2) * 4},${y + 7}l-2,3`, { w: 0.4 }));
  }
  return els;
}

const steinstufenEls: El[] = [
  ...stairs(),
  F('leaf', blob(10, 76, 5, 3, 4, 0.25), { w: 0.6 }),
  F('leaf', blob(90, 24, 5, 3, 7, 0.25), { w: 0.6 }),
  // Wanderer auf der 4. Stufe (Oberkante y = 52.5, x = 41–65)
  ...limb('M48,40L44.5,52M52,40L56,46L56.5,52', 2.4, 'a3'),
  F('ink', ell(44, 52.6, 3, 1.3) + ell(57, 52.6, 3, 1.3)),
  F('a2', rr(40.5, 24, 8, 13, 2.5)),
  F('a1', 'M45,23Q50,21 55,23L54,41L46,41Z'),
  ...limb('M54,26L59,34L57,40', 2, 'light'),
  S('M59,34L64,52', { w: 0.9 }),
  F('light', circ(50, 17, 4.8)),
  F('a4', 'M45,16Q45,10.5 50,10.5Q55,10.5 55,16Z'),
  S('M44,16L56.5,16', { w: 0.9 }),
  F('ink', circ(52, 17.5, 0.75)),
  // Schweißtropfen
  F('water2', 'M58,10Q60,13.5 58,15Q56,13.5 58,10Z', { w: 0.5 }),
  T('×1000', 22, 22, 9, 'ink', { font: 'Amatic SC', weight: 700, tracking: 0.02 }),
];

const hoehenmeterEls: El[] = [
  // Berghang
  F('leaf', 'M4,30Q16,22 30,26Q42,30 50,44Q58,60 70,70Q80,77 96,78L96,94L4,94Z'),
  // Meer + Strand
  F('water', 'M44,94L44,84Q70,79 96,82L96,94Z'),
  S(wave(56, 89, 7, 1.4, 5), { s: 'light', w: 0.6 }),
  F('a2', 'M38,94Q48,84 66,82Q80,80 96,82L96,85Q78,84 64,86Q52,88 46,94Z', { w: 0.7 }),
  // Serpentinenpfad
  S('M20,28Q34,30 26,38Q18,46 34,48Q48,50 38,58Q28,66 46,68Q60,70 52,76Q46,82 62,84', { s: 'light', w: 1.8, dash: [3, 2.4] }),
  // Kleiner Sonnenschirm unten
  S('M80,82L81,72', { w: 0.8 }),
  F('a1', 'M73,73Q80,64 88,72Q84,74 80.5,72.4Q77,74 73,73Z', { w: 0.7 }),
  // Höhenschild
  S('M18,30L18,16', { w: 1.4 }),
  F('a2', rr(4, 4, 30, 12, 1.6), { w: 0.9 }),
  T('400 m', 19, 13.4, 7.4, 'ink', { tracking: 0.06 }),
  // Pfeil nach unten
  F('a1', 'M84,22L92,22L92,36L97,36L88,46L79,36L84,36Z', { w: 0.8 }),
  // Sonne
  F('a2', circ(60, 16, 6), { w: 0.8 }),
  S('M60,5L60,7.5M60,24.5L60,27M49,16L51.5,16M68.5,16L71,16M52.2,8.2L54,10M66,22L67.8,23.8M52.2,23.8L54,22M66,10L67.8,8.2', { w: 0.7 }),
];

const entspanntEls: El[] = [
  S('M4,86L96,86', { w: 0.5 }),
  // Sonne
  F('a2', circ(80, 18, 8), { w: 0.8 }),
  S('M80,4L80,7M80,29L80,32M66,18L69,18M91,18L94,18M70,8L72.2,10.2M87.8,25.8L90,28M70,28L72.2,25.8M87.8,10.2L90,8', { w: 0.7 }),
  // Liege
  S('M24,72L19,86M82,72L87,86', { w: 1.3 }),
  S('M16,72L90,72', { w: 1.6 }),
  F('a1', 'M28,60L88,60Q92,60 92,64L92,65Q92,69 88,69L22,69Q18,69 19,65Z'),
  F('a1', 'M19,66L8.5,36Q7.5,32 11.5,31L15,30.4Q18.5,30 19.5,33.5L30,63Z'),
  N('light', 'M38,60.5L44,60.5L44,68.5L38,68.5ZM56,60.5L62,60.5L62,68.5L56,68.5ZM74,60.5L80,60.5L80,68.5L74,68.5Z'),
  N('light', 'M11.4,40.3L17.1,38.4L19.1,44.1L13.4,46ZM15.4,52L21.1,50L23.1,55.7L17.4,57.7Z'),
  S('M28,60L88,60Q92,60 92,64L92,65Q92,69 88,69L22,69Q18,69 19,65Z', { w: 0.8 }),
  S('M19,66L8.5,36Q7.5,32 11.5,31L15,30.4Q18.5,30 19.5,33.5L30,63Z', { w: 0.8 }),
  // Person (liegend)
  ...limb('M44,55L66,55L86,56', 3.4, 'light'),
  ...limb('M44,52L62,52.5L84,51', 3.2, 'light'),
  F('a3', 'M20,46Q22,40 30,41L46,48Q48,54 44,57L28,57Q20,54 20,46Z'),
  ...limb('M26,44Q32,32 22,28', 2.2, 'light'),
  F('light', circ(17, 34, 6)),
  F('a4', 'M11,32Q12,24 19,25Q24,26 23.5,31Q18,28 11,32Z'),
  F('ink', 'M14.5,33.5Q17,32.4 19.4,33.5L19,36Q16.8,37 14.8,36Z' + 'M20.5,33.5Q22.2,32.6 23,33.6L22.8,35.8Q21.6,36.4 20.6,35.7Z', { s: null }),
  S('M16,39.5Q18,40.5 20,39.5', { w: 0.5 }),
  // Getränk
  F('water2', 'M90,46L96,46L95,56L91,56Z', { w: 0.7 }),
  S('M94,46L97,40', { w: 0.6 }),
  F('a2', circ(91.5, 45.5, 2), { w: 0.5 }),
  // Zzz
  T('z', 30, 22, 8, 'ink', { font: 'Caveat' }),
  T('z', 36, 15, 10, 'ink', { font: 'Caveat' }),
  T('Z', 44, 7.5, 12, 'ink', { font: 'Caveat' }),
];

const hundEls: El[] = [
  S('M16,92L84,92', { w: 0.5 }),
  // Schwanz
  S('M64,84Q80,80 82,66', { w: 3 }),
  S('M64,84Q80,80 82,66', { s: 'a2', w: 2.2 }),
  // Körper sitzend
  F('a2', 'M36,54Q28,72 30,90L70,90Q73,72 64,54Z'),
  F('light', 'M42,56Q50,62 58,56L56,78Q50,82 44,78Z', { s: null }),
  F('a2', ell(39, 89, 7, 3.6) + ell(61, 89, 7, 3.6)),
  S('M36,88L36,91M40,88L40,91M58,88L58,91M62,88L62,91', { w: 0.4 }),
  // Kopf
  F('a2', ell(50, 42, 16, 14)),
  F('ink', 'M35,32Q26,36 28,52Q31,58 36,52Q38,44 38,36Z'),
  F('ink', 'M65,32Q74,36 72,52Q69,58 64,52Q62,44 62,36Z'),
  F('light', ell(50, 49, 8, 6), { w: 0.6 }),
  F('ink', ell(50, 45.5, 3.2, 2.2)),
  S('M50,47.5L50,51M46,51Q50,54 54,51', { w: 0.6 }),
  F('a1', 'M48,52.5Q48,58 50,58Q52,58 52,52.5Z', { w: 0.5 }),
  // Augen geschlossen (genießt)
  S('M41,39Q44,41.5 47,39M53,39Q56,41.5 59,39', { w: 0.8 }),
  F('a4', ell(40, 44, 2.4, 1.4) + ell(60, 44, 2.4, 1.4), { s: null, op: 0.55 }),
  // Hand von oben rechts
  F('a3', 'M98,4L84,14L90,24L100,16Z'),
  F('light', 'M86,16Q74,16 64,24Q56,30 60,33Q64,35 72,29L70,32Q68,35 72,35L80,30Q90,26 90,22Z'),
  S('M66,27.6L72,24M68,31L75,26.5', { w: 0.45 }),
  // Herzen
  F('a1', heart(22, 22, 5), { w: 0.7 }),
  F('a1', heart(31, 12, 3.2), { w: 0.6 }),
  S('M78,38Q82,40 84,36M80,44Q85,45 86,40', { w: 0.6 }),
];

const wildschweinEls: El[] = [
  // Staubwolken
  F('soft', fluff(12, 76, 8, 5, 7, 0.3), { w: 0.6 }),
  F('soft', fluff(22, 84, 6, 4, 6, 0.3), { w: 0.6 }),
  S('M2,52L12,52M4,60L14,60M2,44L10,44', { w: 0.7 }),
  S('M14,90L94,90', { w: 0.5 }),
  // Hinterbeine
  S('M30,64L28,88M40,66L42,88', { w: 3.4 }),
  // Körper
  N('light', 'M16,54Q14,38 30,34Q46,28 64,32Q74,34 80,42L90,48Q95,52 92,58L84,62Q78,70 66,70L32,70Q18,68 16,54Z'),
  N('ink', 'M16,54Q14,38 30,34Q46,28 64,32Q74,34 80,42L90,48Q95,52 92,58L84,62Q78,70 66,70L32,70Q18,68 16,54Z', { op: 0.62 }),
  S('M16,54Q14,38 30,34Q46,28 64,32Q74,34 80,42L90,48Q95,52 92,58L84,62Q78,70 66,70L32,70Q18,68 16,54Z'),
  // Borstenkamm
  F('ink', 'M24,37L27,28L31,34L35,25L39,32L43,24L47,31L51,24L55,31L59,25L62,32L66,28L68,34Z'),
  S('M28,50l4,3M36,56l4,2M48,58l5,1M58,52l4,2', { s: 'light', w: 0.5, op: 0.6 }),
  // Vorderbeine
  S('M60,68L62,88M70,66L74,87', { w: 3.4 }),
  F('ink', ell(28, 89, 3, 1.5) + ell(42.5, 89, 3, 1.5) + ell(62.5, 89, 3, 1.5) + ell(74.5, 88.5, 3, 1.5)),
  // Ohr
  F('soft', 'M66,34L70,24L74,36Z', { w: 0.8 }),
  // Rüssel
  F('a4', ell(93, 53, 2.6, 4.6), { w: 0.8 }),
  N('ink', ell(92.4, 51.4, 0.6, 1) + ell(92.6, 54.8, 0.6, 1)),
  // Hauer
  F('light', 'M86,58Q90,60 90,52Q92,58 88,62Z', { w: 0.6 }),
  // Auge (wütend)
  F('light', circ(79, 44, 2.6), { w: 0.5 }),
  N('a1', circ(79.4, 44.4, 1.3)),
  S('M74,40L83,42.5', { w: 1 }),
  // Ringelschwanz
  S('M16,46Q8,44 10,38Q13,34 15,39', { w: 0.9 }),
  // Überlebt: Schild mit Häkchen
  F('a3', 'M46,4L60,8L60,16Q60,24 46,28Q32,24 32,16L32,8Z', { w: 0.9 }),
  S('M39,15L44.5,20L53.5,10', { s: 'light', w: 1.6 }),
];

// Zweite Fassung: Das Wildschwein schnüffelt am Baum, der Wanderer hat sich auf den Ast gerettet.

/** Verschiebt/skaliert handgeschriebene Pfade mit absoluten Koordinaten (nur „x,y“-Paare, keine Bögen). */
function xf(d: string, k: number, ox: number, oy: number): string {
  return d.replace(/(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/g, (_, x, y) => `${+(ox + +x * k).toFixed(2)},${+(oy + +y * k).toFixed(2)}`);
}

function boar2(k: number, ox: number, oy: number): El[] {
  const P = (d: string) => xf(d, k, ox, oy);
  const X = (x: number) => ox + x * k, Y = (y: number) => oy + y * k;
  const body = P('M10,66Q7,52 18,46Q30,39 42,36Q51,35 55,41Q60,48 66,55L74,63Q78,67 76,71L69,73Q61,76 55,72Q48,77 40,76L22,76Q12,75 10,66Z');
  return [
    S(P('M18,74L17,88M29,75L30,88'), { w: 3.4 * k }),
    N('light', body),
    N('ink', body, { op: 0.6 }),
    S(body),
    F('ink', P('M20,46L22,40L25,44L28,37L31,42L34,35L37,40L40,33L43,38L46,33L48,38L51,35L52,40Z')),
    S(P('M22,58L27,61M32,64L37,66M44,62L49,63'), { s: 'light', w: 0.5, op: 0.6 }),
    S(P('M56,72L57,88M64,72L66,88'), { w: 3.4 * k }),
    F('ink', [[17, 89], [30.5, 89], [57.5, 89], [66.5, 89]].map(([x, y]) => ell(X(x), Y(y), 3 * k, 1.4 * k)).join('')),
    F('soft', P('M48,41L50,31L55.5,39Z'), { w: 0.8 }),
    F('a4', ell(X(76.2), Y(68), 1.8 * k, 3.2 * k), { w: 0.7, rot: [-35, X(76.2), Y(68)] }),
    F('light', P('M69,71Q73,72 74,66Q75,72 70,74Z'), { w: 0.5 }),
    F('light', circ(X(61), Y(51), 1.8 * k), { w: 0.4 }),
    N('ink', circ(X(61.6), Y(50.4), 0.9 * k)),
    S(P('M10,62Q4,60 5,54'), { w: 0.8 }),
    F('ink', P('M5,54L3,50L7,52Z')),
  ];
}

function climber(k: number, ox: number, oy: number): El[] {
  const P = (d: string) => xf(d, k, ox, oy);
  const X = (x: number) => ox + x * k, Y = (y: number) => oy + y * k;
  return [
    ...limb(P('M67,36L65,45L66,49M71,36L72,45L74,49'), 2.2 * k, 'a3'),
    F('ink', ell(X(66), Y(49.5), 2.2 * k, 1.1 * k) + ell(X(74.5), Y(49.5), 2.2 * k, 1.1 * k)),
    F('a1', P('M65,27Q69,25.5 73,27L73,36L65,36Z')),
    ...limb(P('M73,29L78,33M65,29L61,33'), 1.8 * k, 'light'),
    F('light', circ(X(69), Y(22), 4 * k)),
    F('a2', P('M64.6,21.5Q65,17 69,17Q73,17 73.4,21.5Z')),
    S(P('M63.5,21.5L74.5,21.5'), { w: 0.8 }),
    N('ink', circ(X(67.6), Y(22.6), 0.6 * k) + circ(X(70.4), Y(22.6), 0.6 * k) + ell(X(69), Y(25), 0.8 * k, 0.9 * k)),
    F('water2', P('M76,15Q77.6,17.6 76,19Q74.4,17.6 76,15Z'), { w: 0.4 }),
  ];
}

const wildschweinBaumEls: El[] = [
  S('M3,90L97,90', { w: 0.5 }),
  F('leaf', blob(12, 90, 7, 2.6, 2, 0.3), { w: 0.6 }),
  // Baum mit Ast
  F('soft', 'M74,90L76,44Q76,34 73,24L87,24Q85,36 86,46L89,90Z'),
  S('M80,56Q82,60 80,64M82,74Q80,78 82,82', { w: 0.5 }),
  F('leaf', blob(80, 16, 19, 14, 6, 0.15)),
  F('leaf', blob(62, 24, 10, 7, 9, 0.2)),
  S('M74,12Q77,10 80,12M86,20Q89,18 92,20M80,26Q83,24 86,26', { w: 0.5 }),
  F('soft', 'M77,43Q66,40 52,41L52,37Q66,35 77,37Z'),
  // Wanderer sitzt auf dem Ast
  ...climber(1.08, -10, 0.4),
  T('!', 50, 20, 11, 'a1', { weight: 700, tracking: 0 }),
  // Schnüffellinien
  S('M64,64Q66,62 64,60Q62,58 64,56M68,66Q70,64 68,62Q66,60 68,58', { w: 0.6 }),
  // Wildschwein, etwas kleiner, mit Abstand zum Stamm
  ...boar2(0.8, -2.4, 17.8),
];

const parkhausEls: El[] = [
  S('M2,92L98,92', { w: 0.5 }),
  // Gebäude
  F('soft', 'M8,92L8,30L62,30L62,92Z'),
  F('ink', 'M12,38L58,38L58,48L12,48Z' + 'M12,56L58,56L58,66L12,66Z' + 'M12,74L58,74L58,84L12,84Z', { op: 0.82 }),
  S('M8,52L62,52M8,70L62,70M8,88L62,88', { w: 0.7 }),
  S('M24,38L24,48M40,38L40,48M24,56L24,66M40,56L40,66M24,74L24,84M40,74L40,84', { s: 'soft', w: 0.9 }),
  // Kleine Autos drinnen
  N('a1', rr(14, 43, 7, 4, 1.2)),
  N('a2', rr(42, 61, 7, 4, 1.2)),
  N('a3', rr(28, 79, 7, 4, 1.2)),
  // Rampe hinaus
  F('soft', 'M62,92L62,84L96,92Z', { w: 0.8 }),
  // Auto fährt hinaus
  F('a1', 'M66,84L66,79Q66,77 68,76.6L71,76L74,72Q75,71 77,71L84,71Q86,71 87,73L89,76.5L91,77Q93,77.6 93,80L93,84Z', { w: 0.8, rot: [13, 79, 80] }),
  F('light', 'M75,76L76.5,73L80,73L80,76Z' + 'M82,76L82,73L85.5,73L87,76Z', { w: 0.5, rot: [13, 79, 80] }),
  F('ink', circ(71, 85.8, 3) + circ(87, 89.5, 3)),
  // P-Schild
  S('M80,40L80,64', { w: 1.4 }),
  F('a3', rr(66, 10, 28, 30, 4), { w: 1 }),
  S(rr(68.5, 12.5, 23, 25, 2.6), { s: 'light', w: 0.6 }),
  T('P', 80, 34, 23, 'light', { tracking: 0 }),
  // Ausfahrt-Pfeil
  F('leaf', 'M66,48L84,48L84,44L94,52L84,60L84,56L66,56Z', { w: 0.8 }),
  // Erleichterungs-Funken
  F('a2', 'M28,14l1.4,3.6l3.6,1.4l-3.6,1.4l-1.4,3.6l-1.4,-3.6l-3.6,-1.4l3.6,-1.4Z', { w: 0.5 }),
  F('a2', 'M44,6l1,2.6l2.6,1l-2.6,1l-1,2.6l-1,-2.6l-2.6,-1l2.6,-1Z', { w: 0.5 }),
];

export const ERFOLG_MOTIFS: Motif[] = [
  { id: 'obstsalat', name: 'Obstsalat', cat: 'Erfolge', els: obstsalatEls },
  { id: 'klammsprung', name: 'Sprung in die Klamm', cat: 'Erfolge', els: klammsprungEls },
  { id: 'schafe', name: 'Schafe hüten', cat: 'Erfolge', els: schafeEls },
  { id: 'steinstufen', name: 'Steinstufen', cat: 'Erfolge', els: steinstufenEls },
  { id: 'hoehenmeter', name: '400 Höhenmeter zum Strand', cat: 'Erfolge', els: hoehenmeterEls },
  { id: 'entspannt', name: 'Entspannt auf der Liege', cat: 'Erfolge', els: entspanntEls },
  { id: 'hund', name: 'Hund streicheln', cat: 'Erfolge', els: hundEls },
  { id: 'wildschwein', name: 'Horst (Wildschwein, Original)', cat: 'Erfolge', els: wildschweinEls },
  { id: 'wildschwein_baum', name: 'Wildschwein am Baum', cat: 'Erfolge', els: wildschweinBaumEls },
  { id: 'parkhaus', name: 'Parkhaus-Ausfahrt', cat: 'Erfolge', els: parkhausEls },
];
