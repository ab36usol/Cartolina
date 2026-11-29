// Projektordner: ein Projekt als lesbare JSON-Dateien (eine Datei pro Design) plus Fotos.
//
//   MeineReise/
//     cartolina-projekt.json          Format, Übersicht, Erfolge, Tage (Inhalte) und aktives Design je Tag
//     tage/Tag03_Cinque-Terre/
//       Skizzenbuch-warm.json         ein Design = eine Datei
//     fotos/<id>.jpg
//     eigene-motive/Strandkorb.png    hochgeladene Bilder als eigene Motive (auch von Hand hineinkopierte werden übernommen)
//     eigene-layouts/Rahmen.svg       hochgeladene Bilder (PNG/JPG/SVG) als eigene Layouts (ebenso)
//
// Geschrieben wird direkt in den Ordner (File System Access API, Chrome/Edge) oder als ZIP mit
// derselben Struktur (andere Browser). Alles bleibt lokal, es wird nichts hochgeladen.
import {
  DESIGN_KEYS, PROJECT_VERSION, designsOf, normalizeDesignData, normalizeProject, slug, syncAllDesigns,
  type CustomLayout, type CustomLayoutId, type CustomMotif, type Project, type RowDesign,
} from '../model';
import { readLayoutFile } from '../svg-layout';
import { migrateProject } from '../migrate';
import { loadPhotoBlob } from '../photos';
import { makeZip } from '../export/binary';

export const MANIFEST = 'cartolina-projekt.json';
/** Ordner der eigenen Motive im Projektordner */
export const MOTIF_DIR = 'eigene-motive/';
/** Ordner der eigenen Layouts im Projektordner */
export const LAYOUT_DIR = 'eigene-layouts/';
export const FOLDER_VERSION = 1;

/** Relativer Pfad (mit „/“) → Dateiinhalt */
export type FileMap = Map<string, Blob>;

const json = (v: unknown): Blob => new Blob([JSON.stringify(v, null, 2) + '\n'], { type: 'application/json' });

const PHOTO_EXT: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/svg+xml': 'svg' };
const EXT_TYPE: Record<string, string> = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp' };
/** Dateitypen eigener Layouts */
const LAYOUT_TYPE: Record<string, string> = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', svg: 'image/svg+xml' };

function photoIds(p: Project): string[] {
  const ids = new Set<string>();
  for (const r of p.rows) {
    if (r.photoId) ids.add(r.photoId);
    for (const d of r.designs ?? []) if (d.data.photoId) ids.add(d.data.photoId);
  }
  return Array.from(ids);
}

function uniquePath(used: Set<string>, base: string, ext = ''): string {
  let p = base + ext;
  for (let i = 2; used.has(p.toLowerCase()); i++) p = `${base}_${i}${ext}`;
  used.add(p.toLowerCase());
  return p;
}

// ---------------------------------------------------------------- Projekt → Dateien

