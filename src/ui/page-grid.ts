/**
 * Seitenübersicht: alle Seiten des Fotobuchs als kleine Vorschaubilder mit Ergebnis der Druckprüfung.
 * Ein Klick auf eine Seite wählt sie aus und kehrt zur normalen Vorschau zurück.
 * Methoden der Klasse App (src/ui/app.ts), hier thematisch ausgelagert.
 */
import type { App, Sel } from './app';
import { geometry } from '../formats';
import { lastTextSpots } from '../motifs/draw';
import { pageFileName, pageFormat, pageTitle, type Page } from '../model';
import { checkPage } from '../preflight';
import { renderPage } from '../render/page';
import { h } from './dom';

/** Breite eines Vorschaubilds in CSS-Pixeln */
const THUMB_W = 240;

/** Auswahl, die zu einer Seite gehört */
function selOf(page: Page): Sel {
  if (page.kind === 'day') return { kind: 'row', id: page.rows[0].id };
  if (page.kind === 'achievements') return { kind: 'achievements' };
  if (page.kind === 'motifs') return { kind: 'motifs' };
  if (page.kind === 'studio') return { kind: 'studio' };
  return { kind: 'overview' };
}

function titleOf(page: Page): string {
  if (page.kind === 'overview') return 'Übersicht';
  if (page.kind === 'achievements') return 'Erfolge';
  if (page.kind === 'motifs') return 'Motive';
  if (page.kind === 'studio') return 'Motiv-Studio';
  return `Tag ${page.rows[0].day} · ${pageTitle(page.rows) || 'ohne Titel'}`;
}

export const pageGridMethods = {

  /** Seitenübersicht ein- oder ausblenden. */
  togglePageGrid(this: App, show?: boolean): void {
    const on = show ?? !this.gridMode;
    this.gridMode = on;
    this.stage.hidden = on;
    this.pageGrid.hidden = !on;
    this.gridButton?.classList.toggle('active', on);
    if (on) this.renderPageGrid();
    else {
      cancelAnimationFrame(this.gridRaf);
      this.pageGrid.replaceChildren();
      this.requestPreview();
    }
  },

  /** Zeichnet alle Seiten nacheinander (je eine pro Bild), damit die Oberfläche flüssig bleibt. */
  renderPageGrid(this: App): void {
    cancelAnimationFrame(this.gridRaf);
    const pages = this.pages;
    const current = JSON.stringify(this.sel.kind === 'row' ? selOf(this.currentPage()) : this.sel);
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const tiles = pages.map((page) => {
      const g = geometry(pageFormat(page, this.project));
      const canvas = h('canvas', { class: 'grid-thumb' }) as HTMLCanvasElement;
      const cssW = THUMB_W * (pageFormat(page, this.project).spread ? 2 : 1);
      canvas.style.width = `${cssW}px`;
      canvas.style.height = `${(cssW * g.fullH) / g.fullW}px`;
      const badge = h('span', { class: 'grid-badge' }, '…');
      const sel = selOf(page);
      const tile = h('button', {
        class: 'grid-tile' + (JSON.stringify(sel) === current ? ' current' : ''),
        title: `${pageFileName(page, this.project)} – klicken zum Bearbeiten`,
        onclick: () => {
          this.togglePageGrid(false);
          this.select(sel);
        },
      }, canvas, h('span', { class: 'grid-label' }, h('b', {}, titleOf(page)), badge));
      return { page, canvas, cssW, badge, g, tile };
    });
    this.pageGrid.replaceChildren(
      h('div', { class: 'grid-head' },
        h('b', {}, `Alle Seiten (${pages.length})`),
        h('span', { class: 'muted' }, ' – klicken, um eine Seite zu bearbeiten. Esc schließt die Übersicht.'),
        h('span', { class: 'grow' }),
        h('button', { onclick: () => this.togglePageGrid(false) }, '✕ Schließen'),
      ),
      h('div', { class: 'grid-tiles' }, tiles.map((t) => t.tile)),
    );
    let i = 0;
    const next = () => {
      if (!this.gridMode || i >= tiles.length) return;
      const t = tiles[i++];
      const pxPerMm = (t.cssW * dpr) / t.g.fullW;
      t.canvas.width = Math.round(t.g.fullW * pxPerMm);
      t.canvas.height = Math.round(t.g.fullH * pxPerMm);
      const ctx = t.canvas.getContext('2d')!;
      const placements = renderPage(ctx, t.page, this.project, { pxPerMm, preview: true, photos: this.photos });
      const row = t.page.kind === 'day' ? t.page.rows[0] : null;
      const img = row?.photoId ? this.photos.get(row.photoId) : null;
      const issues = checkPage(t.page, this.project, placements, lastTextSpots(), img ? { width: img.naturalWidth, height: img.naturalHeight } : null);
      const warn = issues.filter((x) => x.level === 'warn').length;
      t.badge.className = 'grid-badge ' + (warn ? 'warn' : issues.length ? 'info' : 'ok');
      t.badge.textContent = warn ? `⚠ ${warn}` : issues.length ? `ℹ ${issues.length}` : '✓';
      t.badge.title = issues.map((x) => x.text).join('\n') || 'Druckprüfung: nichts aufgefallen';
      this.gridRaf = requestAnimationFrame(next);
    };
    this.gridRaf = requestAnimationFrame(next);
  },
};
