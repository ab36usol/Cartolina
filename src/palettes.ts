/** Farbpaletten und Farbhilfen (Mischen, Transparenz, Helligkeit). */
export interface Colors {
  /** Hintergrund / Papier */
  bg: string;
  /** Schrift & Linien */
  ink: string;
  /** Akzentfarben */
  a1: string;
  a2: string;
  a3: string;
  a4: string;
}

export type ColorKey = keyof Colors;

export const COLOR_LABELS: Record<ColorKey, string> = {
  bg: 'Hintergrund',
  ink: 'Schrift & Linien',
  a1: 'Akzent 1',
  a2: 'Akzent 2',
  a3: 'Akzent 3',
  a4: 'Akzent 4',
};

export type PaletteId = 'meer' | 'bunt' | 'terracotta' | 'marmor' | 'olive' | 'zitrone' | 'noir' | 'unterwasser';

export const PALETTES: Record<PaletteId, { name: string; colors: Colors }> = {
  meer: {
    name: 'Ligurisches Meer',
    colors: { bg: '#F5F0E6', ink: '#1E3A56', a1: '#2F7EA8', a2: '#8CC3D3', a3: '#E3A857', a4: '#C9573D' },
  },
  bunt: {
    name: 'Cinque-Terre-Bunt',
    colors: { bg: '#FBF5EA', ink: '#2B2D42', a1: '#E4572E', a2: '#F3B21B', a3: '#2A9D8F', a4: '#E98FAE' },
  },
  terracotta: {
    name: 'Terracotta',
    colors: { bg: '#F6ECE1', ink: '#4A2A1E', a1: '#C4553A', a2: '#E9A97F', a3: '#8E5B3A', a4: '#6E7F4C' },
  },
  marmor: {
    name: 'Marmor',
    colors: { bg: '#F4F3F0', ink: '#38393C', a1: '#8E959C', a2: '#DAD8D3', a3: '#B9A684', a4: '#5F6D78' },
  },
  olive: {
    name: 'Olive',
    colors: { bg: '#F2F0E3', ink: '#30402A', a1: '#6B7E36', a2: '#AEBB6B', a3: '#D8BE78', a4: '#8C6A4D' },
  },
  zitrone: {
    name: 'Zitrone',
    colors: { bg: '#FFFAEA', ink: '#203D33', a1: '#F0BE22', a2: '#F8DE80', a3: '#5C8E46', a4: '#2D6D9E' },
  },
  noir: {
    name: 'Noir (Krimi)',
    colors: { bg: '#16171B', ink: '#ECE4D2', a1: '#B42A21', a2: '#CDB585', a3: '#6D7077', a4: '#3B3E46' },
  },
  unterwasser: {
    name: 'Unterwasser',
    colors: { bg: '#0B3A5C', ink: '#EAF7FB', a1: '#25A7C8', a2: '#86DDEA', a3: '#F2A5C3', a4: '#FFC264' },
  },
};

export function resolveColors(paletteId: PaletteId, overrides?: Partial<Colors>): Colors {
  const base = (PALETTES[paletteId] ?? PALETTES.meer).colors;
  return { ...base, ...(overrides ?? {}) };
}

// ---------- Farb-Hilfen ----------

export function hexToRgb(hex: string): [number, number, number] {
  let h = hex.replace('#', '');
  if (h.length === 3) h = h.split('').map((c) => c + c).join('');
  const n = parseInt(h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function rgbToHex(r: number, g: number, b: number): string {
  const c = (v: number) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0');
  return `#${c(r)}${c(g)}${c(b)}`;
}

export function rgba(hex: string, a: number): string {
  const [r, g, b] = hexToRgb(hex);
  return `rgba(${r},${g},${b},${a})`;
}

export function mix(a: string, b: string, t: number): string {
  const x = hexToRgb(a), y = hexToRgb(b);
  return rgbToHex(x[0] + (y[0] - x[0]) * t, x[1] + (y[1] - x[1]) * t, x[2] + (y[2] - x[2]) * t);
}

export function luminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex).map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function isDark(hex: string): boolean {
  return luminance(hex) < 0.25;
}
