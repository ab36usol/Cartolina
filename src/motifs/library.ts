// Motiv-Bibliothek: selbst gezeichnete Strichzeichnungen im einheitlichen Stil.
// Koordinatensystem 0–100. Linien in "ink", Flächen in Palettenfarben (a1–a4, soft, light, bg).
import { circ, ell, rect, rr, poly, line, spline, blob, wave, quadAt, leaf, prng } from './shapes';
import { EXTRA_MOTIFS } from './extra';
import { ERFOLG_MOTIFS } from './erfolge';

export type FillKey = 'bg' | 'ink' | 'a1' | 'a2' | 'a3' | 'a4' | 'soft' | 'light' | 'leaf' | 'water' | 'water2';

export interface El {
  d?: string;
  /** Füllfarbe */
  f?: FillKey;
  /** Linienfarbe (Standard: ink), null = keine Linie */
  s?: FillKey | null;
  /** Linienstärke-Faktor */
  w?: number;
  dash?: number[];
  /** Drehung [Grad, cx, cy] */
  rot?: [number, number, number];
  op?: number;
  // Text-Element
  text?: string;
  x?: number;
  y?: number;
  size?: number;
  font?: string;
  weight?: number;
  tracking?: number;
}

export interface Motif {
  id: string;
  name: string;
  cat: string;
  els: El[];
  /** Szenen werden in einen Kreis gesetzt (einheitlicher "Badge"-Look) */
  frame?: 'circle';
  flip?: boolean;
}

// Kurzschreibweisen
const S = (d: string, o: Partial<El> = {}): El => ({ d, ...o });
const F = (f: FillKey, d: string, o: Partial<El> = {}): El => ({ d, f, ...o });
const N = (f: FillKey, d: string, o: Partial<El> = {}): El => ({ d, f, s: null, ...o });
const T = (text: string, x: number, y: number, size: number, f: FillKey, o: Partial<El> = {}): El => ({
  text, x, y, size, f, s: null, font: 'Josefin Sans', weight: 700, tracking: 0.12, ...o,
});

function ribbon(x0: number, y: number, seg: number, amp: number, count: number, th: number): string {
  let d = wave(x0, y, seg, amp, count);
  d += `l0,${th}q${-seg / 2},${-amp} ${-seg},0`;
  for (let i = 1; i < count; i++) d += `t${-seg},0`;
  return d + 'Z';
}

// ---------------------------------------------------------------- Anreise / Abreise

const autoEls: El[] = [
  S('M2,77L98,77', { w: 0.5 }),
  F('a1', 'M8,67L8,57Q8,52 13,51L27,48L37,36Q39,34 43,34L67,34Q71,34 73,37L82,48L89,50Q93,51 93,57L93,67Z'),
  F('light', 'M40,47L46,38L56,38L56,47Z', { w: 0.8 }),
  F('light', 'M60,47L60,38L68,38Q70,38 71,40L76,47Z', { w: 0.8 }),
  S('M58,50L58,64M36,50L36,64', { w: 0.6 }),
  S('M61,53L65,53M39,53L43,53', { w: 0.7 }),
  F('a2', rr(88, 53, 5, 4, 1), { w: 0.7 }),
  F('a4', rr(8, 54, 3.5, 5, 1), { w: 0.7 }),
  S('M5,63L10,63M91,63L96,63', { w: 1.1 }),
  S('M38,34L38,30M68,34L68,30M33,30L73,30', { w: 0.9 }),
  F('a3', rr(39, 17, 21, 13, 2)),
  F('a2', rr(60, 21, 11, 9, 2)),
  S('M46,17L46,30M53,17L53,30', { w: 0.6 }),
  S('M47,17L47,14.5Q47,13 48.5,13L51,13Q52.5,13 52.5,14.5L52.5,17', { w: 0.6 }),
  F('ink', circ(28, 67, 9)),
  F('light', circ(28, 67, 3.8), { w: 0.6 }),
  F('ink', circ(74, 67, 9)),
  F('light', circ(74, 67, 3.8), { w: 0.6 }),
];

const serpentinenRoad = 'M38,100C70,96 78,86 64,80C50,74 30,76 38,66C46,58 66,62 66,52C66,44 54,46 56,38';

// ---------------------------------------------------------------- Bausteine Häuser

function windowShutters(x: number, y: number, w: number, h: number): El[] {
  const els: El[] = [
    S(`M${x - 3},${y - 3.5}L${x + w + 3},${y - 3.5}`, { w: 0.8 }),
    F('light', rect(x - 1.6, y - 1.6, w + 3.2, h + 3.2), { w: 0.5 }),
    F('a3', rect(x, y, w / 2, h), { w: 0.7 }),
    F('a3', rect(x + w / 2, y, w / 2, h), { w: 0.7 }),
  ];
  let d = '';
  for (let k = 1; k < 5; k++) {
    const yy = y + (h * k) / 5;
    d += `M${x + 1},${yy}L${x + w / 2 - 1},${yy}M${x + w / 2 + 1},${yy}L${x + w - 1},${yy}`;
  }
  els.push(S(d, { w: 0.35 }));
  return els;
}

function steilkuesteEls(): El[] {
  const els: El[] = [
    N('light', rect(0, 0, 100, 100)),
    F('a2', circ(78, 20, 6), { w: 0.7 }),
    F('soft', 'M-2,100L-2,62Q8,56 16,60L26,66L40,62L54,72L68,68L82,76L102,70L102,100Z'),
  ];
  const houses: [number, number, number, number, FillKey, boolean][] = [
    [4, 12, 36, 66, 'a1', true], [16, 10, 28, 66, 'a2', false], [26, 12, 33, 66, 'a3', false],
    [38, 10, 24, 68, 'a4', true], [48, 12, 31, 74, 'a1', false], [60, 10, 38, 72, 'a2', true],
    [10, 12, 48, 80, 'a3', false], [22, 11, 44, 80, 'a4', true], [33, 12, 52, 82, 'a2', false],
    [45, 11, 46, 82, 'a3', true], [56, 12, 52, 82, 'a4', false], [68, 10, 56, 82, 'a1', false],
  ];
  for (const [x, w, top, bot, f, gable] of houses) {
    els.push(F(f, rect(x, top, w, bot - top), { w: 0.8 }));
    if (gable) els.push(F('soft', poly([[x - 1, top], [x + w / 2, top - 5], [x + w + 1, top]]), { w: 0.8 }));
    else els.push(S(line(x - 0.8, top, x + w + 0.8, top), { w: 1.3 }));
    let d = '';
    for (let yy = top + 3.5; yy < bot - 5; yy += 7) {
      d += rect(x + 2.2, yy, 2, 3.2) + rect(x + w - 4.2, yy, 2, 3.2);
    }
    els.push(N('ink', d));
  }
  // Kirchturm (Vernazza)
  els.push(F('light', rect(80, 34, 9, 50), { w: 0.8 }));
  els.push(F('a1', poly([[79, 34], [80, 28], [89, 28], [90, 34]]), { w: 0.8 }));
  els.push(F('soft', 'M80,28L84.5,19L89,28Z', { w: 0.8 }));
  els.push(N('ink', rr(83.3, 38, 2.4, 4, 1.2) + rr(83.3, 50, 2.4, 4, 1.2)));
  // Meer + Boote
  els.push(F('water', 'M-2,84L102,84L102,102L-2,102Z', { w: 0.8 }));
  els.push(S(wave(6, 91, 8, 2, 3) + wave(58, 95, 8, 2, 4), { s: 'light', w: 0.6 }));
  els.push(F('a4', 'M34,88L48,88Q46,92.5 43,92.5L38,92.5Q35,92 34,88Z', { w: 0.7 }));
  els.push(F('a2', 'M62,87L74,87Q72.5,91 70,91L66,91Q63,90.5 62,87Z', { w: 0.7 }));
  return els;
}

function fassadeEls(): El[] {
  const els: El[] = [
    F('a2', rect(20, 20, 60, 74)),
    F('a1', 'M16,20L84,20L82,13L18,13Z'),
    S('M20,24.5L80,24.5', { w: 0.5 }),
  ];
  for (const y of [32, 52]) for (const x of [27, 44, 61]) els.push(...windowShutters(x, y, 12, 14));
  els.push(...windowShutters(27, 74, 12, 14), ...windowShutters(61, 74, 12, 14));
  // Balkon
  let rail = 'M40,61L60,61';
  for (let x = 41; x <= 59; x += 3) rail += `M${x},61L${x},67`;
  els.push(S(rail, { w: 0.5 }), F('light', rect(39, 67, 22, 2), { w: 0.6 }));
  // Tür
  els.push(F('ink', 'M44.5,94L44.5,79Q50,72 55.5,79L55.5,94Z'));
  // Blumen auf dem Balkon
  els.push(N('a4', circ(43, 59.5, 1.6) + circ(47, 59, 1.6) + circ(53, 59.3, 1.6) + circ(57, 59.6, 1.6)));
  els.push(S('M14,94L86,94', { w: 0.7 }));
  return els;
}

// ---------------------------------------------------------------- Pflanzen

function palmeEls(): El[] {
  return [
    S('M30,93L76,93', { w: 0.6 }),
    F('a3', 'M47,93Q43,68 53,38L58,38Q51,68 56,93Z'),
    S('M47.5,84Q51,85 55.5,83.5M47,74Q50.5,75.5 55,73.5M47.8,64Q51,65.5 55,63.5M49,54Q52,55.5 55.5,53.5M50.8,45Q53.5,46.5 56.5,44.5', { w: 0.5 }),
    F('leaf', 'M55,37Q38,20 13,27Q36,27 55,37Z', { w: 0.8 }),
    F('a1', 'M55,37Q32,33 18,54Q36,38 55,37Z', { w: 0.8 }),
    F('leaf', 'M55,37Q53,15 37,6Q50,22 55,37Z', { w: 0.8 }),
    F('a1', 'M55,37Q68,11 87,14Q66,21 55,37Z', { w: 0.8 }),
    F('leaf', 'M55,37Q79,29 91,47Q74,36 55,37Z', { w: 0.8 }),
    F('a1', 'M55,37Q68,44 71,61Q60,44 55,37Z', { w: 0.8 }),
    F('a3', circ(52, 40, 2.6), { w: 0.6 }),
    F('a3', circ(58, 41, 2.6), { w: 0.6 }),
  ];
}

