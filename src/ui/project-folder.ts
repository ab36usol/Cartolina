/**
 * Projekt neu beginnen, im Projektordner speichern und laden (oder als ZIP), Startdialog.
 * Methoden der Klasse App (src/ui/app.ts), hier thematisch ausgelagert.
 */
import type { App } from './app';
import { defaultProject, emptyProject, loadLocal, saveLocal, slug, designsOf } from '../model';
import { versionLabel } from '../version';

/** Einstellung „Automatisch speichern“ (gilt für diesen Browser) */
const AUTOSAVE_KEY = 'cartolina.automatisch-speichern';

export function readAutosave(): boolean {
  try {
    return localStorage.getItem(AUTOSAVE_KEY) === '1';
  } catch {
    return false;
  }
}
import { downloadBlob } from '../export/binary';
import { loadPhotoBlob, savePhoto } from '../photos';
import { storedImage } from '../svg-layout';
import { h, toast } from './dom';
import {
  ensurePermission, fileListToFiles, filesToZip, hasFolderApi, pickProjectFolder, pickSaveFolder, projectFromFiles, projectToFiles, readDirectory, recentFolder, rememberFolder, writeDirectory, zipToFiles, type DirHandle, type FileMap, folderSavedStamp, filesSavedStamp,
} from '../storage/folder';
import { append } from './widgets';

/** Merker im Browser: gibt es ungespeicherte Änderungen? */
export const DIRTY_KEY = 'cartolina.ungespeichert';

