/**
 * Druckprüfung in der Oberfläche: Ergebnis der angezeigten Seite als Knopf in der Vorschauleiste und als Liste im
 * Inspektor, Markierung der Stellen in der Vorschau, Nachfrage vor dem Export bei Warnungen.
 * Methoden der Klasse App (src/ui/app.ts), hier thematisch ausgelagert.
 */
import type { App } from './app';
import { checkPage, checkProject, type PreflightIssue } from '../preflight';
import { h } from './dom';

export const preflightUiMethods = {

  /** Prüft die gerade gezeichnete Seite (nach jedem Rendern der Vorschau). */
  updatePreflight(this: App): void {
    const page = this.currentPage();
    const row = page.kind === 'day' ? page.rows[0] : null;
    const img = row?.photoId ? this.photos.get(row.photoId) : null;
    this.preflightIssues = checkPage(page, this.project, this.placements, this.textSpots, img ? { width: img.naturalWidth, height: img.naturalHeight } : null);
    this.renderPreflightBadge();
    this.refreshPreflightSection();
  },

  renderPreflightBadge(this: App): void {
    const b = this.preflightBadge;
    if (!b) return;
    const warn = this.preflightIssues.filter((i) => i.level === 'warn').length;
    const info = this.preflightIssues.length - warn;
    b.className = 'preflight-badge' + (warn ? ' warn' : info ? ' info' : ' ok') + (this.preflightShow ? ' active' : '');
    b.textContent = warn || info
      ? `⚠ ${[warn ? `${warn} Warnung${warn > 1 ? 'en' : ''}` : '', info ? `${info} Hinweis${info > 1 ? 'e' : ''}` : ''].filter(Boolean).join(' · ')}`
      : '✓ Druckprüfung';
    b.title = warn || info ? 'Druckprüfung dieser Seite – klicken, um die Stellen in der Vorschau zu markieren' : 'Druckprüfung: auf dieser Seite ist nichts aufgefallen';
  },

  /** Markierung der gefundenen Stellen ein-/ausschalten. */
  togglePreflight(this: App): void {
    this.preflightShow = !this.preflightShow;
    this.renderPreflightBadge();
    this.drawOverlay();
    const det = this.preflightBox?.closest('details');
    if (det && this.preflightShow) {
      det.open = true;
      det.scrollIntoView({ block: 'nearest' });
    }
  },

  /** Zeichnet die gefundenen Stellen als gestrichelte Rahmen in die Vorschau. */
  drawPreflightMarks(this: App, g: CanvasRenderingContext2D, toPx: (pt: DOMPoint) => [number, number], dpr: number): void {
    const list = this.preflightShow ? this.preflightIssues : this.preflightHover ? [this.preflightHover] : [];
    for (const issue of list) {
      if (!issue.area?.length) continue;
      const pts = issue.area.map((p) => toPx(new DOMPoint(p.x, p.y)));
      const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
      const pad = 3 * dpr;
      const x0 = Math.min(...xs) - pad, y0 = Math.min(...ys) - pad, w = Math.max(...xs) - x0 + pad, hh = Math.max(...ys) - y0 + pad;
      const hot = issue === this.preflightHover;
      g.save();
      g.fillStyle = issue.level === 'warn' ? 'rgba(214,40,40,0.10)' : 'rgba(230,150,20,0.10)';
      g.fillRect(x0, y0, w, hh);
      g.lineWidth = (hot ? 3 : 2) * dpr;
      g.setLineDash([6 * dpr, 4 * dpr]);
      g.strokeStyle = issue.level === 'warn' ? '#d62828' : '#e69614';
      g.strokeRect(x0, y0, w, hh);
      g.restore();
    }
  },

  /** Abschnitt „Druckprüfung“ im Inspektor (Inhalt folgt nach dem Zeichnen der Vorschau). */
  preflightSection(this: App): HTMLElement {
    this.preflightBox = h('div', { class: 'preflight-list' });
    const det = h('details', { class: 'sec preflight-sec', open: this.preflightShow },
      h('summary', {}, 'Druckprüfung'),
      this.preflightBox,
    ) as HTMLDetailsElement;
    det.addEventListener('toggle', () => {
      if (det.open !== this.preflightShow) this.togglePreflight();
    });
    this.refreshPreflightSection();
    return det;
  },

  refreshPreflightSection(this: App): void {
    const box = this.preflightBox;
    if (!box || !box.isConnected) return;
    const issues = this.preflightIssues;
    const summary = box.closest('details')?.querySelector('summary');
    const warn = issues.filter((i) => i.level === 'warn').length;
    if (summary) summary.textContent = issues.length ? `Druckprüfung – ${warn ? `${warn} Warnung${warn > 1 ? 'en' : ''}` : ''}${warn && issues.length > warn ? ', ' : ''}${issues.length > warn ? `${issues.length - warn} Hinweis${issues.length - warn > 1 ? 'e' : ''}` : ''}` : 'Druckprüfung – alles in Ordnung';
    box.replaceChildren(
      ...(issues.length
        ? issues.map((issue) => {
            const li = h('div', { class: 'preflight-item ' + issue.level }, issue.level === 'warn' ? '⚠ ' : 'ℹ ', issue.text);
            li.addEventListener('mouseenter', () => { this.preflightHover = issue; this.drawOverlay(); });
            li.addEventListener('mouseleave', () => { this.preflightHover = null; this.drawOverlay(); });
            return li;
          })
        : [h('p', { class: 'muted' }, 'Auf dieser Seite ist nichts aufgefallen: Texte im Sicherheitsabstand, keine Überlappungen, Fotos scharf genug.')]),
      h('p', { class: 'muted' }, 'Geprüft werden Texte am Rand und im Falz, überlappende Texte, angeschnittene Motive, die Auflösung eigener Fotos und der Titel. Fahre über einen Eintrag, um die Stelle zu sehen.'),
    );
  },

  /**
   * Vor dem Export: bei Warnungen nachfragen. all = alle Seiten prüfen (ZIP), sonst nur die angezeigte.
   * Liefert true, wenn exportiert werden soll.
   */
  confirmPreflight(this: App, all: boolean): boolean {
    const found: { name: string; issue: PreflightIssue }[] = [];
    if (all) {
      for (const r of checkProject(this.project, this.photos)) for (const issue of r.issues) if (issue.level === 'warn') found.push({ name: r.name.replace(/\.png$/, ''), issue });
      this.requestPreview(); // die Prüfung hat auf einer eigenen Fläche gezeichnet – Vorschau-Daten neu erfassen
    } else {
      for (const issue of this.preflightIssues) if (issue.level === 'warn') found.push({ name: '', issue });
    }
    if (!found.length) return true;
    const lines = found.slice(0, 8).map((f) => `• ${f.name ? f.name + ': ' : ''}${f.issue.text}`);
    if (found.length > 8) lines.push(`… und ${found.length - 8} weitere`);
    return confirm(`Die Druckprüfung hat ${found.length === 1 ? 'eine Warnung' : `${found.length} Warnungen`} gefunden:\n\n${lines.join('\n')}\n\nTrotzdem exportieren?`);
  },
};
