/**
 * Vorschau rechts: Seite zeichnen und Auswahl-Rahmen der verschiebbaren Elemente darüberlegen.
 * Methoden der Klasse App (src/ui/app.ts), hier thematisch ausgelagert.
 */
import { studioPixelSize } from '../export/studio';
import type { App } from './app';
import { lastTextSpots } from '../motifs/draw';
import { pageTitle } from '../model';
import { geometry, pixelSize } from '../formats';
import { drawGuides, renderPage } from '../render/page';
import type { Placement } from '../motifs/draw';
import { toast } from './dom';

export const previewMethods = {

  // ------------------------------------------------------------------ Vorschau

  requestPreview(this: App): void {
    cancelAnimationFrame(this.raf);
    this.raf = requestAnimationFrame(() => this.renderPreview());
  },

  updatePageLabel(this: App): void {
    const pages = this.pages;
    const page = this.currentPage();
    const idx = page.kind === 'motifs' || page.kind === 'studio' ? -1 : pages.findIndex((p) => p === page || (p.kind === 'day' && page.kind === 'day' && p.rows[0].id === page.rows[0].id) || (p.kind === page.kind && p.kind !== 'day'));
    const title = page.kind === 'overview' ? this.project.overview.title || 'Übersicht'
      : page.kind === 'motifs' ? 'Motiv-Übersicht'
      : page.kind === 'studio' ? 'Motiv-Studio'
      : page.kind === 'achievements' ? this.project.achievements.title || 'Erfolge'
      : `Tag ${page.rows[0].day} · ${pageTitle(page.rows) || 'ohne Titel'}`;
    this.pageLabel.textContent = idx >= 0 ? `Seite ${idx + 1} von ${pages.length}: ${title}` : title;
  },

  /** Große Vorschau ein- oder ausschalten: der linke Bereich verschwindet, die Seite bekommt den ganzen Platz. */
  toggleFocus(this: App, show?: boolean): void {
    const on = show ?? !this.focusMode;
    this.focusMode = on;
    this.root.classList.toggle('focus-preview', on);
    this.focusButton.classList.toggle('active', on);
    this.focusButton.textContent = on ? '✕ Verkleinern' : '⛶ Groß';
    this.focusButton.title = on ? 'Tabelle und Detailbereich wieder einblenden (Esc)' : 'Vorschau groß: Tabelle und Detailbereich ausblenden (Esc beendet)';
    // die Bühne ändert ihre Größe – der ResizeObserver passt die Seite neu ein; zur Sicherheit auch direkt
    this.requestPreview();
  },

  renderPreview(this: App): void {
    const page = this.currentPage();
    this.updatePageLabel();
    const fmt = this.curFormat();
    const g = geometry(fmt);
    const stage = this.stage.getBoundingClientRect();
    const pad = 28;
    const availW = Math.max(100, stage.width - pad * 2), availH = Math.max(100, stage.height - pad * 2);
    const k = Math.min(availW / g.fullW, availH / g.fullH);
    const cssW = g.fullW * k, cssH = g.fullH * k;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const pw = Math.round(cssW * dpr), ph = Math.round(cssH * dpr);
    this.canvas.style.width = `${cssW}px`;
    this.canvas.style.height = `${cssH}px`;
    if (this.canvas.width !== pw || this.canvas.height !== ph) {
      this.canvas.width = this.overlay.width = pw;
      this.canvas.height = this.overlay.height = ph;
    }
    this.overlay.style.width = `${cssW}px`;
    this.overlay.style.height = `${cssH}px`;
    const ctx = this.canvas.getContext('2d')!;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, pw, ph);
    const pxPerMm = pw / g.fullW;
    try {
      this.placements = renderPage(ctx, page, this.project, { pxPerMm, preview: true, photos: this.photos });
      this.textSpots = lastTextSpots();
      this.pxPerMm = pxPerMm;
      this.refreshTextsSection();
      this.updatePreflight();
      if (this.showGuides) drawGuides(ctx, fmt, pxPerMm);
    } catch (e) {
      console.error(e);
      toast('Fehler beim Zeichnen: ' + (e as Error).message);
    }
    const px = pixelSize(fmt);
    const f = fmt;
    if (page.kind === 'studio') {
      const sp = studioPixelSize(this.project);
      this.infoLine.textContent = `Motiv-Studio · Download: ${sp.w} × ${sp.h} px (rechts unter „Bild & Download“) · Motiv und Texte mit der Maus verschieben, skalieren, drehen`;
    } else this.infoLine.textContent =
      (fmt !== this.project.format ? 'Eigenes Seitenformat · ' : '') +
      `${f.spread ? 'Doppelseite ' : ''}${(g.trimW / 10).toLocaleString('de-DE')} × ${(g.trimH / 10).toLocaleString('de-DE')} cm` +
      ` + ${f.bleedMm.toLocaleString('de-DE')} mm Beschnitt · Export: ${px.w} × ${px.h} px bei 300 dpi` +
      (this.showGuides ? ' · rot gestrichelt = Schnittkante, blau = Sicherheitsabstand' : '') +
      (this.placements.length ? ' · Elemente mit der Maus verschieben, skalieren, drehen' : '');
    this.drawOverlay();
    void pw; void ph;
  },

  /** Rahmen um Motiv unter der Maus bzw. ausgewähltes Motiv (eigene Ebene, nicht im Export). */
  drawOverlay(this: App): void {
    const ov = this.overlay;
    const g = ov.getContext('2d')!;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, ov.width, ov.height);
    const b = geometry(this.curFormat()).bleed;
    const toPx = (pt: DOMPoint): [number, number] => [(pt.x + b) * this.pxPerMm, (pt.y + b) * this.pxPerMm];
    const dpr = window.devicePixelRatio || 1;
    if (this.stringMode) return this.drawStringHandles(g, toPx, dpr);
    this.drawPreflightMarks(g, toPx, dpr);
    const outline = (pl: Placement, selected: boolean) => {
      const cs = this.corners(pl).map(toPx);
      g.beginPath();
      cs.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
      g.closePath();
      g.lineWidth = 1.5 * dpr;
      g.setLineDash([]);
      g.strokeStyle = 'rgba(255,255,255,0.9)';
      g.stroke();
      g.setLineDash(selected ? [7 * dpr, 4 * dpr] : [4 * dpr, 4 * dpr]);
      g.strokeStyle = '#2f6f8f';
      g.stroke();
      g.setLineDash([]);
      if (!selected) return;
      for (const [x, y] of cs) {
        g.fillStyle = '#ffffff';
        g.strokeStyle = '#2f6f8f';
        g.fillRect(x - 5 * dpr, y - 5 * dpr, 10 * dpr, 10 * dpr);
        g.strokeRect(x - 5 * dpr, y - 5 * dpr, 10 * dpr, 10 * dpr);
      }
      const ed = this.editsTarget()?.[pl.key];
      const rh = this.rotHandle(pl);
      const [hx, hy] = toPx(new DOMPoint(rh.x, rh.y));
      const [tx, ty] = toPx(new DOMPoint(rh.top.x, rh.top.y));
      g.strokeStyle = '#2f6f8f';
      g.lineWidth = 1.5 * dpr;
      g.beginPath();
      g.moveTo(tx, ty);
      g.lineTo(hx, hy);
      g.stroke();
      g.beginPath();
      g.arc(hx, hy, 7 * dpr, 0, Math.PI * 2);
      g.fillStyle = '#ffffff';
      g.fill();
      g.stroke();
      g.beginPath();
      g.arc(hx, hy, 3.6 * dpr, -Math.PI * 0.9, Math.PI * 0.55);
      g.stroke();
      const rot = Math.round(ed?.r ?? 0);
      const label = `${pl.label} · ${Math.round((ed?.s ?? 1) * 100)} %${rot ? ` · ${rot}°` : ''}`;
      const top = cs.reduce((a, c) => (c[1] < a[1] ? c : a));
      g.font = `${12 * dpr}px "Segoe UI", sans-serif`;
      const w = g.measureText(label).width + 12 * dpr;
      const lx = Math.min(Math.max(0, top[0] - w / 2), ov.width - w);
      const ly = Math.max(...cs.map((c) => c[1])) + 8 * dpr + 20 * dpr > ov.height ? Math.max(0, top[1] - 28 * dpr) : Math.max(...cs.map((c) => c[1])) + 8 * dpr;
      g.fillStyle = '#2f6f8f';
      g.fillRect(lx, ly, w, 20 * dpr);
      g.fillStyle = '#fff';
      g.fillText(label, lx + 6 * dpr, ly + 14.5 * dpr);
    };
    const hov = this.placements.find((p) => p.key === this.hoverKey && p.key !== this.selKey);
    if (hov) outline(hov, false);
    const sel = this.placements.find((p) => p.key === this.selKey);
    if (sel) outline(sel, true);
  },
};
