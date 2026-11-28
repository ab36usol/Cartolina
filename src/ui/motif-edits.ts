/**
 * Verschiebungen, Größe, Drehung und Ausblenden einzelner Elemente (mit Rückgängig) und der Abschnitt „Anordnung“.
 * Methoden der Klasse App (src/ui/app.ts), hier thematisch ausgelagert.
 */
import type { App } from './app';
import { switchLayout, type LayoutId, type MotifEdit, type Row } from '../model';
import { editsFor } from '../render/page';
import { MOTIF_MAP } from '../motifs/library';
import { h, toast } from './dom';
import { section } from './widgets';

export const motifEditsMethods = {

  // ------------------------------------------------------------------ Motive per Drag & Drop

  /** Layout wechseln: Anpassungen des bisherigen Layouts werden aufgehoben, die des neuen wiederhergestellt. */
  changeLayout(this: App, r: Row, to: LayoutId): void {
    if (r.layout === to) return;
    switchLayout(r, to);
    this.undo = [];
    this.selKey = this.hoverKey = null;
  },

  editsTarget(this: App): Record<string, MotifEdit> | null {
    return editsFor(this.currentPage(), this.project);
  },

  editOf(this: App, key: string, create: boolean): MotifEdit | null {
    const t = this.editsTarget();
    if (!t) return null;
    if (!t[key] && create) t[key] = { dx: 0, dy: 0, s: 1 };
    return t[key] ?? null;
  },

  pushUndo(this: App, target: Record<string, MotifEdit>): void {
    this.undo.push({ target, snap: JSON.stringify(target) });
    if (this.undo.length > 80) this.undo.shift();
  },

  undoLast(this: App): void {
    const u = this.undo.pop();
    if (!u) return toast('Nichts zum Rückgängigmachen.');
    for (const k of Object.keys(u.target)) delete u.target[k];
    Object.assign(u.target, JSON.parse(u.snap));
    this.editsChanged(true);
    toast('Rückgängig gemacht.');
  },

  /** Nach einer Änderung an Motiv-Positionen. full = auch Detailbereich neu aufbauen. */
  editsChanged(this: App, full: boolean): void {
    const t = this.editsTarget();
    if (t) {
      for (const [k, e] of Object.entries(t)) {
        if (!e.hidden && Math.abs(e.dx) < 1e-6 && Math.abs(e.dy) < 1e-6 && Math.abs(e.s - 1) < 1e-6 && Math.abs(e.r ?? 0) < 0.01) delete t[k];
      }
    }
    this.changed(full ? { inspector: true } : {});
  },

  setHidden(this: App, key: string, hidden: boolean): void {
    const t = this.editsTarget();
    if (!t) return;
    this.pushUndo(t);
    const e = this.editOf(key, true)!;
    if (hidden) {
      e.hidden = true;
      e.label = this.placements.find((p) => p.key === key)?.label ?? e.label;
    } else delete e.hidden;
    if (hidden && this.selKey === key) this.selKey = null;
    this.editsChanged(true);
    if (hidden) toast('Ausgeblendet – im Detailbereich wieder einblendbar (oder Strg+Z).');
  },

  resetEdit(this: App, key: string): void {
    const t = this.editsTarget();
    if (!t || !t[key]) return;
    this.pushUndo(t);
    delete t[key];
    this.editsChanged(true);
  },

  arrangeSection(this: App): HTMLElement | null {
    const t = this.editsTarget();
    if (!t) return null;
    const edited = Object.entries(t);
    const hidden = edited.filter(([, e]) => e.hidden);
    const selKey = this.selKey;
    const sel = selKey ? this.placements.find((p) => p.key === selKey) : null;
    const selEdit = selKey ? t[selKey] : undefined;
    const nameOf = (key: string) => {
      const pl = this.placements.find((p) => p.key === key);
      const [id, n] = key.split('#');
      const base = pl?.label ?? t[key]?.label ?? MOTIF_MAP[id]?.name ?? id;
      const many = this.placements.filter((p) => p.id === id).length > 1 || +n > 0;
      return base + (many && pl?.kind === 'motif' ? ` (${+n + 1})` : '');
    };
    const pct = h('span', { class: 'pct' }, `${Math.round((selEdit?.s ?? 1) * 100)} %`);
    const deg = h('span', { class: 'pct' }, `${Math.round(selEdit?.r ?? 0)}°`);
    return section('Elemente anordnen',
      h('p', { class: 'muted' }, 'Motive, Texte, Schilder, Stempel, Karten … in der Vorschau rechts: ', h('b', {}, 'ziehen'), ' = verschieben, ', h('b', {}, 'Ecken'), ' oder ', h('b', {}, 'Mausrad'),
        ' = Größe, ', h('b', {}, 'runder Anfasser'), ' oder ', h('kbd', {}, 'R'), ' = drehen (mit ', h('kbd', {}, '⇧'), ' in 15°-Schritten), ', h('b', {}, 'Doppelklick'), ' = zurücksetzen (auf einem Text: Text bearbeiten), ',
        h('kbd', {}, 'Entf'), ' = ausblenden, Pfeiltasten = fein schieben, ', h('kbd', {}, 'Strg'), '+', h('kbd', {}, 'Z'), ' = rückgängig.'),
      sel
        ? h('div', { class: 'arrange-sel' },
            h('b', {}, nameOf(sel.key)),
            h('label', {}, 'Größe ',
              h('input', {
                type: 'range', min: 15, max: 400, step: 1, value: Math.round((selEdit?.s ?? 1) * 100),
                onpointerdown: () => this.pushUndo(t),
                oninput: (e: Event) => {
                  const v = +(e.target as HTMLInputElement).value / 100;
                  this.editOf(sel.key, true)!.s = v;
                  pct.textContent = `${Math.round(v * 100)} %`;
                  this.editsChanged(false);
                },
              }),
              pct),
            h('label', {}, 'Drehung ',
              h('input', {
                type: 'range', min: -180, max: 180, step: 1, value: Math.round(selEdit?.r ?? 0),
                onpointerdown: () => this.pushUndo(t),
                oninput: (e: Event) => {
                  const v = +(e.target as HTMLInputElement).value;
                  this.editOf(sel.key, true)!.r = v;
                  deg.textContent = `${v}°`;
                  this.editsChanged(false);
                },
              }),
              deg),
            h('button', { onclick: () => this.resetEdit(sel.key), disabled: !selEdit }, 'Zurücksetzen'),
            h('button', { onclick: () => this.setHidden(sel.key, true) }, 'Ausblenden'),
          )
        : h('p', { class: 'muted' }, 'Nichts ausgewählt – klicke in der Vorschau auf ein Motiv, einen Text oder ein Schild.'),
      hidden.length
        ? h('div', { class: 'row-actions' }, h('span', { class: 'muted' }, 'Ausgeblendet:'),
            hidden.map(([k]) => h('button', { onclick: () => this.setHidden(k, false), title: 'Wieder einblenden' }, '👁 ' + nameOf(k))))
        : null,
      h('div', { class: 'row-actions' },
        h('button', {
          disabled: !edited.length,
          onclick: () => {
            this.pushUndo(t);
            for (const k of Object.keys(t)) delete t[k];
            this.selKey = null;
            this.editsChanged(true);
            toast('Alle Elemente wieder an ihrer Ausgangsposition.');
          },
        }, `Alle Anpassungen zurücksetzen${edited.length ? ` (${edited.length})` : ''}`),
      ),
    );
  },
};