function zypresseEls(): El[] {
  return [
    S('M30,95L70,95', { w: 0.6 }),
    S('M50,88L50,95', { w: 1.2 }),
    F('leaf', 'M50,4Q61,20 62,46Q64,72 55,88L45,88Q36,72 38,46Q39,20 50,4Z'),
    S('M50,14Q47,22 49,28M54,26Q51,34 53,40M46,36Q43,44 46,50M55,50Q52,58 55,64M45,60Q42,68 46,74M52,72Q50,78 52,84', { w: 0.6, s: 'light' }),
    F('leaf', 'M28,95Q20,80 26,66Q32,80 30,95Z', { w: 0.7 }),
    F('leaf', 'M72,95Q80,82 76,70Q70,82 70,95Z', { w: 0.7 }),
  ];
}

function olivenzweigEls(): El[] {
  const a: [number, number] = [12, 90], c: [number, number] = [36, 52], b: [number, number] = [90, 12];
  const els: El[] = [S(`M${a[0]},${a[1]}Q${c[0]},${c[1]} ${b[0]},${b[1]}`, { w: 1.1 })];
  const leaves: El[] = [];
  let side = 1;
  for (let t = 0.12; t <= 0.95; t += 0.1) {
    const { p, ang } = quadAt(a, c, b, t);
    const la = ang + side * 0.75;
    leaves.push(F('leaf', leaf(p, la, 19 - t * 6, 4.3), { w: 0.7 }));
    side = -side;
  }
  const tip = quadAt(a, c, b, 0.99);
  leaves.push(F('leaf', leaf(tip.p, tip.ang, 13, 3.6), { w: 0.7 }));
  els.push(...leaves);
  for (const t of [0.3, 0.55, 0.78]) {
    const { p, ang } = quadAt(a, c, b, t);
    const ox = p[0] + Math.cos(ang + 1.9) * 9, oy = p[1] + Math.sin(ang + 1.9) * 9;
    els.push(S(line(p[0], p[1], ox, oy), { w: 0.5 }));
    els.push(F('a3', ell(ox + 1, oy + 3.5, 3.4, 4.3), { w: 0.7 }));
  }
  return els;
}

function weinterrassenEls(): El[] {
  const els: El[] = [
    N('light', rect(0, 0, 100, 100)),
    F('a2', circ(24, 22, 6), { w: 0.7 }),
    F('soft', 'M-2,102L-2,70Q40,30 102,20L102,102Z'),
  ];
  const walls: [[number, number], [number, number], [number, number]][] = [
    [[-2, 94], [50, 76], [102, 68]],
    [[-2, 76], [52, 56], [102, 48]],
    [[22, 58], [60, 38], [102, 30]],
  ];
  walls.forEach(([a, c, b]) => {
    // Trockenmauer: Band mit Steinfugen
    els.push(F('a3', `M${a[0]},${a[1]}Q${c[0]},${c[1]} ${b[0]},${b[1]}L${b[0]},${b[1] + 4}Q${c[0]},${c[1] + 4} ${a[0]},${a[1] + 4}Z`, { w: 0.8 }));
    let stones = '';
    for (let t = 0.03; t < 1; t += 0.06) {
      const { p } = quadAt(a, c, b, t);
      stones += line(p[0], p[1] + 0.6, p[0], p[1] + 3.4);
    }
    els.push(S(stones, { w: 0.35 }));
    // Rebzeilen auf der Terrasse
    let posts = '';
    let leaves = '';
    for (let t = 0.07; t < 0.97; t += 0.09) {
      const { p } = quadAt(a, c, b, t);
      posts += line(p[0], p[1] - 0.4, p[0], p[1] - 7);
      leaves += blob(p[0], p[1] - 7.5, 2.8, 2.3, Math.round(t * 100), 0.15, 7);
    }
    els.push(S(posts, { w: 0.5 }));
    els.push(F('leaf', leaves, { w: 0.5 }));
  });
  return els;
}

// ---------------------------------------------------------------- Fingerabdruck (generiert)

function fingerprintEls(): El[] {
  const r = prng(11);
  let d = '';
  const cx = 50, cy = 46;
  for (let i = 0; i < 12; i++) {
    const rx = 3 + i * 3.25, ry = 5 + i * 3.7;
    const open = i > 4;
    const a0 = open ? Math.PI * 0.82 : r() * Math.PI * 2;
    const a1 = open ? Math.PI * 2.18 : a0 + Math.PI * 2 - (0.5 + r() * 0.6);
    const pts: [number, number][] = [];
    for (let a = a0; a <= a1; a += 0.12) {
      const wob = 1 + Math.sin(a * 3 + i) * 0.015;
      pts.push([cx + Math.cos(a) * rx * wob + i * 0.25, cy + Math.sin(a) * ry * wob]);
    }
    if (open) {
      // Linien laufen seitlich nach unten aus
      const last = pts[pts.length - 1], first = pts[0];
      pts.push([last[0] + 1, last[1] + 8 + i * 0.6]);
      pts.unshift([first[0] - 1, first[1] + 8 + i * 0.6]);
    }
    // kleine Unterbrechungen
    const cut = Math.floor(r() * pts.length);
    const seg1 = pts.slice(0, cut), seg2 = pts.slice(Math.min(pts.length, cut + 2));
    if (seg1.length > 1) d += spline(seg1);
    if (seg2.length > 1) d += spline(seg2);
  }
  for (let k = 0; k < 4; k++) {
    const y = 84 + k * 3.4;
    const hw = 34 - k * 7;
    d += `M${50 - hw},${y - 3}Q50,${y + 1.5} ${50 + hw},${y - 3}`;
  }
  return [S(d, { w: 0.62 })];
}

// ---------------------------------------------------------------- Bibliothek

