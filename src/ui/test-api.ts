/**
 * Schnittstelle für automatische Tests und Beispiel-Exporte (über window.__cartolina).
 * Methoden der Klasse App (src/ui/app.ts), hier thematisch ausgelagert.
 */
import type { App } from './app';
import type { Page } from '../model';
import { renderPageFile } from '../export/exporter';
import { h } from './dom';
import {
  filesToZip, projectFromFiles, projectToFiles, readDirectory, writeDirectory, zipToFiles, type DirHandle,
} from '../storage/folder';

export const testApiMethods = {


  // ------------------------------------------------------------------ Test-Schnittstelle (für automatische Beispiel-Exporte)

  async exportPageBase64(this: App, i: number): Promise<{ name: string; b64: string; w: number; h: number }> {
    const pages = this.pages;
    const page: Page = i < 0 ? { kind: 'motifs' } : pages[i];
    const f = await renderPageFile(page, this.project, this.photos, 'png');
    let bin = '';
    for (let k = 0; k < f.data.length; k += 0x8000) bin += String.fromCharCode(...f.data.subarray(k, k + 0x8000));
    return { name: f.name, b64: btoa(bin), w: f.w, h: f.h };
  },

  /** Rundlauf-Test: Projekt → Ordnerdateien → Projekt. Liefert die abweichenden Felder (leer = identisch). */
  async folderRoundTrip(this: App): Promise<{ files: string[]; diffs: string[] }> {
    const files = await projectToFiles(this.project);
    const { project } = await projectFromFiles(files);
    const a = JSON.parse(JSON.stringify(this.project)), b = JSON.parse(JSON.stringify(project));
    const diffs: string[] = [];
    const cmp = (x: Record<string, unknown> | undefined, y: Record<string, unknown> | undefined, path: string) => {
      for (const k of new Set([...Object.keys(x ?? {}), ...Object.keys(y ?? {})])) {
        if (k === 'rows') continue;
        if (JSON.stringify(x?.[k]) !== JSON.stringify(y?.[k])) diffs.push(path + k);
      }
    };
    cmp(a, b, '');
    if (a.rows.length !== b.rows.length) diffs.push('rows.length');
    a.rows.forEach((r: Record<string, unknown>, i: number) => cmp(r, b.rows[i], `rows[${i}].`));
    return { files: Array.from(files.keys()), diffs };
  },

  /** Test: Rundlauf über die ZIP-Datei (Speichern ohne Ordnerzugriff). true = identisch. */
  async zipRoundTrip(this: App): Promise<boolean> {
    const files = await projectToFiles(this.project);
    const { project } = await projectFromFiles(await zipToFiles(await filesToZip(files, 'Test')));
    return sameJson(project, this.project);
  },

  /** Test: Projekt in einen Ordner-Handle (z. B. OPFS) schreiben bzw. von dort laden. */
  async folderTestWrite(this: App, dir: DirHandle): Promise<void> {
    await writeDirectory(dir, await projectToFiles(this.project));
  },

  async folderTestRead(this: App, dir: DirHandle): Promise<void> {
    await this.loadFiles(await readDirectory(dir), dir);
  },
};

/** Inhaltlicher Vergleich wie JSON, aber unabhängig von der Reihenfolge der Schlüssel. */
function sameJson(a: unknown, b: unknown): boolean {
  const norm = (v: unknown): unknown =>
    Array.isArray(v) ? v.map(norm) : v && typeof v === 'object'
      ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, norm((v as Record<string, unknown>)[k])]))
      : v;
  return JSON.stringify(norm(JSON.parse(JSON.stringify(a)))) === JSON.stringify(norm(JSON.parse(JSON.stringify(b))));
}