/** Projekt → Dateien des Projektordners (Projektdatei, eine JSON-Datei je Tag und Design, Fotos). */
export async function projectToFiles(p: Project): Promise<FileMap> {
  syncAllDesigns(p);
  const files: FileMap = new Map();
  const used = new Set<string>();
  const now = new Date().toISOString();
  const rows = p.rows.map((r) => {
    const folder = uniquePath(used, `tage/Tag${String(r.day).padStart(2, '0')}_${slug(r.place || 'ohne-Titel')}`);
    const inFolder = new Set<string>();
    const designs = designsOf(r).map((d) => {
      const file = `${folder}/${uniquePath(inFolder, slug(d.name), '.json')}`;
      files.set(file, json({
        format: 'cartolina-design', version: FOLDER_VERSION,
        rowId: r.id, day: r.day, place: r.place,
        id: d.id, name: d.name, updated: d.updated,
        design: d.data,
      }));
      return { id: d.id, name: d.name, file };
    });
    const content: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(r)) {
      if ((DESIGN_KEYS as readonly string[]).includes(k) || k === 'designs' || k === 'activeDesignId') continue;
      content[k] = v;
    }
    return { ...content, activeDesignId: r.activeDesignId, folder, designs };
  });

  const photos: Record<string, string> = {};
  for (const id of photoIds(p)) {
    const b = await loadPhotoBlob(id);
    if (!b) continue;
    const path = `fotos/${id}.${PHOTO_EXT[b.type] ?? 'jpg'}`;
    photos[id] = path;
    files.set(path, b);
  }

  // eigene Motive mit lesbarem Dateinamen; die Zuordnung zur id steht in der Projektdatei
  const motifFiles: Record<string, string> = {};
  const usedMotif = new Set<string>();
  for (const cm of p.customMotifs ?? []) {
    const b = await loadPhotoBlob(cm.id);
    if (!b) continue;
    const path = uniquePath(usedMotif, MOTIF_DIR + (slug(cm.name) || 'Motiv'), '.' + (PHOTO_EXT[b.type] ?? 'png'));
    motifFiles[cm.id] = path;
    files.set(path, b);
  }

  const layoutFiles: Record<string, string> = {};
  const usedLayout = new Set<string>();
  for (const cl of p.customLayouts ?? []) {
    const b = await loadPhotoBlob(cl.id);
    if (!b) continue;
    const path = uniquePath(usedLayout, LAYOUT_DIR + (slug(cl.name) || 'Layout'), '.' + (cl.kind === 'svg' ? 'svg' : PHOTO_EXT[b.type] ?? 'png'));
    layoutFiles[cl.id] = path;
    files.set(path, b);
  }

  files.set(MANIFEST, json({
    format: 'cartolina-projekt', version: FOLDER_VERSION, app: 'Cartolina', saved: now,
    name: p.name,
    project: {
      version: PROJECT_VERSION, format: p.format, paperTexture: p.paperTexture,
      overview: p.overview, achievements: p.achievements, ...(p.studio ? { studio: p.studio } : {}),
      ...(p.customMotifs?.length ? { customMotifs: p.customMotifs } : {}),
      ...(p.customLayouts?.length ? { customLayouts: p.customLayouts } : {}),
    },
    rows, photos,
    ...(Object.keys(motifFiles).length ? { motifFiles } : {}),
    ...(Object.keys(layoutFiles).length ? { layoutFiles } : {}),
  }));
  return files;
}

// ---------------------------------------------------------------- Dateien → Projekt

export interface LoadedProject {
  project: Project;
  photos: Map<string, Blob>;
  warnings: string[];
  /** Zeitpunkt des Speicherns laut Projektdatei (zum Erkennen, ob der Ordner inzwischen anderswo gespeichert wurde) */
  saved: string | null;
}

async function readJson(b: Blob | undefined): Promise<any> {
  if (!b) return null;
  try {
    return JSON.parse(await b.text());
  } catch {
    return null;
  }
}

