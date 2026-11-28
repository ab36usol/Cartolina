/** Wiederverwendbare Zeichen-Bausteine der Motiv-Bibliothek (Häuser, Pflanzen, Fingerabdruck …). */
import type { El, FillKey } from '../library';
import { circ, ell, rect, rr, poly, line, spline, blob, wave, quadAt, leaf, prng } from '../shapes';
import { S, F, N, T } from './kurz';

export function ribbon(x0: number, y: number, seg: number, amp: number, count: number, th: number): string {
  let d = wave(x0, y, seg, amp, count);
  d += `l0,${th}q${-seg / 2},${-amp} ${-seg},0`;
  for (let i = 1; i < count; i++) d += `t${-seg},0`;
  return d + 'Z';
}

// ---------------------------------------------------------------- Anreise / Abreise

export const autoEls: El[] = [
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

export const serpentinenRoad = 'M38,100C70,96 78,86 64,80C50,74 30,76 38,66C46,58 66,62 66,52C66,44 54,46 56,38';

// ---------------------------------------------------------------- Bausteine Häuser

export function windowShutters(x: number, y: number, w: number, h: number): El[] {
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

export function steilkuesteEls(): El[] {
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

export function fassadeEls(): El[] {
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

export function palmeEls(): El[] {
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

export function zypresseEls(): El[] {
  return [
    S('M30,95L70,95', { w: 0.6 }),
    S('M50,88L50,95', { w: 1.2 }),
    F('leaf', 'M50,4Q61,20 62,46Q64,72 55,88L45,88Q36,72 38,46Q39,20 50,4Z'),
    S('M50,14Q47,22 49,28M54,26Q51,34 53,40M46,36Q43,44 46,50M55,50Q52,58 55,64M45,60Q42,68 46,74M52,72Q50,78 52,84', { w: 0.6, s: 'light' }),
    F('leaf', 'M28,95Q20,80 26,66Q32,80 30,95Z', { w: 0.7 }),
    F('leaf', 'M72,95Q80,82 76,70Q70,82 70,95Z', { w: 0.7 }),
  ];
}

export function olivenzweigEls(): El[] {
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

export function weinterrassenEls(): El[] {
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

export function fingerprintEls(): El[] {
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
