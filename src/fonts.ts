// Schriften liegen lokal im Projekt (assets/fonts, Lizenzen jeweils daneben).
// Im Build werden sie als data:-URL in die HTML-Datei eingebettet – es wird nichts aus dem Internet geladen.
import greatVibes from '../assets/fonts/GreatVibes/GreatVibes-Regular.ttf?url';
import allura from '../assets/fonts/Allura/Allura-Regular.ttf?url';
import playfair from '../assets/fonts/PlayfairDisplay/PlayfairDisplay-VF.ttf?url';
import playfairItalic from '../assets/fonts/PlayfairDisplay/PlayfairDisplay-Italic-VF.ttf?url';
import dmSerif from '../assets/fonts/DMSerifDisplay/DMSerifDisplay-Regular.ttf?url';
import dmSerifItalic from '../assets/fonts/DMSerifDisplay/DMSerifDisplay-Italic.ttf?url';
import cormorantItalic from '../assets/fonts/CormorantGaramond/CormorantGaramond-Italic-VF.ttf?url';
import abril from '../assets/fonts/AbrilFatface/AbrilFatface-Regular.ttf?url';
import bebas from '../assets/fonts/BebasNeue/BebasNeue-Regular.ttf?url';
import josefin from '../assets/fonts/JosefinSans/JosefinSans-VF.ttf?url';
import caveat from '../assets/fonts/Caveat/Caveat-VF.ttf?url';
import amatic from '../assets/fonts/AmaticSC/AmaticSC-Regular.ttf?url';
import amaticBold from '../assets/fonts/AmaticSC/AmaticSC-Bold.ttf?url';
import specialElite from '../assets/fonts/SpecialElite/SpecialElite-Regular.ttf?url';

interface FontFile {
  family: string;
  url: string;
  weight?: string;
  style?: string;
}

const FILES: FontFile[] = [
  { family: 'Great Vibes', url: greatVibes },
  { family: 'Allura', url: allura },
  { family: 'Playfair Display', url: playfair, weight: '400 900' },
  { family: 'Playfair Display', url: playfairItalic, weight: '400 900', style: 'italic' },
  { family: 'DM Serif Display', url: dmSerif },
  { family: 'DM Serif Display', url: dmSerifItalic, style: 'italic' },
  { family: 'Cormorant Garamond', url: cormorantItalic, weight: '300 700', style: 'italic' },
  { family: 'Abril Fatface', url: abril },
  { family: 'Bebas Neue', url: bebas },
  { family: 'Josefin Sans', url: josefin, weight: '100 700' },
  { family: 'Caveat', url: caveat, weight: '400 700' },
  { family: 'Amatic SC', url: amatic, weight: '400' },
  { family: 'Amatic SC', url: amaticBold, weight: '700' },
  { family: 'Special Elite', url: specialElite },
];

export const FONT_LIST = [
  'Great Vibes', 'Allura', 'Playfair Display', 'DM Serif Display', 'Cormorant Garamond',
  'Abril Fatface', 'Bebas Neue', 'Josefin Sans', 'Caveat', 'Amatic SC', 'Special Elite',
];

let loaded: Promise<void> | null = null;

/** Lädt alle Schriften und wartet, bis der Browser sie fürs Zeichnen bereit hat. */
export function loadFonts(): Promise<void> {
  if (loaded) return loaded;
  loaded = (async () => {
    const faces = FILES.map((f) => {
      const face = new FontFace(f.family, `url(${f.url})`, {
        weight: f.weight ?? '400',
        style: f.style ?? 'normal',
      });
      document.fonts.add(face);
      return face.load().catch((e) => console.warn('Schrift nicht geladen:', f.family, e));
    });
    await Promise.all(faces);
    await document.fonts.ready;
  })();
  return loaded;
}

// ---------- Schrift-Sets ----------

export type FontRole = 'script' | 'display' | 'italic' | 'caps' | 'number' | 'hand' | 'body';

export interface FontSpec {
  family: string;
  weight: number;
  style?: 'italic' | 'normal';
  /** Optische Korrektur: Faktor auf die Schriftgröße (Schreibschriften wirken kleiner) */
  scale?: number;
  /** Zusätzliche Sperrung in em (für Versalien) */
  tracking?: number;
  upper?: boolean;
}

export type FontSetId = 'elegant' | 'modern' | 'verspielt';

export const FONT_SETS: Record<FontSetId, { name: string; hint: string; roles: Record<FontRole, FontSpec> }> = {
  elegant: {
    name: 'Elegant',
    hint: 'Great Vibes · Playfair Display · Cormorant · Josefin Sans',
    roles: {
      script: { family: 'Great Vibes', weight: 400, scale: 1.12 },
      display: { family: 'Playfair Display', weight: 700 },
      italic: { family: 'Cormorant Garamond', weight: 500, style: 'italic', scale: 1.08 },
      caps: { family: 'Josefin Sans', weight: 600, tracking: 0.42, upper: true },
      number: { family: 'Playfair Display', weight: 400 },
      hand: { family: 'Caveat', weight: 500 },
      body: { family: 'Josefin Sans', weight: 400 },
    },
  },
  modern: {
    name: 'Modern',
    hint: 'Allura · DM Serif Display · Playfair Italic · Bebas Neue · Abril Fatface',
    roles: {
      script: { family: 'Allura', weight: 400, scale: 1.18 },
      display: { family: 'DM Serif Display', weight: 400 },
      italic: { family: 'Playfair Display', weight: 400, style: 'italic' },
      caps: { family: 'Bebas Neue', weight: 400, tracking: 0.32, upper: true, scale: 1.25 },
      number: { family: 'Abril Fatface', weight: 400 },
      hand: { family: 'Caveat', weight: 500 },
      body: { family: 'Josefin Sans', weight: 400 },
    },
  },
  verspielt: {
    name: 'Verspielt',
    hint: 'Caveat · Amatic SC · Abril Fatface',
    roles: {
      script: { family: 'Caveat', weight: 700, scale: 0.95 },
      display: { family: 'Amatic SC', weight: 700, scale: 1.2 },
      italic: { family: 'Caveat', weight: 400, scale: 1.05 },
      caps: { family: 'Amatic SC', weight: 700, tracking: 0.22, upper: true, scale: 1.35 },
      number: { family: 'Abril Fatface', weight: 400 },
      hand: { family: 'Caveat', weight: 500 },
      body: { family: 'Josefin Sans', weight: 400 },
    },
  },
};

/** Liefert einen CSS-Font-String in der aktuellen Zeichen-Einheit (mm). */
export function fontStr(spec: FontSpec, size: number): string {
  const s = size * (spec.scale ?? 1);
  return `${spec.style === 'italic' ? 'italic ' : ''}${spec.weight} ${s.toFixed(3)}px "${spec.family}"`;
}

export function fixedFont(family: string, size: number, weight = 400, italic = false): string {
  return `${italic ? 'italic ' : ''}${weight} ${size.toFixed(3)}px "${family}"`;
}
