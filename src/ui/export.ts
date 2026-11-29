/**
 * Export der Seiten (PNG/JPG mit 300 dpi oder alle als ZIP) und Reiseplan als eine JSON-Datei.
 * Methoden der Klasse App (src/ui/app.ts), hier thematisch ausgelagert.
 */
import type { App } from './app';
import { normalizeProject, syncAllDesigns } from '../model';
import { renderAllZip, renderPageFile } from '../export/exporter';
import { downloadBlob } from '../export/binary';
import { blobToDataUrl, dataUrlToBlob, loadPhotoBlob, savePhoto } from '../photos';
import { storedImage } from '../svg-layout';
import { toast } from './dom';
import { migrateProject } from '../migrate';

export const exportMethods = {

  // ------------------------------------------------------------------ Export

  async exportCurrent(this: App): Promise<void> {
    if (this.busy || !this.confirmPreflight(false)) return;
    this.busy = true;
    const page = this.currentPage();
    toast('Seite wird in 300 dpi erzeugt …', 0);
    try {
      const f = await renderPageFile(page, this.project, this.photos, this.fileType);
      downloadBlob(new Blob([f.data], { type: this.fileType === 'png' ? 'image/png' : 'image/jpeg' }), f.name);
      toast(`Gespeichert: ${f.name} (${f.w} × ${f.h} px, 300 dpi)`, 4000);
    } catch (e) {
      toast('Export fehlgeschlagen: ' + (e as Error).message, 6000);
    } finally {
      this.busy = false;
    }
  },

  async exportAll(this: App): Promise<void> {
    if (this.busy || !this.confirmPreflight(true)) return;
    this.busy = true;
    try {
      const blob = await renderAllZip(this.project, this.photos, this.fileType, (d, t, name) => toast(d < t ? `Seite ${d + 1} von ${t}: ${name} …` : 'ZIP wird erstellt …', 0));
      downloadBlob(blob, 'Kapitelseiten.zip');
      toast('Alle Seiten als ZIP gespeichert.', 4000);
    } catch (e) {
      toast('Export fehlgeschlagen: ' + (e as Error).message, 6000);
    } finally {
      this.busy = false;
    }
  },

  // ------------------------------------------------------------------ JSON

  async exportJson(this: App): Promise<void> {
    syncAllDesigns(this.project);
    const photos: Record<string, string> = {};
    for (const id of this.photoIds()) {
      const b = await loadPhotoBlob(id);
      if (b) photos[id] = await blobToDataUrl(b);
    }
    const data = { ...this.project, photos };
    downloadBlob(new Blob([JSON.stringify(data, null, 1)], { type: 'application/json' }), 'Reiseplan.json');
    toast('Reiseplan gespeichert' + (Object.keys(photos).length ? ' (inkl. Fotos).' : '.'));
  },

  async importJson(this: App, e: Event): Promise<void> {
    const input = e.target as HTMLInputElement;
    const f = input.files?.[0];
    input.value = '';
    if (!f) return;
    try {
      const raw = JSON.parse(await f.text());
      const p = normalizeProject(raw);
      migrateProject(p);
      if (raw.photos && typeof raw.photos === 'object') {
        for (const [id, url] of Object.entries(raw.photos as Record<string, string>)) {
          if (typeof url !== 'string' || !url.startsWith('data:image/')) continue;
          const blob = await dataUrlToBlob(url);
          await savePhoto(id, blob);
          this.photos.set(id, await storedImage(blob));
        }
      }
      this.dropCustomThumbs();
      this.project = p;
      this.folder = null; // anderes Projekt – nicht versehentlich in den alten Ordner schreiben
      this.sel = p.rows[0] ? { kind: 'row', id: p.rows[0].id } : { kind: 'overview' };
      this.build();
      this.refreshAll();
      this.changed();
      toast('Reiseplan geladen.');
    } catch (err) {
      toast('Datei konnte nicht gelesen werden: ' + (err as Error).message, 5000);
    }
  },
};
