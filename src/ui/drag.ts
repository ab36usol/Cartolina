/**
 * Drag & Drop in der Vorschau: Elemente greifen, verschieben, skalieren und drehen (auch Route und Schnur).
 * Methoden der Klasse App (src/ui/app.ts), hier thematisch ausgelagert.
 */
import type { App } from './app';
import { geometry } from '../formats';
import { motifUnit } from '../render/page';
import { placementCorners, type Placement } from '../motifs/draw';
import { toast } from './dom';
import { pageToMap } from '../render/layouts/stadtplan';
import { localDelta } from './widgets';

export const dragMethods = {

  /** Mausposition → Seitenkoordinaten in mm (Ursprung = Schnittkante oben links). */
  eventMm(this: App, e: MouseEvent): { x: number; y: number } {
    const r = this.overlay.getBoundingClientRect();
    const px = ((e.clientX - r.left) * this.overlay.width) / r.width;
    const py = ((e.clientY - r.top) * this.overlay.height) / r.height;
    const b = geometry(this.curFormat()).bleed;
    return { x: px / this.pxPerMm - b, y: py / this.pxPerMm - b };
  },

  corners(this: App, pl: Placement): DOMPoint[] {
    return placementCorners(pl);
  },

  /** Dreh-Anfasser: kurz oberhalb der oberen Kante (in Seiten-mm). */
  rotHandle(this: App, pl: Placement): { x: number; y: number; top: { x: number; y: number } } {
    const cs = placementCorners(pl);
    const top = { x: (cs[0].x + cs[1].x) / 2, y: (cs[0].y + cs[1].y) / 2 };
    const c = pl.m.transformPoint(new DOMPoint(pl.cx, pl.cy));
    const dx = top.x - c.x, dy = top.y - c.y;
    const len = Math.hypot(dx, dy) || 1;
    const off = (26 * (window.devicePixelRatio || 1)) / this.pxPerMm;
    return { x: top.x + (dx / len) * off, y: top.y + (dy / len) * off, top };
  },

  inside(this: App, pl: Placement, p: { x: number; y: number }): boolean {
    const q = pl.m.inverse().transformPoint(new DOMPoint(p.x, p.y));
    const a = (-pl.rot * Math.PI) / 180;
    const dx = q.x - pl.cx, dy = q.y - pl.cy;
    const lx = dx * Math.cos(a) - dy * Math.sin(a), ly = dx * Math.sin(a) + dy * Math.cos(a);
    const mx = pl.kind === 'motif' ? pl.w * 0.46 : pl.w / 2 + 0.8;
    const my = pl.kind === 'motif' ? pl.h * 0.46 : pl.h / 2 + 0.8;
    return Math.abs(lx) <= mx && Math.abs(ly) <= my;
  },

  hit(this: App, p: { x: number; y: number }): { pl: Placement; mode: 'move' | 'resize' | 'rotate' } | null {
    const handleMm = (9 * (window.devicePixelRatio || 1)) / this.pxPerMm;
    const sel = this.placements.find((x) => x.key === this.selKey);
    if (sel) {
      const rh = this.rotHandle(sel);
      if (Math.hypot(rh.x - p.x, rh.y - p.y) <= handleMm * 1.1) return { pl: sel, mode: 'rotate' };
      for (const c of this.corners(sel)) if (Math.hypot(c.x - p.x, c.y - p.y) <= handleMm) return { pl: sel, mode: 'resize' };
    }
    // Das kleinste Element unter der Maus gewinnt (bei gleicher Größe das oberste) –
    // so lassen sich Motive/Texte auf großen Flächen (Akte, Karte, Schild) gezielt greifen.
    let best: Placement | null = null;
    for (const pl of this.placements) {
      if (!this.inside(pl, p)) continue;
      if (!best || pl.w * pl.h <= best.w * best.h * 1.02) best = pl;
    }
    return best ? { pl: best, mode: 'move' } : null;
  },

  bindOverlay(this: App): void {
    const ov = this.overlay;
    ov.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      if (this.stringMode) return this.onStringDown(e);
      if (this.routeMode) {
        const t = this.routeTarget();
        if (!t) return;
        const p = this.eventMm(e);
        const b = t.vp.box;
        if (p.x < b.x || p.y < b.y || p.x > b.x + b.w || p.y > b.y + b.h) return;
        e.preventDefault();
        const idx = this.routePointAt(t, p);
        if (idx >= 0 && e.altKey) {
          t.cm.route.splice(idx, 1);
          this.changed({ inspector: true });
          return;
        }
        if (idx >= 0) {
          ov.setPointerCapture(e.pointerId);
          this.routeDrag = { idx, moved: false };
          return;
        }
        const { u, v } = pageToMap(t.vp, p.x, p.y);
        t.cm.route.push({ u, v, stop: !e.shiftKey, name: '' });
        this.changed({ inspector: true });
        return;
      }
      const p = this.eventMm(e);
      const hit = this.hit(p);
      if (!hit) {
        if (this.selKey) {
          this.selKey = null;
          this.drawOverlay();
          this.renderInspector();
        }
        return;
      }
      const t = this.editsTarget();
      if (!t) return;
      e.preventDefault();
      ov.setPointerCapture(e.pointerId);
      const prevSel = this.selKey;
      this.selKey = hit.pl.key;
      const ed = t[hit.pl.key] ?? { dx: 0, dy: 0, s: 1 };
      const center = hit.pl.m.transformPoint(new DOMPoint(hit.pl.cx, hit.pl.cy));
      this.drag = { mode: hit.mode, key: hit.pl.key, start: p, startEdit: { ...ed }, center: { x: center.x, y: center.y }, m: hit.pl.m, moved: false };
      this.pushUndo(t);
      this.drawOverlay();
      if (prevSel !== this.selKey) this.renderInspector();
    });
    ov.addEventListener('pointermove', (e) => {
      if (this.stringMode) return this.onStringMove(e);
      const p = this.eventMm(e);
      if (this.routeMode) {
        const t = this.routeTarget();
        if (!t) return;
        if (this.routeDrag) {
          const pt = t.cm.route[this.routeDrag.idx];
          if (pt) {
            const { u, v } = pageToMap(t.vp, p.x, p.y);
            pt.u = Math.max(0, Math.min(1, u));
            pt.v = Math.max(0, Math.min(1, v));
            this.routeDrag.moved = true;
            this.requestPreview();
          }
        } else {
          ov.style.cursor = this.routePointAt(t, p) >= 0 ? (e.altKey ? 'not-allowed' : 'grab') : 'crosshair';
        }
        return;
      }
      const d = this.drag;
      if (!d) {
        const hit = this.hit(p);
        const key = hit?.pl.key ?? null;
        ov.style.cursor = hit ? (hit.mode === 'resize' ? 'nwse-resize' : hit.mode === 'rotate' ? 'grab' : 'move') : 'default';
        if (key !== this.hoverKey) {
          this.hoverKey = key;
          this.drawOverlay();
        }
        return;
      }
      const ed = this.editOf(d.key, true)!;
      if (d.mode === 'move') {
        const loc = localDelta(d.m, p.x - d.start.x, p.y - d.start.y);
        const unit = motifUnit(this.curFormat());
        ed.dx = d.startEdit.dx + loc.x / unit;
        ed.dy = d.startEdit.dy + loc.y / unit;
      } else if (d.mode === 'resize') {
        const r0 = Math.hypot(d.start.x - d.center.x, d.start.y - d.center.y) || 1;
        const r1 = Math.hypot(p.x - d.center.x, p.y - d.center.y);
        ed.s = Math.max(0.15, Math.min(6, d.startEdit.s * (r1 / r0)));
      } else {
        const a0 = Math.atan2(d.start.y - d.center.y, d.start.x - d.center.x);
        const a1 = Math.atan2(p.y - d.center.y, p.x - d.center.x);
        let r = (d.startEdit.r ?? 0) + ((a1 - a0) * 180) / Math.PI;
        r = ((((r + 180) % 360) + 360) % 360) - 180;
        if (e.shiftKey) r = Math.round(r / 15) * 15;
        ed.r = Math.abs(r) < 0.5 ? 0 : r;
        ov.style.cursor = 'grabbing';
      }
      d.moved = true;
      this.requestPreview();
    });
    const end = (e: PointerEvent) => {
      if (this.stringMode) return this.onStringUp(e);
      if (this.routeDrag) {
        const moved = this.routeDrag.moved;
        this.routeDrag = null;
        if (ov.hasPointerCapture(e.pointerId)) ov.releasePointerCapture(e.pointerId);
        if (moved) this.changed();
        return;
      }
      const d = this.drag;
      if (!d) return;
      this.drag = null;
      if (ov.hasPointerCapture(e.pointerId)) ov.releasePointerCapture(e.pointerId);
      if (!d.moved) {
        this.undo.pop();
        return;
      }
      this.editsChanged(true);
    };
    ov.addEventListener('pointerup', end);
    ov.addEventListener('pointercancel', end);
    ov.addEventListener('pointerleave', () => {
      if (!this.drag && this.hoverKey) {
        this.hoverKey = null;
        this.drawOverlay();
      }
    });
    ov.addEventListener('dblclick', (e) => {
      if (this.routeMode || this.stringMode) return;
      // Doppelklick auf einen Text: Text bearbeiten statt zurücksetzen (siehe text-edit.ts)
      if (this.textEditor) return;
      const spot = this.textSpotAt(this.eventMm(e));
      if (spot) return this.openTextEditor(spot);
      const hit = this.hit(this.eventMm(e));
      if (hit) {
        this.resetEdit(hit.pl.key);
        toast('Auf Ausgangsposition zurückgesetzt.');
      }
    });
    ov.addEventListener('wheel', (e) => {
      if (this.routeMode || this.stringMode) return;
      const hit = this.hit(this.eventMm(e));
      const t = this.editsTarget();
      if (!hit || !t) return;
      e.preventDefault();
      if (!this.wheelTimer) this.pushUndo(t);
      clearTimeout(this.wheelTimer);
      const ed = this.editOf(hit.pl.key, true)!;
      ed.s = Math.max(0.15, Math.min(6, ed.s * Math.pow(1.0015, -e.deltaY)));
      const newSel = this.selKey !== hit.pl.key;
      this.selKey = hit.pl.key;
      this.wheelTimer = window.setTimeout(() => {
        this.wheelTimer = 0;
        this.editsChanged(true);
      }, 400);
      if (newSel) this.renderInspector();
      this.requestPreview();
    }, { passive: false });
  },
};
