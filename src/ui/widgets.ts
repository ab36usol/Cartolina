/** Kleine UI-Bausteine, die mehrere Teile der Oberfläche nutzen. */
import type { MapZoom } from '../model';
import { h } from './dom';

/** Verschiebung in Seitenrichtung → lokale Richtung eines (evtl. gedrehten) Motivs. */
export function localDelta(m: DOMMatrix, dx: number, dy: number): { x: number; y: number } {
  const inv = m.inverse();
  const a = inv.transformPoint(new DOMPoint(0, 0));
  const b = inv.transformPoint(new DOMPoint(dx, dy));
  return { x: b.x - a.x, y: b.y - a.y };
}

export function append(el: HTMLElement, ...children: (Node | null | false | undefined)[]): void {
  for (const c of children) if (c) el.append(c);
}

export function section(title: string, ...children: (HTMLElement | null)[]): HTMLElement {
  return h('fieldset', { class: 'sec' }, h('legend', {}, title), ...children);
}

export function row2(a: HTMLElement, b: HTMLElement): HTMLElement {
  return h('div', { class: 'row2' }, a, b);
}

export function zoomSelect(cur: MapZoom, set: (z: MapZoom) => void): HTMLElement {
  return h('select', { onchange: (e: Event) => set((e.target as HTMLSelectElement).value as MapZoom) },
    h('option', { value: 'region', selected: cur === 'region' }, 'Region (Ligurien/Toskana)'),
    h('option', { value: 'land', selected: cur === 'land' }, 'Ganz Italien'),
    h('option', { value: 'auto', selected: cur === 'auto' }, 'Automatisch (Route)'));
}
