/** Grundlagen des Renderings: Zufallsgenerator mit Seed (gleiche Nummer = gleiches Bild), Boxen, Render-Kontext. */
import type { Colors } from '../palettes';
import type { FontRole, FontSpec } from '../fonts';
import type { Geometry, PageFormat } from '../formats';
import type { Project, Row } from '../model';

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

export type Rng = () => number;

/** Kleiner Zufallsgenerator mit Seed: gleiche Varianten-Nummer ergibt immer dasselbe Bild. */
export function mulberry32(seed: number): Rng {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function rnd(r: Rng, a: number, b: number): number {
  return a + (b - a) * r();
}
export function pick<T>(r: Rng, arr: T[]): T {
  return arr[Math.floor(r() * arr.length) % arr.length];
}
export function chance(r: Rng, p: number): boolean {
  return r() < p;
}

export interface PageInfo {
  title: string;
  day: number;
  subtitle: string;
  date: string;
  country: string;
  region: string;
  coords: string;
  motifs: string[];
  rows: Row[];
}

export interface RC {
  ctx: CanvasRenderingContext2D;
  /** Format dieser Seite (eigenes oder Projektformat) */
  format: PageFormat;
  g: Geometry;
  /** inkl. Beschnitt */
  full: Box;
  /** Endformat */
  trim: Box;
  /** innerhalb Sicherheitsabstand */
  safe: Box;
  /** Hauptbereich für die Gestaltung (bei Doppelseiten eine Hälfte) */
  box: Box;
  /** bei Doppelseiten die andere Hälfte, sonst null */
  other: Box | null;
  colors: Colors;
  fonts: Record<FontRole, FontSpec>;
  rng: Rng;
  seed: number;
  pxPerMm: number;
  preview: boolean;
  texture: boolean;
  project: Project;
  info: PageInfo;
  photo: HTMLImageElement | null;
  photoFocus: [number, number];
  /** Einheit: 1 % der kürzeren Seite des Hauptbereichs (für skalierbare Layouts) */
  u: number;
}

export function inset(b: Box, d: number): Box {
  return { x: b.x + d, y: b.y + d, w: b.w - 2 * d, h: b.h - 2 * d };
}

export function cx(b: Box): number {
  return b.x + b.w / 2;
}
export function cy(b: Box): number {
  return b.y + b.h / 2;
}

/** Pfad eines Rechtecks mit abgerundeten Ecken (Radius ohne Begrenzung; vgl. roundRectPath in layouts/kit.ts). */
export function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
