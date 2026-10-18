export interface FormatPreset {
  id: string;
  name: string;
  /** Breite × Höhe einer Einzelseite in cm */
  w: number;
  h: number;
}

// Ungefähre CEWE-Fotobuch-Formate (Einzelseite). Bitte die genauen Maße in der CEWE-Software prüfen!
export const FORMAT_PRESETS: FormatPreset[] = [
  { id: 'kids', name: 'Kids / Klein quadratisch – ca. 14 × 14 cm', w: 14, h: 14 },
  { id: 'kompakt-pano', name: 'Kompakt Panorama (quer) – ca. 19 × 15 cm', w: 19, h: 15 },
  { id: 'quadratisch', name: 'Quadratisch – ca. 21 × 21 cm', w: 21, h: 21 },
  { id: 'gross-hoch', name: 'Groß (hoch) – ca. 21 × 28 cm', w: 21, h: 28 },
  { id: 'gross-pano', name: 'Groß Panorama (quer) – ca. 28 × 21 cm', w: 28, h: 21 },
  { id: 'xl', name: 'XL quadratisch – ca. 30 × 30 cm', w: 30, h: 30 },
  { id: 'xxl-hoch', name: 'XXL (hoch) – ca. 28 × 36 cm', w: 28, h: 36 },
  { id: 'xxl-pano', name: 'XXL Panorama (quer) – ca. 38 × 29 cm', w: 38, h: 29 },
  { id: 'custom', name: 'Eigenes Format (frei in cm)', w: 20, h: 20 },
];

export interface PageFormat {
  presetId: string;
  /** Einzelseite in cm */
  widthCm: number;
  heightCm: number;
  /** Doppelseite (zwei Seiten nebeneinander) */
  spread: boolean;
  /** Beschnittzugabe je Seite in mm */
  bleedMm: number;
  /** Sicherheitsabstand vom Rand in mm (nur Hilfslinie in der Vorschau) */
  safeMm: number;
  /** Bei Doppelseiten: Text auf linker oder rechter Seite */
  spreadTextSide: 'left' | 'right';
}

export const DEFAULT_FORMAT: PageFormat = {
  presetId: 'gross-pano',
  widthCm: 28,
  heightCm: 21,
  spread: false,
  bleedMm: 3,
  safeMm: 10,
  spreadTextSide: 'right',
};

export interface Geometry {
  /** Endformat (ohne Beschnitt) in mm */
  trimW: number;
  trimH: number;
  bleed: number;
  /** Gesamtfläche inkl. Beschnitt in mm */
  fullW: number;
  fullH: number;
}

export function geometry(f: PageFormat): Geometry {
  const trimW = f.widthCm * 10 * (f.spread ? 2 : 1);
  const trimH = f.heightCm * 10;
  const bleed = Math.max(0, f.bleedMm);
  return { trimW, trimH, bleed, fullW: trimW + 2 * bleed, fullH: trimH + 2 * bleed };
}

export const DPI = 300;
export const PX_PER_MM_300 = DPI / 25.4;

export function pixelSize(f: PageFormat, dpi = DPI): { w: number; h: number } {
  const g = geometry(f);
  const k = dpi / 25.4;
  return { w: Math.round(g.fullW * k), h: Math.round(g.fullH * k) };
}
