/**
 * Rückgängig und Wiederholen für alle Änderungen am Projekt (Strg+Z, Strg+Y bzw. Strg+Umschalt+Z).
 * Nach jeder Änderung (changed) wird der Projektstand als JSON gemerkt; schnelle Folgen von Änderungen
 * (Tippen, Ziehen – weniger als eine Sekunde Abstand) zählen als ein Schritt. Höchstens 100 Schritte.
 * Methoden der Klasse App (src/ui/app.ts), hier thematisch ausgelagert.
 */
import type { App, Sel } from './app';
import { designsOf } from '../model';
import { toast } from './dom';

/** Änderungen mit weniger Abstand (ms) werden zu einem Schritt zusammengefasst */
const GROUP_MS = 1000;
const MAX_STEPS = 100;

export interface HistoryEntry {
  /** Projekt als JSON */
  p: string;
  /** Auswahl zu diesem Zeitpunkt */
  sel: Sel;
}

export const historyMethods = {

  /** Neues Projekt geladen oder begonnen: Verlauf leeren. */
  resetHistory(this: App): void {
    // Designs „Standard“ entstehen sonst erst beim ersten Anzeigen eines Tages – das wäre ein unsichtbarer Schritt
    for (const r of this.project.rows) designsOf(r);
    this.histPast = [];
    this.histFuture = [];
    this.histLast = { p: JSON.stringify(this.project), sel: this.sel };
    this.histTime = 0;
    this.renderHistoryButtons();
  },

  /** Nach einer Änderung aufrufen (siehe changed): merkt sich den Stand vor der Änderung. */
  recordHistory(this: App): void {
    if (this.histRestoring) return;
    const cur: HistoryEntry = { p: JSON.stringify(this.project), sel: this.sel };
    if (!this.histLast) this.histLast = cur;
    if (cur.p === this.histLast.p) return;
    const now = Date.now();
    if (now - this.histTime > GROUP_MS || !this.histPast.length) {
      this.histPast.push(this.histLast);
      if (this.histPast.length > MAX_STEPS) this.histPast.shift();
    }
    this.histLast = cur;
    this.histTime = now;
    this.histFuture = [];
    this.renderHistoryButtons();
  },

  historyUndo(this: App): void {
    const prev = this.histPast.pop();
    if (!prev) return void toast('Nichts zum Rückgängigmachen.');
    if (this.histLast) this.histFuture.push(this.histLast);
    this.restoreHistory(prev);
    toast('Rückgängig gemacht.');
  },

  historyRedo(this: App): void {
    const next = this.histFuture.pop();
    if (!next) return void toast('Nichts zum Wiederholen.');
    if (this.histLast) this.histPast.push(this.histLast);
    this.restoreHistory(next);
    toast('Wiederhergestellt.');
  },

  /** Stellt einen gemerkten Stand wieder her (ohne ihn erneut in den Verlauf aufzunehmen). */
  restoreHistory(this: App, entry: HistoryEntry): void {
    this.closeTextEditor(false);
    this.project = JSON.parse(entry.p);
    const s = entry.sel;
    this.sel = s.kind === 'row' && !this.project.rows.some((r) => r.id === s.id)
      ? (this.project.rows[0] ? { kind: 'row', id: this.project.rows[0].id } : { kind: 'overview' })
      : s;
    this.selKey = this.hoverKey = null;
    this.undo = [];
    this.histRestoring = true;
    try {
      this.refreshAll();
      this.changed();
    } finally {
      this.histRestoring = false;
    }
    this.histLast = entry;
    this.histTime = 0;
    if (this.gridMode) this.renderPageGrid();
    this.renderHistoryButtons();
  },

  /** Knöpfe ↶/↷ in der Werkzeugleiste an den Verlauf anpassen. */
  renderHistoryButtons(this: App): void {
    if (this.undoButton) this.undoButton.disabled = !this.histPast.length;
    if (this.redoButton) this.redoButton.disabled = !this.histFuture.length;
  },
};
