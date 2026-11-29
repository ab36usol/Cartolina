/**
 * Tastaturkürzel der App (Seiten wechseln, Rückgängig, Motive mit Pfeiltasten verschieben, Routen- und Schnur-Modus).
 * Methoden der Klasse App (src/ui/app.ts), hier thematisch ausgelagert.
 */
import type { App } from './app';
import { localDelta } from './widgets';

export const keyboardMethods = {

  onKey(this: App, e: KeyboardEvent): void {
    const tag = (e.target as HTMLElement).tagName;
    const editing = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
    if (e.altKey && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
      e.preventDefault();
      this.step(e.key === 'ArrowUp' ? -1 : 1);
    } else if (!editing && (e.key === 'PageUp' || e.key === 'PageDown')) {
      e.preventDefault();
      this.step(e.key === 'PageUp' ? -1 : 1);
    } else if (e.altKey && (e.key === 'w' || e.key === 'W')) {
      e.preventDefault();
      this.reroll();
    } else if (e.key === 'Escape' && this.gridMode) {
      this.togglePageGrid(false);
    } else if (e.key === 'Escape' && this.picker.open) {
      this.picker.close();
    } else if (this.stringMode && !editing && (e.key === 'Enter' || e.key === 'Escape')) {
      e.preventDefault();
      this.setStringMode(false);
    } else if (this.stringMode && !editing && (e.ctrlKey || e.metaKey) && (e.key === 'z' || e.key === 'Z')) {
      e.preventDefault();
      this.stringUndoLast();
    } else if (this.stringMode && !editing && (e.key === 'Delete' || e.key === 'Backspace')) {
      e.preventDefault();
      const page = this.currentPage();
      const row = page.kind === 'day' ? page.rows[0] : null;
      const th = row?.pinboard?.threads;
      if (!row || !th) return;
      if (e.key === 'Delete' && this.stringSel) return this.deleteStringPoint(row, this.stringSel.t, this.stringSel.i);
      const a = this.stringActive ?? (th.length ? { t: th.length - 1, atStart: false } : null);
      if (a && th[a.t]) this.deleteStringPoint(row, a.t, a.atStart ? 0 : th[a.t].points.length - 1);
    } else if (!editing && !this.routeMode && e.key === 'Enter' && this.selKey && this.editSelectedText()) {
      e.preventDefault();
    } else if (this.routeMode && !editing && (e.key === 'Enter' || e.key === 'Escape')) {
      e.preventDefault();
      this.setRouteMode(false);
    } else if (this.routeMode && !editing && e.key === 'Backspace') {
      e.preventDefault();
      const t = this.routeTarget();
      if (t?.cm.route.length) {
        t.cm.route.pop();
        this.changed({ inspector: true });
      }
    } else if (e.key === 'Escape' && this.focusMode && !editing) {
      e.preventDefault();
      this.toggleFocus(false);
    } else if ((e.ctrlKey || e.metaKey) && !e.altKey && (e.key === 's' || e.key === 'S')) {
      e.preventDefault();
      this.saveProject(e.shiftKey);
    } else if (!editing && (e.ctrlKey || e.metaKey) && ((e.key === 'z' || e.key === 'Z') && e.shiftKey || e.key === 'y' || e.key === 'Y')) {
      e.preventDefault();
      this.historyRedo();
    } else if (!editing && (e.ctrlKey || e.metaKey) && (e.key === 'z' || e.key === 'Z')) {
      e.preventDefault();
      this.historyUndo();
    } else if (!editing && this.selKey && !e.altKey && !e.ctrlKey) {
      const step = e.shiftKey ? 2 : 0.4;
      const nudge: Record<string, [number, number]> = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
      if (nudge[e.key]) {
        e.preventDefault();
        const t = this.editsTarget();
        if (!t) return;
        if (!e.repeat) this.pushUndo(t);
        const ed = this.editOf(this.selKey, true)!;
        // Pfeile wirken in Seitenrichtung, auch bei gedrehten Motiven
        const pl = this.placements.find((p) => p.key === this.selKey);
        const [dx, dy] = nudge[e.key];
        const loc = pl ? localDelta(pl.m, dx, dy) : { x: dx, y: dy };
        ed.dx += loc.x;
        ed.dy += loc.y;
        this.editsChanged(false);
      } else if (e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        const t = this.editsTarget();
        if (!t) return;
        if (!e.repeat) this.pushUndo(t);
        const ed = this.editOf(this.selKey, true)!;
        ed.r = ((ed.r ?? 0) + (e.shiftKey ? -5 : 5) + 540) % 360 - 180;
        this.editsChanged(false);
        this.drawOverlay();
      } else if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault();
        this.setHidden(this.selKey, true);
      } else if (e.key === 'Escape') {
        this.selKey = null;
        this.drawOverlay();
        this.renderInspector();
      }
    }
  },
};
