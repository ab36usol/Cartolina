// Unterkünfte: kleine Villen und Landhäuser – z. B. als Zeichen der Unterkunft auf der Übersichtskarte.
import type { Motif } from '../library';
import { circ, ell, rect, rr, poly } from '../shapes';
import { S, F, N } from './kurz';

/** Fenster mit zwei Fensterläden (links oben x, y; Breite der Öffnung w, Höhe h) */
function shutterWindow(x: number, y: number, w: number, h: number) {
  return [
    F('a2', rect(x, y, w, h), { w: 0.7 }),
    S(`M${x + w / 2},${y}L${x + w / 2},${y + h}`, { w: 0.5 }),
    F('leaf', rect(x - w * 0.45, y, w * 0.45, h), { w: 0.6 }),
    F('leaf', rect(x + w, y, w * 0.45, h), { w: 0.6 }),
  ];
}

/** Zypresse (Fuß bei x, y; Höhe h) */
function cypress(x: number, y: number, h: number) {
  return [
    S(`M${x},${y}L${x},${y - h * 0.12}`, { w: 0.8 }),
    F('leaf', `M${x},${y - h * 0.08}Q${x - h * 0.17},${y - h * 0.45} ${x},${y - h}Q${x + h * 0.17},${y - h * 0.45} ${x},${y - h * 0.08}Z`),
    S(`M${x},${y - h * 0.3}L${x - h * 0.05},${y - h * 0.4}M${x},${y - h * 0.55}L${x + h * 0.05},${y - h * 0.65}`, { w: 0.5 }),
  ];
}

