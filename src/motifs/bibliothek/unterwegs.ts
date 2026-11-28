/** Unterwegs: Auto, Serpentinen, Schilder, Koffer, Vespa, Kompass, Kamera … */
import type { El, FillKey, Motif } from '../library';
import { circ, ell, rect, rr, poly, line, leaf } from '../shapes';
import { S, F, N, T } from './kurz';
import { autoEls, serpentinenRoad } from './bausteine';

export const UNTERWEGS: Motif[] = [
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
];