export const projectFolderMethods = {

  // ------------------------------------------------------------------ Speicherstatus

  setDirty(this: App, d: boolean): void {
    if (d && !this.dirty) this.dirtySince = Date.now();
    this.dirty = d;
    try {
      localStorage.setItem(DIRTY_KEY, d ? '1' : '0');
    } catch { /* egal */ }
    this.renderSaveState();
  },

  renderSaveState(this: App): void {
    const name = this.project.name;
    this.projName.textContent = name ? `Projekt: ${name}` : 'Neues Projekt · noch nicht gespeichert';
    this.projName.title = this.folder ? `Projektordner „${this.folder.name}“` : 'Noch mit keinem Projektordner verbunden';
    const st = this.saveState;
    st.classList.toggle('dirty', this.dirty && !this.saving);
    if (this.saving) {
      st.textContent = '… speichert';
    } else if (this.dirty) {
      st.textContent = '● ungespeichert';
      st.title = 'Änderungen liegen nur als Sicherung in diesem Browser – „💾 Speichern“ (Strg+S) schreibt sie in den Projektordner.';
    } else {
      st.textContent = '✓ gespeichert';
      st.title = this.savedAt ? `Zuletzt gespeichert um ${this.savedAt.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' })}` : 'Stand aus dem Projektordner';
    }
  },


  /** Neues Projekt (Projektmenü); empty = ohne Beispielreise. */
  resetProject(this: App, empty = false): void {
    const what = empty ? 'Neues leeres Projekt beginnen?' : 'Neues Projekt mit der Beispiel-Reise beginnen?';
    if (!confirm(this.dirty
      ? `${what} Nicht gespeicherte Änderungen gehen verloren.`
      : `${what} Der bisherige Projektordner bleibt unverändert.`)) return;
    this.startNew(empty);
  },

  /** Neues Projekt: Beispielreise oder (empty) ein leerer Tag. */
  startNew(this: App, empty = false): void {
    this.project = empty ? emptyProject() : defaultProject();
    this.folderStamp = null;
    this.folder = null;
    this.savedAt = null;
    this.undo = [];
    this.sel = { kind: 'row', id: this.project.rows[0].id };
    this.build();
    this.refreshAll();
    this.changed();
  },

  photoIds(this: App): string[] {
    // eigene Motive liegen wie Fotos in der Bildablage
    const ids = new Set<string>([...(this.project.customMotifs ?? []), ...(this.project.customLayouts ?? [])].map((m) => m.id));
    for (const r of this.project.rows) {
      if (r.photoId) ids.add(r.photoId);
      for (const d of r.designs ?? []) if (d.data.photoId) ids.add(d.data.photoId);
    }
    return Array.from(ids);
  },

  async loadPhotos(this: App): Promise<void> {
    const ids = this.photoIds();
    for (const id of ids) {
      const b = await loadPhotoBlob(id);
      if (b) this.photos.set(id, await storedImage(b));
    }
    if (ids.length) {
      this.dropCustomThumbs();
      this.renderTable();
      this.renderInspector();
      this.requestPreview();
    }
  },

  // ------------------------------------------------------------------ Projektordner

  /** Speichert in den verbundenen Projektordner (bzw. fragt nach einem). as = immer neu wählen. */
  async saveProject(this: App, as = false, auto = false): Promise<void> {
    if (this.saving) return;
    const p = this.project;
    if (!p.name || as) {
      const name = prompt('Name des Projekts (wird zum Ordnernamen):', p.name || p.overview.title || 'Unsere Reise');
      if (name == null || !name.trim()) return;
      p.name = name.trim();
    }
    this.saving = true;
    this.renderSaveState();
    try {
      const files = await projectToFiles(p);
      if (hasFolderApi()) {
        let dir = as ? null : this.folder;
        if (dir && !(await ensurePermission(dir))) dir = null;
        if (!dir) {
          const picked = await pickSaveFolder(p.name);
          if (!picked) return;
          if (picked.existing && picked.dir !== this.folder && !confirm(`Im Ordner „${picked.dir.name}“ liegt schon ein Cartolina-Projekt. Überschreiben?`)) return;
          dir = picked.dir;
        }
        // Wurde der Ordner inzwischen anderswo gespeichert (anderer Tab oder Rechner)? Dann nicht stillschweigend überschreiben.
        if (dir === this.folder && this.folderStamp) {
          const stamp = await folderSavedStamp(dir);
          if (stamp && stamp !== this.folderStamp && !confirm(`Der Projektordner „${dir.name}“ wurde inzwischen an anderer Stelle gespeichert (${new Date(stamp).toLocaleString('de-DE')}), z. B. in einem anderen Browser-Tab.

Trotzdem mit dem Stand aus diesem Tab überschreiben?`)) return;
        }
        await writeDirectory(dir, files);
        this.folder = dir;
        this.folderStamp = await filesSavedStamp(files);
        await rememberFolder({ handle: dir, name: p.name, saved: new Date().toISOString() });
        toast(auto ? `Automatisch gespeichert im Ordner „${dir.name}“.` : `Gespeichert im Ordner „${dir.name}“ (${p.rows.length} Tage, ${this.countDesigns()} Designs).`, auto ? 2000 : 3500);
      } else {
        downloadBlob(await filesToZip(files, slug(p.name)), `${slug(p.name)}.zip`);
        toast('Projekt als ZIP gespeichert – entpackt ist das dein Projektordner.', 5000);
      }
      saveLocal(p);
      this.savedAt = new Date();
      this.saving = false;
      this.setDirty(false);
    } catch (e) {
      toast('Speichern fehlgeschlagen: ' + (e as Error).message, 7000);
    } finally {
      this.saving = false;
      this.renderSaveState();
    }
  },

  /** Automatisches Speichern ein-/ausschalten (gilt für diesen Browser). */
  setAutosave(this: App, on: boolean): void {
    this.autosave = on;
    try {
      localStorage.setItem(AUTOSAVE_KEY, on ? '1' : '0');
    } catch { /* egal */ }
    if (on && !this.folder) toast(hasFolderApi() ? 'Automatisch gespeichert wird, sobald das Projekt einmal in einen Ordner gespeichert ist.' : 'Automatisches Speichern geht nur in Chrome und Edge (direkter Ordnerzugriff).', 5000);
    this.scheduleAutosave();
  },

  /** Nach einer Änderung: in autosaveDelay ms in den verbundenen Ordner speichern (nur mit direktem Ordnerzugriff). */
  scheduleAutosave(this: App): void {
    clearTimeout(this.autosaveTimer);
    if (!this.autosave || !this.folder || !hasFolderApi()) return;
    this.autosaveTimer = window.setTimeout(() => {
      if (this.dirty && !this.saving && this.folder && this.project.name) this.saveProject(false, true);
    }, this.autosaveDelay);
  },

  countDesigns(this: App): number {
    return this.project.rows.reduce((n, r) => n + designsOf(r).length, 0);
  },

  confirmDiscard(this: App): boolean {
    return !this.dirty || confirm('Es gibt ungespeicherte Änderungen. Trotzdem ein anderes Projekt öffnen?');
  },

  /** Projektordner wählen und laden. Liefert true, wenn ein Projekt geladen wurde. */
  async openProjectFolder(this: App, ask = true): Promise<boolean> {
    if (ask && !this.confirmDiscard()) return false;
    if (!hasFolderApi()) {
      // Ordner nur lesen; gespeichert wird dann als ZIP
      return new Promise((res) => {
        const inp = h('input', { type: 'file', webkitdirectory: true, multiple: true, style: { display: 'none' } }) as HTMLInputElement;
        inp.onchange = () => (inp.files?.length ? this.loadFiles(fileListToFiles(inp.files), null) : Promise.resolve(false)).then(res);
        inp.addEventListener('cancel', () => res(false));
        inp.click();
      });
    }
    try {
      const dir = await pickProjectFolder();
      return dir ? await this.loadFiles(await readDirectory(dir), dir) : false;
    } catch (e) {
      toast((e as Error).message, 6000);
      return false;
    }
  },

  openProjectZip(this: App): void {
    if (!this.confirmDiscard()) return;
    const inp = h('input', { type: 'file', accept: '.zip,application/zip', style: { display: 'none' } }) as HTMLInputElement;
    inp.onchange = async () => {
      const f = inp.files?.[0];
      if (!f) return;
      try {
        await this.loadFiles(await zipToFiles(f), null);
      } catch (e) {
        toast('ZIP konnte nicht gelesen werden: ' + (e as Error).message, 6000);
      }
    };
    inp.click();
  },

  async openRecent(this: App): Promise<boolean> {
    const rec = await recentFolder();
    if (!rec) return false;
    try {
      if (!(await ensurePermission(rec.handle))) {
        toast('Kein Zugriff auf den Ordner erlaubt.', 5000);
        return false;
      }
      return await this.loadFiles(await readDirectory(rec.handle), rec.handle);
    } catch (e) {
      toast(`Projekt „${rec.name}“ konnte nicht geöffnet werden: ${(e as Error).message}`, 7000);
      return false;
    }
  },

  /** Lädt ein Projekt aus Ordner- bzw. ZIP-Dateien und zeigt es genau so an, wie es gespeichert wurde. */
  async loadFiles(this: App, files: FileMap, dir: DirHandle | null): Promise<boolean> {
    try {
      const { project, photos, warnings, saved } = await projectFromFiles(files);
      for (const [id, blob] of photos) {
        await savePhoto(id, blob);
        this.photos.set(id, await storedImage(blob));
      }
      this.dropCustomThumbs();
      this.project = project;
      this.folder = dir;
      this.folderStamp = saved;
      this.savedAt = null;
      this.undo = [];
      this.selKey = this.hoverKey = null;
      this.sel = project.rows[0] ? { kind: 'row', id: project.rows[0].id } : { kind: 'overview' };
      this.build();
      this.refreshAll();
      saveLocal(project);
      this.setDirty(false);
      if (dir) await rememberFolder({ handle: dir, name: project.name || dir.name, saved: new Date().toISOString() });
      if (warnings.length) {
        console.warn('Hinweise beim Laden:', warnings);
        toast(`Projekt „${project.name}“ geladen – ${warnings.length} Hinweis(e): ${warnings.slice(0, 2).join('; ')}`, 9000);
      } else toast(`Projekt „${project.name}“ geladen (${project.rows.length} Tage, ${this.countDesigns()} Designs).`, 3500);
      return true;
    } catch (e) {
      toast('Projekt konnte nicht geladen werden: ' + (e as Error).message, 7000);
      return false;
    }
  },

  /** Startdialog (nur bei normaler Nutzung): zuletzt geöffnetes Projekt, Ordner öffnen, Browser-Stand oder neu. */
  async showStartDialog(this: App): Promise<void> {
    window.addEventListener('beforeunload', (e) => {
      if (!this.dirty) return;
      e.preventDefault();
      e.returnValue = '';
    });
    window.setInterval(() => {
      const now = Date.now();
      if (!this.dirty || this.saving || now - this.dirtySince < 2 * 60_000 || now - this.lastReminder < 5 * 60_000) return;
      this.lastReminder = now;
      toast('Du hast ungespeicherte Änderungen.', 12_000, { label: '💾 Jetzt speichern', run: () => this.saveProject() });
    }, 20_000);

    const rec = await recentFolder();
    const hasLocal = loadLocal() != null;
    const dlg = h('dialog', { class: 'start', 'aria-label': 'Willkommen bei Cartolina' });
    const fmt = (iso: string) => new Date(iso).toLocaleString('de-DE', { dateStyle: 'medium', timeStyle: 'short' });
    /** run liefert false, wenn der Dialog offen bleiben soll */
    const opt = (icon: string, title: string, sub: string, run: () => Promise<boolean | void> | boolean | void, primary = false) =>
      h('button', {
        class: 'start-opt' + (primary ? ' primary' : ''),
        onclick: async () => { if ((await run()) !== false) { dlg.close(); dlg.remove(); } },
      }, h('span', { class: 'ico' }, icon), h('span', { class: 'txt' }, h('b', {}, title), h('small', {}, sub)));
    append(dlg,
      h('h2', {}, 'Willkommen bei ', h('span', { class: 'logo' }, 'Cartolina')),
      h('p', { class: 'muted' }, 'Ein Projekt ist ein Ordner mit einer JSON-Datei pro Tag und Design. Womit möchtest du weitermachen?'),
      rec && hasFolderApi() ? opt('🕘', `Zuletzt geöffnet: ${rec.name}`, `Ordner „${rec.handle.name}“ · ${fmt(rec.saved)}`, () => this.openRecent(), true) : null,
      opt('📂', 'Projektordner öffnen …', hasFolderApi() ? 'Einen gespeicherten Cartolina-Ordner wählen' : 'Ordner wählen (gespeichert wird in diesem Browser als ZIP)',
        () => this.openProjectFolder(false), !(rec && hasFolderApi())),
      hasLocal ? opt('💻', 'Weiter mit dem Stand im Browser',
        `${this.project.name ? `„${this.project.name}“ · ` : ''}automatische Sicherung${this.dirty ? ' · mit ungespeicherten Änderungen' : ''}`, () => {
          // gehört der Browser-Stand zum zuletzt geöffneten Ordner, wird wieder dorthin gespeichert
          if (rec && this.project.name && rec.name === this.project.name) this.folder = rec.handle;
          this.renderSaveState();
        }) : null,
      opt('✨', 'Neues Projekt', 'Mit der Beispiel-Reise (Ligurien & Toskana) beginnen', () => {
        if (hasLocal && this.dirty && !confirm('Der Stand im Browser enthält ungespeicherte Änderungen. Trotzdem neu beginnen?')) return false;
        this.startNew();
      }),
      opt('📄', 'Leeres Projekt', 'Ohne Beispiel-Reise mit einem leeren Tag beginnen', () => {
        if (hasLocal && this.dirty && !confirm('Der Stand im Browser enthält ungespeicherte Änderungen. Trotzdem neu beginnen?')) return false;
        this.startNew(true);
      }),
    );
    dlg.append(h('p', { class: 'start-version' }, `Cartolina · ${versionLabel()}`));
    // Escape = mit dem angezeigten Stand weiterarbeiten
    dlg.addEventListener('close', () => dlg.remove());
    document.body.append(dlg);
    dlg.showModal();
  },
};
