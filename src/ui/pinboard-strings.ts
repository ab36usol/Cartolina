/**
 * Layout „Pinnwand“: rote Schnüre zwischen den Zetteln frei bearbeiten.
 * Methoden der Klasse App (src/ui/app.ts), hier thematisch ausgelagert.
 */
import type { App } from './app';
import type { Row, StringPoint, StringThread } from '../model';
import { h, toast } from './dom';
import { pinboardGeometry, threadsFromGeometry, type PinboardGeometry } from '../render/layouts/pinnwand';
import { section } from './widgets';

export const pinboardStringsMethods = {

  // ------------------------------------------------------------------ Pinnwand: rote Schnur bearbeiten

  /** Aktuelle Pinnwand-Seite mit Geometrie aus der letzten Vorschau, sonst null. */
  stringTarget(this: App): { row: Row; g: PinboardGeometry } | null {
    const page = this.currentPage();
    if (page.kind !== 'day' || page.rows[0].layout !== 'pinnwand') return null;
    const g = pinboardGeometry();
    if (!g || g.rowId !== page.rows[0].id) return null;
    return { row: page.rows[0], g };
  },

  /** Eigene Schnüre der Zeile; beim ersten Bearbeiten werden die automatischen übernommen. */
  ownThreads(this: App, t: { row: Row; g: PinboardGeometry }): StringThread[] {
    if (!t.row.pinboard) t.row.pinboard = { threads: threadsFromGeometry(t.g) };
    return t.row.pinboard.threads;
  },

  stringTol(this: App, g: PinboardGeometry): number {
    return Math.min(g.trim.w, g.trim.h) * 0.022;
  },

  stringPointAt(this: App, g: PinboardGeometry, p: { x: number; y: number }): { t: number; i: number } | null {
    let best: { t: number; i: number } | null = null, bd = this.stringTol(g);
    g.threads.forEach((th, t) => th.forEach((q) => {
      if (q.hidden) return;
      const d = Math.hypot(q.x - p.x, q.y - p.y);
      if (d < bd) { bd = d; best = { t, i: q.i }; }
    }));
    return best;
  },

  /** Teilstück der Schnur unter p → Einfügeposition (t, i = Index des neuen Punkts). */
  stringSegmentAt(this: App, g: PinboardGeometry, p: { x: number; y: number }): { t: number; i: number } | null {
    const tol = this.stringTol(g) * 0.8;
    let best: { t: number; i: number } | null = null, bd = tol;
    g.threads.forEach((th, t) => {
      const vis = th.filter((q) => !q.hidden);
      for (let k = 1; k < vis.length; k++) {
        const a = vis[k - 1], b = vis[k];
        const len = Math.hypot(b.x - a.x, b.y - a.y);
        const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2 + len * 0.05;
        for (let s = 1; s < 24; s++) {
          const u = s / 24;
          const x = (1 - u) * (1 - u) * a.x + 2 * (1 - u) * u * mx + u * u * b.x;
          const y = (1 - u) * (1 - u) * a.y + 2 * (1 - u) * u * my + u * u * b.y;
          const d = Math.hypot(x - p.x, y - p.y);
          if (d < bd) { bd = d; best = { t, i: b.i }; }
        }
      }
    });
    return best;
  },

  /** Reißzwecke eines Zettels in der Nähe von p (zum Festpinnen). */
  stringAnchorAt(this: App, g: PinboardGeometry, p: { x: number; y: number }): string | null {
    let best: string | null = null, bd = this.stringTol(g) * 1.8;
    for (const [k, q] of Object.entries(g.pins)) {
      if (!q) continue;
      const d = Math.hypot(q.x - p.x, q.y - p.y);
      if (d < bd) { bd = d; best = k; }
    }
    return best;
  },

  stringPoint(this: App, g: PinboardGeometry, p: { x: number; y: number }, snap: boolean): StringPoint {
    const anchor = snap ? this.stringAnchorAt(g, p) : null;
    const q = anchor ? g.pins[anchor]! : p;
    return { ...(anchor ? { anchor } : {}), u: (q.x - g.trim.x) / g.trim.w, v: (q.y - g.trim.y) / g.trim.h };
  },

  stringSnapshot(this: App, row: Row): void {
    this.stringUndo.push(JSON.stringify(row.pinboard ?? null));
    if (this.stringUndo.length > 100) this.stringUndo.shift();
  },

  stringUndoLast(this: App): void {
    const page = this.currentPage();
    const s = this.stringUndo.pop();
    if (page.kind !== 'day' || s == null) return toast('Nichts zum Rückgängigmachen.');
    const v = JSON.parse(s);
    if (v) page.rows[0].pinboard = v;
    else delete page.rows[0].pinboard;
    this.stringSel = null;
    this.changed({ inspector: true });
  },

  /** Leere bzw. einzelne Punkte ohne Verbindung aufräumen. */
  tidyThreads(this: App, row: Row): void {
    if (!row.pinboard) return;
    row.pinboard.threads = row.pinboard.threads.filter((t) => t.points.length >= 2);
  },

  setStringMode(this: App, on: boolean): void {
    const t = this.stringTarget();
    if (on && !t) return toast('Die Vorschau der Pinnwand ist noch nicht bereit.');
    this.stringMode = on;
    this.stringSel = null;
    this.stringDrag = null;
    if (on && t) {
      this.stringSnapshot(t.row);
      this.ownThreads(t);
      this.stringActive = null;
      this.selKey = this.hoverKey = null;
      toast('Klick auf die Wand oder eine Reißzwecke = Punkt · Klick auf die Schnur = Punkt einfügen · Ziehen = verschieben · Alt+Klick = löschen · Enter = fertig', 7000);
    } else {
      const page = this.currentPage();
      if (page.kind === 'day') this.tidyThreads(page.rows[0]);
    }
    this.overlay.style.cursor = on ? 'crosshair' : 'default';
    this.changed({ inspector: true });
  },

  deleteStringPoint(this: App, row: Row, t: number, i: number): void {
    const th = row.pinboard?.threads[t];
    if (!th) return;
    this.stringSnapshot(row);
    th.points.splice(i, 1);
    if (!th.points.length) {
      row.pinboard!.threads.splice(t, 1);
      this.stringActive = null;
    }
    this.stringSel = null;
    this.changed({ inspector: true });
  },

  onStringDown(this: App, e: PointerEvent): void {
    const t = this.stringTarget();
    if (!t) return;
    e.preventDefault();
    const p = this.eventMm(e);
    const threads = this.ownThreads(t);
    const hit = this.stringPointAt(t.g, p);
    if (hit && e.altKey) return this.deleteStringPoint(t.row, hit.t, hit.i);
    if (hit) {
      this.stringSnapshot(t.row);
      this.overlay.setPointerCapture(e.pointerId);
      this.stringDrag = { ...hit, moved: false };
      return;
    }
    const seg = this.stringSegmentAt(t.g, p);
    this.stringSnapshot(t.row);
    if (seg && !e.shiftKey) {
      // Punkt in die Schnur einfügen und gleich verschiebbar machen
      threads[seg.t].points.splice(seg.i, 0, this.stringPoint(t.g, p, false));
      this.stringDrag = { t: seg.t, i: seg.i, moved: true };
      this.stringSel = { t: seg.t, i: seg.i };
      this.overlay.setPointerCapture(e.pointerId);
      this.requestPreview();
      return;
    }
    // Neuer Punkt am Ende (bzw. Anfang) der aktiven Schnur; Umschalt = neue Schnur
    const pt = this.stringPoint(t.g, p, true);
    let a = this.stringActive;
    if (e.shiftKey || !a || !threads[a.t]) {
      threads.push({ points: [] });
      a = this.stringActive = { t: threads.length - 1, atStart: false };
    }
    const pts = threads[a.t].points;
    const end = a.atStart ? pts[0] : pts[pts.length - 1];
    if (end && pt.anchor && end.anchor === pt.anchor) return;
    if (a.atStart) pts.unshift(pt);
    else pts.push(pt);
    this.stringSel = { t: a.t, i: a.atStart ? 0 : pts.length - 1 };
    this.changed({ inspector: true });
  },

  onStringMove(this: App, e: PointerEvent): void {
    const t = this.stringTarget();
    if (!t) return;
    const p = this.eventMm(e);
    const d = this.stringDrag;
    if (d) {
      const pt = t.row.pinboard?.threads[d.t]?.points[d.i];
      if (!pt) return;
      const np = this.stringPoint(t.g, p, false);
      delete pt.anchor;
      pt.u = Math.max(-0.05, Math.min(1.05, np.u));
      pt.v = Math.max(-0.05, Math.min(1.05, np.v));
      d.moved = true;
      this.requestPreview();
      return;
    }
    const over = this.stringPointAt(t.g, p);
    this.overlay.style.cursor = over ? (e.altKey ? 'not-allowed' : 'grab') : this.stringSegmentAt(t.g, p) ? 'copy' : 'crosshair';
  },

  onStringUp(this: App, e: PointerEvent): void {
    const d = this.stringDrag;
    if (!d) return;
    this.stringDrag = null;
    if (this.overlay.hasPointerCapture(e.pointerId)) this.overlay.releasePointerCapture(e.pointerId);
    const t = this.stringTarget();
    const th = t?.row.pinboard?.threads[d.t];
    if (!t || !th) return;
    if (!d.moved) {
      // Klick auf eine Reißzwecke einer anderen Schnur, während eine Schnur gezogen wird: dort festpinnen
      const a = this.stringActive;
      const hp = th.points[d.i];
      const at = a ? t.row.pinboard!.threads[a.t] : undefined;
      if (a && at && a.t !== d.t && hp?.anchor) {
        const end = a.atStart ? at.points[0] : at.points[at.points.length - 1];
        if (end?.anchor !== hp.anchor) {
          const np = { anchor: hp.anchor, u: hp.u, v: hp.v };
          if (a.atStart) at.points.unshift(np);
          else at.points.push(np);
          this.stringSel = { t: a.t, i: a.atStart ? 0 : at.points.length - 1 };
          this.changed({ inspector: true });
          return;
        }
      }
      // Klick auf einen Punkt: auswählen; an einem Ende geht die Schnur dort weiter
      this.stringUndo.pop();
      this.stringSel = { t: d.t, i: d.i };
      this.stringActive = { t: d.t, atStart: d.i === 0 && th.points.length > 1 };
      this.drawOverlay();
      this.renderInspector();
      return;
    }
    // Losgelassen an einer Reißzwecke → dort festpinnen
    const pt = th.points[d.i];
    const anchor = this.stringAnchorAt(t.g, this.eventMm(e));
    if (pt && anchor) Object.assign(pt, this.stringPoint(t.g, t.g.pins[anchor]!, true));
    this.stringSel = { t: d.t, i: d.i };
    this.changed({ inspector: true });
  },

  /** Anfasser für alle Schnurpunkte (nur Vorschau). */
  drawStringHandles(this: App, g2: CanvasRenderingContext2D, toPx: (pt: DOMPoint) => [number, number], dpr: number): void {
    const t = this.stringTarget();
    if (!t) return;
    t.g.threads.forEach((th, ti) => th.forEach((q) => {
      if (q.hidden) return;
      const [x, y] = toPx(new DOMPoint(q.x, q.y));
      const sel = this.stringSel?.t === ti && this.stringSel.i === q.i;
      const active = this.stringActive?.t === ti;
      g2.beginPath();
      g2.arc(x, y, (sel ? 9 : 7) * dpr, 0, Math.PI * 2);
      g2.fillStyle = q.anchor ? 'rgba(47,111,143,0.85)' : 'rgba(255,255,255,0.9)';
      g2.fill();
      g2.lineWidth = (sel ? 3 : 2) * dpr;
      g2.strokeStyle = active ? '#e0a020' : '#2f6f8f';
      g2.stroke();
    }));
  },

  pinboardSection(this: App, row: Row): HTMLElement {
    const own = row.pinboard;
    const g = this.stringTarget()?.g;
    const label = (k?: string) => (k ? g?.items.find((x) => x.key === k)?.label ?? k : 'frei');
    const n = own ? own.threads.reduce((s, t) => s + t.points.length, 0) : 0;
    const status = this.stringMode
      ? `✎ Schnur-Modus${this.stringActive ? ` – Punkte gehen an Schnur ${this.stringActive.t + 1}` : ' – nächster Klick beginnt eine neue Schnur'}`
      : own ? `${own.threads.length} ${own.threads.length === 1 ? 'Schnur' : 'Schnüre'}, ${n} Punkte (selbst gezogen)` : 'Automatisch verbunden.';
    return section('Rote Schnur',
      h('p', { class: 'route-status' + (this.stringMode ? ' active' : '') }, status),
      h('div', { class: 'row-actions' },
        this.stringMode
          ? h('button', { class: 'primary', onclick: () => this.setStringMode(false), title: 'Enter' }, '✓ Fertig')
          : h('button', { class: 'primary', onclick: () => this.setStringMode(true) }, '✎ Schnur bearbeiten'),
        this.stringMode ? h('button', { onclick: () => { this.stringActive = null; this.stringSel = null; this.renderInspector(); this.drawOverlay(); }, title: 'Umschalt+Klick' }, '＋ Neue Schnur') : null,
        this.stringMode ? h('button', { onclick: () => this.stringUndoLast(), title: 'Strg+Z' }, '↶ Rückgängig') : null,
        own ? h('button', { onclick: () => { if (!confirm('Eigene Schnüre verwerfen und automatisch verbinden?')) return; this.stringSnapshot(row); delete row.pinboard; this.stringActive = this.stringSel = null; if (this.stringMode) this.setStringMode(false); else this.changed({ inspector: true }); } }, '↺ Automatisch') : null,
        h('button', { onclick: () => { this.stringSnapshot(row); row.pinboard = { threads: [] }; this.stringActive = this.stringSel = null; this.changed({ inspector: true }); } }, 'Alle entfernen'),
      ),
      h('p', { class: 'muted' }, 'Klick auf die Wand = freier Punkt, Klick auf/neben eine Reißzwecke = am Zettel festgepinnt (die Schnur folgt dem Zettel) · Klick auf die Schnur fügt einen Punkt dazwischen ein · Punkte ziehen (an einer Reißzwecke loslassen pinnt fest) · Klick auf einen Punkt wählt die Schnur, an einem Ende geht sie dort weiter · Alt+Klick oder Entf löscht · Rücktaste = letzter Punkt · Umschalt+Klick = neue Schnur · Enter = fertig'),
      own && own.threads.length ? h('div', { class: 'route-list' }, own.threads.map((t, ti) => h('div', { class: 'route-pt' + (this.stringActive?.t === ti ? ' active' : '') },
        h('span', { class: 'route-num' }, String(ti + 1)),
        h('span', { class: 'grow string-desc' }, t.points.map((p) => label(p.anchor)).join(' → ')),
        h('button', { title: 'An diese Schnur weitere Punkte anhängen', onclick: () => { if (!this.stringMode) this.setStringMode(true); this.stringActive = { t: ti, atStart: false }; this.renderInspector(); this.drawOverlay(); } }, '✎'),
        h('button', { title: 'Schnur löschen', onclick: () => { this.stringSnapshot(row); own.threads.splice(ti, 1); this.stringActive = this.stringSel = null; this.changed({ inspector: true }); } }, '✕'),
      ))) : null,
    );
  },
};