export const UNTERKUNFT: Motif[] = [
  {
    id: 'villa_toskana', name: 'Villa (Toskana)', cat: 'Unterkunft',
    els: [
      F('soft', 'M6,90Q50,84 94,90L94,95L6,95Z'),
      ...cypress(14, 90, 46),
      ...cypress(86, 90, 40),
      F('light', rect(25, 52, 50, 37)),
      F('light', rect(60, 33, 6, 9), { w: 0.8 }),
      F('a4', 'M20,53L31,40L69,40L80,53Z'),
      S('M31,40L20,53M69,40L80,53M25,46.5L75,46.5', { w: 0.45 }),
      S('M25,70L75,70', { w: 0.6 }),
      ...shutterWindow(31.5, 57, 6, 9), ...shutterWindow(47, 57, 6, 9), ...shutterWindow(62.5, 57, 6, 9),
      ...shutterWindow(31.5, 74, 6, 9), ...shutterWindow(62.5, 74, 6, 9),
      F('a3', 'M45,89L45,79Q50,72 55,79L55,89Z'),
      N('a4', circ(41, 86, 2.2) + circ(59, 86, 2.2)),
      S('M50,89L50,95', { w: 0.5, dash: [1.2, 1.2] }),
    ],
  },
  {
    id: 'landhaus_turm', name: 'Landhaus mit Turm', cat: 'Unterkunft',
    els: [
      F('soft', 'M5,90Q50,85 95,90L95,95L5,95Z'),
      // Olivenbaum
      S('M13,90Q15,80 12,72M14,80Q18,76 20,72', { w: 0.9 }),
      F('leaf', 'M4,70Q6,60 13,62Q16,56 22,61Q29,62 26,70Q22,75 13,73Q6,75 4,70Z'),
      // Haupthaus
      F('light', rect(24, 58, 38, 31)),
      F('a4', 'M20,59L43,46L66,59Z'),
      S('M27,66L31,66M36,77L41,77M50,70L55,70M30,84L34,84M54,82L58,82', { w: 0.45 }),
      F('a2', rect(29, 68, 6, 8), { w: 0.7 }), F('a2', rect(50, 63, 6, 6), { w: 0.7 }),
      F('a3', 'M39,89L39,79Q43.5,73 48,79L48,89Z'),
      // Taubenturm
      F('light', rect(60, 34, 18, 55)),
      F('a4', 'M57,35L69,25L81,35Z'),
      S('M60,42L78,42', { w: 0.6 }),
      N('ink', 'M63,39L63,37Q64.5,35 66,37L66,39Z' + 'M68,39L68,37Q69.5,35 71,37L71,39Z' + 'M73,39L73,37Q74.5,35 76,37L76,39Z'),
      F('a2', rect(66, 50, 6, 8), { w: 0.7 }), F('a2', rect(66, 66, 6, 8), { w: 0.7 }),
      S('M63,48L66,48M73,60L76,60M62,80L66,80M72,84L76,84', { w: 0.45 }),
      // Pergola mit Wein
      S('M84,89L84,70M94,89L94,70M82,70L96,70', { w: 0.8 }),
      F('leaf', 'M82,70Q85,64 89,67Q93,63 96,69Q93,73 89,71Q85,74 82,70Z', { w: 0.6 }),
      N('a3', circ(86, 74, 1.4) + circ(92, 73.5, 1.4)),
    ],
  },
  {
    id: 'villa_pool', name: 'Villa mit Pool', cat: 'Unterkunft',
    els: [
      N('soft', rr(8, 66, 84, 27, 6)),
      // Pinie
      S('M84,66Q82,48 78,34M80,45Q74,40 70,36', { w: 1 }),
      F('leaf', 'M64,34Q66,24 76,25Q82,18 90,24Q98,26 95,33Q90,38 80,36Q70,39 64,34Z'),
      // Haus
      F('light', rect(22, 38, 46, 28)),
      F('a4', 'M18,39L28,30L62,30L72,39Z'),
      S('M22,51L68,51', { w: 0.6 }),
      F('a2', rect(27, 42, 7, 6), { w: 0.7 }), F('a2', rect(41.5, 42, 7, 6), { w: 0.7 }), F('a2', rect(56, 42, 7, 6), { w: 0.7 }),
      // Loggia mit Bögen
      F('a3', 'M27,66L27,58Q31,52 35,58L35,66Z' + 'M41,66L41,58Q45,52 49,58L49,66Z' + 'M55,66L55,58Q59,52 63,58L63,66Z', { w: 0.7 }),
      // Pool
      F('water', rr(16, 72, 58, 15, 3)),
      S('M21,78Q25,76 29,78Q33,80 37,78M45,82Q49,80 53,82Q57,84 61,82', { s: 'bg', w: 0.6 }),
      S('M66,72L66,68Q66,66 68,66M70,72L70,68Q70,66 72,66', { w: 0.6 }),
      // Liege
      F('a1', poly([[80, 86], [92, 86], [94, 81], [82, 83]]), { w: 0.6 }),
      S('M81,86L81,90M91,86L91,90', { w: 0.6 }),
    ],
  },
  {
    id: 'steinhaus_lunigiana', name: 'Steinhaus (Lunigiana)', cat: 'Unterkunft',
    els: [
      F('leaf', 'M4,74Q20,50 38,62Q56,44 78,56Q88,50 96,58L96,76L4,76Z', { op: 0.55, s: null }),
      F('soft', 'M5,90Q50,85 95,90L95,95L5,95Z'),
      // Kastanienbaum
      S('M16,90L16,72M16,78L11,73M16,76L21,71', { w: 1 }),
      F('leaf', 'M5,66Q4,54 13,52Q18,44 25,51Q31,54 28,63Q27,71 17,71Q7,72 5,66Z'),
      // Haus aus Bruchstein mit Schieferdach
      F('light', rect(30, 50, 42, 39)),
      N('ink', ell(36, 56, 2.2, 1.4) + ell(46, 54.5, 2.6, 1.4) + ell(64, 57, 2.4, 1.5) + ell(33, 70, 2.2, 1.4) +
        ell(68, 72, 2.4, 1.5) + ell(38, 84, 2.6, 1.5) + ell(64, 86, 2.2, 1.3) + ell(56, 64, 2, 1.3), { op: 0.35 }),
      F('a2', 'M26,51L51,37L76,51Z'),
      S('M30,48.7L72,48.7M34,46.4L68,46.4M39,43.6L63,43.6', { w: 0.4 }),
      F('light', rect(61, 34, 5, 8), { w: 0.8 }),
      F('a3', rect(36, 59, 8, 9), { w: 0.7 }), F('a3', rect(57, 59, 8, 9), { w: 0.7 }),
      S('M40,59L40,68M61,59L61,68', { w: 0.5 }),
      // Holzbalkon mit Blumen
      F('a3', rect(52, 68, 18, 2), { w: 0.6 }),
      S('M53,70L53,76M57,70L57,76M61,70L61,76M65,70L65,76M69,70L69,76M52,76L70,76', { w: 0.55 }),
      N('a4', circ(54, 66.8, 1.4) + circ(59, 66.5, 1.4) + circ(64, 66.8, 1.4) + circ(68, 66.5, 1.4)),
      F('a3', 'M38,89L38,79Q42.5,74 47,79L47,89Z'),
      S('M30,89L72,89', { w: 0.6 }),
    ],
  },
];