export const MOTIFS: Motif[] = [
  // ===== Unterwegs
  { id: 'auto', name: 'Auto mit Dachgepäck', cat: 'Unterwegs', els: autoEls },
  { id: 'auto_heim', name: 'Auto (Heimfahrt)', cat: 'Unterwegs', els: autoEls, flip: true },
  {
    id: 'serpentinen', name: 'Alpen-Serpentinen', cat: 'Unterwegs', frame: 'circle',
    els: [
      N('light', rect(0, 0, 100, 100)),
      F('soft', 'M-4,100L-4,70L18,52L30,62L48,40L60,48L76,22L104,64L104,100Z'),
      F('light', 'M70,31.4L76,22L83,32.5L79,30L76,34L73,30Z', { w: 0.7 }),
      F('light', 'M43.2,46L48,40L53.6,43.7L50,43L48,46Z', { w: 0.7 }),
      F('leaf', 'M-4,100L-4,84Q20,74 46,82Q74,90 104,80L104,100Z'),
      S(serpentinenRoad, { w: 2.6, s: 'ink' }),
      S(serpentinenRoad, { w: 0.35, s: 'light', dash: [2.2, 2.2] }),
      S('M20,58L20,64M30,66L30,71M84,70L84,76M90,72L90,78', { w: 0.6 }),
      F('leaf', 'M17,58L20,50L23,58Z', { w: 0.6 }), F('leaf', 'M27,66L30,59L33,66Z', { w: 0.6 }),
      F('leaf', 'M81,70L84,62L87,70Z', { w: 0.6 }), F('leaf', 'M87,72L90,64L93,72Z', { w: 0.6 }),
    ],
  },
  {
    id: 'schild_italia', name: 'Schild „Italia“', cat: 'Unterwegs',
    els: [
      S('M50,62L50,95', { w: 1.6 }),
      S('M42,95L58,95', { w: 0.8 }),
      F('a4', rr(12, 14, 76, 48, 4)),
      S(rr(15.5, 17.5, 69, 41, 2.2), { s: 'light', w: 0.6 }),
      N('a2', Array.from({ length: 12 }, (_, i) => {
        const a = (i / 12) * Math.PI * 2;
        return circ(50 + Math.cos(a) * 7.5, 30 + Math.sin(a) * 7.5, 1.25);
      }).join('')),
      T('ITALIA', 50, 52, 11.5, 'light'),
    ],
  },
  {
    id: 'schild_arrivederci', name: 'Schild „Arrivederci“', cat: 'Unterwegs',
    els: [
      S('M26,64L26,95M74,64L74,95', { w: 1.6 }),
      F('light', rr(8, 18, 84, 48, 3)),
      S(rr(11.5, 21.5, 77, 41, 1.6), { w: 0.8 }),
      T('ARRIVEDERCI', 50, 35.5, 8.6, 'ink', { tracking: 0.06 }),
      T('ITALIA', 50, 55, 10.5, 'ink', { tracking: 0.18 }),
      S('M24,58L76,46', { s: 'a1', w: 1.4 }),
    ],
  },
  {
    id: 'koffer', name: 'Koffer', cat: 'Unterwegs',
    els: [
      S('M40,30L40,22Q40,17 45,17L55,17Q60,17 60,22L60,30', { w: 1.6 }),
      F('a1', rr(14, 30, 72, 56, 6)),
      F('a3', rect(30, 30, 6, 56), { w: 0.7 }),
      F('a3', rect(64, 30, 6, 56), { w: 0.7 }),
      F('light', rr(29, 54, 8, 7, 1), { w: 0.6 }),
      F('light', rr(63, 54, 8, 7, 1), { w: 0.6 }),
      F('light', circ(50, 46, 8), { w: 0.7 }),
      T('IT', 50, 48.6, 6.5, 'a1'),
      F('a2', rr(42, 62, 16, 10, 1.5), { w: 0.6, rot: [-8, 50, 67] }),
      S('M45,65.5L55,65.5M45,68.5L52,68.5', { w: 0.4, rot: [-8, 50, 67] }),
      F('ink', circ(22, 89, 3)), F('ink', circ(78, 89, 3)),
    ],
  },
  {
    id: 'vespa', name: 'Vespa', cat: 'Italien',
    els: [
      S('M4,89L96,89', { w: 0.5 }),
      F('ink', circ(26, 80, 9)), F('light', circ(26, 80, 3.4), { w: 0.6 }),
      F('ink', circ(81, 80, 9)), F('light', circ(81, 80, 3.4), { w: 0.6 }),
      F('a1', 'M10,77C8,62 15,51 30,49L52,49C59,49 61,56 59,64C57,72 50,76 40,78L12,78Z'),
      F('a1', 'M38,73L66,73L66,78L38,78Z'),
      F('a1', 'M63,78C68,63 66,45 68,31L74,29C76,44 79,62 76,77Z'),
      F('a1', 'M70,80C70,70 75,65 81,65C87,65 92,71 92,80L87.5,80C87.5,74 85,70.5 81,70.5C77,70.5 74.5,74 74.5,80Z'),
      S('M30,61L47,61M30,65.5L45,65.5', { w: 0.6 }),
      F('ink', 'M24,49C24,43 33,41 44,43L54,45L54,49Z'),
      F('a4', rr(8.5, 57, 4, 7, 1.5), { w: 0.6 }),
      S('M71,30L70,22', { w: 1.3 }),
      F('a1', 'M58,21.5L82,19.5L82.5,23.5L58.5,25Z', { w: 0.8 }),
      S('M55,23.5L60,23', { w: 2 }),
      F('light', circ(79, 21.5, 4.6), { w: 0.8 }),
      S('M64,21L62,12', { w: 0.6 }), F('light', circ(61.8, 10, 2.4), { w: 0.6 }),
    ],
  },
  {
    id: 'fiat500', name: 'Fiat 500', cat: 'Italien',
    els: [
      S('M2,81L98,81', { w: 0.5 }),
      F('a1', 'M10,71Q8,57 18,53Q24,31 50,30Q75,30 83,53Q93,55 92,67L92,71Z'),
      F('light', 'M27,51Q31,38 48,36L48,51Z', { w: 0.8 }),
      F('light', 'M52,36Q68,36 74,51L52,51Z', { w: 0.8 }),
      S('M36,32.5Q50,28.5 66,32.5', { w: 0.6 }),
      S('M50,53L50,69', { w: 0.6 }),
      S('M54,57L58,57', { w: 0.8 }),
      F('light', circ(88, 59, 3), { w: 0.7 }),
      S('M6,66L12,66M89,66L95,66', { w: 1.3 }),
      F('ink', circ(27, 72, 8.5)), F('light', circ(27, 72, 3.5), { w: 0.6 }),
      F('ink', circ(75, 72, 8.5)), F('light', circ(75, 72, 3.5), { w: 0.6 }),
    ],
  },
  {
    id: 'kompass', name: 'Kompass', cat: 'Unterwegs',
    els: (() => {
      const els: El[] = [F('light', circ(50, 52, 40)), S(circ(50, 52, 35), { w: 0.6 })];
      let ticks = '';
      for (let i = 0; i < 32; i++) {
        const a = (i / 32) * Math.PI * 2;
        const r0 = i % 8 === 0 ? 31.5 : i % 2 === 0 ? 33 : 34;
        ticks += line(50 + Math.cos(a) * r0, 52 + Math.sin(a) * r0, 50 + Math.cos(a) * 35, 52 + Math.sin(a) * 35);
      }
      els.push(S(ticks, { w: 0.5 }));
      const pt = (ang: number, len: number, wid: number, fa: FillKey, fb: FillKey) => {
        const dx = Math.sin(ang), dy = -Math.cos(ang);
        const tip: [number, number] = [50 + dx * len, 52 + dy * len];
        const l: [number, number] = [50 - dy * wid, 52 + dx * wid];
        const r: [number, number] = [50 + dy * wid, 52 - dx * wid];
        els.push(F(fa, poly([[50, 52], tip, l]), { w: 0.6 }), F(fb, poly([[50, 52], tip, r]), { w: 0.6 }));
      };
      for (let k = 0; k < 4; k++) pt(Math.PI / 4 + (k * Math.PI) / 2, 20, 4.5, 'a2', 'light');
      for (let k = 0; k < 4; k++) pt((k * Math.PI) / 2, 28, 6.5, k === 0 ? 'a4' : 'a1', 'light');
      els.push(F('ink', circ(50, 52, 2.4)));
      els.push(T('N', 50, 9.5, 8, 'ink'));
      return els;
    })(),
  },
  {
    id: 'pin', name: 'Map-Pin', cat: 'Unterwegs',
    els: [
      N('soft', ell(50, 92, 16, 3.6)),
      F('a4', 'M50,92C44,78 26,62 26,40A24,24 0 1,1 74,40C74,62 56,78 50,92Z'),
      F('light', circ(50, 40, 9)),
      S('M33,30Q36,22 44,19', { s: 'light', w: 0.8 }),
    ],
  },
  {
    id: 'kamera', name: 'Kamera', cat: 'Unterwegs',
    els: [
      S('M20,34L20,28L38,28L42,21L58,21L62,28L80,28L80,34', { w: 1 }),
      F('soft', 'M38,28L42,21L58,21L62,28Z', { w: 0.8 }),
      F('ink', rect(68, 24.5, 7, 3.5), { w: 0.6 }),
      F('a1', rr(10, 34, 80, 48, 6)),
      N('a3', rect(10, 44, 80, 28), { op: 0.55 }),
      S('M10,44L90,44M10,72L90,72', { w: 0.6 }),
      F('light', circ(50, 58, 17)),
      F('ink', circ(50, 58, 12)),
      F('a2', circ(50, 58, 6.5), { s: 'light', w: 0.5 }),
      S('M45,54Q47,51 51,51', { s: 'light', w: 0.8 }),
      F('light', rr(70, 38, 12, 6, 1), { w: 0.6 }),
      F('a4', circ(20, 40, 2.4), { w: 0.6 }),
    ],
  },

  // ===== Meer & Küste
  {
    id: 'hafen', name: 'Hafen mit Booten', cat: 'Meer & Küste', frame: 'circle',
    els: [
      N('light', rect(0, 0, 100, 100)),
      S('M14,30q4,-4 8,0q4,-4 8,0M32,19q3,-3 6,0q3,-3 6,0', { w: 0.8 }),
      F('water2', 'M-2,74L102,74L102,102L-2,102Z', { w: 0.6 }),
      F('a3', 'M-2,64L30,64L30,102L-2,102Z'),
      S('M-2,74L30,74M-2,84L30,84M-2,94L30,94M10,64L10,74M20,74L20,84M8,84L8,94M22,84L22,94', { w: 0.5 }),
      F('ink', 'M17,64L17,58Q17,55 21,55Q25,55 25,58L25,64Z'),
      S('M22,58Q32,72 40,70', { w: 0.6 }),
      F('light', 'M80,48L80,26L92,48Z', { w: 0.7 }),
      F('a4', 'M74,50L96,50Q94,54 90,54L79,54Q75,53 74,50Z', { w: 0.7 }),
      F('light', 'M56,68L56,60L72,60L75,68Z', { w: 0.8 }),
      N('ink', rect(60, 62.5, 3, 2.5) + rect(66, 62.5, 3, 2.5)),
      S('M64,60L64,28', { w: 1 }),
      F('a4', 'M64,28L74,31L64,34Z', { w: 0.7 }),
      F('a1', 'M36,68L94,68Q90,82 80,84L52,84Q40,82 36,68Z'),
      S('M39,74L92,74', { s: 'light', w: 0.8 }),
      S(wave(36, 92, 10, 3, 6), { w: 0.7 }),
    ],
  },
  {
    id: 'boot', name: 'Segelboot', cat: 'Meer & Küste',
    els: [
      S('M50,70L50,12', { w: 1.1 }),
      F('light', 'M52.5,14L52.5,64L82,64Z'),
      F('a2', 'M47.5,22L47.5,64L22,64Z'),
      F('a4', 'M50,12L59,14.5L50,17Z', { w: 0.6 }),
      F('a1', 'M16,68L84,68Q80,80 70,82L30,82Q20,80 16,68Z'),
      S('M20,73L80,73', { s: 'light', w: 0.7 }),
      S(wave(6, 90, 11, 3, 8), { w: 0.8 }),
    ],
  },
  {
    id: 'leuchtturm', name: 'Leuchtturm', cat: 'Meer & Küste',
    els: [
      F('a3', 'M22,95Q28,84 40,87L60,87Q72,84 78,95Z'),
      F('light', 'M40,88L44,34L56,34L60,88Z'),
      N('a4', 'M42.5,52L57.5,52L58.4,64L41.6,64Z'),
      N('a4', 'M40.9,76L59.1,76L60,88L40,88Z'),
      S('M40,88L44,34L56,34L60,88'),
      F('ink', 'M47,88L47,81Q50,78 53,81L53,88Z'),
      N('ink', rr(48.6, 40, 2.8, 5, 1.4) + rr(48.6, 67, 2.8, 5, 1.4)),
      F('ink', 'M37,34L63,34L63,31L37,31Z'),
      S('M39,31L39,27M61,27L61,31M39,27L61,27M45,27L45,31M55,27L55,31', { w: 0.6 }),
      F('a2', 'M43,27L43,19L57,19L57,27Z'),
      S('M50,19L50,27', { w: 0.6 }),
      F('a4', 'M41,19L50,10L59,19Z'),
      S('M50,10L50,6'),
      S('M33,20L20,15M33,25L20,27M67,20L80,15M67,25L80,27', { w: 0.7 }),
    ],
  },
  {
    id: 'lanterna', name: 'Lanterna (Genua)', cat: 'Meer & Küste',
    els: [
      F('a3', 'M18,96Q26,80 40,83L60,83Q74,80 82,96Z'),
      F('light', rect(40, 53, 20, 30)),
      F('light', rect(37, 48, 26, 5), { w: 0.8 }),
      F('light', rect(37, 44, 4, 4), { w: 0.7 }), F('light', rect(59, 44, 4, 4), { w: 0.7 }),
      F('light', rect(42, 26, 16, 22)),
      F('light', rect(39, 22, 22, 4), { w: 0.8 }),
      F('light', rect(39, 18.5, 3.5, 3.5), { w: 0.7 }), F('light', rect(57.5, 18.5, 3.5, 3.5), { w: 0.7 }),
      F('a2', rect(44.5, 12, 11, 10), { w: 0.8 }),
      S('M48,12L48,22M52,12L52,22', { w: 0.5 }),
      F('a4', 'M43.5,12Q50,3 56.5,12Z', { w: 0.8 }),
      S('M50,5L50,1.5', { w: 0.8 }),
      N('ink', rect(49, 30, 2, 5) + rect(49, 39, 2, 5) + rect(45, 57, 2, 5) + rect(53, 57, 2, 5)),
      F('light', 'M45,64L55,64L55,71Q50,76 45,71Z', { w: 0.7 }),
      S('M50,65L50,73M46,68.5L54,68.5', { s: 'a4', w: 1 }),
      S('M30,14L20,10M30,19L20,21M70,14L80,10M70,19L80,21', { w: 0.7 }),
    ],
  },
  {
    id: 'palme', name: 'Palme', cat: 'Meer & Küste', els: palmeEls(),
  },
  { id: 'fassade', name: 'Ligurische Häuserfassade', cat: 'Orte', els: fassadeEls() },
  { id: 'haeuser_steilkueste', name: 'Bunte Häuser an der Steilküste', cat: 'Orte', frame: 'circle', els: steilkuesteEls() },
  {
    id: 'wellen', name: 'Wellen', cat: 'Meer & Küste',
    els: [
      F('water2', ribbon(4, 34, 18.4, 7, 5, 7)),
      F('water', ribbon(4, 52, 18.4, 7, 5, 7)),
      F('a4', ribbon(4, 70, 18.4, 7, 5, 7)),
      S('M13.2,27.5q-3,4 1,6M50,27.5q-3,4 1,6M86.8,27.5q-3,4 1,6', { w: 0.6 }),
    ],
  },
  {
    id: 'bucht', name: 'Wanderweg zur Bucht', cat: 'Meer & Küste', frame: 'circle',
    els: [
      N('light', rect(0, 0, 100, 100)),
      F('a2', circ(80, 24, 6), { w: 0.7 }),
      F('soft', 'M-2,44Q28,30 58,40Q80,48 102,38L102,60Q56,66 44,102L-2,102Z'),
      F('a3', 'M44,102Q54,64 102,56L102,64Q62,70 52,102Z', { w: 0.8 }),
      F('water', 'M52,102Q62,70 102,64L102,102Z'),
      S(wave(66, 82, 8, 1.6, 4) + wave(62, 92, 8, 1.6, 5), { s: 'light', w: 0.6 }),
      S('M6,48Q40,50 30,64Q22,76 46,84', { w: 0.9, dash: [2.6, 2.2] }),
      S('M20,58L21,44', { w: 0.9 }),
      F('leaf', 'M8,44Q20,32 34,42Q21,48 8,44Z', { w: 0.8 }),
      S('M76,58Q80,55 84,58', { w: 0.6 }),
    ],
  },
  {
    id: 'strandtuch', name: 'Strandtuch', cat: 'Meer & Küste',
    els: [
      F('light', rect(26, 12, 48, 76), { rot: [-14, 50, 50] }),
      N('a1', rect(26, 20, 48, 9), { rot: [-14, 50, 50] }),
      N('a2', rect(26, 33, 48, 5), { rot: [-14, 50, 50] }),
      N('a1', rect(26, 71, 48, 9), { rot: [-14, 50, 50] }),
      N('a2', rect(26, 62, 48, 5), { rot: [-14, 50, 50] }),
      S(rect(26, 12, 48, 76), { rot: [-14, 50, 50] }),
      S(Array.from({ length: 13 }, (_, i) => line(28 + i * 3.67, 12, 28 + i * 3.67, 8) + line(28 + i * 3.67, 88, 28 + i * 3.67, 92)).join(''), { w: 0.5, rot: [-14, 50, 50] }),
    ],
  },
  {
    id: 'steinmaennchen', name: 'Steinmännchen', cat: 'Meer & Küste',
    els: [
      S('M10,92L90,92', { w: 0.6 }),
      F('soft', blob(50, 84, 24, 7.5, 3, 0.07)),
      F('a3', blob(49, 70.5, 18, 6.5, 5, 0.09)),
      F('light', blob(51, 58.5, 14, 5.6, 7, 0.09)),
      F('a2', blob(49.5, 48, 10.5, 5, 9, 0.1)),
      F('soft', blob(50.5, 39.5, 7, 4, 13, 0.12)),
      F('a2', blob(18, 89, 5, 2.6, 21)), F('light', blob(82, 89, 6, 3, 23)), F('a3', blob(88, 90.5, 3.2, 1.8, 25)),
      S('M44,84Q50,86.5 58,83.5M45,72Q50,74 55,71', { w: 0.4 }),
    ],
  },
  {
    id: 'kiesel', name: 'Kieselsteine', cat: 'Meer & Küste',
    els: (() => {
      const r = prng(5);
      const keys: FillKey[] = ['soft', 'a2', 'light', 'a3', 'soft', 'a1', 'light'];
      const els: El[] = [];
      const spots: [number, number, number][] = [[26, 30, 13], [58, 26, 10], [80, 44, 9], [40, 54, 15], [70, 68, 12], [20, 70, 9], [48, 84, 8], [86, 84, 6], [12, 46, 5]];
      spots.forEach(([x, y, s], i) => {
        els.push(F(keys[i % keys.length], blob(x, y, s, s * (0.62 + r() * 0.2), 30 + i, 0.08)));
        if (i % 3 === 0) els.push(S(`M${x - s * 0.6},${y}Q${x},${y - s * 0.25} ${x + s * 0.6},${y + 0.5}`, { w: 0.4, s: 'light' }));
      });
      return els;
    })(),
  },
  {
    id: 'sonne', name: 'Sonne', cat: 'Italien',
    els: (() => {
      const els: El[] = [];
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2;
        const long = i % 2 === 0;
        const r1 = long ? 44 : 36, r0 = 25, wa = long ? 0.13 : 0.1;
        els.push(F(long ? 'a1' : 'a2', poly([
          [50 + Math.cos(a - wa) * r0, 50 + Math.sin(a - wa) * r0],
          [50 + Math.cos(a) * r1, 50 + Math.sin(a) * r1],
          [50 + Math.cos(a + wa) * r0, 50 + Math.sin(a + wa) * r0],
        ]), { w: 0.6 }));
      }
      els.push(F('a2', circ(50, 50, 22)));
      els.push(S('M38,42Q42,34 50,33', { s: 'light', w: 0.8 }));
      return els;
    })(),
  },
  {
    id: 'sonnenaufgang', name: 'Sonnenaufgang', cat: 'Natur', frame: 'circle',
    els: (() => {
      const els: El[] = [N('light', rect(0, 0, 100, 100))];
      let rays = '';
      for (let i = 1; i < 10; i++) {
        const a = Math.PI + (i / 10) * Math.PI;
        rays += line(50 + Math.cos(a) * 30, 64 + Math.sin(a) * 30, 50 + Math.cos(a) * 40, 64 + Math.sin(a) * 40);
      }
      els.push(S(rays, { w: 0.9 }));
      els.push(F('a2', 'M26,64A24,24 0 0,1 74,64Z'));
      els.push(F('soft', 'M-2,64Q20,52 40,60L-2,64Z', { w: 0.7 }));
      els.push(F('water', 'M-2,64L102,64L102,102L-2,102Z'));
      els.push(S('M30,71L70,71M37,78L63,78M43,85L57,85', { s: 'a2', w: 1 }));
      els.push(S('M70,24q3,-3 6,0q3,-3 6,0', { w: 0.7 }));
      return els;
    })(),
  },
  {
    id: 'sonnenuntergang', name: 'Sonnenuntergang', cat: 'Natur', frame: 'circle',
    els: [
      N('a2', rect(0, 0, 100, 100), { op: 0.55 }),
      F('a4', circ(50, 60, 26)),
      N('a2', rect(0, 52, 100, 1.6) + rect(0, 57, 100, 2.2) + rect(0, 62, 100, 2.8), { op: 0.9 }),
      F('ink', 'M-2,68Q14,60 28,66Q40,58 56,67L-2,68Z', { w: 0.5 }),
      F('water', 'M-2,68L102,68L102,102L-2,102Z'),
      S('M34,74L66,74M40,80L60,80M45,86L55,86', { s: 'a4', w: 1.1 }),
      S('M66,26q3,-3 6,0q3,-3 6,0M76,36q2,-2 4,0q2,-2 4,0', { w: 0.7 }),
    ],
  },

  // ===== Wandern & Natur
  {
    id: 'wanderweg', name: 'Wanderweg', cat: 'Natur', frame: 'circle',
    els: [
      N('light', rect(0, 0, 100, 100)),
      F('a2', circ(28, 24, 6), { w: 0.7 }),
      F('soft', 'M-2,58Q28,40 56,52Q80,62 102,46L102,102L-2,102Z'),
      F('leaf', 'M-2,76Q36,60 102,78L102,102L-2,102Z'),
      S('M60,102Q34,88 50,77Q64,68 42,62Q28,58 36,50', { w: 1, dash: [3, 2.4] }),
      S('M76,96L76,56', { w: 1.3 }),
      F('a4', 'M64,57L86,57L90,61L86,65L64,65Z', { w: 0.8 }),
      F('light', 'M88,68L68,68L64,71.5L68,75L88,75Z', { w: 0.8 }),
      S('M14,52L14,58M90,48L90,54', { w: 0.6 }),
      F('leaf', blob(14, 49, 4, 4, 3), { w: 0.6 }), F('leaf', blob(90, 45, 3.6, 3.6, 4), { w: 0.6 }),
    ],
  },
  {
    id: 'wanderschuh', name: 'Wanderschuh', cat: 'Natur',
    els: [
      F('a1', 'M24,18L48,18L50,40Q60,48 76,52Q90,56 90,68L90,72L18,72Q15,60 20,46Q22,32 24,18Z'),
      F('a3', 'M70,72Q71,59 84,57Q90,60 90,68L90,72Z', { w: 0.8 }),
      F('a3', 'M18,72Q15,60 19,52Q29,54 32,72Z', { w: 0.8 }),
      F('ink', 'M14,72L93,72L93,78Q93,83 88,83L19,83Q14,83 14,78Z'),
      S('M22,83L22,86M32,83L32,86M42,83L42,86M52,83L52,86M62,83L62,86M72,83L72,86M82,83L82,86', { w: 1.2 }),
      S('M24,18Q36,23 48,18', { w: 0.8 }),
      S('M45,25L53,23M46,31L54.5,29M47.5,37L56,36M52,43L59.5,42M58,47L64,48.5', { w: 0.8 }),
      F('light', circ(45, 25, 1.2), { w: 0.4 }), F('light', circ(46, 31, 1.2), { w: 0.4 }), F('light', circ(47.5, 37, 1.2), { w: 0.4 }),
      S('M26,40Q34,44 34,58', { w: 0.5 }),
    ],
  },
  { id: 'weinterrassen', name: 'Weinterrassen', cat: 'Natur', frame: 'circle', els: weinterrassenEls() },
  {
    id: 'trauben', name: 'Weintrauben', cat: 'Italien',
    els: (() => {
      const els: El[] = [S('M50,22Q52,12 60,8', { w: 1.2 }), S('M56,12Q66,8 68,16Q70,22 64,22', { w: 0.6 })];
      els.push(F('leaf', 'M50,22Q36,6 20,14Q26,20 22,28Q34,30 50,22Z', { w: 0.8 }));
      const rows: [number, number[]][] = [[30, [34, 46, 58, 70]], [41, [40, 52, 64]], [52, [34, 46, 58]], [62, [40, 52]], [72, [46]], [82, [48]]];
      for (const [y, xs] of rows) for (const x of xs) {
        els.push(F('a1', circ(x, y + 2, 6.4), { w: 0.8 }));
        els.push(S(`M${x - 3},${y - 0.5}Q${x - 2},${y - 2.5} ${x},${y - 2.6}`, { s: 'light', w: 0.6 }));
      }
      return els;
    })(),
  },
  { id: 'zypresse', name: 'Zypresse', cat: 'Italien', els: zypresseEls() },
  { id: 'olivenzweig', name: 'Olivenzweig', cat: 'Italien', els: olivenzweigEls() },
  {
    id: 'zitrone', name: 'Zitrone', cat: 'Italien',
    els: [
      F('leaf', leaf([52, 32], -2.35, 26, 7), { w: 0.8 }),
      F('leaf', leaf([52, 32], -0.55, 22, 6), { w: 0.8 }),
      S('M52,32L50,27', { w: 0.9 }),
      F('a1', 'M10,56L17,53C21,39 35,31 51,31C67,31 80,40 83,52L90,55L83,58C79,71 66,79 50,79C34,79 21,71 17,59Z'),
      S('M26,46Q32,38 42,36', { s: 'light', w: 0.9 }),
      N('ink', circ(40, 60, 0.7) + circ(52, 66, 0.7) + circ(62, 56, 0.7) + circ(30, 56, 0.7) + circ(68, 66, 0.7), { op: 0.5 }),
    ],
  },
  {
    id: 'fluss_steine', name: 'Fluss mit Steinen', cat: 'Natur', frame: 'circle',
    els: [
      N('light', rect(0, 0, 100, 100)),
      F('soft', 'M-2,38Q16,24 40,32Q46,30 50,31Q74,22 102,34L102,102L-2,102Z'),
      F('water', 'M45,32Q32,50 38,64Q44,80 14,102L90,102Q52,82 58,62Q66,46 51,32Z'),
      S('M44,52Q48,50 52,52M40,70Q46,67 52,70M30,88Q40,84 50,88', { s: 'light', w: 0.6 }),
      F('a3', blob(26, 84, 9, 5, 2), { w: 0.8 }), F('light', blob(38, 94, 7, 4, 3), { w: 0.8 }),
      F('a2', blob(72, 76, 8, 4.4, 4), { w: 0.8 }), F('a3', blob(84, 90, 9, 5, 5), { w: 0.8 }),
      F('light', blob(53, 74, 4.4, 2.6, 6), { w: 0.7 }), F('a2', blob(20, 70, 5, 3, 7), { w: 0.7 }),
      S('M10,52L10,44M88,50L88,40', { w: 0.6 }),
      F('leaf', 'M6,46L10,32L14,46Z', { w: 0.6 }), F('leaf', 'M84,44L88,28L92,44Z', { w: 0.6 }),
    ],
  },
  {
    id: 'felsschlucht', name: 'Felsschlucht', cat: 'Natur', frame: 'circle',
    els: [
      N('light', rect(0, 0, 100, 100)),
      F('a3', 'M-2,-2L34,-2L40,18L33,36L44,56L38,76L46,102L-2,102Z'),
      F('soft', 'M102,-2L64,-2L60,16L68,32L57,54L64,74L56,102L102,102Z'),
      S('M4,20L30,22M2,44L32,46M6,66L36,70M10,88L40,90', { w: 0.5 }),
      S('M72,24L96,22M68,46L98,44M70,64L98,66M66,86L96,88', { w: 0.5 }),
      F('water', 'M44,102Q47,80 50.5,58Q54,80 57,102Z'),
      S('M47.5,90Q50,88 53,90M48.5,76Q50.5,75 52.5,76', { s: 'light', w: 0.5 }),
      F('leaf', 'M30,12L34,2L38,12Z', { w: 0.6 }), F('leaf', 'M64,10L68,0L72,10Z', { w: 0.6 }),
    ],
  },
  {
    id: 'wasserfall', name: 'Wasserfall', cat: 'Natur', frame: 'circle',
    els: [
      N('light', rect(0, 0, 100, 100)),
      F('water', 'M36,24L64,24L67,80L33,80Z'),
      S('M40,26L39,78M46,26L45.5,78M52,26L52,78M58,26L58.5,78M63,26L64,72', { s: 'light', w: 0.6 }),
      F('a3', 'M-2,20Q18,12 38,22L35,84L-2,84Z'),
      F('a3', 'M102,18Q82,10 62,22L66,84L102,84Z'),
      S('M6,36L28,38M4,56L30,58M72,40L96,38M70,60L98,62', { w: 0.5 }),
      F('water2', 'M-2,82L102,82L102,102L-2,102Z'),
      F('light', blob(40, 82, 8, 4, 2) + blob(52, 80, 9, 4.6, 3) + blob(62, 82, 7, 3.6, 4), { w: 0.7 }),
      S(wave(18, 92, 8, 1.6, 3) + wave(62, 94, 8, 1.6, 3), { w: 0.5 }),
      F('leaf', blob(14, 14, 7, 6, 8), { w: 0.7 }), F('leaf', blob(86, 12, 7, 6, 9), { w: 0.7 }),
    ],
  },
  {
    id: 'haengebruecke', name: 'Hängebrücke', cat: 'Natur', frame: 'circle',
    els: (() => {
      const els: El[] = [N('light', rect(0, 0, 100, 100))];
      els.push(F('water', 'M-2,92Q50,84 102,92L102,102L-2,102Z'));
      els.push(F('a3', 'M-2,62L14,62L18,102L-2,102Z'));
      els.push(F('a3', 'M102,62L86,62L82,102L102,102Z'));
      let susp = '';
      let planks = '';
      for (let i = 1; i < 12; i++) {
        const t = i / 12;
        const x = 12 + 76 * t;
        const yt = 40 + 44 * t * (1 - t);
        const yb = 64 + 40 * t * (1 - t);
        susp += line(x, yt, x, yb);
      }
      for (let i = 0; i <= 24; i++) {
        const t = i / 24;
        const x = 12 + 76 * t;
        const yb = 64 + 40 * t * (1 - t);
        planks += rect(x - 1.3, yb - 0.4, 2.6, 3.2);
      }
      els.push(S(susp, { w: 0.5 }));
      els.push(S('M12,40Q50,62 88,40', { w: 1 }));
      els.push(F('a3', planks, { w: 0.45 }));
      els.push(S('M12,64Q50,84 88,64', { w: 0.8 }));
      els.push(S('M12,38L12,64M88,38L88,64', { w: 1.8 }));
      els.push(F('leaf', blob(10, 56, 6, 5, 3), { w: 0.6 }), F('leaf', blob(92, 55, 6, 5, 4), { w: 0.6 }));
      return els;
    })(),
  },
  {
    id: 'wanderstoecke', name: 'Wanderstöcke', cat: 'Natur',
    els: (() => {
      const pole = (deg: number, f: FillKey): El[] => {
        const r: [number, number, number] = [deg, 50, 52];
        return [
          S('M50,26L50,90', { w: 1.3, rot: r }),
          S('M50,90L50,97', { w: 0.7, rot: r }),
          S(ell(50, 82, 7, 2.4), { w: 0.8, rot: r }),
          F(f, rr(46, 6, 8, 21, 3), { rot: r }),
          S('M46.5,9Q38,16 46.5,24', { w: 0.6, rot: r }),
          F('ink', rect(47.5, 27, 5, 2.5), { rot: r }),
        ];
      };
      return [...pole(-22, 'a1'), ...pole(22, 'a4')];
    })(),
  },
  {
    id: 'laufschuh', name: 'Laufschuh', cat: 'Natur',
    els: [
      F('a1', 'M14,64Q13,48 22,44L34,38Q40,35 45,41L53,50Q64,54 78,56Q92,58 92,68L92,70L14,70Z'),
      F('light', 'M12,70L94,70Q94,79 86,79L20,79Q12,79 12,70Z'),
      S('M14,74.5L93,74.5', { w: 0.5 }),
      S('M24,62Q46,64 72,59', { s: 'light', w: 1.2 }),
      S('M41,43L46,40M44,46.5L49.5,44M47.5,50L53,48', { w: 0.8 }),
      S('M14,48L9,44', { w: 0.9 }),
      S('M4,52L-2,52M6,58L0,58M5,64L-1,64', { w: 0.6 }),
    ],
  },
  {
    id: 'schwimmer', name: 'Schwimmer', cat: 'Natur', frame: 'circle',
    els: [
      N('light', rect(0, 0, 100, 100)),
      F('light', 'M46,66C48,52 58,40 70,40C76,40 80,43 80,47C80,50 77,51 75,49C73,46 70,45.5 67,46.5C60,49 56,57 54,66Z'),
      F('light', ell(36, 63, 10.5, 9.5)),
      F('a4', 'M25.6,62C25.6,55 30,52 36,52C42,52 46.4,55.5 46.4,61C40,58.5 31,58.5 25.6,62Z'),
      S('M27.5,56.5Q33,54 40,54.8', { s: 'light', w: 0.7 }),
      F('ink', ell(43.2, 63.8, 2.6, 1.9), { w: 0.4 }),
      S('M40.6,63.4L33,62.5', { w: 0.7 }),
      F('water', 'M-2,66q8,-5 16,0t16,0t16,0t16,0t16,0t16,0t16,0L102,102L-2,102Z'),
      S(wave(8, 78, 12, 2.6, 7) + wave(-2, 90, 12, 2.6, 9), { s: 'light', w: 0.6 }),
      F('light', circ(64, 56, 1.4) + circ(70, 54, 1) + circ(58, 58, 1.1) + circ(84, 60, 1.2), { w: 0.4 }),
    ],
  },

  // ===== Carrara & Lucca
  {
    id: 'steinbruch', name: 'Marmor-Steinbruch', cat: 'Orte', frame: 'circle',
    els: [
      N('light', rect(0, 0, 100, 100)),
      F('soft', 'M-2,92L28,30L42,40L58,16L102,80L102,102L-2,102Z'),
      F('light', 'M26,102L26,82L34,82L34,72L44,72L44,62L54,62L54,52L66,52L66,62L74,62L74,72L82,72L82,82L90,82L90,102Z'),
      S('M30,82L26,86M40,72L36,76M50,62L46,66M60,52L56,56', { w: 0.5 }),
      S('M44,30Q48,34 46,40M60,26Q66,32 64,40M20,56Q24,52 26,58', { w: 0.5 }),
      F('light', rect(14, 88, 8, 6), { w: 0.7 }), F('light', rect(92, 88, 6, 5), { w: 0.7 }),
      F('a4', 'M60,46L72,46L72,50L60,50Z', { w: 0.6 }),
      F('ink', circ(62.5, 51.5, 1.6) + circ(69.5, 51.5, 1.6)),
      S('M72,46L78,40L80,44', { w: 0.7 }),
    ],
  },
  {
    id: 'marmorblock', name: 'Marmorblöcke', cat: 'Orte',
    els: [
      S('M4,91L96,91', { w: 0.5 }),
      F('light', 'M8,62L44,62L44,90L8,90Z'),
      F('soft', 'M8,62L18,52L54,52L44,62Z'),
      F('a2', 'M44,62L54,52L54,80L44,90Z'),
      F('light', 'M56,66L86,66L86,90L56,90Z'),
      F('soft', 'M56,66L64,58L94,58L86,66Z'),
      F('a2', 'M86,66L94,58L94,82L86,90Z'),
      F('light', 'M24,56L50,56L50,32L24,32Z'),
      F('soft', 'M24,32L32,24L58,24L50,32Z'),
      F('a2', 'M50,32L58,24L58,48L50,56Z'),
      S('M12,70Q20,74 26,70Q32,66 40,74M60,74Q70,80 82,72M28,40Q36,44 46,38M14,82Q22,78 30,86', { w: 0.45, s: 'a1' }),
      S('M44,62L54,52', { w: 0.5 }),
    ],
  },
  {
    id: 'hammer_meissel', name: 'Hammer und Meißel', cat: 'Orte',
    els: [
      F('a3', rr(47, 34, 6, 58, 2.5), { rot: [-38, 50, 54] }),
      F('soft', rr(33, 18, 34, 17, 3), { rot: [-38, 50, 54] }),
      S('M37,22L37,31M63,22L63,31', { w: 0.5, rot: [-38, 50, 54] }),
      F('soft', 'M46,16L54,16L53,62L47,62Z', { rot: [36, 50, 54] }),
      F('light', 'M47,62L53,62L51.5,78L48.5,78Z', { rot: [36, 50, 54] }),
      F('soft', rr(44.5, 10, 11, 7, 2.5), { rot: [36, 50, 54] }),
      S('M50,4L46,0M53,6L58,3M47,7L42,6', { w: 0.6, rot: [36, 50, 54] }),
    ],
  },
  {
    id: 'skulptur', name: 'Skulptur (Büste)', cat: 'Orte',
    els: [
      F('soft', 'M34,92L66,92L66,97L34,97Z', { w: 0.8 }),
      F('light', 'M38,86L62,86L62,92L38,92Z', { w: 0.8 }),
      F('light', 'M42,62Q40,52 37,45Q32,30 41,21Q50,13 61,17Q69,21 69,30L70.5,36L75,42L70,44.5L71,48L68.5,50L69.5,53.5Q67,58 62,58Q60,62 61,67L66,72Q72,76 74,86L26,86Q28,76 38,70L42,62Z'),
      S('M41,21Q38,17 42,14Q46,10 51,12Q55,8 60,11Q66,10 67,16Q71,19 69,24', { w: 0.8 }),
      S('M40,24q-3,3 0,6M38,32q-3,3 0,6M37,40q-2,3 1,5M45,18q2,-3 5,-1M54,15q2,-3 5,-1', { w: 0.6 }),
      S('M48,40Q45,35 49,33Q53,33 52,39Q51,43 48,40Z', { w: 0.6 }),
      S('M62,33.5q2.5,-1.5 5,0', { w: 0.7 }),
      S('M44,72Q50,76 58,72', { w: 0.5 }),
    ],
  },
  {
    id: 'torre_guinigi', name: 'Torre Guinigi (Lucca)', cat: 'Orte',
    els: [
      S('M6,93L94,93', { w: 0.6 }),
      F('a2', rect(12, 60, 26, 33), { w: 0.8 }),
      F('a2', rect(62, 66, 28, 27), { w: 0.8 }),
      N('ink', rr(16, 66, 3.4, 6, 1.7) + rr(23, 66, 3.4, 6, 1.7) + rr(30, 66, 3.4, 6, 1.7) + rr(16, 80, 3.4, 6, 1.7) + rr(30, 80, 3.4, 6, 1.7)),
      N('ink', rr(67, 72, 3.4, 6, 1.7) + rr(74, 72, 3.4, 6, 1.7) + rr(81, 72, 3.4, 6, 1.7)),
      F('a1', rect(38, 30, 24, 63)),
      F('a1', rect(36, 26, 28, 4), { w: 0.8 }),
      S('M38,44L62,44M38,60L62,60M38,76L62,76', { w: 0.4 }),
      S('M41,38L44,38M54,52L58,52M42,68L46,68M52,84L56,84', { w: 0.4 }),
      F('ink', 'M44,56L44,49.5Q46,47 48,49.5L48,56Z'), F('ink', 'M52,56L52,49.5Q54,47 56,49.5L56,56Z'),
      F('ink', 'M44,72L44,65.5Q46,63 48,65.5L48,72Z'), F('ink', 'M52,72L52,65.5Q54,63 56,65.5L56,72Z'),
      F('ink', 'M46.5,93L46.5,85Q50,81 53.5,85L53.5,93Z'),
      F('leaf', 'M36,26Q29,24 31,17Q28,9 37,8Q40,1 49,4Q57,0 62,7Q71,7 69,15Q74,23 64,26Z'),
      S('M44,26L44,20M54,26L55,19', { w: 0.6 }),
    ],
  },
  {
    id: 'stadtmauer', name: 'Stadtmauer mit Bäumen', cat: 'Orte',
    els: (() => {
      const els: El[] = [S('M0,94L100,94', { w: 0.6 })];
      for (const x of [14, 31, 48, 65, 82]) {
        els.push(S(`M${x},58L${x},46`, { w: 1 }));
      }
      els.push(F('leaf', blob(14, 38, 9.5, 9, 1) + blob(31, 37, 10, 9.5, 2) + blob(48, 38, 9.5, 9, 3) + blob(65, 37, 10, 9.5, 4) + blob(82, 38, 9.5, 9, 5), { w: 0.8 }));
      els.push(F('a1', 'M4,94L9,58L91,58L96,94Z'));
      els.push(F('a1', 'M4,58L96,58L96,54L4,54Z', { w: 0.8 }));
      els.push(S('M8,66L92,66M7,74L93,74M6,82L94,82M5,90L95,90', { w: 0.4 }));
      els.push(S('M20,58L20,66M40,66L40,74M64,58L64,66M30,74L30,82M76,74L76,82M54,82L54,90M18,82L18,90', { w: 0.4 }));
      els.push(F('ink', 'M41,94L41,80Q50,70 59,80L59,94Z'));
      els.push(F('light', circ(50, 62.5, 2.6), { w: 0.5 }));
      return els;
    })(),
  },
  {
    id: 'fahrrad', name: 'Fahrrad', cat: 'Orte',
    els: [
      S(circ(24, 66, 16), { w: 1.4 }), S(circ(24, 66, 12.5), { w: 0.4 }),
      S(circ(76, 66, 16), { w: 1.4 }), S(circ(76, 66, 12.5), { w: 0.4 }),
      S('M24,66L42,42L67,42L76,66M42,42L50,66L24,66M50,66L67,42', { s: 'a4', w: 1.4 }),
      S('M42,42L39,32M67,42L65,30L72,28', { w: 1.1 }),
      F('ink', 'M32,31Q38,29 45,31L44,33L33,33Z'),
      F(  'a2', 'M70,30L86,30L84,41L72,41Z', { w: 0.8 }),
      S('M73,33.5L83,33.5M73,37L83,37', { w: 0.4 }),
      F('a1', circ(74, 26.5, 2.6) + circ(79, 25.5, 2.6) + circ(84, 27, 2.4), { w: 0.6 }),
      S('M76,28L76,30M81,27.5L81,30', { w: 0.5 }),
      F('ink', circ(50, 66, 2.6)),
      S('M50,66L55,72', { w: 1 }),
      F('ink', circ(24, 66, 1.6)), F('ink', circ(76, 66, 1.6)),
    ],
  },
  {
    id: 'anfiteatro', name: "Piazza dell'Anfiteatro", cat: 'Orte',
    els: (() => {
      const els: El[] = [];
      const cx = 50, cy = 50, RX = 44, RY = 24;
      els.push(F('a2', `M${cx - RX},${cy}A${RX},${RY} 0 0,0 ${cx + RX},${cy}L${cx + RX},${cy + 11}A${RX},${RY} 0 0,1 ${cx - RX},${cy + 11}Z`));
      let wins = '', divs = '';
      for (let i = 0; i <= 26; i++) {
        const a = 0.06 * Math.PI + (i / 26) * 0.88 * Math.PI;
        const x = cx + Math.cos(a) * RX, y = cy + Math.sin(a) * RY;
        wins += rect(x - 0.7, y + 3, 1.4, 2.4) + rect(x - 0.7, y + 7, 1.4, 2.2);
        if (i % 3 === 0) divs += line(x + 1.6, y, x + 1.6, y + 11);
      }
      els.push(N('ink', wins), S(divs, { w: 0.4 }));
      els.push(F('a1', ell(cx, cy, RX, RY)));
      let rad = '';
      for (let i = 0; i < 22; i++) {
        const a = (i / 22) * Math.PI * 2;
        rad += line(cx + Math.cos(a) * 29, cy + Math.sin(a) * 14, cx + Math.cos(a) * RX, cy + Math.sin(a) * RY);
      }
      els.push(S(rad, { w: 0.45 }));
      els.push(F('a3', ell(cx, cy, 29, 14)));
      let iw = '';
      for (let i = 0; i <= 14; i++) {
        const a = 1.08 * Math.PI + (i / 14) * 0.84 * Math.PI;
        const x = cx + Math.cos(a) * 27, y = cy + Math.sin(a) * 13;
        iw += rect(x - 0.6, y + 1.8, 1.2, 2);
      }
      els.push(N('ink', iw));
      els.push(F('light', ell(cx, cy + 4, 26.5, 9.5), { w: 0.7 }));
      els.push(N('ink', circ(42, 56, 0.9) + circ(55, 52, 0.9) + circ(60, 58, 0.9) + circ(47, 60, 0.9)));
      return els;
    })(),
  },

  // ===== Pool & Dolce Vita
  {
    id: 'pool', name: 'Pool mit Leiter', cat: 'Dolce Vita',
    els: [
      F('soft', 'M14,44L86,44L98,90L2,90Z'),
      F('water', 'M20,49L80,49L90,84L10,84Z'),
      S(wave(22, 60, 8, 2, 3) + wave(46, 72, 8, 2, 4) + wave(16, 78, 8, 2, 2), { s: 'light', w: 0.6 }),
      S('M68,49L68.6,64M76,49L77.6,64M68.3,56L77,56M68.5,62L77.4,62', { s: 'light', w: 0.8 }),
      S('M68,49L68,38Q68,31 74,31Q79,31 79,36', { w: 1.2 }),
      S('M76,49L76,40Q76,34 81,34Q85,34 85,38', { w: 1.2 }),
      F('a4', circ(34, 64, 7.5), { w: 0.8 }),
      F('water', circ(34, 64, 3.3), { w: 0.6 }),
      N('light', 'M34,56.5A7.5,7.5 0 0,1 41.5,64L37.3,64A3.3,3.3 0 0,0 34,60.7Z'),
      N('light', 'M34,71.5A7.5,7.5 0 0,1 26.5,64L30.7,64A3.3,3.3 0 0,0 34,67.3Z'),
      S('M22,44L20,49M40,44L39,49M58,44L59,49M2,90L10,84M98,90L90,84', { w: 0.5 }),
    ],
  },
  {
    id: 'liegestuhl', name: 'Liegestuhl', cat: 'Dolce Vita',
    els: [
      S('M6,86L94,86', { w: 0.5 }),
      S('M24,72L19,86M82,72L87,86', { w: 1.3 }),
      S('M16,72L90,72', { w: 1.6 }),
      S('M30,61L22,40', { w: 1.1 }),
      F('a1', 'M28,60L88,60Q92,60 92,64L92,65Q92,69 88,69L22,69Q18,69 19,65Z'),
      F('a1', 'M19,66L8.5,36Q7.5,32 11.5,31L15,30.4Q18.5,30 19.5,33.5L30,63Z'),
      N('light', 'M38,60.5L44,60.5L44,68.5L38,68.5ZM56,60.5L62,60.5L62,68.5L56,68.5ZM74,60.5L80,60.5L80,68.5L74,68.5Z'),
      N('light', 'M11.4,40.3L17.1,38.4L19.1,44.1L13.4,46ZM15.4,52L21.1,50L23.1,55.7L17.4,57.7Z'),
      S('M28,60L88,60Q92,60 92,64L92,65Q92,69 88,69L22,69Q18,69 19,65Z', { w: 0.8 }),
      S('M19,66L8.5,36Q7.5,32 11.5,31L15,30.4Q18.5,30 19.5,33.5L30,63Z', { w: 0.8 }),
      F('a2', 'M60,60Q62,52 70,52L80,52Q86,52 86,58L86,60Z', { w: 0.8 }),
      S('M66,56L80,56', { s: 'light', w: 0.6 }),
    ],
  },
  {
    id: 'sonnenschirm', name: 'Sonnenschirm', cat: 'Dolce Vita',
    els: [
      F('soft', 'M26,95Q50,85 74,95Z', { w: 0.7 }),
      S('M50,40L52,95', { w: 1.4 }),
      F('a1', 'M10,40Q50,0 90,40Q80,46 70,40Q60,46 50,40Q40,46 30,40Q20,46 10,40Z'),
      N('light', 'M50,20Q40,28 30,40Q40,46 50,40Z'),
      N('light', 'M50,20Q70,20 90,40Q80,46 70,40Q60,28 50,20Z'),
      S('M50,20Q40,28 30,40M50,20L50,40M50,20Q60,28 70,40', { w: 0.7 }),
      S('M10,40Q50,0 90,40Q80,46 70,40Q60,46 50,40Q40,46 30,40Q20,46 10,40Z'),
      S('M50,20L50,13', { w: 1.3 }),
      F('ink', circ(50, 12.5, 1.6)),
    ],
  },
  {
    id: 'sonnenbrille', name: 'Sonnenbrille', cat: 'Dolce Vita',
    els: [
      S('M10,42L3,36M90,42L97,36', { w: 1.4 }),
      F('a1', 'M10,38L44,38Q46.5,38 45.5,42L42.5,57Q40.5,66 30,66L22,66Q12,66 11,56L10,42Q9.5,38 10,38Z'),
      F('a1', 'M56,38L90,38Q90.5,38 90,42L89,56Q88,66 78,66L70,66Q59.5,66 57.5,57L54.5,42Q53.5,38 56,38Z'),
      S('M45,42Q50,36 55,42', { w: 1.4 }),
      S('M17,46L25,44M63,46L71,44', { s: 'light', w: 1 }),
      S('M18,51L22,50M64,51L68,50', { s: 'light', w: 0.8 }),
    ],
  },
  {
    id: 'drink', name: 'Drink (Spritz)', cat: 'Dolce Vita',
    els: [
      S('M38,8L46,42', { s: 'a4', w: 1.6 }),
      F('light', 'M30,22L70,22Q72,52 50,60Q28,52 30,22Z'),
      N('a1', 'M31,33L69,33Q68,52 50,58Q32,52 31,33Z', { op: 0.9 }),
      S('M30,22L70,22Q72,52 50,60Q28,52 30,22Z'),
      S('M38,40l6,0l0,6l-6,0Z M52,37l6,1l-1,6l-6,-1Z', { s: 'light', w: 0.6 }),
      F('light', circ(44, 50, 1) + circ(56, 48, 0.9) + circ(50, 44, 0.8), { s: null }),
      S('M50,60L50,84', { w: 1.3 }),
      F('soft', 'M36,86Q50,80 64,86L64,87.5L36,87.5Z', { w: 0.8 }),
      F('a2', circ(68, 23, 9.5)),
      F('a1', circ(68, 23, 7), { w: 0.5 }),
      S('M68,16L68,30M61,23L75,23M63,18L73,28M73,18L63,28', { s: 'a2', w: 0.5 }),
    ],
  },
  {
    id: 'gelato', name: 'Gelato', cat: 'Dolce Vita',
    els: [
      F('a3', 'M33,48L67,48L50,95Z'),
      S('M38,52L58,74M46,50L62,63M56,50L64,56M62,52L40,74M54,50L36,62M44,50L35,55', { w: 0.45 }),
      F('a1', 'M29,50Q27,36 40,34Q50,26 60,34Q73,36 71,50Q65,55 59,50Q53,56 47,50Q41,56 35,50Q32,53 29,50Z'),
      F('a2', 'M36,32Q34,14 50,12Q66,14 64,32Q50,38 36,32Z'),
      F('light', 'M57,17L71,5L74,8L60,20Z', { w: 0.8 }),
      F('a4', circ(46, 11, 4), { w: 0.8 }),
      S('M46,7Q47,3 51,1', { w: 0.6 }),
      S('M40,22Q42,17 47,16', { s: 'light', w: 0.8 }),
    ],
  },
  {
    id: 'espresso', name: 'Espresso', cat: 'Dolce Vita',
    els: [
      S('M40,38Q36,30 42,24Q48,18 42,10M54,40Q50,32 56,26Q62,20 56,12', { w: 0.7 }),
      F('soft', 'M12,78Q50,90 88,78Q88,74 82,74L18,74Q12,74 12,78Z'),
      S('M73,51Q87,51 85,60Q83,68 70,66', { w: 1.6 }),
      F('light', 'M26,46L74,46Q74,72 58,76L42,76Q26,72 26,46Z'),
      N('a1', 'M26.5,53L73.5,53L73,58L27,58Z', { op: 0.9 }),
      F('a3', ell(50, 46, 24, 4.2), { w: 0.8 }),
      S('M32,62Q34,70 42,72', { s: 'soft', w: 0.8 }),
    ],
  },
  {
    id: 'pizza', name: 'Pizza', cat: 'Dolce Vita',
    els: [
      F('a2', 'M50,92L19,25Q50,12 81,25Z'),
      F('a3', 'M16,23Q50,6 84,23Q86,29 80,30Q50,18 20,30Q14,29 16,23Z'),
      F('a4', circ(46, 40, 6.2), { w: 0.8 }), F('a4', circ(60, 55, 5), { w: 0.8 }), F('a4', circ(43, 63, 4.4), { w: 0.8 }),
      N('light', circ(44, 38, 1) + circ(59, 53, 0.9)),
      F('leaf', leaf([56, 38], -0.6, 9, 2.6), { w: 0.6 }), F('leaf', leaf([36, 52], 0.5, 8, 2.4), { w: 0.6 }),
      S('M24,38Q26,44 23,46M74,40Q72,46 75,48', { w: 0.6 }),
      S('M66,72L74,82M70,68L80,74', { w: 0.6 }),
    ],
  },

  // ===== Krimi
  {
    id: 'lupe', name: 'Lupe', cat: 'Krimi & Esoterik',
    els: [
      F('a3', rr(35, 66, 10, 34, 4), { rot: [-45, 40, 40] }),
      F('ink', rect(36, 61, 8, 7), { rot: [-45, 40, 40] }),
      F('light', circ(40, 40, 24), { w: 1.8, op: 0.9 }),
      S(circ(40, 40, 19.5), { w: 0.5 }),
      S('M26,34Q30,24 40,22', { s: 'a2', w: 1.2 }),
    ],
  },
  { id: 'fingerabdruck', name: 'Fingerabdruck', cat: 'Krimi & Esoterik', els: fingerprintEls() },
  {
    id: 'kerzenleuchter', name: 'Kerzenleuchter', cat: 'Krimi & Esoterik',
    els: [
      F('a3', 'M34,94Q50,84 66,94Z'),
      S('M50,88L50,56', { w: 1.6 }),
      F('a3', circ(50, 72, 3.4), { w: 0.8 }),
      S('M30,44Q30,58 50,58Q70,58 70,44', { w: 1.4 }),
      S('M50,58L50,38', { w: 1.4 }),
      F('a3', 'M25,44L35,44L34,40L26,40Z', { w: 0.8 }),
      F('a3', 'M65,44L75,44L74,40L66,40Z', { w: 0.8 }),
      F('a3', 'M45,38L55,38L54,34L46,34Z', { w: 0.8 }),
      F('light', rect(27, 22, 6, 18)), F('light', rect(67, 22, 6, 18)), F('light', rect(47, 13, 6, 21)),
      S('M27.5,25Q29,27 29,30M52.5,16Q51,19 51.5,22', { w: 0.5 }),
      S('M30,22L30,19M70,22L70,19M50,13L50,10', { w: 0.6 }),
      F('a2', 'M30,19Q26,13 30,6Q34,13 30,19Z', { w: 0.7 }),
      F('a2', 'M70,19Q66,13 70,6Q74,13 70,19Z', { w: 0.7 }),
      F('a2', 'M50,10Q46,4 50,-3Q54,4 50,10Z', { w: 0.7 }),
    ],
  },
  {
    id: 'weinglas', name: 'Weinglas', cat: 'Krimi & Esoterik',
    els: [
      F('light', 'M32,12Q30,40 36,50Q42,58 50,58Q58,58 64,50Q70,40 68,12Z', { op: 0.9 }),
      N('a1', 'M31.4,34L68.6,34Q68,46 63,52Q57,57.5 50,57.5Q43,57.5 37,52Q32,46 31.4,34Z'),
      S('M32,12Q30,40 36,50Q42,58 50,58Q58,58 64,50Q70,40 68,12Z'),
      S(ell(50, 34, 18.6, 2), { w: 0.5 }),
      S('M38,18Q36,28 38,38', { s: 'light', w: 1 }),
      S('M50,58L50,84', { w: 1.3 }),
      F('soft', 'M34,86Q50,80 66,86L66,87.5L34,87.5Z', { w: 0.8 }),
    ],
  },
  {
    id: 'fragezeichen', name: 'Fragezeichen', cat: 'Krimi & Esoterik',
    els: [
      S('M37,37Q37,17 55,17Q73,17 73,35Q73,47 59,53Q53,56 53,65L53,69', { s: 'a1', w: 4.2 }),
      F('a1', circ(53, 83, 5.2), { s: null }),
      S('M34,34Q34,14 52,14Q70,14 70,32Q70,44 56,50Q50,53 50,62L50,66', { w: 3 }),
      F('ink', circ(50, 80, 4.4)),
    ],
  },
  {
    id: 'maske', name: 'Maske', cat: 'Krimi & Esoterik',
    els: [
      S('M84,58L94,94', { w: 1.6 }),
      F('a2', 'M18,42Q6,24 14,6Q18,24 26,36Z', { w: 0.8 }),
      F('a4', 'M22,40Q18,20 30,6Q28,24 32,36Z', { w: 0.8 }),
      F('a1', 'M10,40Q30,30 50,42Q70,30 90,40Q92,56 78,62Q64,66 56,56Q50,52 44,56Q36,66 22,62Q8,56 10,40Z'),
      F('ink', 'M24,46Q32,41 40,48Q32,54 24,46Z'),
      F('ink', 'M60,48Q68,41 76,46Q68,54 60,48Z'),
      S('M16,52Q20,58 26,57M84,52Q80,58 74,57', { s: 'a2', w: 0.8 }),
      N('a2', circ(50, 46, 1.6) + circ(30, 38, 1.2) + circ(70, 38, 1.2)),
    ],
  },

  // ===== Aquarium
  {
    id: 'qualle', name: 'Qualle', cat: 'Aquarium',
    els: [
      S('M30,50Q26,62 32,72Q38,82 30,94M42,52Q38,66 44,76Q48,86 42,96M58,52Q62,66 56,76Q52,86 58,96M70,50Q74,62 68,72Q62,82 70,94', { w: 0.8 }),
      S('M47,52Q53,62 46,70Q41,78 50,88M53,52Q58,60 54,68', { s: 'a3', w: 1.8 }),
      F('a3', 'M24,48Q24,18 50,18Q76,18 76,48Q70,52 64,48Q58,52 50,48Q42,52 36,48Q30,52 24,48Z'),
      S('M33,44Q33,27 50,25M40,44Q41,33 50,32', { s: 'light', w: 0.7 }),
      N('light', circ(62, 30, 1.4) + circ(66, 37, 1)),
    ],
  },
  {
    id: 'fisch', name: 'Fisch', cat: 'Aquarium',
    els: [
      F('a2', 'M44,32Q50,19 63,25L61,33Z', { w: 0.8 }),
      F('a2', 'M46,66Q50,77 59,72L57,66Z', { w: 0.8 }),
      F('a4', 'M14,50Q30,28 56,32Q70,34 78,46L92,32L90,50L92,68L78,54Q70,66 56,68Q30,72 14,50Z'),
      N('light', 'M44,33Q48,50 44,67L52,67.6Q56,50 52,32.5Z', { op: 0.85 }),
      N('light', 'M64,35Q67,50 64,65L69,62Q71,50 69,38Z', { op: 0.85 }),
      S('M14,50Q30,28 56,32Q70,34 78,46L92,32L90,50L92,68L78,54Q70,66 56,68Q30,72 14,50Z'),
      S('M36,37Q31,50 36,63', { w: 0.7 }),
      F('light', circ(26, 46, 3.6), { w: 0.6 }), F('ink', circ(26.5, 46, 1.8)),
      S('M14,50L20,52', { w: 0.7 }),
    ],
  },
  {
    id: 'delfin', name: 'Delfin', cat: 'Aquarium',
    els: [
      F('a1', 'M95,45C93,43 89,42 86,42C84,35 80,31 74,30C70,29 64,28 60,28.5C58,22 54,16 46,13C49,19 50,25 48,31C38,35 28,44 20,56C16,57 9,56 4,57C8,60 12,62 14,64C13,67 11,71 10,75C14,72 18,68 22,64C32,54 46,48 62,48C61,52 59,56 55,61C62,59 66,54 68,48.5C76,48 86,47.5 95,45Z'),
      N('light', 'M23,63C33,55 46,50.5 62,50.5C72,50.5 84,49.5 92,46.6C86,50 76,52 66,52.4C52,53 36,57 23,63Z', { op: 0.85 }),
      F('ink', circ(79.5, 37, 1.5)),
      S('M95,45Q90,45.6 85,44.4', { w: 0.6 }),
      S('M6,90Q16,80 26,90M26,90Q36,82 46,90', { w: 0.8 }),
      S(wave(46, 90, 12, 2.6, 4), { w: 0.8 }),
      F('light', circ(20, 80, 1.6) + circ(28, 76, 1.2) + circ(14, 76, 1.1), { w: 0.4 }),
    ],
  },
];

MOTIFS.push(...EXTRA_MOTIFS, ...ERFOLG_MOTIFS);

export const MOTIF_MAP: Record<string, Motif> = Object.fromEntries(MOTIFS.map((m) => [m.id, m]));

export const MOTIF_CATEGORIES = Array.from(new Set(MOTIFS.map((m) => m.cat)));
