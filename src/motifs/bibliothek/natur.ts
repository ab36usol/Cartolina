/** Natur: Sonnenauf- und -untergang, Wanderweg, Weinterrassen, Fluss, Schlucht, Wasserfall … */
import type { El, FillKey, Motif } from '../library';
import { circ, ell, rect, rr, line, blob, wave, leaf } from '../shapes';
import { S, F, N } from './kurz';
import { zypresseEls, olivenzweigEls, weinterrassenEls } from './bausteine';

export const NATUR: Motif[] = [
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
];
