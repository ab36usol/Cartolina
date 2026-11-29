/**
 * Eigene Layouts: PNG/JPG/SVG hochladen, einstellen (Name, Einpassen, Foto darunter), löschen,
 * dazu die Muster-SVG zum Selbstgestalten. Die Bilder bleiben lokal (IndexedDB des Browsers,
 * im Projektordner unter eigene-layouts/). Methoden der Klasse App (src/ui/app.ts).
 */
import type { App } from './app';
import { geometry } from '../formats';
import { newId, syncAllDesigns, type CustomLayoutId, type Row } from '../model';
import { customLayoutHint, slotNames } from '../render/layouts/eigen';
import { readLayoutFile, storedImage, templateSvg } from '../svg-layout';
import { savePhoto } from '../photos';
import { downloadBlob } from '../export/binary';
import { h, toast } from './dom';
import { row2, section } from './widgets';

export const customLayoutsMethods = {

  /** Dateiauswahl öffnen; das erste neue Layout wird gleich für die Zeile übernommen. */
  uploadCustomLayouts(this: App, r: Row | null): void {
    const inp = h('input', { type: 'file', accept: 'image/png,image/jpeg,image/svg+xml,.png,.jpg,.jpeg,.svg', multiple: true, style: { display: 'none' } }) as HTMLInputElement;
    inp.onchange = () => {
      const files = Array.from(inp.files ?? []);
      inp.remove();
      if (files.length) void this.addCustomLayoutFiles(files, r);
    };
    document.body.append(inp);
    inp.click();
  },

  async addCustomLayoutFiles(this: App, files: File[], r: Row | null): Promise<CustomLayoutId[]> {
    const ids: CustomLayoutId[] = [];
    const errors: string[] = [];
    for (const f of files) {
      try {
        const { blob, def } = await readLayoutFile(f, f.name);
        const id = `eigen_layout_${newId()}` as CustomLayoutId;
        this.photos.set(id, await storedImage(blob));
        await savePhoto(id, blob);
        (this.project.customLayouts ??= []).push({ id, ...def });
        ids.push(id);
      } catch (e) {
        errors.push(`„${f.name}“: ${(e as Error).message}`);
      }
    }
    if (ids.length) {
      if (r) this.changeLayout(r, ids[0]);
      this.changed({ table: true, inspector: true });
      const l = this.project.customLayouts!.find((x) => x.id === ids[0])!;
      const where = this.folder ? 'im Projektordner unter „eigene-layouts/“ gespeichert' : 'wird beim Speichern im Projektordner unter „eigene-layouts/“ abgelegt';
      const slots = l.kind === 'svg' ? (l.slots ? ` ${slotNames(l).length} Platzhalter erkannt.` : ' Keine Platzhalter gefunden – Inhalte stehen an Standardplätzen.') : '';
      toast(`${ids.length === 1 ? `Layout „${l.name}“` : `${ids.length} Layouts`} hinzugefügt – ${where}.${slots}${errors.length ? ' ' + errors.join(' ') : ''}`, 7000);
      if (this.folder) await this.saveProject(false, true);
    } else if (errors.length) toast(errors.join(' '), 7000);
    return ids;
  },

  /** Muster-SVG im Seitenverhältnis der aktuellen Seite herunterladen. */
  downloadLayoutTemplate(this: App): void {
    const g = geometry(this.curFormat());
    downloadBlob(new Blob([templateSvg(g.trimW / g.trimH)], { type: 'image/svg+xml' }), 'Cartolina-Layout-Muster.svg');
    toast('Muster gespeichert: Platzhalter (titel, motiv-1, foto …) bleiben benannt, alles andere frei gestalten.', 6000);
  },

  /** Eigenes Layout löschen; Tage und Designs damit wechseln auf „Postkarte“. */
  deleteCustomLayout(this: App, id: CustomLayoutId): void {
    const p = this.project;
    const l = p.customLayouts?.find((x) => x.id === id);
    if (!l) return;
    syncAllDesigns(p);
    const days = p.rows.filter((r) => r.layout === id || (r.designs ?? []).some((d) => d.data.layout === id)).length;
    if (!confirm(`Eigenes Layout „${l.name}“ löschen?${days ? `\n\n${days === 1 ? 'Ein Tag nutzt' : `${days} Tage nutzen`} es und ${days === 1 ? 'wechselt' : 'wechseln'} auf „Postkarte“.` : ''}`)) return;
    for (const r of p.rows) {
      if (r.layout === id) this.changeLayout(r, 'postkarte');
      for (const d of r.designs ?? []) if (d.data.layout === id) d.data.layout = 'postkarte';
    }
    p.customLayouts = p.customLayouts!.filter((x) => x.id !== id);
    if (!p.customLayouts.length) delete p.customLayouts;
    // das Bild bleibt in der Bildablage, damit „Rückgängig“ das Layout vollständig zurückholt
    this.changed({ table: true, inspector: true });
    toast(`Layout „${l.name}“ gelöscht.`);
  },

  /** Knöpfe unter der Layout-Auswahl: hochladen und Muster. */
  customLayoutButtons(this: App, r: Row): HTMLElement {
    return h('div', { class: 'row-actions custom-layout-actions' },
      h('button', { class: 'layout-upload', title: 'Eigenes Layout als PNG, JPG oder SVG hochladen', onclick: () => this.uploadCustomLayouts(r) }, '＋ Eigenes Layout hochladen …'),
      h('button', { title: 'SVG-Vorlage mit allen Platzhaltern im Seitenverhältnis dieser Seite', onclick: () => this.downloadLayoutTemplate() }, '⬇ Muster-SVG'),
    );
  },

  /** Einstellungen des eigenen Layouts der Zeile (nur wenn eines gewählt ist). */
  customLayoutSection(this: App, r: Row): HTMLElement | null {
    const l = this.project.customLayouts?.find((x) => x.id === r.layout);
    if (!l) return null;
    const names = slotNames(l);
    const set = (fn: () => void) => { fn(); this.changed({ table: true, inspector: true }); };
    return section('Eigenes Layout',
      row2(h('label', {}, 'Name'), h('input', {
        type: 'text', value: l.name, class: 'custom-layout-name',
        onchange: (e: Event) => { const v = (e.target as HTMLInputElement).value.trim(); if (v) set(() => { l.name = v.slice(0, 60); }); },
      })),
      h('div', { class: 'layout-grid' }, ([['cover', 'Seite füllen'], ['contain', 'Ganz einpassen']] as const).map(([id, label]) => h('button', {
        class: 'layout-btn' + (l.fit === id ? ' active' : ''),
        title: id === 'cover' ? 'Bild bedeckt die ganze Seite inklusive Beschnitt; überstehende Ränder werden abgeschnitten' : 'Bild ist vollständig zu sehen; freie Ränder in der Hintergrundfarbe der Palette',
        onclick: () => set(() => { l.fit = id; }),
      }, label))),
      !l.slots?.foto ? h('label', { class: 'chk', title: 'Für Rahmen mit durchsichtigen Stellen (PNG oder SVG)' },
        h('input', { type: 'checkbox', checked: !!l.photoUnder, onchange: (e: Event) => set(() => { if ((e.target as HTMLInputElement).checked) l.photoUnder = true; else delete l.photoUnder; }) }),
        ' Foto des Tages ganzseitig unter das Bild legen') : null,
      h('p', { class: 'muted custom-layout-slots' }, l.kind === 'svg'
        ? (names.length ? `Platzhalter: ${names.join(', ')}. Weitere Motive setzt die App an freie Stellen.` : 'Keine Platzhalter erkannt – Titel, Motiv & Co. stehen an Standardplätzen und lassen sich verschieben.')
        : customLayoutHint(l)),
      h('div', { class: 'row-actions' },
        h('button', { class: 'custom-layout-delete', onclick: () => this.deleteCustomLayout(l.id) }, '✕ Layout löschen')),
    );
  },
};