/** Dateien des Projektordners → Projekt. Fehlende oder kaputte Dateien ergeben Hinweise statt eines Abbruchs. */
export async function projectFromFiles(input: FileMap): Promise<LoadedProject> {
  const files = rebaseFiles(input);
  if (!files) throw new Error(`Im Ordner wurde keine „${MANIFEST}“ gefunden.`);
  const m = await readJson(files.get(MANIFEST));
  if (!m || m.format !== 'cartolina-projekt' || !Array.isArray(m.rows)) throw new Error(`„${MANIFEST}“ ist keine gültige Cartolina-Projektdatei.`);
  if (typeof m.version === 'number' && m.version > FOLDER_VERSION) throw new Error('Das Projekt wurde mit einer neueren Cartolina-Version gespeichert.');
  const warnings: string[] = [];

  // alle Design-Dateien unter tage/ einlesen (auch solche, die nicht im Manifest stehen)
  const designFiles = new Map<string, any>();
  for (const [path, blob] of files) {
    if (!path.startsWith('tage/') || !path.toLowerCase().endsWith('.json')) continue;
    const d = await readJson(blob);
    if (d?.format === 'cartolina-design' && d.design && typeof d.design === 'object') designFiles.set(path, d);
    else warnings.push(`${path}: keine gültige Design-Datei`);
  }
  const toDesign = (d: any, fallbackName: string): RowDesign => ({
    id: typeof d.id === 'string' && d.id ? d.id : fallbackName,
    name: String(d.name ?? '').trim() || fallbackName,
    updated: typeof d.updated === 'string' ? d.updated : new Date().toISOString(),
    data: normalizeDesignData(d.design),
  });

  const usedFiles = new Set<string>();
  const rows = m.rows.map((mr: any, i: number) => {
    const designs: RowDesign[] = [];
    for (const e of Array.isArray(mr.designs) ? mr.designs : []) {
      const d = designFiles.get(e?.file);
      if (!d) {
        warnings.push(`Tag ${mr.day ?? i + 1} (${mr.place ?? ''}): Design-Datei „${e?.file}“ fehlt`);
        continue;
      }
      usedFiles.add(e.file);
      designs.push(toDesign({ ...d, id: d.id ?? e.id }, String(e.name ?? 'Design')));
    }
    // zusätzliche Design-Dateien dieses Tages (z. B. von Hand in den Ordner kopiert)
    for (const [path, d] of designFiles) {
      if (usedFiles.has(path) || d.rowId !== mr.id) continue;
      usedFiles.add(path);
      const dd = toDesign(d, path.split('/').pop()!.replace(/\.json$/i, ''));
      if (designs.some((x) => x.id === dd.id)) dd.id = `${dd.id}_${designs.length + 1}`;
      designs.push(dd);
    }
    if (!designs.length) warnings.push(`Tag ${mr.day ?? i + 1} (${mr.place ?? ''}): kein Design gefunden – Standardwerte`);
    const active = designs.find((d) => d.id === mr.activeDesignId) ?? designs[0];
    const { folder: _f, designs: _d, ...content } = mr;
    return { ...content, ...(active ? active.data : {}), designs, activeDesignId: active?.id };
  });

  const pr = m.project ?? {};
  const project = normalizeProject({ version: PROJECT_VERSION, ...pr, name: m.name ?? '', rows });
  migrateProject(project);

  const photos = new Map<string, Blob>();
  const listed = new Map<string, string>(Object.entries(m.photos ?? {}).filter(([, v]) => typeof v === 'string') as [string, string][]);
  for (const [path, blob] of files) {
    if (!path.startsWith('fotos/')) continue;
    const base = path.slice(6);
    const dot = base.lastIndexOf('.');
    const id = dot > 0 ? base.slice(0, dot) : base;
    const type = EXT_TYPE[base.slice(dot + 1).toLowerCase()];
    if (!type) continue;
    photos.set(id, blob.type ? blob : new Blob([blob], { type }));
  }
  for (const [id, path] of listed) if (!photos.has(id)) warnings.push(`Foto „${path}“ fehlt`);

  // eigene Motive: Dateien unter eigene-motive/ über die Zuordnung in der Projektdatei; nicht aufgeführte
  // Bilder (z. B. von Hand in den Ordner kopiert) werden als neue eigene Motive übernommen
  const motifIds = new Map<string, string>();
  for (const [id, path] of Object.entries(m.motifFiles ?? {})) if (typeof path === 'string') motifIds.set(path.toLowerCase(), id);
  const known = new Set((project.customMotifs ?? []).map((c) => c.id));
  const added: CustomMotif[] = [];
  for (const [path, blob] of files) {
    if (!path.toLowerCase().startsWith(MOTIF_DIR) || path.slice(MOTIF_DIR.length).includes('/')) continue;
    const base = path.slice(MOTIF_DIR.length);
    const dot = base.lastIndexOf('.');
    const type = dot > 0 ? EXT_TYPE[base.slice(dot + 1).toLowerCase()] : undefined;
    if (!type || type === 'image/webp') continue;
    let id = motifIds.get(path.toLowerCase());
    if (!id || !known.has(id)) {
      id = `eigen_datei_${slug(base.slice(0, dot)) || 'motiv'}`;
      if (known.has(id)) continue;
      added.push({ id, name: base.slice(0, dot).replace(/[_-]+/g, ' ').trim() || 'Eigenes Motiv' });
      known.add(id);
    }
    photos.set(id, blob.type ? blob : new Blob([blob], { type }));
  }
  if (added.length) project.customMotifs = [...(project.customMotifs ?? []), ...added];
  for (const cm of project.customMotifs ?? []) if (!photos.has(cm.id)) warnings.push(`Bild des eigenen Motivs „${cm.name}“ fehlt`);

  // eigene Layouts genauso; von Hand hineinkopierte Bilder werden dabei vermessen (SVG-Platzhalter, Seitenverhältnis)
  const layoutIds = new Map<string, string>();
  for (const [id, path] of Object.entries(m.layoutFiles ?? {})) if (typeof path === 'string') layoutIds.set(path.toLowerCase(), id);
  const knownL = new Set<string>((project.customLayouts ?? []).map((c) => c.id));
  const addedL: CustomLayout[] = [];
  for (const [path, blob] of files) {
    if (!path.toLowerCase().startsWith(LAYOUT_DIR) || path.slice(LAYOUT_DIR.length).includes('/')) continue;
    const base = path.slice(LAYOUT_DIR.length);
    const dot = base.lastIndexOf('.');
    const type = dot > 0 ? LAYOUT_TYPE[base.slice(dot + 1).toLowerCase()] : undefined;
    if (!type) continue;
    const typed = blob.type === type ? blob : new Blob([blob], { type });
    let id = layoutIds.get(path.toLowerCase());
    if (!id || !knownL.has(id)) {
      const nid = `eigen_layout_datei_${slug(base.slice(0, dot)) || 'layout'}` as CustomLayoutId;
      if (knownL.has(nid)) continue;
      try {
        const { def } = await readLayoutFile(typed, base);
        addedL.push({ id: nid, ...def });
        knownL.add(nid);
        id = nid;
      } catch (e) {
        warnings.push(`${path}: ${(e as Error).message}`);
        continue;
      }
    }
    photos.set(id, typed);
  }
  if (addedL.length) project.customLayouts = [...(project.customLayouts ?? []), ...addedL];
  for (const cl of project.customLayouts ?? []) if (!photos.has(cl.id)) warnings.push(`Bild des eigenen Layouts „${cl.name}“ fehlt`);
  return { project, photos, warnings, saved: typeof m.saved === 'string' ? m.saved : null };
}

