/** Meer & Küste: Hafen, Leuchtturm, Palme, Häuser an der Steilküste, Wellen, Strand … */
import type { El, FillKey, Motif } from '../library';
import { circ, rect, rr, poly, line, blob, wave, leaf, prng } from '../shapes';
import { S, F, N } from './kurz';
import { ribbon, steilkuesteEls, fassadeEls, palmeEls } from './bausteine';

export const KUESTE: Motif[] = [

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
];
