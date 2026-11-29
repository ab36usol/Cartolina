// Motiv-Bibliothek: selbst gezeichnete Strichzeichnungen im einheitlichen Stil.
// Koordinatensystem 0–100. Linien in "ink", Flächen in Palettenfarben (a1–a4, soft, light, bg).
// Die Motive selbst stehen in bibliothek/*.ts – in der Reihenfolge, in der sie in der Motiv-Übersicht erscheinen.
import { EXTRA_MOTIFS } from './extra';
import { ERFOLG_MOTIFS } from './erfolge';
import { UNTERWEGS } from './bibliothek/unterwegs';
import { KUESTE } from './bibliothek/kueste';
import { NATUR } from './bibliothek/natur';
import { ORTE } from './bibliothek/orte';
import { FREIZEIT } from './bibliothek/freizeit';
import { UNTERKUNFT } from './bibliothek/unterkunft';
import { REISE } from './bibliothek/reise';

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
  /** Eigenes Motiv aus einem hochgeladenen Bild (statt Linien und Flächen, siehe custom.ts) */
  image?: true;
}

// ---------------------------------------------------------------- Bibliothek

export const MOTIFS: Motif[] = [...UNTERWEGS, ...KUESTE, ...NATUR, ...ORTE, ...UNTERKUNFT, ...FREIZEIT];

MOTIFS.push(...EXTRA_MOTIFS, ...REISE, ...ERFOLG_MOTIFS);

export const MOTIF_MAP: Record<string, Motif> = Object.fromEntries(MOTIFS.map((m) => [m.id, m]));

export const MOTIF_CATEGORIES = Array.from(new Set(MOTIFS.map((m) => m.cat)));

/** Kategorie der eigenen Motive (siehe custom.ts) */
export const CUSTOM_CAT = 'Eigene Motive';

/** Kategorien für die Motiv-Auswahl: eigene Motive zuerst (falls vorhanden), dann die Bibliothek. */
export function motifCategories(): string[] {
  return MOTIFS.some((m) => m.image) ? [CUSTOM_CAT, ...MOTIF_CATEGORIES] : MOTIF_CATEGORIES;
}