/** Zeitpunkt des letzten Speicherns laut Projektdatei eines Ordners (null, wenn keine oder unlesbar). */
export async function folderSavedStamp(dir: DirHandle): Promise<string | null> {
  const m = await readJson(await dir.getFileHandle(MANIFEST).then((h) => h.getFile()).catch(() => undefined));
  return m && typeof m.saved === 'string' ? m.saved : null;
}

/** Zeitpunkt des Speicherns aus einer erzeugten Dateiliste (siehe projectToFiles). */
export async function filesSavedStamp(files: FileMap): Promise<string | null> {
  const m = await readJson(files.get(MANIFEST));
  return m && typeof m.saved === 'string' ? m.saved : null;
}

/** Sucht die Projektdatei (auch in einem Unterordner) und macht alle Pfade relativ zu ihr. */
export function rebaseFiles(files: FileMap): FileMap | null {
  let best: string | null = null;
  for (const path of files.keys()) {
    if (path === MANIFEST || path.endsWith('/' + MANIFEST)) {
      if (best == null || path.split('/').length < best.split('/').length) best = path;
    }
  }
  if (best == null) return null;
  const prefix = best.slice(0, best.length - MANIFEST.length);
  const out: FileMap = new Map();
  for (const [p, b] of files) if (p.startsWith(prefix)) out.set(p.slice(prefix.length), b);
  return out;
}

// ---------------------------------------------------------------- ZIP

/** Dateien als ZIP mit einem Ordner darin (Speichern in Browsern ohne Ordnerzugriff). */
export async function filesToZip(files: FileMap, folderName: string): Promise<Blob> {
  const entries = [];
  for (const [path, blob] of files) entries.push({ name: `${folderName}/${path}`, data: new Uint8Array(await blob.arrayBuffer()) });
  return makeZip(entries);
}

/** Liest ein ZIP (gespeichert oder „deflate“) in eine Dateiliste. */
export async function zipToFiles(zip: Blob): Promise<FileMap> {
  const buf = new Uint8Array(await zip.arrayBuffer());
  const dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  let eocd = -1;
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 22 - 0xffff); i--) {
    if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
  }
  if (eocd < 0) throw new Error('Keine gültige ZIP-Datei.');
  const count = dv.getUint16(eocd + 10, true);
  let off = dv.getUint32(eocd + 16, true);
  const dec = new TextDecoder();
  const files: FileMap = new Map();
  for (let n = 0; n < count; n++) {
    if (dv.getUint32(off, true) !== 0x02014b50) throw new Error('ZIP-Verzeichnis beschädigt.');
    const method = dv.getUint16(off + 10, true);
    const size = dv.getUint32(off + 20, true);
    const nameLen = dv.getUint16(off + 28, true);
    const extraLen = dv.getUint16(off + 30, true);
    const commentLen = dv.getUint16(off + 32, true);
    const local = dv.getUint32(off + 42, true);
    const name = dec.decode(buf.subarray(off + 46, off + 46 + nameLen)).replace(/\\/g, '/');
    off += 46 + nameLen + extraLen + commentLen;
    if (name.endsWith('/')) continue;
    const start = local + 30 + dv.getUint16(local + 26, true) + dv.getUint16(local + 28, true);
    const raw = buf.slice(start, start + size);
    if (method === 0) files.set(name, new Blob([raw]));
    else if (method === 8) files.set(name, await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw' as CompressionFormat))).blob());
  }
  return files;
}

