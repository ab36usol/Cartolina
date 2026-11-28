/**
 * Mehrere benannte Designs pro Tag: anlegen, duplizieren, wechseln, umbenennen, löschen.
 * Methoden der Klasse App (src/ui/app.ts), hier thematisch ausgelagert.
 */
import type { App } from './app';
import {
  LAYOUTS, newId, randomSeed, activeDesign, applyDesign, designDataOf, designsOf, photoInUse, syncActiveDesign, uniqueDesignName, type Row,
} from '../model';
import { deletePhoto } from '../photos';
import { h, toast } from './dom';
import { section } from './widgets';

export const designsMethods = {

  // ------------------------------------------------------------------ Design-Varianten

  designSection(this: App, r: Row): HTMLElement {
    const designs = designsOf(r);
    const act = activeDesign(r);
    const sel = h('select', {
      title: 'Gespeicherte Designs dieses Tages',
      onchange: (e: Event) => this.switchDesign(r, (e.target as HTMLSelectElement).value),
    }, designs.map((d) => h('option', { value: d.id, selected: d.id === act.id }, d.name)));
    return section(`Designs (${designs.length})`,
      h('div', { class: 'design-row' }, sel,
        h('button', { onclick: () => this.addDesign(r, false), title: 'Neues Design mit frischer Variante (gleiche Motive, ohne Verschiebungen)' }, '＋ Neu'),
        h('button', { onclick: () => this.addDesign(r, true), title: 'Aktuelles Design als Kopie unter neuem Namen anlegen' }, '⧉ Duplizieren'),
        h('button', { onclick: () => this.renameDesign(r), title: 'Design umbenennen' }, '✎'),
        h('button', { onclick: () => this.deleteDesign(r), title: 'Design löschen', disabled: designs.length < 2 }, '✕'),
      ),
      h('p', { class: 'muted' }, 'Jedes Design merkt sich Layout, Farben, Schrift, Motive, alle Verschiebungen sowie Karte und Foto. Ort, Datum und Untertitel gelten für alle Designs des Tages.'),
    );
  },

  switchDesign(this: App, r: Row, id: string): void {
    const d = designsOf(r).find((x) => x.id === id);
    if (!d || d.id === r.activeDesignId) return;
    this.stringMode = false;
    this.stringActive = this.stringSel = null;
    syncActiveDesign(r);
    applyDesign(r, d);
    this.undo = [];
    this.selKey = this.hoverKey = null;
    this.changed({ table: true, inspector: true });
    toast(`Design „${d.name}“`);
  },

  addDesign(this: App, r: Row, copy: boolean): void {
    syncActiveDesign(r);
    const act = activeDesign(r);
    const name = prompt('Name des neuen Designs:', uniqueDesignName(r, copy ? `${act.name} Kopie` : LAYOUTS.find((l) => l.id === r.layout)?.name ?? 'Design'));
    if (name == null) return;
    const data = designDataOf(r);
    if (!copy) {
      data.seed = randomSeed();
      data.motifEdits = {};
      delete data.layoutEdits;
      delete data.cityMap;
    }
    const d = { id: newId(), name: uniqueDesignName(r, name), updated: new Date().toISOString(), data };
    designsOf(r).push(d);
    applyDesign(r, d);
    this.undo = [];
    this.selKey = null;
    this.changed({ table: true, inspector: true });
  },

  renameDesign(this: App, r: Row): void {
    const act = activeDesign(r);
    const name = prompt('Neuer Name für das Design:', act.name);
    if (name == null || !name.trim()) return;
    act.name = uniqueDesignName(r, name, act.id);
    this.changed({ table: true, inspector: true });
  },

  deleteDesign(this: App, r: Row): void {
    const designs = designsOf(r);
    if (designs.length < 2) return toast('Das letzte Design eines Tages kann nicht gelöscht werden.');
    const act = activeDesign(r);
    if (!confirm(`Design „${act.name}“ von Tag ${r.day} löschen?`)) return;
    const i = designs.indexOf(act);
    designs.splice(i, 1);
    const photo = r.photoId;
    applyDesign(r, designs[Math.max(0, i - 1)]);
    if (photo && !photoInUse(this.project, photo)) deletePhoto(photo);
    this.undo = [];
    this.selKey = null;
    this.changed({ table: true, inspector: true });
  },
};
