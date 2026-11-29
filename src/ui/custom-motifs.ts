/**
 * Eigene Motive: PNG/JPG hochladen, umbenennen, löschen und in den Motiv-Auswahlen anzeigen.
 * Die Bilder bleiben lokal (IndexedDB des Browsers, beim Speichern im Projektordner unter eigene-motive/).
 * Methoden der Klasse App (src/ui/app.ts).
 */
import type { App } from './app';
import { defaultStudio, newId, syncAllDesigns } from '../model';
import { CUSTOM_PREFIX, isCustomMotifId, motifNameFromFile, prepareMotifFile } from '../motifs/custom';
import type { Motif } from '../motifs/library';
import { blobToImage, savePhoto } from '../photos';
import { h, toast } from './dom';

export const customMotifsMethods = {

  /** Vorschaubilder eigener Motive verwerfen (z. B. sobald ihre Bilder geladen sind). */
  dropCustomThumbs(this: App): void {
    for (const k of Array.from(this.thumbCache.keys())) if (k.startsWith(CUSTOM_PREFIX)) this.thumbCache.delete(k);
  },

  /** Dateiauswahl öffnen und die gewählten PNG/JPG-Bilder als eigene Motive anlegen. */
  uploadCustomMotifs(this: App, done?: (ids: string[]) => void): void {
    const inp = h('input', { type: 'file', accept: 'image/png,image/jpeg,.png,.jpg,.jpeg', multiple: true, style: { display: 'none' } }) as HTMLInputElement;
    inp.onchange = () => {
      const files = Array.from(inp.files ?? []);
      inp.remove();
      if (files.length) void this.addCustomMotifFiles(files).then((ids) => done?.(ids));
    };
    document.body.append(inp);
    inp.click();
  },

  /** Bilder als eigene Motive übernehmen. Liefert die ids der neuen Motive. */
  async addCustomMotifFiles(this: App, files: File[]): Promise<string[]> {
    const ids: string[] = [];
    const errors: string[] = [];
    for (const f of files) {
      try {
        const blob = await prepareMotifFile(f);
        const id = CUSTOM_PREFIX + newId();
        this.photos.set(id, await blobToImage(blob));
        await savePhoto(id, blob);
        (this.project.customMotifs ??= []).push({ id, name: motifNameFromFile(f.name) });
        ids.push(id);
      } catch (e) {
        errors.push((e as Error).message);
      }
    }
    if (ids.length) {
      this.changed({ table: true, inspector: true });
      const where = this.folder ? 'im Projektordner unter „eigene-motive/“ gespeichert' : 'werden beim Speichern im Projektordner unter „eigene-motive/“ abgelegt';
      toast(`${ids.length === 1 ? 'Eigenes Motiv' : `${ids.length} eigene Motive`} hinzugefügt – ${where}.${errors.length ? ' ' + errors.join(' ') : ''}`, 6000);
      // mit verbundenem Projektordner sofort dorthin sichern
      if (this.folder) await this.saveProject(false, true);
    } else if (errors.length) toast(errors.join(' '), 6000);
    return ids;
  },

  renameCustomMotif(this: App, id: string): boolean {
    const m = this.project.customMotifs?.find((x) => x.id === id);
    if (!m) return false;
    const name = prompt('Name des Motivs:', m.name);
    if (name == null || !name.trim() || name.trim() === m.name) return false;
    m.name = name.trim().slice(0, 60);
    this.changed({ table: true, inspector: true });
    return true;
  },

  /** Eigenes Motiv löschen; es verschwindet auch von allen Tagen, Designs und der Übersicht. */
  deleteCustomMotif(this: App, id: string): boolean {
    const p = this.project;
    const m = p.customMotifs?.find((x) => x.id === id);
    if (!m) return false;
    syncAllDesigns(p);
    const days = p.rows.filter((r) => r.motifs.includes(id) || (r.designs ?? []).some((d) => d.data.motifs?.includes(id))).length;
    if (!confirm(`Eigenes Motiv „${m.name}“ löschen?${days ? `\n\nEs wird an ${days === 1 ? 'einem Tag' : `${days} Tagen`} verwendet und dort entfernt.` : ''}`)) return false;
    const drop = (list: string[] | undefined) => list?.filter((x) => x !== id);
    for (const r of p.rows) {
      r.motifs = drop(r.motifs)!;
      r.suggested = drop(r.suggested) ?? [];
      for (const d of r.designs ?? []) {
        if (d.data.motifs) d.data.motifs = drop(d.data.motifs)!;
        if (d.data.suggested) d.data.suggested = drop(d.data.suggested)!;
      }
    }
    const ov = p.overview;
    if (ov.homeIcon === id) delete ov.homeIcon;
    for (const [k, v] of Object.entries(ov.icons ?? {})) if (v === id) delete ov.icons![k];
    if (p.studio?.item.kind === 'motif' && p.studio.item.id === id) p.studio.item = defaultStudio().item;
    p.customMotifs = p.customMotifs!.filter((x) => x.id !== id);
    if (!p.customMotifs.length) delete p.customMotifs;
    // das Bild bleibt in der Bildablage, damit „Rückgängig“ das Motiv vollständig zurückholt
    this.changed({ table: true, inspector: true });
    toast(`„${m.name}“ gelöscht.`);
    return true;
  },

  /**
   * Gruppe „Eigene Motive“ für eine Motiv-Auswahl: die eigenen Motive (Kachel kommt vom Aufrufer)
   * mit Knöpfen zum Umbenennen und Löschen, dazu eine Kachel zum Hochladen.
   */
  customMotifGroup(this: App, list: Motif[], tile: (m: Motif) => HTMLElement, rerender: (newIds: string[]) => void): HTMLElement {
    return h('div', { class: 'custom-group' },
      h('h4', {}, 'Eigene Motive'),
      h('div', { class: 'picker-grid' },
        list.filter((m) => isCustomMotifId(m.id)).map((m) => h('div', { class: 'pick-wrap' },
          tile(m),
          h('button', { class: 'pick-tool pick-rename', title: 'Umbenennen', 'aria-label': `„${m.name}“ umbenennen`, onclick: () => { if (this.renameCustomMotif(m.id)) rerender([]); } }, '✎'),
          h('button', { class: 'pick-tool pick-delete', title: 'Eigenes Motiv löschen', 'aria-label': `„${m.name}“ löschen`, onclick: () => { if (this.deleteCustomMotif(m.id)) rerender([]); } }, '✕'),
        )),
        h('button', {
          class: 'pick pick-upload', title: 'Eigene Fotos oder Grafiken (PNG oder JPG) als Motive hinzufügen',
          onclick: () => this.uploadCustomMotifs((ids) => rerender(ids)),
        }, h('span', { class: 'pick-upload-ico' }, '＋'), h('span', {}, 'Bild hochladen …'), h('small', { class: 'muted' }, 'PNG oder JPG')),
      ),
    );
  },
};