/** Dateien aus <input webkitdirectory> (Pfade relativ zum gewählten Ordner). */
export function fileListToFiles(list: FileList): FileMap {
  const files: FileMap = new Map();
  for (const f of Array.from(list)) {
    const rel = f.webkitRelativePath || f.name;
    files.set(rel.replace(/\\/g, '/'), f);
  }
  return files;
}

// ---------------------------------------------------------------- Ordner (File System Access API)

/**
 * Ordner-Handle der File System Access API. Die Typen in TypeScript 5.4 sind noch unvollständig
 * (es fehlen values() und die Berechtigungsabfragen), deshalb hier ergänzt.
 */
export interface DirHandle extends FileSystemDirectoryHandle {
  getDirectoryHandle(name: string, options?: FileSystemGetDirectoryOptions): Promise<DirHandle>;
  values(): AsyncIterableIterator<DirHandle | FileSystemFileHandle>;
  queryPermission?(descriptor: { mode: 'read' | 'readwrite' }): Promise<PermissionState>;
  requestPermission?(descriptor: { mode: 'read' | 'readwrite' }): Promise<PermissionState>;
}

export const hasFolderApi = (): boolean => typeof window.showDirectoryPicker === 'function';

/** Schreib- bzw. Leserecht für einen gemerkten Ordner prüfen und bei Bedarf erfragen. */
export async function ensurePermission(dir: DirHandle, mode: 'read' | 'readwrite' = 'readwrite'): Promise<boolean> {
  try {
    if ((await dir.queryPermission?.({ mode })) === 'granted') return true;
    return (await dir.requestPermission?.({ mode })) === 'granted';
  } catch {
    return false;
  }
}

async function hasEntry(dir: DirHandle, name: string): Promise<boolean> {
  try {
    await dir.getFileHandle(name);
    return true;
  } catch {
    return false;
  }
}

/** Ordner wählen. Enthält er keine Projektdatei, aber eine im Unterordner, wird dieser genommen. */
export async function pickProjectFolder(): Promise<DirHandle | null> {
  let dir: DirHandle;
  try {
    dir = await window.showDirectoryPicker!({ id: 'cartolina', mode: 'readwrite' });
  } catch {
    return null; // abgebrochen
  }
  if (await hasEntry(dir, MANIFEST)) return dir;
  for await (const e of dir.values()) {
    if (e.kind === 'directory' && (await hasEntry(e, MANIFEST))) return e;
  }
  throw new Error(`Im Ordner „${dir.name}“ wurde keine „${MANIFEST}“ gefunden.`);
}

/**
 * Ordner zum Speichern wählen. Ist er leer oder schon ein Cartolina-Projekt, wird direkt hinein
 * gespeichert, sonst in einen neuen Unterordner mit dem Projektnamen.
 */
export async function pickSaveFolder(name: string): Promise<{ dir: DirHandle; existing: boolean } | null> {
  let dir: DirHandle;
  try {
    dir = await window.showDirectoryPicker!({ id: 'cartolina', mode: 'readwrite' });
  } catch {
    return null;
  }
  if (await hasEntry(dir, MANIFEST)) return { dir, existing: true };
  let empty = true;
  for await (const _ of dir.values()) { empty = false; break; }
  if (empty) return { dir, existing: false };
  const sub = await dir.getDirectoryHandle(slug(name), { create: true });
  return { dir: sub, existing: await hasEntry(sub, MANIFEST) };
}

async function subDir(root: DirHandle, parts: string[], create: boolean): Promise<DirHandle> {
  let d = root;
  for (const p of parts) d = await d.getDirectoryHandle(p, { create });
  return d;
}

/** Liest Projektdatei, tage/ und fotos/ aus einem Ordner (andere Dateien werden ignoriert). */
export async function readDirectory(root: DirHandle): Promise<FileMap> {
  const files: FileMap = new Map();
  const walk = async (dir: DirHandle, prefix: string, depth: number) => {
    for await (const e of dir.values()) {
      const path = prefix + e.name;
      if (e.kind === 'file') {
        if (path === MANIFEST || path.startsWith('tage/') || path.startsWith('fotos/') || path.startsWith(MOTIF_DIR) || path.startsWith(LAYOUT_DIR)) files.set(path, await e.getFile());
      } else if (depth < 3 && (prefix || e.name === 'tage' || e.name === 'fotos' || e.name + '/' === MOTIF_DIR || e.name + '/' === LAYOUT_DIR)) {
        await walk(e, path + '/', depth + 1);
      }
    }
  };
  await walk(root, '', 0);
  return files;
}

