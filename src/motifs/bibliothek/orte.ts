/** Orte: Steinbruch, Marmor, Skulptur, Lucca (Torre Guinigi, Stadtmauer, Anfiteatro) … */
import type { El, Motif } from '../library';
import { circ, ell, rect, rr, line, blob, leaf } from '../shapes';
import { S, F, N } from './kurz';

export const ORTE: Motif[] = [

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
];
