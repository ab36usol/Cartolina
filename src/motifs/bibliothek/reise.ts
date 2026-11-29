// Weitere Reisemotive: Anreise über die Alpen, Lunigiana, Pool und Fluss, Porto Venere, Carrara, Genua, Mitbringsel.
import type { Motif } from '../library';
import { circ, ell, rect, rr, leaf } from '../shapes';
import { S, F, N, T } from './kurz';

/** Fugen der Bogensteine eines Halbkreisbogens (Mittelpunkt cx, cy; Radien innen/außen) */
function voussoirs(cx: number, cy: number, r0: number, r1: number, n: number): string {
  let d = '';
  for (let i = 1; i < n; i++) {
    const a = Math.PI + (i / n) * Math.PI;
    d += `M${cx + Math.cos(a) * r0},${cy + Math.sin(a) * r0}L${cx + Math.cos(a) * r1},${cy + Math.sin(a) * r1}`;
  }
  return d;
}

/** Postkarte leicht gedreht */
const tilt = { rot: [-6, 50, 51] as [number, number, number] };

export const REISE: Motif[] = [
  {
    id: 'mautstelle', name: 'Mautstelle (Casello)', cat: 'Unterwegs',
    els: [
      N('soft', rect(2, 84, 96, 8)),
      S('M2,84L98,84', { w: 0.5 }),
      S('M30,88L38,88M50,88L58,88M70,88L78,88', { s: 'light', w: 0.8 }),
      F('light', rect(14, 30, 6, 54)),
      F('light', rect(80, 30, 6, 54)),
      F('a4', rect(8, 20, 84, 10)),
      T('CASELLO', 50, 28.2, 6.5, 'light'),
      F('a1', rr(22, 36, 12, 8, 1.2), { w: 0.6 }),
      N('ink', rect(25, 39, 6, 1.4)),
      // Kassenhäuschen
      F('a3', rect(38, 48, 22, 4), { w: 0.8 }),
      F('light', rr(40, 52, 18, 32, 1.5)),
      F('a2', rect(43, 56, 12, 10), { w: 0.7 }),
      S('M43,72L55,72', { w: 0.5 }),
      // Schranke
      F('a3', rect(60, 66, 4, 18), { w: 0.7 }),
      F('light', rect(62, 67, 30, 3.4), { w: 0.6 }),
      N('a4', rect(67, 67.3, 5, 2.8) + rect(77, 67.3, 5, 2.8) + rect(87, 67.3, 4.6, 2.8)),
      N('a4', circ(62, 64, 1.8)),
    ],
  },
  {
    id: 'alpenpass', name: 'Alpenpass (Brenner)', cat: 'Unterwegs', frame: 'circle',
    els: [
      N('light', rect(0, 0, 100, 100)),
      F('light', 'M68,20Q70,14 76,16Q80,11 86,15Q92,15 91,20Z', { w: 0.6 }),
      F('soft', 'M-4,74L14,44L26,54L42,26L56,46L70,30L86,50L104,38L104,100L-4,100Z'),
      F('light', 'M36.6,35.4L42,26L47.8,34.6L44.5,33L42,36L39.5,33Z', { w: 0.7 }),
      F('light', 'M65.4,35.4L70,30L74.6,35.6L72,35L70,37L68,35Z', { w: 0.7 }),
      F('light', 'M10.4,50L14,44L17.6,47.4L15.5,47L14,49L12.5,48Z', { w: 0.6 }),
      F('leaf', 'M-4,100L-4,74Q30,64 60,72Q82,78 104,68L104,100Z'),
      S('M34,100Q42,86 62,82Q80,79 104,76', { w: 3 }),
      S('M34,100Q42,86 62,82Q80,79 104,76', { s: 'light', w: 0.4, dash: [2.2, 2.2] }),
      S('M24,94L24,70', { w: 1.2 }),
      F('a2', rr(4, 54, 40, 17, 2)),
      S(rr(6, 56, 36, 13, 1.2), { s: 'light', w: 0.45 }),
      T('BRENNERO', 24, 62.5, 4.2, 'light'),
      T('1370 m', 24, 67.6, 3.4, 'light'),
    ],
  },
  {
    id: 'burg_bagnone', name: 'Burg von Bagnone', cat: 'Orte',
    els: [
      F('leaf', 'M2,90Q18,70 48,68Q80,68 98,90Z'),
      // Palas links und Mauer rechts
      F('light', rect(18, 46, 26, 26)),
      F('a4', 'M15,47L31,38L47,47Z'),
      F('a2', rect(23, 53, 5, 7), { w: 0.6 }), F('a2', rect(33, 53, 5, 7), { w: 0.6 }),
      F('light', 'M58,52L82,52L82,72L58,72Z'),
      F('light', 'M58,52L58,48L62,48L62,50L66,50L66,48L70,48L70,50L74,50L74,48L78,48L78,50L82,50L82,52Z', { w: 0.6 }),
      // runder Turm
      F('light', rect(42, 22, 18, 50)),
      N('soft', rect(54, 23, 5.4, 48.5), { op: 0.7 }),
      F('light', rect(40, 16, 22, 7), { w: 0.8 }),
      S('M43,23L43,20M47,23L47,20M51,23L51,20M55,23L55,20M59,23L59,20', { w: 0.45 }),
      F('light', 'M40,16L40,10L44,10L44,13L48.5,13L48.5,10L53.5,10L53.5,13L58,13L58,10L62,10L62,16Z', { w: 0.8 }),
      N('ink', rect(50, 32, 1.8, 6) + rect(50, 50, 1.8, 6)),
      // Häuser im Ort
      F('light', rect(8, 78, 16, 12)), F('a4', 'M6,79L16,72L26,79Z'),
      F('light', rect(30, 80, 14, 10)), F('a4', 'M28,81L37,75L46,81Z'),
      F('light', rect(66, 78, 18, 12)), F('a4', 'M64,79L75,72L86,79Z'),
      N('a2', rect(12, 82, 3, 4) + rect(18, 82, 3, 4) + rect(35, 83, 3, 4) + rect(70, 82, 3, 4) + rect(78, 82, 3, 4)),
      S('M4,90L96,90', { w: 0.6 }),
    ],
  },
  {
    id: 'steinbruecke', name: 'Alte Steinbrücke', cat: 'Orte',
    els: [
      F('water', 'M0,72Q50,68 100,72L100,94L0,94Z'),
      S('M8,84Q14,82 20,84M74,86Q80,84 86,86M44,90Q50,88 56,90', { s: 'light', w: 0.6 }),
      S('M32,79Q50,90 68,79', { s: 'light', w: 0.6, dash: [2, 2] }),
      F('leaf', 'M0,60Q14,58 24,66L22,74Q10,74 0,76Z'),
      F('leaf', 'M100,60Q86,58 76,66L78,74Q90,74 100,76Z'),
      F('light', 'M8,62Q50,30 92,62L92,76L70,76A20,20 0 0,0 30,76L8,76Z'),
      S('M8,58Q50,26 92,58', { w: 0.9 }),
      S('M8,58L8,62M92,58L92,62', { w: 0.9 }),
      S(voussoirs(50, 76, 20, 25.5, 9), { w: 0.5 }),
      S('M30,76A20,20 0 0,1 70,76', { w: 0.5 }),
      S('M14,68L20,68M78,66L84,66M16,73L22,73M80,72L86,72M38,50L44,49M58,49L63,50', { w: 0.45 }),
    ],
  },
  {
    id: 'pool_stillleben', name: 'Wasserball, Sonnencreme & Buch', cat: 'Dolce Vita',
    els: [
      F('a2', 'M4,82L96,82L92,94L8,94Z'),
      S('M6,86L94,86M7,90L93,90', { s: 'light', w: 0.8 }),
      // Wasserball
      F('light', circ(28, 62, 19)),
      N('a4', 'M28,43A19,19 0 0,0 28,81Q15,62 28,43Z'),
      N('a1', 'M28,43A19,19 0 0,1 28,81Q41,62 28,43Z'),
      S(circ(28, 62, 19)),
      S('M28,43Q15,62 28,81M28,43Q41,62 28,81', { w: 0.6 }),
      F('light', circ(28, 45.5, 2.4), { w: 0.5 }),
      S('M16,54Q15,60 17,66', { s: 'light', w: 1.2 }),
      // Sonnencreme
      F('a4', rect(57.5, 40, 9, 7), { w: 0.7 }),
      F('a1', 'M56,82L56,52Q56,47 62,47Q68,47 68,52L68,82Z'),
      F('light', rr(57.8, 58, 8.4, 14, 1.2), { w: 0.5 }),
      N('a4', circ(62, 63.5, 2.2)),
      S('M59.5,68.5L64.5,68.5', { w: 0.4 }),
      // Buch
      F('light', 'M72,82L96,82L96,86L72,86Z', { w: 0.6 }),
      S('M73,84L95,84', { w: 0.3 }),
      F('a3', 'M70,73L92,73L96,82L72,82Z'),
      S('M76,77L88,77', { s: 'light', w: 0.6 }),
      S('M86,82L87,91', { s: 'a4', w: 1 }),
    ],
  },
  {
    id: 'spielzeug_blaster', name: 'Spielzeug-Blaster (Schaumstoffpfeile)', cat: 'Dolce Vita',
    els: [
      S('M54,22L64,22M58,27L66,27', { w: 0.5 }),
      F('a2', rr(68, 20, 15, 4.2, 2.1), { w: 0.6 }), F('a4', rr(81, 20, 5.5, 4.2, 2.1), { w: 0.6 }),
      F('a2', rr(72, 27, 13, 4.2, 2.1), { w: 0.6 }), F('a4', rr(83, 27, 5.5, 4.2, 2.1), { w: 0.6 }),
      F('a4', 'M26,58L38,58L34,82Q33,86 28,86L22,86Q19,86 20,82Z'),
      S('M24,66L33,66M23,72L32,72M22,78L31,78', { w: 0.5 }),
      S('M38,58Q47,58 47,64Q47,69 40,69L35,69', { w: 1 }),
      S('M39.5,58L41,65', { w: 1.3 }),
      F('a2', rect(74, 43, 14, 8)),
      F('a4', rect(86, 41.5, 5, 11), { w: 0.7 }),
      F('a1', 'M12,40L70,40Q76,40 76,46L76,54L40,54L36,58L22,58Q12,58 12,50Z'),
      F('a4', rr(50, 54, 22, 6, 2), { w: 0.8 }),
      S('M55,55.5L55,58.5M60,55.5L60,58.5M65,55.5L65,58.5', { w: 0.45 }),
      F('a4', rr(24, 34, 38, 6, 2), { w: 0.8 }),
      F('light', rr(16, 44, 12, 6, 2), { w: 0.6 }),
      N('a2', circ(66, 47, 2.4)),
    ],
  },
  {
    id: 'felsenbecken', name: 'Füße im Felsenbecken', cat: 'Natur', frame: 'circle',
    els: [
      // Blick von oben: klares Becken, Steine am Grund, die eigenen Füße im Wasser
      N('water', rect(0, 0, 100, 100)),
      N('soft', ell(18, 22, 9, 5) + ell(80, 16, 7, 4) + ell(86, 46, 6, 4) + ell(12, 54, 6, 3.5) + ell(52, 12, 5, 3), { op: 0.55 }),
      S('M60,30Q66,28 72,30M20,38Q26,36 32,38M68,58Q74,56 80,58', { s: 'light', w: 0.6 }),
      // Felskante, auf der man sitzt
      F('soft', 'M-4,80Q50,74 104,80L104,104L-4,104Z'),
      // Beine (unten aus dem Bild) mit Füßen
      F('light', 'M24,104L42,104L43,62Q43,56 40,52L34,52Q31,56 31,62Z'),
      F('light', 'M33,54Q28,40 34,34Q40,30 44,36Q46,42 43,54Z'),
      F('light', 'M58,104L76,104L69,62Q69,56 66,52L60,52Q57,56 57,62Z'),
      F('light', 'M57,54Q54,42 56,36Q60,30 66,34Q72,40 67,54Z'),
      N('light', circ(35.5, 32, 2.4) + circ(39.5, 30.6, 2) + circ(43, 31.4, 1.7) + circ(45.6, 33.4, 1.4)),
      S(circ(35.5, 32, 2.4) + circ(39.5, 30.6, 2) + circ(43, 31.4, 1.7) + circ(45.6, 33.4, 1.4), { w: 0.5 }),
      N('light', circ(64.5, 32, 2.4) + circ(60.5, 30.6, 2) + circ(57, 31.4, 1.7) + circ(54.4, 33.4, 1.4)),
      S(circ(64.5, 32, 2.4) + circ(60.5, 30.6, 2) + circ(57, 31.4, 1.7) + circ(54.4, 33.4, 1.4), { w: 0.5 }),
      // Wasser über den Füßen, Wellenringe am Einstieg
      N('water', rect(0, 0, 100, 72), { op: 0.42 }),
      S(ell(37, 72, 12, 2.8) + ell(67, 72, 12, 2.8), { s: 'light', w: 0.6 }),
      S(ell(37, 72, 18, 4.6) + ell(67, 72, 18, 4.6), { s: 'light', w: 0.35, dash: [2, 1.6] }),
      // Shorts vorne
      F('a4', 'M14,104L20,90L80,90L86,104Z'),
      S('M50,90L50,104', { w: 0.6 }),
    ],
  },
  {
    id: 'san_pietro_portovenere', name: 'San Pietro (Porto Venere)', cat: 'Meer & Küste',
    els: [
      S('M78,16Q81,13 84,16Q87,13 90,16M68,24Q70,22 72,24Q74,22 76,24', { w: 0.6 }),
      F('water', 'M0,76Q50,72 100,76L100,94L0,94Z'),
      S('M10,84Q16,82 22,84M70,88Q76,86 82,88', { s: 'light', w: 0.6 }),
      F('soft', 'M6,94L12,72Q24,62 38,64L72,62Q86,64 92,76L96,94Z'),
      S('M20,74L28,72M60,70L68,72M78,78L84,80', { w: 0.45 }),
      // Kirche mit Streifen aus hellem Marmor und dunklem Stein
      F('light', rect(22, 40, 42, 24)),
      N('ink', rect(22, 44, 42, 2) + rect(22, 50, 42, 2) + rect(22, 56, 42, 2), { op: 0.75 }),
      F('a3', 'M20,41L27,33L59,33L66,41Z'),
      F('a2', 'M30,62L30,51Q32,47 34,51L34,62Z', { w: 0.6 }),
      F('a2', 'M41,62L41,51Q43,47 45,51L45,62Z', { w: 0.6 }),
      F('a2', 'M52,62L52,51Q54,47 56,51L56,62Z', { w: 0.6 }),
      S(rect(22, 40, 42, 24)),
      // Turm
      F('light', rect(60, 22, 13, 42)),
      N('ink', rect(60, 36, 13, 2) + rect(60, 42, 13, 2) + rect(60, 48, 13, 2) + rect(60, 54, 13, 2), { op: 0.75 }),
      N('ink', 'M62.5,31L62.5,27Q64,25 65.5,27L65.5,31Z' + 'M67.5,31L67.5,27Q69,25 70.5,27L70.5,31Z'),
      S(rect(60, 22, 13, 42)),
      F('light', 'M59,22L59,18L62,18L62,20L65,20L65,18L68,18L68,20L71,20L71,18L74,18L74,22Z', { w: 0.7 }),
    ],
  },
  {
    id: 'marmor_lkw', name: 'Marmor-Lkw', cat: 'Orte',
    els: [
      S('M2,86L98,86', { w: 0.5 }),
      F('light', circ(68, 30, 3.2), { w: 0.5 }), F('light', circ(72, 24, 2.4), { w: 0.5 }),
      S('M65,52L65,36', { w: 1.4 }),
      F('a3', rect(8, 72, 58, 6)),
      F('light', rect(14, 44, 46, 28)),
      S('M18,52Q28,57 34,52Q42,47 52,56M20,65Q32,60 46,67M50,46Q53,52 58,52', { s: 'soft', w: 0.8 }),
      S('M26,44L26,72M48,44L48,72', { s: 'a4', w: 1.1 }),
      F('a4', 'M66,52L80,52Q86,52 88,60L92,68L92,80L66,80Z'),
      F('a2', 'M70,56L80,56Q83,56 84,60L86,66L70,66Z', { w: 0.7 }),
      S('M76,70L80,70', { w: 0.6 }),
      F('soft', rect(88, 76, 7, 4), { w: 0.6 }),
      N('a1', rect(89, 70, 3, 3)),
      F('ink', circ(22, 81, 6)), F('soft', circ(22, 81, 2.4), { w: 0.5 }),
      F('ink', circ(38, 81, 6)), F('soft', circ(38, 81, 2.4), { w: 0.5 }),
      F('ink', circ(80, 81, 6)), F('soft', circ(80, 81, 2.4), { w: 0.5 }),
    ],
  },
  {
    id: 'focaccia', name: 'Focaccia genovese', cat: 'Genua',
    els: [
      F('soft', rr(6, 28, 80, 48, 4)),
      F('a3', rr(10, 32, 72, 40, 6)),
      N('ink', [16, 28, 40, 52, 64, 76].flatMap((x, i) => [38, 50, 62].map((y, j) => ell(x + ((i + j) % 2) * 2 - 1, y + ((i * 3 + j) % 2), 2.6, 1.7))).join(''), { op: 0.28 }),
      N('light', rect(22, 44, 1.2, 1.2) + rect(46, 58, 1.2, 1.2) + rect(58, 40, 1.2, 1.2) + rect(34, 64, 1.2, 1.2) + rect(70, 54, 1.2, 1.2)),
      S('M24,56L40,48M54,66L72,58', { s: 'leaf', w: 0.8 }),
      F('leaf', leaf([28, 54], -0.5, 5, 1.6) + leaf([33, 51.5], -0.5, 5, 1.6) + leaf([58, 64], -0.45, 5, 1.6) + leaf([64, 61], -0.45, 5, 1.6), { w: 0.4 }),
      // abgeschnittenes Stück
      F('a3', rr(62, 64, 30, 24, 5)),
      S('M62,70L92,70', { s: 'a3', w: 0.5, op: 0.6 }),
      N('ink', ell(70, 76, 2.4, 1.6) + ell(82, 75, 2.4, 1.6) + ell(76, 82, 2.4, 1.6), { op: 0.28 }),
      S('M66,66Q76,64 88,66', { s: 'light', w: 0.9 }),
    ],
  },
  {
    id: 'bottiglione', name: 'Bottiglione (5-Liter-Weinflasche)', cat: 'Dolce Vita',
    els: [
      F('a2', rect(45, 4, 10, 5), { w: 0.7 }),
      F('leaf', 'M44,9L56,9L56,22Q57,30 66,36Q86,48 86,70Q86,92 50,92Q14,92 14,70Q14,48 34,36Q43,30 44,22Z', { op: 0.9 }),
      N('a4', 'M15,64Q50,60 85,64Q86,90 50,90Q14,90 15,64Z', { op: 0.85 }),
      S('M44,9L56,9L56,22Q57,30 66,36Q86,48 86,70Q86,92 50,92Q14,92 14,70Q14,48 34,36Q43,30 44,22Z'),
      S('M44,15L56,15', { w: 0.6 }),
      S('M56,17Q67,17 65,27Q63,32 58,30', { w: 1.4 }),
      S('M26,50Q19,60 21,74', { s: 'light', w: 1.6 }),
      F('light', rr(37, 46, 26, 13, 2), { w: 0.6 }),
      T('5 L', 50, 55.5, 6.5, 'ink'),
    ],
  },
  {
    id: 'olivenoel', name: 'Olivenöl (Kanister)', cat: 'Dolce Vita',
    els: [
      S('M32,26Q34,13 46,13L50,13', { w: 1 }),
      F('a4', rect(57, 15, 9, 11), { w: 0.7 }),
      F('a4', rect(55.5, 13, 12, 3), { w: 0.6 }),
      F('leaf', rr(22, 26, 56, 66, 3)),
      F('a3', rect(22, 26, 56, 6)),
      F('a3', rect(22, 86, 56, 6)),
      F('light', rr(28, 38, 44, 42, 3)),
      S('M36,66Q50,58 64,44', { w: 0.8 }),
      F('leaf', leaf([42, 62], -2.2, 9, 3) + leaf([46, 60], -0.9, 9, 3) + leaf([52, 55], -2.3, 9, 3) + leaf([56, 52], -0.8, 9, 3) + leaf([61, 47], -2.2, 8, 3), { w: 0.5 }),
      F('a3', ell(48, 65, 3, 3.8), { w: 0.5 }), F('a3', ell(58, 58, 3, 3.8), { w: 0.5 }),
      T('OLIO', 50, 76, 6.5, 'ink'),
    ],
  },
  {
    id: 'postkarte', name: 'Postkarte mit Briefmarke', cat: 'Unterwegs',
    els: [
      F('light', rr(8, 22, 84, 58, 2), tilt),
      S('M52,30L52,72', { w: 0.5, ...tilt }),
      S('M14,40Q17,37 20,40T26,40T32,40T38,40T44,40M14,49Q17,46 20,49T26,49T32,49T38,49T44,49M14,58Q17,55 20,58T26,58T32,58T38,58', { w: 0.5, ...tilt }),
      S('M57,54L86,54M57,62L86,62M57,70L80,70', { w: 0.5, ...tilt }),
      F('a2', rect(72, 28, 14, 17), tilt),
      S(rect(73.5, 29.5, 11, 14), { s: 'light', w: 0.4, dash: [1, 0.8], ...tilt }),
      N('a1', circ(79, 35, 3), tilt),
      S('M74,41Q76.5,39 79,41T84,41', { s: 'light', w: 0.6, ...tilt }),
      S(circ(67, 40, 6.5), { w: 0.6, ...tilt }),
      S('M58,48Q61,46 64,48T70,48T76,48T82,48', { w: 0.5, ...tilt }),
    ],
  },
  {
    id: 'mozzarella', name: 'Mozzarella', cat: 'Dolce Vita',
    els: [
      F('light', ell(50, 74, 44, 15)),
      S(ell(50, 74, 35, 10.5), { w: 0.5 }),
      F('a4', ell(20, 76, 10, 4.5)), S(ell(20, 76, 6.5, 2.7), { s: 'light', w: 0.4 }), N('light', ell(16.5, 76, 1.3, 0.7) + ell(23.5, 76, 1.3, 0.7) + ell(20, 74.4, 1.1, 0.6) + ell(20, 77.6, 1.1, 0.6)),
      F('a4', ell(80, 76, 10, 4.5)), S(ell(80, 76, 6.5, 2.7), { s: 'light', w: 0.4 }), N('light', ell(76.5, 76, 1.3, 0.7) + ell(83.5, 76, 1.3, 0.7) + ell(80, 74.4, 1.1, 0.6) + ell(80, 77.6, 1.1, 0.6)),
      F('light', 'M30,68Q28,44 50,42Q72,44 70,68Q60,77 50,77Q40,77 30,68Z'),
      F('light', 'M45.5,43.5Q50,35 54.5,43.5Z', { w: 0.8 }),
      S('M36,56Q38,66 48,70M58,48Q64,52 64,58', { s: 'soft', w: 1 }),
      S('M38,50Q40,46 44,45', { s: 'soft', w: 0.8 }),
      F('leaf', leaf([58, 42], -0.6, 16, 6.5), { w: 0.6 }),
      F('leaf', leaf([58, 42], -1.9, 13, 5.5), { w: 0.6 }),
      N('a1', ell(42, 80, 2, 1) + ell(60, 81, 2.4, 1.1), { op: 0.7 }),
    ],
  },
];