/**
 * Schreibt alle Dateien in den Ordner. Die Projektdatei kommt zuletzt. Danach werden Design-Dateien und
 * Fotos entfernt, die laut der alten Projektdatei von Cartolina stammten und nicht mehr gebraucht werden.
 */
export async function writeDirectory(root: DirHandle, files: FileMap): Promise<void> {
  const old = await readJson(await root.getFileHandle(MANIFEST).then((h) => h.getFile()).catch(() => undefined));
  const write = async (path: string, blob: Blob) => {
    const parts = path.split('/');
    const dir = await subDir(root, parts.slice(0, -1), true);
    const name = parts[parts.length - 1];
    if (path.startsWith('fotos/')) {
      // Fotos ändern sich nie (neue ID je Foto) – vorhandene nicht neu schreiben
      const cur = await dir.getFileHandle(name).then((h) => h.getFile()).catch(() => null);
      if (cur && cur.size === blob.size) return;
    }
    const fh = await dir.getFileHandle(name, { create: true });
    const w = await fh.createWritable();
    await w.write(blob);
    await w.close();
  };
  for (const [path, blob] of files) if (path !== MANIFEST) await write(path, blob);
  await write(MANIFEST, files.get(MANIFEST)!);

  if (!old || old.format !== 'cartolina-projekt') return;
  const keep = new Set(Array.from(files.keys()).map((p) => p.toLowerCase()));
  const stale: string[] = [];
  const folders = new Set<string>();
  for (const r of Array.isArray(old.rows) ? old.rows : []) {
    if (typeof r?.folder === 'string') folders.add(r.folder);
    for (const d of Array.isArray(r?.designs) ? r.designs : []) if (typeof d?.file === 'string') stale.push(d.file);
  }
  for (const p of Object.values(old.photos ?? {})) if (typeof p === 'string') stale.push(p);
  // gelöschte oder umbenannte eigene Motive (sonst kämen sie beim nächsten Öffnen als neue Bilder zurück)
  for (const p of Object.values(old.motifFiles ?? {})) if (typeof p === 'string') stale.push(p);
  for (const p of Object.values(old.layoutFiles ?? {})) if (typeof p === 'string') stale.push(p);
  for (const path of stale) {
    if (keep.has(path.toLowerCase()) || !/^(tage|fotos|eigene-motive|eigene-layouts)\//.test(path) || path.includes('..')) continue;
    const parts = path.split('/');
    try {
      const dir = await subDir(root, parts.slice(0, -1), false);
      await dir.removeEntry(parts[parts.length - 1]);
    } catch { /* schon weg */ }
  }
  // leer gewordene Tagesordner entfernen (removeEntry ohne recursive schlägt bei Inhalt fehl)
  for (const f of folders) {
    if (!f.startsWith('tage/') || f.includes('..') || Array.from(keep).some((p) => p.startsWith(f.toLowerCase() + '/'))) continue;
    try {
      const parts = f.split('/');
      await (await subDir(root, parts.slice(0, -1), false)).removeEntry(parts[parts.length - 1]);
    } catch { /* nicht leer oder schon weg */ }
  }
}

// ---------------------------------------------------------------- zuletzt geöffneter Ordner

const DB = 'cartolina-projekte';
const STORE = 'ordner';

export interface RecentFolder {
  handle: DirHandle;
  name: string;
  saved: string;
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((res, rej) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => res(req.result);
    req.onerror = () => rej(req.error);
  });
}

/** Zuletzt benutzten Projektordner im Browser merken (IndexedDB), für den Startdialog. */
export async function rememberFolder(r: RecentFolder): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((res, rej) => {
      const t = db.transaction(STORE, 'readwrite');
      t.objectStore(STORE).put(r, 'zuletzt');
      t.oncomplete = () => res();
      t.onerror = () => rej(t.error);
    });
  } catch (e) {
    console.warn('Projektordner konnte nicht gemerkt werden:', e);
  }
}

/** Zuletzt benutzter Projektordner (null, wenn keiner gemerkt ist). */
export async function recentFolder(): Promise<RecentFolder | null> {
  try {
    const db = await openDb();
    return await new Promise((res) => {
      const req = db.transaction(STORE, 'readonly').objectStore(STORE).get('zuletzt');
      req.onsuccess = () => res((req.result as RecentFolder) ?? null);
      req.onerror = () => res(null);
    });
  } catch {
    return null;
  }
}
