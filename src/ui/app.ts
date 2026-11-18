import {
  LAYOUTS, buildPages, defaultProject, pageFormat, formatCoords, loadLocal, newId, normalizeProject, pageFileName, pageTitle,
  parseCoords, randomSeed, saveLocal, slug, cityMapOf, activeDesign, applyDesign, designDataOf, designsOf, photoInUse, syncActiveDesign,
  syncAllDesigns, uniqueDesignName, type CityMapSettings, type LayoutId, type MapZoom, type MotifEdit, type Page, type Project,
  type RouteLineStyle, type Row, type StringPoint, type StringThread,
} from '../model';
import { COLOR_LABELS, PALETTES, resolveColors, type ColorKey, type Colors, type PaletteId } from '../palettes';
import { FONT_SETS, type FontSetId } from '../fonts';
import { FORMAT_PRESETS, formatLabel, geometry, pixelSize, sameFormat, type PageFormat } from '../formats';
import { drawGuides, editsFor, motifUnit, renderPage } from '../render/page';
import { MOTIFS, MOTIF_CATEGORIES, MOTIF_MAP } from '../motifs/library';
import { drawMotif, placementCorners, type Placement } from '../motifs/draw';
import { renderAllZip, renderPageFile, type FileType } from '../export/exporter';
import { downloadBlob } from '../export/binary';
import { blobToDataUrl, blobToImage, dataUrlToBlob, deletePhoto, loadPhotoBlob, paletteFromImage, prepareFile, savePhoto } from '../photos';
import { clear, h, toast } from './dom';
import { migrateProject } from '../migrate';
import { BADGE_STYLES, BADGE_TINTS, drawBadge, type Achievement } from '../achievements/badge';
import { renderBadgeFile, renderBadgesZip } from '../export/badges';
import { CITY_MAPS, CITY_MAP_MAP, onMapLoaded } from '../citymaps/catalog';
import {
  ensurePermission, fileListToFiles, filesToZip, hasFolderApi, pickProjectFolder, pickSaveFolder, projectFromFiles, projectToFiles,
  readDirectory, recentFolder, rememberFolder, writeDirectory, zipToFiles, type DirHandle, type FileMap,
} from '../storage/folder';
import { MAP_STYLES } from '../citymaps/styles';
import { fitRoute, mapToPage, mapViewport, pageToMap, type MapViewport } from '../render/layouts/stadtplan';
import { pinboardGeometry, threadsFromGeometry, type PinboardGeometry } from '../render/layouts/pinnwand';

type Sel = { kind: 'overview' } | { kind: 'row'; id: string } | { kind: 'motifs' } | { kind: 'achievements' };

export class App {
  project: Project;
  sel: Sel = { kind: 'overview' };
  photos = new Map<string, HTMLImageElement>();
  showGuides = true;
  fileType: FileType = 'png';
  busy = false;

  private root: HTMLElement;
  private tableBody!: HTMLTableSectionElement;
  private inspector!: HTMLElement;
  private canvas!: HTMLCanvasElement;
  private stage!: HTMLElement;
  private pageLabel!: HTMLElement;
  private infoLine!: HTMLElement;
  private saveState!: HTMLElement;
  private formatBox!: HTMLElement;
  private picker!: HTMLDialogElement;
  private raf = 0;
  private saveTimer = 0;
  // Drag & Drop der Motive
  private overlay!: HTMLCanvasElement;
  private placements: Placement[] = [];
  private pxPerMm = 1;
  private selKey: string | null = null;
  private hoverKey: string | null = null;
  private drag: null | { mode: 'move' | 'resize' | 'rotate'; key: string; start: { x: number; y: number }; startEdit: MotifEdit; center: { x: number; y: number }; m: DOMMatrix; moved: boolean } = null;
  private undo: { target: Record<string, MotifEdit>; snap: string }[] = [];
  private wheelTimer = 0;
  private thumbCache = new Map<string, string>();
  // Routen-Modus (Layout „Stadtplan“)
  private routeMode = false;
  private routeDrag: { idx: number; moved: boolean } | null = null;
  // Schnur-Modus (Layout „Pinnwand“)
  private stringMode = false;
  private stringActive: { t: number; atStart: boolean } | null = null;
  private stringSel: { t: number; i: number } | null = null;
  private stringDrag: { t: number; i: number; moved: boolean } | null = null;
  private stringUndo: string[] = [];
  // Projektordner
  private folder: DirHandle | null = null;
  private dirty = false;
  private dirtySince = 0;
  private lastReminder = 0;
  private savedAt: Date | null = null;
  private saving = false;
  private projName!: HTMLElement;

  constructor(root: HTMLElement) {
    this.root = root;
    this.project = loadLocal() ?? defaultProject();
    if (migrateProject(this.project)) saveLocal(this.project);
    if (this.project.rows[0]) this.sel = { kind: 'row', id: this.project.rows[0].id };
    this.dirty = localStorage.getItem(DIRTY_KEY) === '1';
    this.dirtySince = Date.now();
    this.build();
    this.loadPhotos();
    this.refreshAll();
    window.addEventListener('keydown', (e) => this.onKey(e));
    new ResizeObserver(() => this.requestPreview()).observe(this.stage);
    onMapLoaded(() => this.requestPreview());
  }

  // ------------------------------------------------------------------ Grundgerüst

  private build(): void {
    clear(this.root);
    this.formatBox = h('div', { class: 'format' });
    this.saveState = h('span', { class: 'save-state' });
    this.projName = h('span', { class: 'sub proj-name' });
    const fileInput = h('input', { type: 'file', accept: '.json,application/json', style: { display: 'none' }, onchange: (e: Event) => this.importJson(e) }) as HTMLInputElement;
    const header = h('header', { class: 'topbar' },
      h('div', { class: 'brand' }, h('span', { class: 'logo' }, 'Cartolina'), this.projName),
      this.formatBox,
      h('div', { class: 'actions' },
        h('select', { class: 'ft', title: 'Dateityp für den Export', onchange: (e: Event) => (this.fileType = (e.target as HTMLSelectElement).value as FileType) },
          h('option', { value: 'png' }, 'PNG'), h('option', { value: 'jpg' }, 'JPG')),
        h('button', { class: 'primary', onclick: () => this.exportCurrent(), title: 'Aktuelle Seite in voller Auflösung (300 dpi) speichern' }, '⬇ Seite exportieren'),
        h('button', { class: 'primary', onclick: () => this.exportAll(), title: 'Alle Seiten (inkl. Übersicht) als ZIP speichern' }, '⬇ Alle als ZIP'),
        h('button', { class: 'save-btn', onclick: () => this.saveProject(), title: 'Projekt mit allen Tagen und Designs im Projektordner speichern (Strg+S)' }, '💾 Speichern'),
        this.saveState,
        h('div', { class: 'menu' },
          h('button', { onclick: (e: Event) => (e.currentTarget as HTMLElement).parentElement!.classList.toggle('open') }, 'Projekt ▾'),
          h('div', { class: 'menu-list' },
            h('button', { onclick: () => this.saveProject() }, '💾 Speichern (Strg+S)'),
            h('button', { onclick: () => this.saveProject(true) }, hasFolderApi() ? 'Speichern unter (anderer Ordner) …' : 'Speichern unter (ZIP) …'),
            h('button', { onclick: () => this.openProjectFolder() }, '📂 Projektordner öffnen …'),
            h('button', { onclick: () => this.openProjectZip() }, 'Projekt aus ZIP öffnen …'),
            h('hr'),
            h('button', { onclick: () => this.exportJson() }, 'Reiseplan als eine JSON-Datei speichern …'),
            h('button', { onclick: () => fileInput.click() }, 'Reiseplan-JSON laden …'),
            h('hr'),
            h('button', { onclick: () => this.resetProject() }, 'Neues Projekt (Beispiel-Reise)'),
          ),
          fileInput,
        ),
      ),
    );

    this.tableBody = h('tbody');
    const table = h('table', { class: 'plan' },
      h('thead', {}, h('tr', {},
        h('th', { class: 'c-day', title: 'Tag der Reise' }, 'Tag'),
        h('th', { class: 'c-place' }, 'Titel / Ort'),
        h('th', { class: 'c-date' }, 'Datum'),
        h('th', { class: 'c-sub' }, 'Untertitel'),
        h('th', { class: 'c-country' }, 'Land'),
        h('th', { class: 'c-coords', title: 'Breite, Länge – z. B. 44.10, 9.82' }, 'Koordinaten'),
        h('th', { class: 'c-motifs' }, 'Motive'),
        h('th', { class: 'c-layout' }, 'Layout'),
      )),
      this.tableBody,
    );
    const tools = h('div', { class: 'table-tools' },
      h('button', { onclick: () => this.addRow(), title: 'Neue Zeile unter der ausgewählten' }, '＋ Zeile'),
      h('button', { onclick: () => this.duplicateRow(), title: 'Ausgewählte Zeile duplizieren' }, '⧉ Duplizieren'),
      h('button', { onclick: () => this.deleteRow(), title: 'Ausgewählte Zeile löschen' }, '✕ Löschen'),
      h('span', { class: 'sep' }),
      h('button', { onclick: () => this.moveRow(-1), title: 'Zeile nach oben' }, '↑'),
      h('button', { onclick: () => this.moveRow(1), title: 'Zeile nach unten' }, '↓'),
      h('button', { onclick: () => this.sortByDay(), title: 'Alle Zeilen nach Tag sortieren' }, 'Nach Tag sortieren'),
      h('span', { class: 'grow' }),
      h('span', { class: 'kbd-hint' }, h('kbd', {}, 'Alt'), '+', h('kbd', {}, '↑'), h('kbd', {}, '↓'), ' Zeile wechseln'),
    );
    this.inspector = h('div', { class: 'inspector' });
    const left = h('section', { class: 'left' }, tools, h('div', { class: 'table-wrap' }, table), this.inspector);

    this.canvas = h('canvas', { class: 'preview' });
    this.overlay = h('canvas', { class: 'overlay' });
    this.stage = h('div', { class: 'stage' }, h('div', { class: 'canvas-wrap' }, this.canvas, this.overlay));
    this.bindOverlay();
    this.pageLabel = h('span', { class: 'page-label' });
    this.infoLine = h('div', { class: 'info-line' });
    const right = h('section', { class: 'right' },
      h('div', { class: 'preview-bar' },
        h('button', { onclick: () => this.step(-1), title: 'Vorherige Seite (Alt+↑)' }, '◀'),
        this.pageLabel,
        h('button', { onclick: () => this.step(1), title: 'Nächste Seite (Alt+↓)' }, '▶'),
        h('span', { class: 'grow' }),
        h('label', { class: 'chk', title: 'Rot = Beschnitt (wird abgeschnitten), Blau = Sicherheitsabstand' },
          h('input', { type: 'checkbox', checked: this.showGuides, onchange: (e: Event) => { this.showGuides = (e.target as HTMLInputElement).checked; this.requestPreview(); } }),
          ' Sicherheitsrand zeigen'),
        h('label', { class: 'chk', title: 'Feine Papierstruktur auf allen Seiten' },
          h('input', { type: 'checkbox', checked: this.project.paperTexture, onchange: (e: Event) => { this.project.paperTexture = (e.target as HTMLInputElement).checked; this.changed(); } }),
          ' Papierstruktur'),
        h('button', { onclick: () => this.select({ kind: 'achievements' }), title: 'Erfolge als kleine Abzeichen gestalten und exportieren' }, '🏆 Erfolge'),
        h('button', { onclick: () => this.select({ kind: 'motifs' }), title: 'Alle Motive auf einer Seite ansehen' }, 'Motiv-Übersicht'),
      ),
      this.stage,
      this.infoLine,
    );
    this.picker = h('dialog', { class: 'picker' });
    this.root.append(header, h('main', {}, left, right), this.picker, h('div', { id: 'toast' }));
    document.addEventListener('click', (e) => {
      document.querySelectorAll('.menu.open').forEach((m) => { if (!m.contains(e.target as Node)) m.classList.remove('open'); });
    });
  }

  // ------------------------------------------------------------------ Zustand

  get pages(): Page[] {
    return buildPages(this.project);
  }

  selectedRow(): Row | null {
    const s = this.sel;
    return s.kind === 'row' ? this.project.rows.find((r) => r.id === s.id) ?? null : null;
  }

  currentPage(): Page {
    if (this.sel.kind === 'motifs') return { kind: 'motifs' };
    if (this.sel.kind === 'achievements') return { kind: 'achievements' };
    if (this.sel.kind === 'overview') return { kind: 'overview' };
    const id = this.sel.id;
    return this.pages.find((p) => p.kind === 'day' && p.rows.some((r) => r.id === id)) ?? { kind: 'overview' };
  }

  /** Nach jeder Änderung: speichern + Vorschau aktualisieren. */
  changed(opts: { table?: boolean; inspector?: boolean } = {}): void {
    if (opts.table) this.renderTable();
    if (opts.inspector) {
      this.renderInspector();
      this.renderFormat();
    }
    this.requestPreview();
    this.setDirty(true);
    clearTimeout(this.saveTimer);
    this.saveTimer = window.setTimeout(() => {
      // Notfall-Kopie im Browser; das eigentliche Speichern geht in den Projektordner
      if (!saveLocal(this.project)) this.saveState.title = 'Auch die Sicherung im Browser ist fehlgeschlagen – bitte im Projektordner speichern.';
    }, 400);
  }

  private setDirty(d: boolean): void {
    if (d && !this.dirty) this.dirtySince = Date.now();
    this.dirty = d;
    try {
      localStorage.setItem(DIRTY_KEY, d ? '1' : '0');
    } catch { /* egal */ }
    this.renderSaveState();
  }

  private renderSaveState(): void {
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
  }

  refreshAll(): void {
    this.renderFormat();
    this.renderTable();
    this.renderInspector();
    this.requestPreview();
  }

  select(s: Sel): void {
    if (JSON.stringify(s) !== JSON.stringify(this.sel)) {
      this.selKey = this.hoverKey = null;
      if (this.routeMode) {
        const t = this.routeTarget();
        if (t) t.cm.routeDone = t.cm.route.length >= 2;
        this.routeMode = false;
        this.overlay.style.cursor = 'default';
      }
      if (this.stringMode) {
        const page = this.currentPage();
        if (page.kind === 'day') this.tidyThreads(page.rows[0]);
        this.stringMode = false;
        this.stringActive = this.stringSel = null;
        this.overlay.style.cursor = 'default';
      }
    }
    this.sel = s;
    this.renderFormat();
    this.renderTable();
    this.renderInspector();
    this.requestPreview();
  }

  /** Vorherige/nächste Zeile (inkl. Übersicht ganz oben). */
  step(d: number): void {
    const ids: Sel[] = [{ kind: 'overview' }, ...this.project.rows.map((r) => ({ kind: 'row', id: r.id }) as Sel)];
    const s = this.sel;
    let idx = s.kind === 'overview' || s.kind === 'motifs' || s.kind === 'achievements' ? 0 : ids.findIndex((x) => x.kind === 'row' && x.id === s.id);
    idx = Math.max(0, Math.min(ids.length - 1, idx + d));
    this.select(ids[idx]);
    const tr = this.tableBody.querySelector('tr.selected');
    tr?.scrollIntoView({ block: 'nearest' });
  }

  private onKey(e: KeyboardEvent): void {
    const tag = (e.target as HTMLElement).tagName;
    const editing = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
    if (e.altKey && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
      e.preventDefault();
      this.step(e.key === 'ArrowUp' ? -1 : 1);
    } else if (!editing && (e.key === 'PageUp' || e.key === 'PageDown')) {
      e.preventDefault();
      this.step(e.key === 'PageUp' ? -1 : 1);
    } else if (e.altKey && (e.key === 'w' || e.key === 'W')) {
      e.preventDefault();
      this.reroll();
    } else if (e.key === 'Escape' && this.picker.open) {
      this.picker.close();
    } else if (this.stringMode && !editing && (e.key === 'Enter' || e.key === 'Escape')) {
      e.preventDefault();
      this.setStringMode(false);
    } else if (this.stringMode && !editing && (e.ctrlKey || e.metaKey) && (e.key === 'z' || e.key === 'Z')) {
      e.preventDefault();
      this.stringUndoLast();
    } else if (this.stringMode && !editing && (e.key === 'Delete' || e.key === 'Backspace')) {
      e.preventDefault();
      const page = this.currentPage();
      const row = page.kind === 'day' ? page.rows[0] : null;
      const th = row?.pinboard?.threads;
      if (!row || !th) return;
      if (e.key === 'Delete' && this.stringSel) return this.deleteStringPoint(row, this.stringSel.t, this.stringSel.i);
      const a = this.stringActive ?? (th.length ? { t: th.length - 1, atStart: false } : null);
      if (a && th[a.t]) this.deleteStringPoint(row, a.t, a.atStart ? 0 : th[a.t].points.length - 1);
    } else if (this.routeMode && !editing && (e.key === 'Enter' || e.key === 'Escape')) {
      e.preventDefault();
      this.setRouteMode(false);
    } else if (this.routeMode && !editing && e.key === 'Backspace') {
      e.preventDefault();
      const t = this.routeTarget();
      if (t?.cm.route.length) {
        t.cm.route.pop();
        this.changed({ inspector: true });
      }
    } else if ((e.ctrlKey || e.metaKey) && !e.altKey && (e.key === 's' || e.key === 'S')) {
      e.preventDefault();
      this.saveProject(e.shiftKey);
    } else if (!editing && (e.ctrlKey || e.metaKey) && (e.key === 'z' || e.key === 'Z')) {
      e.preventDefault();
      this.undoLast();
    } else if (!editing && this.selKey && !e.altKey && !e.ctrlKey) {
      const step = e.shiftKey ? 2 : 0.4;
      const nudge: Record<string, [number, number]> = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
      if (nudge[e.key]) {
        e.preventDefault();
        const t = this.editsTarget();
        if (!t) return;
        if (!e.repeat) this.pushUndo(t);
        const ed = this.editOf(this.selKey, true)!;
        // Pfeile wirken in Seitenrichtung, auch bei gedrehten Motiven
        const pl = this.placements.find((p) => p.key === this.selKey);
        const [dx, dy] = nudge[e.key];
        const loc = pl ? localDelta(pl.m, dx, dy) : { x: dx, y: dy };
        ed.dx += loc.x;
        ed.dy += loc.y;
        this.editsChanged(false);
      } else if (e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        const t = this.editsTarget();
        if (!t) return;
        if (!e.repeat) this.pushUndo(t);
        const ed = this.editOf(this.selKey, true)!;
        ed.r = ((ed.r ?? 0) + (e.shiftKey ? -5 : 5) + 540) % 360 - 180;
        this.editsChanged(false);
        this.drawOverlay();
      } else if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault();
        this.setHidden(this.selKey, true);
      } else if (e.key === 'Escape') {
        this.selKey = null;
        this.drawOverlay();
        this.renderInspector();
      }
    }
  }

  // ------------------------------------------------------------------ Format

  /** Format der gerade gezeigten Seite */
  private curFormat(): PageFormat {
    return pageFormat(this.currentPage(), this.project);
  }

  private renderFormat(): void {
    const box = this.formatBox;
    clear(box);
    const own = this.ownFormatOwner();
    const pf = this.project.format;
    const f = own?.format ?? pf;
    // Änderungen gelten nur für die angezeigte Seite: eigenes Format erst beim ersten Ändern anlegen
    const target = () => {
      if (own && !own.format) own.format = { ...pf };
      return own ? own.format! : pf;
    };
    const done = () => { this.renderFormat(); this.changed({ table: true, inspector: true }); };
    append(box,
      h('span', { class: 'fmt-label', title: own ? 'Änderungen gelten nur für die angezeigte Seite' : 'Standardformat aller Seiten' }, own ? 'Format dieser Seite' : 'Projektformat'),
      ...this.formatControls(f, done, target),
      own ? h('span', {
        class: 'fmt-state' + (own.format ? ' own' : ''),
        title: own.format ? 'Diese Seite hat ein eigenes Format (wird mit dem Design gespeichert)' : `Standardformat aller Seiten ohne eigenes Format: ${formatLabel(pf)}`,
      }, own.format ? 'eigenes Format' : 'Standard') : null,
      own?.format ? h('button', { class: 'fmt-btn', title: `Diese Seite wieder im Standardformat (${formatLabel(pf)})`, onclick: () => { delete own.format; done(); } }, '↺ Standard') : null,
      own ? h('button', { class: 'fmt-btn', title: 'Dieses Format für alle Seiten übernehmen', onclick: () => this.applyFormatToAll(f) }, 'Für alle Seiten') : null,
    );
  }

  /** Format zum Standard machen und eigene Formate aller Seiten (auch in anderen Designs) entfernen. */
  private applyFormatToAll(f: PageFormat): void {
    const p = this.project;
    const others = p.rows.some((r) => r.format || (r.designs ?? []).some((d) => d.data.format)) || p.overview.format || p.achievements.format;
    if (others && !confirm(`${formatLabel(f)} für alle Seiten übernehmen? Eigene Formate anderer Seiten und Designs werden dabei entfernt.`)) return;
    p.format = { ...f };
    for (const r of p.rows) {
      delete r.format;
      for (const d of r.designs ?? []) delete d.data.format;
    }
    delete p.overview.format;
    delete p.achievements.format;
    this.renderFormat();
    this.changed({ table: true, inspector: true });
    toast(`Alle Seiten: ${formatLabel(f)}`);
  }


  /** Objekt, in dem das eigene Format der aktuellen Seite steht (erste Zeile, Übersicht, Erfolge). */
  private ownFormatOwner(): { format?: PageFormat } | null {
    const page = this.currentPage();
    if (page.kind === 'day') return page.rows[0];
    if (page.kind === 'overview') return this.project.overview;
    if (page.kind === 'achievements') return this.project.achievements;
    return null;
  }

  /** Bereich „Format dieser Seite“ im Detailbereich. */
  private pageFormatSection(): HTMLElement | null {
    const owner = this.ownFormatOwner();
    if (!owner) return null;
    const page = this.currentPage();
    const r = this.selectedRow();
    if (page.kind === 'day' && r && page.rows[0].id !== r.id) {
      return section('Format dieser Seite', h('p', { class: 'muted' }, `Diese Zeile teilt sich die Seite mit „${page.rows[0].place}“ – das Format wird dort eingestellt.`));
    }
    const done = () => { this.renderFormat(); this.changed({ table: true, inspector: true }); };
    const sec = section('Format dieser Seite',
      h('label', { class: 'chk', title: 'Aus: Diese Seite bekommt eigene Maße, alle anderen Seiten bleiben unverändert' },
        h('input', {
          type: 'checkbox', checked: !owner.format,
          onchange: (e: Event) => {
            if ((e.target as HTMLInputElement).checked) delete owner.format;
            else owner.format = { ...this.project.format };
            done();
          },
        }), ` Projektformat verwenden (${formatLabel(this.project.format)})`),
      owner.format ? h('div', { class: 'format page-format' }, ...this.formatControls(owner.format, done)) : null,
      owner.format && sameFormat(owner.format, this.project.format)
        ? h('p', { class: 'muted' }, 'Noch gleich wie das Projektformat – jetzt Maße ändern. Sie gelten nur für diese Seite (und dieses Design).')
        : owner.format ? h('p', { class: 'muted' }, 'Eigenes Format: gilt nur für diese Seite und wird mit dem Design gespeichert.') : null,
    );
    sec.classList.add('format-sec');
    return sec;
  }

  /** Eingabefelder für ein Format (Projekt- oder Seitenformat). */
  /** Eingabefelder für ein Format. target liefert das zu ändernde Format (wird bei Bedarf erst angelegt). */
  private formatControls(f: PageFormat, changed: () => void, target: () => PageFormat = () => f): HTMLElement[] {
    const num = (val: number, step: number, min: number, onchange: (v: number) => void, w = '4.2em') =>
      h('input', { type: 'number', value: val, step, min, style: { width: w }, onchange: (e: Event) => { const v = parseFloat((e.target as HTMLInputElement).value); if (isFinite(v) && v >= min) onchange(v); } });
    return [
      h('label', { title: 'Gängige CEWE-Fotobuchformate (ungefähre Maße)' },
        h('select', {
          onchange: (e: Event) => {
            const id = (e.target as HTMLSelectElement).value;
            const p = FORMAT_PRESETS.find((x) => x.id === id)!;
            target().presetId = id;
            if (id !== 'custom') { target().widthCm = p.w; target().heightCm = p.h; }
            changed();
          },
        }, FORMAT_PRESETS.map((p) => h('option', { value: p.id, selected: p.id === f.presetId }, p.name)))),
      h('label', {}, num(f.widthCm, 0.1, 5, (v) => { target().widthCm = v; target().presetId = 'custom'; changed(); }), ' × ',
        num(f.heightCm, 0.1, 5, (v) => { target().heightCm = v; target().presetId = 'custom'; changed(); }), ' cm'),
      h('label', { class: 'chk', title: 'Zwei Seiten nebeneinander (Breite × 2)' },
        h('input', { type: 'checkbox', checked: f.spread, onchange: (e: Event) => { target().spread = (e.target as HTMLInputElement).checked; changed(); } }), ' Doppelseite'),
      f.spread ? h('select', { title: 'Auf welcher Seite steht der Text?', onchange: (e: Event) => { target().spreadTextSide = (e.target as HTMLSelectElement).value as 'left' | 'right'; changed(); } },
        h('option', { value: 'right', selected: f.spreadTextSide === 'right' }, 'Text rechts'),
        h('option', { value: 'left', selected: f.spreadTextSide === 'left' }, 'Text links')) : null,
      h('label', { title: 'Zugabe, die beim Binden abgeschnitten wird' }, 'Beschnitt ', num(f.bleedMm, 0.5, 0, (v) => { target().bleedMm = v; changed(); }, '3.4em'), ' mm'),
      h('label', { title: 'Wichtige Inhalte bleiben innerhalb dieses Abstands' }, 'Rand ', num(f.safeMm, 0.5, 0, (v) => { target().safeMm = v; changed(); }, '3.4em'), ' mm'),
      h('span', { class: 'hint', title: 'Die Formate sind Richtwerte. Bitte die exakten Seitenmaße in der CEWE-Software nachsehen.' }, 'ⓘ Maße in CEWE prüfen'),
    ].filter(Boolean) as HTMLElement[];
  }

  // ------------------------------------------------------------------ Tabelle

  private renderTable(): void {
    const body = this.tableBody;
    clear(body);
    const ov = h('tr', { class: 'overview-row' + (this.sel.kind === 'overview' ? ' selected' : ''), onclick: () => this.select({ kind: 'overview' }) },
      h('td', { class: 'c-day' }, '★'),
      h('td', { colspan: 7 }, h('b', {}, this.project.overview.title || 'Übersicht'), ' – Übersichtsseite mit Karte der ganzen Reise'),
    );
    body.append(ov);
    const rows = this.project.rows;
    rows.forEach((r, i) => {
      const sel = this.sel.kind === 'row' && this.sel.id === r.id;
      const tr = h('tr', { class: (sel ? 'selected' : '') + (r.mergeWithPrev ? ' merged' : ''), 'data-id': r.id });
      tr.addEventListener('focusin', () => { if (!(this.sel.kind === 'row' && this.sel.id === r.id)) this.selectQuiet(r.id); });
      tr.addEventListener('click', (e) => { if ((e.target as HTMLElement).tagName === 'TD') this.select({ kind: 'row', id: r.id }); });
      const text = (key: 'place' | 'date' | 'subtitle' | 'country', ph = '') =>
        h('input', {
          type: 'text', value: r[key], placeholder: ph,
          oninput: (e: Event) => { r[key] = (e.target as HTMLInputElement).value; this.changed(); if (key === 'place') this.updatePageLabel(); },
          onchange: () => { if (key === 'place') this.renderInspector(); },
        });
      const coords = h('input', {
        type: 'text', value: r.lat != null ? `${r.lat}, ${r.lon}` : '', placeholder: 'z. B. 44.10, 9.82',
        title: 'Breite, Länge (Dezimalgrad). Leer lassen, wenn unbekannt.',
        onchange: (e: Event) => {
          const inp = e.target as HTMLInputElement;
          const c = parseCoords(inp.value);
          if (inp.value.trim() && c.lat == null) { inp.classList.add('invalid'); toast('Koordinaten nicht erkannt – Format: 44.10, 9.82'); return; }
          inp.classList.remove('invalid');
          r.lat = c.lat; r.lon = c.lon;
          this.changed({ inspector: true });
        },
      });
      const motifs = h('td', { class: 'c-motifs' },
        h('button', { class: 'motif-btn', title: 'Motive auswählen', onclick: () => { this.select({ kind: 'row', id: r.id }); this.openPicker(r); } },
          r.motifs.length ? r.motifs.slice(0, 4).map((m) => h('img', { src: this.thumb(m, r), alt: MOTIF_MAP[m]?.name ?? m, title: MOTIF_MAP[m]?.name ?? m })) : '＋',
          r.motifs.length > 4 ? h('span', { class: 'more' }, `+${r.motifs.length - 4}`) : null),
      );
      const layout = h('select', {
        onchange: (e: Event) => {
          const sel = e.target as HTMLSelectElement;
          this.selectQuiet(r.id);
          if (!this.confirmResetEdits()) { sel.value = r.layout; return; }
          r.layout = sel.value as LayoutId;
          this.changed({ inspector: true });
        },
      },
        LAYOUTS.map((l) => h('option', { value: l.id, selected: l.id === r.layout }, l.name)));
      tr.append(
        h('td', { class: 'c-day' }, r.mergeWithPrev ? h('span', { class: 'merge-mark', title: 'Mit vorheriger Zeile auf einer Seite' }, '↳') : null,
          h('input', { type: 'number', min: 0, value: r.day, oninput: (e: Event) => { r.day = parseInt((e.target as HTMLInputElement).value) || 0; this.changed(); this.updatePageLabel(); } })),
        h('td', { class: 'c-place' }, text('place', 'Ort / Titel')),
        h('td', { class: 'c-date' }, text('date', 'z. B. 12.08.')),
        h('td', { class: 'c-sub' }, text('subtitle')),
        h('td', { class: 'c-country' }, text('country')),
        h('td', { class: 'c-coords' }, coords),
        motifs,
        h('td', { class: 'c-layout' }, layout,
          (r.designs?.length ?? 0) > 1 ? h('span', { class: 'design-tag', title: `${r.designs!.length} Designs – aktiv: ${activeDesign(r).name}` }, activeDesign(r).name) : null),
      );
      if (r.note && /\[ORT\]/.test(r.note)) tr.title = r.note;
      body.append(tr);
      void i;
    });
  }

  /** Auswahl ändern, ohne die Tabelle neu aufzubauen (damit der Cursor im Feld bleibt). */
  private selectQuiet(id: string): void {
    if (!(this.sel.kind === 'row' && this.sel.id === id)) this.selKey = this.hoverKey = null;
    this.sel = { kind: 'row', id };
    this.tableBody.querySelectorAll('tr').forEach((tr) => tr.classList.toggle('selected', tr.getAttribute('data-id') === id));
    this.renderInspector();
    this.requestPreview();
  }

  private thumb(id: string, r: { palette: PaletteId; colors: Partial<Colors> }): string {
    const colors = resolveColors(r.palette, r.colors);
    const key = `${id}|${JSON.stringify(colors)}`;
    let url = this.thumbCache.get(key);
    if (!url) {
      const c = document.createElement('canvas');
      c.width = c.height = 64;
      const g = c.getContext('2d')!;
      g.fillStyle = colors.bg;
      g.fillRect(0, 0, 64, 64);
      drawMotif(g, id, 32, 32, 58, { colors, weight: 1.4 });
      url = c.toDataURL();
      this.thumbCache.set(key, url);
    }
    return url;
  }

  // ------------------------------------------------------------------ Zeilen bearbeiten

  private insertAt(): number {
    const r = this.selectedRow();
    return r ? this.project.rows.indexOf(r) + 1 : this.project.rows.length;
  }

  addRow(): void {
    const prev = this.selectedRow() ?? this.project.rows[this.project.rows.length - 1];
    const r: Row = {
      id: newId(), day: (prev?.day ?? 0) + 1, place: '', date: '', subtitle: '', country: prev?.country ?? 'Italien', region: '',
      lat: null, lon: null, motifs: ['pin'], suggested: [], layout: 'postkarte', palette: prev?.palette ?? 'meer', colors: {}, fontSet: prev?.fontSet ?? 'elegant',
      seed: randomSeed(), mergeWithPrev: false, mapZoom: 'region', showMap: true, showCoords: true, photoId: null, photoFocusX: 0.5, photoFocusY: 0.5, note: '', motifEdits: {},
    };
    this.project.rows.splice(this.insertAt(), 0, r);
    this.sel = { kind: 'row', id: r.id };
    this.changed({ table: true, inspector: true });
    setTimeout(() => (this.tableBody.querySelector(`tr[data-id="${r.id}"] .c-place input`) as HTMLInputElement | null)?.focus(), 0);
  }

  duplicateRow(): void {
    const r = this.selectedRow();
    if (!r) return toast('Bitte zuerst eine Zeile auswählen.');
    const copy: Row = { ...JSON.parse(JSON.stringify(r)), id: newId(), mergeWithPrev: false, seed: randomSeed() };
    this.project.rows.splice(this.insertAt(), 0, copy);
    this.sel = { kind: 'row', id: copy.id };
    this.changed({ table: true, inspector: true });
  }

  deleteRow(): void {
    const r = this.selectedRow();
    if (!r) return toast('Bitte zuerst eine Zeile auswählen.');
    if (!confirm(`Zeile „Tag ${r.day} · ${r.place || 'ohne Titel'}“ wirklich löschen?`)) return;
    const i = this.project.rows.indexOf(r);
    this.project.rows.splice(i, 1);
    for (const id of new Set([r.photoId, ...(r.designs ?? []).map((d) => d.data.photoId)])) if (id && !photoInUse(this.project, id)) deletePhoto(id);
    const next = this.project.rows[Math.min(i, this.project.rows.length - 1)];
    if (next && next.mergeWithPrev && i === 0) next.mergeWithPrev = false;
    this.sel = next ? { kind: 'row', id: next.id } : { kind: 'overview' };
    this.changed({ table: true, inspector: true });
  }

  moveRow(d: number): void {
    const r = this.selectedRow();
    if (!r) return;
    const rows = this.project.rows;
    const i = rows.indexOf(r), j = i + d;
    if (j < 0 || j >= rows.length) return;
    [rows[i], rows[j]] = [rows[j], rows[i]];
    if (rows[0]) rows[0].mergeWithPrev = false;
    this.changed({ table: true });
  }

  sortByDay(): void {
    this.project.rows = this.project.rows
      .map((r, i) => ({ r, i }))
      .sort((a, b) => a.r.day - b.r.day || a.i - b.i)
      .map((x) => x.r);
    if (this.project.rows[0]) this.project.rows[0].mergeWithPrev = false;
    this.changed({ table: true });
    toast('Nach Tag sortiert.');
  }

  reroll(): void {
    if (!this.confirmResetEdits()) return;
    const r = this.selectedRow();
    if (r) r.seed = randomSeed();
    else if (this.sel.kind === 'overview') this.project.overview.seed = randomSeed();
    this.changed({ inspector: true });
  }

  /** Neue Variante/neues Layout: manuelle Motiv-Positionen passen dann nicht mehr – nachfragen. */
  private confirmResetEdits(): boolean {
    const t = this.editsTarget();
    if (!t || !Object.keys(t).length) return true;
    if (!confirm('Auf dieser Seite hast du Elemente von Hand verschoben. Bei einer neuen Variante bzw. einem anderen Layout werden diese Anpassungen zurückgesetzt. Fortfahren?')) return false;
    this.pushUndo(t);
    for (const k of Object.keys(t)) delete t[k];
    this.selKey = null;
    return true;
  }

  // ------------------------------------------------------------------ Inspektor

  private renderInspector(): void {
    const box = this.inspector;
    clear(box);
    if (this.sel.kind === 'motifs') {
      box.append(h('h3', {}, 'Motiv-Übersicht'), h('p', { class: 'muted' }, `Alle ${MOTIFS.length} Motive auf einer Seite. Mit „Seite exportieren“ als Bild speichern. Farben = Palette der Übersichtsseite.`));
      return;
    }
    if (this.sel.kind === 'overview') return this.renderOverviewInspector(box);
    if (this.sel.kind === 'achievements') return this.renderAchievementsInspector(box);
    const r = this.selectedRow();
    if (!r) return;
    const page = this.currentPage();
    const idx = this.project.rows.indexOf(r);
    const prev = this.project.rows[idx - 1];
    const lay = LAYOUTS.find((l) => l.id === r.layout);
    append(box,
      h('div', { class: 'insp-head' },
        h('h3', {}, `Tag ${r.day} · ${r.place || 'ohne Titel'}`),
        h('div', { class: 'seed' },
          h('button', { class: 'dice', onclick: () => this.reroll(), title: 'Neue Variante (Alt+W). Gleiche Nummer = gleiches Ergebnis.' }, '🎲 Neu würfeln'),
          h('label', { title: 'Varianten-Nummer – reproduzierbar' }, 'Nr. ', h('input', { type: 'number', value: r.seed, style: { width: '6em' }, onchange: (e: Event) => { r.seed = parseInt((e.target as HTMLInputElement).value) || 0; this.changed(); } })),
        ),
      ),
      r.note ? h('p', { class: 'note' }, '📝 ', r.note) : null,
      this.designSection(r),
      page.kind === 'day' && page.rows.length > 1 && page.rows[0].id !== r.id
        ? h('p', { class: 'note merged-note' }, `🔗 Diese Zeile steht auf der gemeinsamen Seite „${pageTitle(page.rows)}“. Layout, Farben, Schrift und Variante werden in der ersten Zeile („${page.rows[0].place}“) eingestellt.`)
        : null,
      section('Layout',
        h('div', { class: 'layout-grid' }, LAYOUTS.map((l) => h('button', {
          class: 'layout-btn' + (l.id === r.layout ? ' active' : ''), title: l.hint,
          onclick: () => { if (l.id === r.layout || !this.confirmResetEdits()) return; r.layout = l.id; this.changed({ table: true, inspector: true }); },
        }, l.name))),
        h('p', { class: 'muted' }, lay?.hint ?? ''),
      ),
      ...(page.kind === 'day' && page.rows[0].layout === 'stadtplan' ? this.cityMapSection(page.rows[0]) : []),
      page.kind === 'day' && page.rows[0].layout === 'pinnwand' && page.rows[0].id === r.id ? this.pinboardSection(r) : null,
      this.pageFormatSection(),
      section('Schrift-Set', this.fontSetButtons(r.fontSet, (v) => { r.fontSet = v; this.changed({ inspector: true }); })),
      section('Farbpalette', ...this.paletteEditor(r, () => this.changed({ table: true, inspector: true }))),
      section('Motive',
        h('div', { class: 'chips' }, r.motifs.map((m, i) => h('span', { class: 'chip' + (i === 0 ? ' main' : '') },
          h('img', { src: this.thumb(m, r) }),
          h('span', {}, (i === 0 ? 'Hauptmotiv: ' : '') + (MOTIF_MAP[m]?.name ?? m)),
          i > 0 ? h('button', { title: 'Nach vorne (Hauptmotiv)', onclick: () => { r.motifs.splice(i, 1); r.motifs.splice(i - 1, 0, m); this.changed({ table: true, inspector: true }); } }, '◀') : null,
          h('button', { title: 'Entfernen', onclick: () => { r.motifs.splice(i, 1); this.changed({ table: true, inspector: true }); } }, '✕'),
        ))),
        h('button', { onclick: () => this.openPicker(r) }, '＋ Motive auswählen …'),
        (() => {
          const sug = (r.suggested ?? []).filter((id) => MOTIF_MAP[id] && !r.motifs.includes(id));
          if (!sug.length) return null;
          return h('div', { class: 'suggest' },
            h('span', { class: 'muted' }, 'Vorschläge:'),
            sug.map((id) => h('button', {
              class: 'sug', title: 'Zur Seite hinzufügen – erscheint an einer freien Stelle',
              onclick: () => { r.motifs.push(id); this.changed({ table: true, inspector: true }); },
            }, h('img', { src: this.thumb(id, r) }), '＋ ', MOTIF_MAP[id].name)));
        })(),
        r.motifs.length > 3 ? h('p', { class: 'muted' }, 'Motive, für die das Layout keinen eigenen Platz hat, werden automatisch an freie Stellen gesetzt – einfach in der Vorschau zurechtschieben.') : null,
      ),
      this.arrangeSection(),
      section('Ort & Karte',
        row2(h('label', {}, 'Region (für Stempel/Editorial)'), h('input', { type: 'text', value: r.region, placeholder: 'z. B. Ligurien', oninput: (e: Event) => { r.region = (e.target as HTMLInputElement).value; this.changed(); } })),
        row2(h('label', {}, 'Notiz (nur für dich)'), h('input', { type: 'text', value: r.note, oninput: (e: Event) => { r.note = (e.target as HTMLInputElement).value; this.changed(); } })),
        h('label', { class: 'chk' }, h('input', { type: 'checkbox', checked: r.showMap, onchange: (e: Event) => { r.showMap = (e.target as HTMLInputElement).checked; this.changed(); } }), ' Mini-Karte zeigen (Editorial, Skizzenbuch, Doppelseite)'),
        row2(h('label', {}, 'Kartenausschnitt'), zoomSelect(r.mapZoom, (z) => { r.mapZoom = z; this.changed(); })),
        h('label', { class: 'chk' }, h('input', { type: 'checkbox', checked: r.showCoords, onchange: (e: Event) => { r.showCoords = (e.target as HTMLInputElement).checked; this.changed(); } }),
          ' Koordinaten als Schmuckzeile', r.lat != null ? h('span', { class: 'muted' }, ` („${formatCoords(r.lat, r.lon)}“)`) : h('span', { class: 'muted' }, ' (keine Koordinaten eingetragen)')),
      ),
      section('Foto (optional)', ...this.photoEditor(r)),
      section('Seite',
        prev ? h('label', { class: 'chk', title: 'z. B. Tag 5: Carrara & Lucca auf einer Seite' },
          h('input', { type: 'checkbox', checked: r.mergeWithPrev, onchange: (e: Event) => { r.mergeWithPrev = (e.target as HTMLInputElement).checked; this.changed({ table: true, inspector: true }); } }),
          ` Mit vorheriger Zeile („${prev.place || 'ohne Titel'}“) auf einer gemeinsamen Seite`) : null,
        h('p', { class: 'muted' }, page.kind === 'day' && page.rows.length > 1
          ? `Gemeinsame Seite: „${pageTitle(page.rows)}“ – Layout, Farben und Schrift kommen von der ersten Zeile.`
          : `Dateiname: ${pageFileName(page, this.project)}`),
      ),
    );
  }

  private renderOverviewInspector(box: HTMLElement): void {
    const o = this.project.overview;
    append(box,
      h('div', { class: 'insp-head' },
        h('h3', {}, 'Übersichtsseite „' + (o.title || 'Unsere Reise') + '“'),
        h('div', { class: 'seed' }, h('button', { class: 'dice', onclick: () => this.reroll() }, '🎲 Neu würfeln')),
      ),
      section('Texte',
        row2(h('label', {}, 'Titel'), h('input', { type: 'text', value: o.title, oninput: (e: Event) => { o.title = (e.target as HTMLInputElement).value; this.changed(); this.updatePageLabel(); } })),
        row2(h('label', {}, 'Untertitel'), h('input', { type: 'text', value: o.subtitle, oninput: (e: Event) => { o.subtitle = (e.target as HTMLInputElement).value; this.changed(); } })),
      ),
      section('Karte',
        row2(h('label', {}, 'Kartenausschnitt'), zoomSelect(o.mapZoom, (z) => { o.mapZoom = z; this.changed(); })),
        h('label', { class: 'chk' }, h('input', { type: 'checkbox', checked: o.showMotifs, onchange: (e: Event) => { o.showMotifs = (e.target as HTMLInputElement).checked; this.changed(); } }), ' Kleine Motive an den Stationen'),
        h('p', { class: 'muted' }, 'Auf der Karte erscheinen alle Zeilen mit Koordinaten – in der Reihenfolge der Tabelle.'),
      ),
      this.arrangeSection(),
      section('Schrift-Set', this.fontSetButtons(o.fontSet, (v) => { o.fontSet = v; this.changed({ inspector: true }); })),
      section('Farbpalette', ...this.paletteEditor(o, () => this.changed({ inspector: true }))),
      this.pageFormatSection(),
    );
  }

  // ------------------------------------------------------------------ Stadtplan & Route

  /** Aktuelle Stadtplan-Seite mit Karte (für den Routen-Modus), sonst null. */
  private routeTarget(): { row: Row; cm: CityMapSettings; vp: MapViewport } | null {
    const page = this.currentPage();
    if (page.kind !== 'day' || page.rows[0].layout !== 'stadtplan') return null;
    const vp = mapViewport();
    if (!vp || vp.rowId !== page.rows[0].id) return null;
    return { row: page.rows[0], cm: cityMapOf(page.rows[0]), vp };
  }

  /** Index des Routenpunkts unter p (Seiten-mm) oder -1. */
  private routePointAt(t: { cm: CityMapSettings; vp: MapViewport }, p: { x: number; y: number }): number {
    const tol = Math.min(t.vp.box.w, t.vp.box.h) * 0.022;
    let best = -1, bd = tol;
    t.cm.route.forEach((rp, i) => {
      const [x, y] = mapToPage(t.vp, rp.u, rp.v);
      const d = Math.hypot(x - p.x, y - p.y);
      if (d < bd) { bd = d; best = i; }
    });
    return best;
  }

  private setRouteMode(on: boolean): void {
    const t = this.routeTarget();
    this.routeMode = on;
    if (t) {
      if (on) t.cm.routeDone = false;
      else {
        t.cm.routeDone = t.cm.route.length >= 2;
        // Erster und letzter Punkt sind immer Stopps
        if (t.cm.route.length) {
          t.cm.route[0].stop = true;
          t.cm.route[t.cm.route.length - 1].stop = true;
        }
      }
    }
    this.overlay.style.cursor = on ? 'crosshair' : 'default';
    this.changed({ inspector: true });
    if (on) toast('Klicke in die Karte: Klick = Stopp, Umschalt+Klick = Wegpunkt. Enter beendet die Route.', 5000);
  }

  private cityMapSection(r: Row): HTMLElement[] {
    const cm = cityMapOf(r);
    const cur = CITY_MAP_MAP[cm.mapId];
    const stops = cm.route.filter((p) => p.stop).length;
    const ways = cm.route.length - stops;
    const slider = (label: string, min: number, max: number, step: number, val: number, set: (v: number) => void) =>
      h('label', { class: 'slider' }, label, h('input', { type: 'range', min, max, step, value: val, oninput: (e: Event) => { set(+(e.target as HTMLInputElement).value); this.changed(); } }));
    const mapSec = section('Stadtplan',
      row2(h('label', {}, 'Historische Karte'), h('select', {
        onchange: (e: Event) => {
          const id = (e.target as HTMLSelectElement).value;
          if (cm.route.length && !confirm('Die Route ist auf die bisherige Karte bezogen und wird gelöscht. Karte trotzdem wechseln?')) {
            (e.target as HTMLSelectElement).value = cm.mapId;
            return;
          }
          cm.mapId = id;
          cm.route = [];
          cm.routeDone = false;
          cm.zoom = 1;
          cm.cx = cm.cy = 0.5;
          this.changed({ inspector: true });
        },
      }, CITY_MAPS.map((m) => h('option', { value: m.id, selected: m.id === cm.mapId }, `${m.city} · ${m.year} · ${m.title}`)))),
      cur ? h('p', { class: 'muted' }, cur.credit) : null,
      h('div', { class: 'layout-grid' }, MAP_STYLES.map((s) => h('button', {
        class: 'layout-btn' + (s.id === cm.style ? ' active' : ''), title: s.hint,
        onclick: () => { cm.style = s.id; this.changed({ inspector: true }); },
      }, s.name))),
      h('p', { class: 'muted' }, MAP_STYLES.find((s) => s.id === cm.style)?.hint ?? ''),
      slider('Zoom', 1, 6, 0.05, cm.zoom, (v) => (cm.zoom = v)),
      slider('Ausschnitt waagrecht', 0, 1, 0.005, cm.cx, (v) => (cm.cx = v)),
      slider('Ausschnitt senkrecht', 0, 1, 0.005, cm.cy, (v) => (cm.cy = v)),
      h('div', { class: 'row-actions' },
        h('button', { onclick: () => { cm.zoom = 1; cm.cx = cm.cy = 0.5; this.changed({ inspector: true }); } }, 'Ganze Karte'),
        h('button', {
          disabled: cm.route.length < 1, title: 'Zoom und Ausschnitt so wählen, dass die ganze Route zu sehen ist',
          onclick: () => { const t = this.routeTarget(); if (t) { fitRoute(cm, t.vp); this.changed({ inspector: true }); } },
        }, '⤢ Auf Route zoomen'),
      ),
    );
    const status = this.routeMode
      ? '✎ Route wird gezeichnet – klicke in die Karte.'
      : cm.route.length
        ? `${stops} ${stops === 1 ? 'Stopp' : 'Stopps'}${ways ? `, ${ways} Wegpunkt${ways === 1 ? '' : 'e'}` : ''}${cm.routeDone ? '' : ' · Entwurf (noch nicht beendet)'}`
        : 'Noch keine Route.';
    let n = 0;
    const list = h('div', { class: 'route-list' }, cm.route.map((p, i) => {
      if (p.stop) n++;
      return h('div', { class: 'route-pt' + (p.stop ? '' : ' way') },
        h('span', { class: 'route-num', title: p.stop ? 'Stopp' : 'Wegpunkt' }, p.stop ? String(n) : '·'),
        p.stop
          ? h('input', { type: 'text', value: p.name, placeholder: 'Name (erscheint in der Legende)', oninput: (e: Event) => { p.name = (e.target as HTMLInputElement).value; this.changed(); } })
          : h('span', { class: 'muted grow' }, 'Wegpunkt'),
        h('button', { title: p.stop ? 'Zum Wegpunkt machen (ohne Nummer)' : 'Zum Stopp machen', onclick: () => { p.stop = !p.stop; this.changed({ inspector: true }); } }, p.stop ? '◦' : '●'),
        h('button', { title: 'Punkt löschen', onclick: () => { cm.route.splice(i, 1); if (cm.route.length < 2) cm.routeDone = false; this.changed({ inspector: true }); } }, '✕'),
      );
    }));
    const routeSec = section('Route',
      h('p', { class: 'route-status' + (this.routeMode ? ' active' : '') }, status),
      h('div', { class: 'row-actions' },
        this.routeMode
          ? h('button', { class: 'primary', onclick: () => this.setRouteMode(false), title: 'Enter' }, '✓ Route beenden')
          : h('button', { class: 'primary', onclick: () => this.setRouteMode(true) }, cm.route.length ? '✎ Route weiterzeichnen' : '✎ Route beginnen'),
        h('button', { disabled: !cm.route.length, title: 'Rücktaste', onclick: () => { cm.route.pop(); this.changed({ inspector: true }); } }, '↶ Letzter Punkt'),
        h('button', { disabled: !cm.route.length, onclick: () => { if (!confirm('Ganze Route löschen?')) return; cm.route = []; cm.routeDone = false; this.changed({ inspector: true }); } }, 'Route löschen'),
      ),
      h('p', { class: 'muted' }, 'Klick in die Karte = Stopp (nummeriert) · Umschalt+Klick = Wegpunkt (formt nur die Linie, z. B. entlang einer Gasse) · Punkte mit der Maus verschieben · Alt+Klick löscht einen Punkt · Enter beendet die Route.'),
      h('div', { class: 'layout-grid' }, ([['gestrichelt', 'Gestrichelt'], ['linie', 'Linie'], ['fussspuren', 'Fußspuren']] as [RouteLineStyle, string][]).map(([id, name]) => h('button', {
        class: 'layout-btn' + (id === cm.lineStyle ? ' active' : ''), onclick: () => { cm.lineStyle = id; this.changed({ inspector: true }); },
      }, name))),
      h('label', { class: 'chk' }, h('input', { type: 'checkbox', checked: cm.numbers, onchange: (e: Event) => { cm.numbers = (e.target as HTMLInputElement).checked; this.changed(); } }), ' Stopps nummerieren'),
      h('label', { class: 'chk' }, h('input', { type: 'checkbox', checked: cm.legend, onchange: (e: Event) => { cm.legend = (e.target as HTMLInputElement).checked; this.changed(); } }), ' Legende mit Stopp-Namen in der Kartusche'),
      cm.route.length ? list : null,
    );
    return [mapSec, routeSec];
  }

  // ------------------------------------------------------------------ Pinnwand: rote Schnur bearbeiten

  /** Aktuelle Pinnwand-Seite mit Geometrie aus der letzten Vorschau, sonst null. */
  private stringTarget(): { row: Row; g: PinboardGeometry } | null {
    const page = this.currentPage();
    if (page.kind !== 'day' || page.rows[0].layout !== 'pinnwand') return null;
    const g = pinboardGeometry();
    if (!g || g.rowId !== page.rows[0].id) return null;
    return { row: page.rows[0], g };
  }

  /** Eigene Schnüre der Zeile; beim ersten Bearbeiten werden die automatischen übernommen. */
  private ownThreads(t: { row: Row; g: PinboardGeometry }): StringThread[] {
    if (!t.row.pinboard) t.row.pinboard = { threads: threadsFromGeometry(t.g) };
    return t.row.pinboard.threads;
  }

  private stringTol(g: PinboardGeometry): number {
    return Math.min(g.trim.w, g.trim.h) * 0.022;
  }

  private stringPointAt(g: PinboardGeometry, p: { x: number; y: number }): { t: number; i: number } | null {
    let best: { t: number; i: number } | null = null, bd = this.stringTol(g);
    g.threads.forEach((th, t) => th.forEach((q) => {
      if (q.hidden) return;
      const d = Math.hypot(q.x - p.x, q.y - p.y);
      if (d < bd) { bd = d; best = { t, i: q.i }; }
    }));
    return best;
  }

  /** Teilstück der Schnur unter p → Einfügeposition (t, i = Index des neuen Punkts). */
  private stringSegmentAt(g: PinboardGeometry, p: { x: number; y: number }): { t: number; i: number } | null {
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
  }

  /** Reißzwecke eines Zettels in der Nähe von p (zum Festpinnen). */
  private stringAnchorAt(g: PinboardGeometry, p: { x: number; y: number }): string | null {
    let best: string | null = null, bd = this.stringTol(g) * 1.8;
    for (const [k, q] of Object.entries(g.pins)) {
      if (!q) continue;
      const d = Math.hypot(q.x - p.x, q.y - p.y);
      if (d < bd) { bd = d; best = k; }
    }
    return best;
  }

  private stringPoint(g: PinboardGeometry, p: { x: number; y: number }, snap: boolean): StringPoint {
    const anchor = snap ? this.stringAnchorAt(g, p) : null;
    const q = anchor ? g.pins[anchor]! : p;
    return { ...(anchor ? { anchor } : {}), u: (q.x - g.trim.x) / g.trim.w, v: (q.y - g.trim.y) / g.trim.h };
  }

  private stringSnapshot(row: Row): void {
    this.stringUndo.push(JSON.stringify(row.pinboard ?? null));
    if (this.stringUndo.length > 100) this.stringUndo.shift();
  }

  private stringUndoLast(): void {
    const page = this.currentPage();
    const s = this.stringUndo.pop();
    if (page.kind !== 'day' || s == null) return toast('Nichts zum Rückgängigmachen.');
    const v = JSON.parse(s);
    if (v) page.rows[0].pinboard = v;
    else delete page.rows[0].pinboard;
    this.stringSel = null;
    this.changed({ inspector: true });
  }

  /** Leere bzw. einzelne Punkte ohne Verbindung aufräumen. */
  private tidyThreads(row: Row): void {
    if (!row.pinboard) return;
    row.pinboard.threads = row.pinboard.threads.filter((t) => t.points.length >= 2);
  }

  private setStringMode(on: boolean): void {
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
  }

  private deleteStringPoint(row: Row, t: number, i: number): void {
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
  }

  private onStringDown(e: PointerEvent): void {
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
  }

  private onStringMove(e: PointerEvent): void {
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
  }

  private onStringUp(e: PointerEvent): void {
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
  }

  /** Anfasser für alle Schnurpunkte (nur Vorschau). */
  private drawStringHandles(g2: CanvasRenderingContext2D, toPx: (pt: DOMPoint) => [number, number], dpr: number): void {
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
  }

  private pinboardSection(row: Row): HTMLElement {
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
  }

  // ------------------------------------------------------------------ Erfolge

  private badgeThumb(a: Achievement, px = 72): string {
    const st = this.project.achievements;
    const key = `badge|${px}|${st.style}|${st.glow}|${JSON.stringify(a)}`;
    let url = this.thumbCache.get(key);
    if (!url) {
      const c = document.createElement('canvas');
      c.width = c.height = px;
      const g = c.getContext('2d')!;
      drawBadge(g, a, px / 2, px / 2, px * 0.72, st.style, { glow: st.glow });
      url = c.toDataURL();
      if (this.thumbCache.size > 400) this.thumbCache.clear();
      this.thumbCache.set(key, url);
    }
    return url;
  }

  private renderAchievementsInspector(box: HTMLElement): void {
    const st = this.project.achievements;
    const list = h('div', { class: 'ach-list' }, st.items.map((a, i) => {
      const img = h('img', { class: 'ach-thumb', src: this.badgeThumb(a), title: 'Klicken: Abzeichen als PNG speichern', onclick: () => this.exportBadge(a) });
      const refresh = () => { img.src = this.badgeThumb(a); this.changed(); };
      const motifBtn = h('button', { class: 'ach-motif', title: 'Motiv wählen', onclick: () => this.openMotifChooser(a.motif, (id) => { a.motif = id; this.changed({ inspector: true }); }) },
        h('img', { src: this.thumb(a.motif, { palette: 'meer', colors: {} }) }), MOTIF_MAP[a.motif]?.name ?? a.motif);
      return h('div', { class: 'ach' + (a.unlocked ? '' : ' locked') },
        img,
        h('div', { class: 'ach-fields' },
          h('input', { type: 'text', class: 'ach-title', value: a.title, placeholder: 'Titel', oninput: (e: Event) => { a.title = (e.target as HTMLInputElement).value; refresh(); } }),
          h('div', { class: 'ach-row' },
            h('input', { type: 'text', value: a.short, placeholder: 'Kurztext (Band/Siegel)', title: 'Kurzer Text für Medaille und Siegel – leer = Titel', oninput: (e: Event) => { a.short = (e.target as HTMLInputElement).value; refresh(); } }),
            h('input', { type: 'text', class: 'ach-letter', value: a.letter, maxlength: 1, placeholder: '–', title: 'Initiale (nur Buchmalerei) – leer = keine Initiale', oninput: (e: Event) => { a.letter = (e.target as HTMLInputElement).value; refresh(); } }),
            h('select', { title: 'Grundfarbe', onchange: (e: Event) => { a.tint = (e.target as HTMLSelectElement).value as Achievement['tint']; refresh(); } },
              BADGE_TINTS.map((t) => h('option', { value: t.id, selected: t.id === a.tint }, t.name))),
          ),
          h('input', { type: 'text', value: a.note, placeholder: 'Notiz auf der Seite (z. B. Tag 8 · Genua)', oninput: (e: Event) => { a.note = (e.target as HTMLInputElement).value; this.changed(); } }),
          h('div', { class: 'ach-row' },
            motifBtn,
            h('label', { class: 'chk', title: 'Nicht geschaffte Erfolge erscheinen grau mit Schloss' },
              h('input', { type: 'checkbox', checked: a.unlocked, onchange: (e: Event) => { a.unlocked = (e.target as HTMLInputElement).checked; this.changed({ inspector: true }); } }), ' geschafft'),
            h('span', { class: 'grow' }),
            h('button', { title: 'Nach oben', disabled: i === 0, onclick: () => { st.items.splice(i, 1); st.items.splice(i - 1, 0, a); this.changed({ inspector: true }); } }, '↑'),
            h('button', { title: 'Nach unten', disabled: i === st.items.length - 1, onclick: () => { st.items.splice(i, 1); st.items.splice(i + 1, 0, a); this.changed({ inspector: true }); } }, '↓'),
            h('button', { title: 'Als PNG speichern', onclick: () => this.exportBadge(a) }, '⬇'),
            h('button', { title: 'Löschen', onclick: () => { if (!confirm(`Erfolg „${a.title}“ löschen?`)) return; st.items.splice(i, 1); this.changed({ inspector: true }); } }, '✕'),
          ),
        ),
      );
    }));
    append(box,
      h('div', { class: 'insp-head' }, h('h3', {}, '🏆 Erfolge')),
      h('p', { class: 'muted' }, 'Kleine Abzeichen für besondere Momente der Reise – einzeln als PNG mit transparentem Hintergrund oder gesammelt auf einer eigenen Fotobuch-Seite.'),
      section('Stil',
        h('div', { class: 'layout-grid' }, BADGE_STYLES.map((b) => h('button', {
          class: 'layout-btn' + (b.id === st.style ? ' active' : ''), title: b.hint,
          onclick: () => { st.style = b.id; this.changed({ inspector: true }); },
        }, b.name))),
        h('p', { class: 'muted' }, BADGE_STYLES.find((b) => b.id === st.style)?.hint ?? ''),
        h('label', { class: 'chk' }, h('input', { type: 'checkbox', checked: st.glow, onchange: (e: Event) => { st.glow = (e.target as HTMLInputElement).checked; this.changed({ inspector: true }); } }), ' Goldener Schein bei geschafften Erfolgen'),
      ),
      section(`Erfolge (${st.items.filter((a) => a.unlocked).length} von ${st.items.length} geschafft)`,
        list,
        h('div', { class: 'row-actions' },
          h('button', { onclick: () => { st.items.push({ id: newId(), title: 'Neuer Erfolg', short: '', note: '', letter: '', motif: 'sonne', tint: 'gruen', unlocked: true }); this.changed({ inspector: true }); } }, '＋ Erfolg'),
          h('button', { class: 'primary', onclick: () => this.exportBadges() }, '⬇ Alle Abzeichen als ZIP'),
        ),
        h('p', { class: 'muted' }, 'Einzel-Export: 1200 × 1200 px, transparenter Hintergrund – z. B. als Sticker im CEWE-Fotobuch. Ein Klick auf ein Abzeichen speichert es einzeln.'),
      ),
      section('Fotobuch-Seite',
        row2(h('label', {}, 'Titel'), h('input', { type: 'text', value: st.title, oninput: (e: Event) => { st.title = (e.target as HTMLInputElement).value; this.changed(); this.updatePageLabel(); } })),
        row2(h('label', {}, 'Untertitel'), h('input', { type: 'text', value: st.subtitle, oninput: (e: Event) => { st.subtitle = (e.target as HTMLInputElement).value; this.changed(); } })),
        h('label', { class: 'chk' }, h('input', { type: 'checkbox', checked: st.showPage, onchange: (e: Event) => { st.showPage = (e.target as HTMLInputElement).checked; this.changed(); } }), ' Erfolge-Seite beim Export „Alle als ZIP“ mitnehmen'),
      ),
      section('Schrift-Set', this.fontSetButtons(st.fontSet, (v) => { st.fontSet = v; this.changed({ inspector: true }); })),
      section('Farbpalette der Seite', ...this.paletteEditor(st, () => this.changed({ inspector: true }))),
      this.pageFormatSection(),
    );
  }

  /** Einzelauswahl eines Motivs (für Erfolge). */
  private openMotifChooser(cur: string, pick: (id: string) => void): void {
    const d = this.picker;
    clear(d);
    d.append(
      h('div', { class: 'picker-head' },
        h('h3', {}, 'Motiv für das Abzeichen'),
        h('span', { class: 'muted' }, 'Ein Klick wählt das Motiv. Die Kategorie „Erfolge“ ist extra dafür gezeichnet.'),
        h('button', { onclick: () => d.close() }, 'Abbrechen'),
      ),
      h('div', { class: 'picker-body' }, ['Erfolge', ...MOTIF_CATEGORIES.filter((c) => c !== 'Erfolge')].map((cat) => h('div', {},
        h('h4', {}, cat),
        h('div', { class: 'picker-grid' }, MOTIFS.filter((m) => m.cat === cat).map((m) => h('button', {
          class: 'pick' + (m.id === cur ? ' on' : ''),
          onclick: () => { d.close(); pick(m.id); },
        }, h('img', { src: this.thumb(m.id, { palette: 'meer', colors: {} }) }), h('span', {}, m.name)))),
      ))),
    );
    if (!d.open) d.showModal();
  }

  private async exportBadge(a: Achievement): Promise<void> {
    const st = this.project.achievements;
    try {
      const f = await renderBadgeFile(a, st.style, st.glow);
      downloadBlob(new Blob([f.data], { type: 'image/png' }), f.name);
      toast(`Gespeichert: ${f.name}`);
    } catch (e) {
      toast('Export fehlgeschlagen: ' + (e as Error).message, 6000);
    }
  }

  private async exportBadges(): Promise<void> {
    if (this.busy) return;
    this.busy = true;
    try {
      const st = this.project.achievements;
      const blob = await renderBadgesZip(st.items, st.style, st.glow, (d, t) => toast(d < t ? `Abzeichen ${d + 1} von ${t} …` : 'ZIP wird erstellt …', 0));
      downloadBlob(blob, 'Erfolge.zip');
      toast('Alle Abzeichen als ZIP gespeichert.', 4000);
    } catch (e) {
      toast('Export fehlgeschlagen: ' + (e as Error).message, 6000);
    } finally {
      this.busy = false;
    }
  }

  private fontSetButtons(cur: FontSetId, set: (v: FontSetId) => void): HTMLElement {
    return h('div', { class: 'fontsets' }, (Object.keys(FONT_SETS) as FontSetId[]).map((id) => {
      const fs = FONT_SETS[id];
      return h('button', { class: 'fontset' + (id === cur ? ' active' : ''), title: fs.hint, onclick: () => set(id) },
        h('span', { style: { fontFamily: `"${fs.roles.script.family}"`, fontSize: '1.6em', fontWeight: String(fs.roles.script.weight) } }, 'Lucca'),
        h('span', { style: { fontFamily: `"${fs.roles.caps.family}"`, letterSpacing: '0.25em', fontSize: '0.75em', fontWeight: String(fs.roles.caps.weight) } }, 'TAG 5'),
        h('span', { class: 'fs-name' }, fs.name),
      );
    }));
  }

  private paletteEditor(t: { palette: PaletteId; colors: Partial<Colors> }, onChange: () => void): HTMLElement[] {
    const colors = resolveColors(t.palette, t.colors);
    const swatches = h('div', { class: 'palettes' }, (Object.keys(PALETTES) as PaletteId[]).map((id) => {
      const p = PALETTES[id].colors;
      return h('button', {
        class: 'pal' + (id === t.palette ? ' active' : ''), title: PALETTES[id].name,
        onclick: () => { t.palette = id; t.colors = {}; onChange(); },
      }, h('span', { class: 'pal-sw' }, (['bg', 'a1', 'a2', 'a3', 'a4', 'ink'] as ColorKey[]).map((k) => h('i', { style: { background: p[k] } }))), h('span', {}, PALETTES[id].name));
    }));
    const pickers = h('div', { class: 'colors' }, (Object.keys(COLOR_LABELS) as ColorKey[]).map((k) =>
      h('label', { class: 'color' + (t.colors[k] ? ' changed' : '') },
        h('input', { type: 'color', value: colors[k], onchange: (e: Event) => { t.colors = { ...t.colors, [k]: (e.target as HTMLInputElement).value }; onChange(); } }),
        COLOR_LABELS[k])));
    const fileIn = h('input', {
      type: 'file', accept: 'image/*', style: { display: 'none' },
      onchange: async (e: Event) => {
        const f = (e.target as HTMLInputElement).files?.[0];
        if (!f) return;
        try {
          const img = await blobToImage(f);
          t.colors = paletteFromImage(img);
          onChange();
          toast('Farben aus dem Foto übernommen (nur lokal berechnet).');
        } catch (err) {
          toast('Foto konnte nicht gelesen werden.');
        }
      },
    }) as HTMLInputElement;
    const actions = h('div', { class: 'row-actions' },
      h('button', { onclick: () => { t.colors = {}; onChange(); }, disabled: !Object.keys(t.colors).length }, 'Farben zurücksetzen'),
      h('button', { onclick: () => fileIn.click(), title: 'Wählt die Farben aus einem eigenen Foto – alles bleibt auf diesem Computer.' }, '🖼 Palette aus Foto …'),
      fileIn,
    );
    return [swatches, pickers, actions];
  }

  private photoEditor(r: Row): HTMLElement[] {
    const img = r.photoId ? this.photos.get(r.photoId) : null;
    const fileIn = h('input', {
      type: 'file', accept: 'image/*', style: { display: 'none' },
      onchange: async (e: Event) => {
        const f = (e.target as HTMLInputElement).files?.[0];
        if (!f) return;
        toast('Foto wird vorbereitet …', 0);
        try {
          const blob = await prepareFile(f);
          const id = 'foto_' + newId();
          const image = await blobToImage(blob);
          this.photos.set(id, image);
          await savePhoto(id, blob);
          const old = r.photoId;
          r.photoId = id;
          syncActiveDesign(r);
          if (old && !photoInUse(this.project, old)) deletePhoto(old);
          if (r.layout !== 'fotoBanner') r.layout = 'fotoBanner';
          this.changed({ table: true, inspector: true });
          toast('Foto übernommen – es bleibt nur in diesem Browser.');
        } catch (err) {
          toast('Foto konnte nicht geladen werden.');
        }
      },
    }) as HTMLInputElement;
    const els: HTMLElement[] = [
      h('p', { class: 'muted' }, 'Für das Layout „Foto-Banner“. Das Foto wird nur hier im Browser verarbeitet und nie hochgeladen.'),
      h('div', { class: 'row-actions' },
        h('button', { onclick: () => fileIn.click() }, img ? 'Anderes Foto …' : '📷 Foto wählen …'),
        img ? h('button', { onclick: () => { const id = r.photoId; r.photoId = null; syncActiveDesign(r); if (id && !photoInUse(this.project, id)) deletePhoto(id); this.changed({ inspector: true }); } }, 'Foto entfernen') : null,
        fileIn,
      ),
    ];
    if (img) {
      els.push(h('div', { class: 'photo-row' },
        h('img', { class: 'photo-thumb', src: img.src }),
        h('div', {},
          h('label', {}, 'Ausschnitt waagrecht', h('input', { type: 'range', min: 0, max: 1, step: 0.01, value: r.photoFocusX, oninput: (e: Event) => { r.photoFocusX = +(e.target as HTMLInputElement).value; this.changed(); } })),
          h('label', {}, 'Ausschnitt senkrecht', h('input', { type: 'range', min: 0, max: 1, step: 0.01, value: r.photoFocusY, oninput: (e: Event) => { r.photoFocusY = +(e.target as HTMLInputElement).value; this.changed(); } })),
        )));
    } else if (r.photoId) {
      els.push(h('p', { class: 'muted' }, 'Das gespeicherte Foto ist in diesem Browser nicht verfügbar – bitte neu wählen.'));
    }
    return els;
  }

  // ------------------------------------------------------------------ Motiv-Auswahl

  private openPicker(r: Row): void {
    const d = this.picker;
    const render = () => {
      clear(d);
      d.append(
        h('div', { class: 'picker-head' },
          h('h3', {}, `Motive für „${r.place || 'ohne Titel'}“`),
          h('span', { class: 'muted' }, 'Klicken zum Hinzufügen/Entfernen. Das erste Motiv ist das Hauptmotiv.'),
          h('button', { class: 'primary', onclick: () => d.close() }, 'Fertig'),
        ),
        h('div', { class: 'picker-body' }, [{ cat: '★ Vorschläge für diesen Tag', list: (r.suggested ?? []).map((id) => MOTIF_MAP[id]).filter(Boolean) },
          ...MOTIF_CATEGORIES.map((cat) => ({ cat, list: MOTIFS.filter((m) => m.cat === cat) }))].filter((g) => g.list.length).map(({ cat, list }) => h('div', {},
          h('h4', {}, cat),
          h('div', { class: 'picker-grid' }, list.map((m) => {
            const pos = r.motifs.indexOf(m.id);
            return h('button', {
              class: 'pick' + (pos >= 0 ? ' on' : ''),
              onclick: () => {
                if (pos >= 0) r.motifs.splice(pos, 1); else r.motifs.push(m.id);
                this.changed({ table: true, inspector: true });
                render();
              },
            }, pos >= 0 ? h('span', { class: 'badge' }, pos === 0 ? '★' : String(pos + 1)) : null, h('img', { src: this.thumb(m.id, r) }), h('span', {}, m.name));
          })),
        ))),
      );
    };
    render();
    if (!d.open) d.showModal();
  }

  // ------------------------------------------------------------------ Vorschau

  requestPreview(): void {
    cancelAnimationFrame(this.raf);
    this.raf = requestAnimationFrame(() => this.renderPreview());
  }

  private updatePageLabel(): void {
    const pages = this.pages;
    const page = this.currentPage();
    const idx = page.kind === 'motifs' ? -1 : pages.findIndex((p) => p === page || (p.kind === 'day' && page.kind === 'day' && p.rows[0].id === page.rows[0].id) || (p.kind === page.kind && p.kind !== 'day'));
    const title = page.kind === 'overview' ? this.project.overview.title || 'Übersicht'
      : page.kind === 'motifs' ? 'Motiv-Übersicht'
      : page.kind === 'achievements' ? this.project.achievements.title || 'Erfolge'
      : `Tag ${page.rows[0].day} · ${pageTitle(page.rows) || 'ohne Titel'}`;
    this.pageLabel.textContent = idx >= 0 ? `Seite ${idx + 1} von ${pages.length}: ${title}` : title;
  }

  private renderPreview(): void {
    const page = this.currentPage();
    this.updatePageLabel();
    const fmt = this.curFormat();
    const g = geometry(fmt);
    const stage = this.stage.getBoundingClientRect();
    const pad = 28;
    const availW = Math.max(100, stage.width - pad * 2), availH = Math.max(100, stage.height - pad * 2);
    const k = Math.min(availW / g.fullW, availH / g.fullH);
    const cssW = g.fullW * k, cssH = g.fullH * k;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    let pw = Math.round(cssW * dpr), ph = Math.round(cssH * dpr);
    this.canvas.style.width = `${cssW}px`;
    this.canvas.style.height = `${cssH}px`;
    if (this.canvas.width !== pw || this.canvas.height !== ph) {
      this.canvas.width = this.overlay.width = pw;
      this.canvas.height = this.overlay.height = ph;
    }
    this.overlay.style.width = `${cssW}px`;
    this.overlay.style.height = `${cssH}px`;
    const ctx = this.canvas.getContext('2d')!;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, pw, ph);
    const pxPerMm = pw / g.fullW;
    try {
      this.placements = renderPage(ctx, page, this.project, { pxPerMm, preview: true, photos: this.photos });
      this.pxPerMm = pxPerMm;
      if (this.showGuides) drawGuides(ctx, fmt, pxPerMm);
    } catch (e) {
      console.error(e);
      toast('Fehler beim Zeichnen: ' + (e as Error).message);
    }
    const px = pixelSize(fmt);
    const f = fmt;
    this.infoLine.textContent =
      (fmt !== this.project.format ? 'Eigenes Seitenformat · ' : '') +
      `${f.spread ? 'Doppelseite ' : ''}${(g.trimW / 10).toLocaleString('de-DE')} × ${(g.trimH / 10).toLocaleString('de-DE')} cm` +
      ` + ${f.bleedMm.toLocaleString('de-DE')} mm Beschnitt · Export: ${px.w} × ${px.h} px bei 300 dpi` +
      (this.showGuides ? ' · rot gestrichelt = Schnittkante, blau = Sicherheitsabstand' : '') +
      (this.placements.length ? ' · Elemente mit der Maus verschieben, skalieren, drehen' : '');
    this.drawOverlay();
    void pw; void ph;
  }

  // ------------------------------------------------------------------ Motive per Drag & Drop

  private editsTarget(): Record<string, MotifEdit> | null {
    return editsFor(this.currentPage(), this.project);
  }

  private editOf(key: string, create: boolean): MotifEdit | null {
    const t = this.editsTarget();
    if (!t) return null;
    if (!t[key] && create) t[key] = { dx: 0, dy: 0, s: 1 };
    return t[key] ?? null;
  }

  private pushUndo(target: Record<string, MotifEdit>): void {
    this.undo.push({ target, snap: JSON.stringify(target) });
    if (this.undo.length > 80) this.undo.shift();
  }

  private undoLast(): void {
    const u = this.undo.pop();
    if (!u) return toast('Nichts zum Rückgängigmachen.');
    for (const k of Object.keys(u.target)) delete u.target[k];
    Object.assign(u.target, JSON.parse(u.snap));
    this.editsChanged(true);
    toast('Rückgängig gemacht.');
  }

  /** Nach einer Änderung an Motiv-Positionen. full = auch Detailbereich neu aufbauen. */
  private editsChanged(full: boolean): void {
    const t = this.editsTarget();
    if (t) {
      for (const [k, e] of Object.entries(t)) {
        if (!e.hidden && Math.abs(e.dx) < 1e-6 && Math.abs(e.dy) < 1e-6 && Math.abs(e.s - 1) < 1e-6 && Math.abs(e.r ?? 0) < 0.01) delete t[k];
      }
    }
    this.changed(full ? { inspector: true } : {});
  }

  private setHidden(key: string, hidden: boolean): void {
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
  }

  private resetEdit(key: string): void {
    const t = this.editsTarget();
    if (!t || !t[key]) return;
    this.pushUndo(t);
    delete t[key];
    this.editsChanged(true);
  }

  /** Mausposition → Seitenkoordinaten in mm (Ursprung = Schnittkante oben links). */
  private eventMm(e: MouseEvent): { x: number; y: number } {
    const r = this.overlay.getBoundingClientRect();
    const px = ((e.clientX - r.left) * this.overlay.width) / r.width;
    const py = ((e.clientY - r.top) * this.overlay.height) / r.height;
    const b = geometry(this.curFormat()).bleed;
    return { x: px / this.pxPerMm - b, y: py / this.pxPerMm - b };
  }

  private corners(pl: Placement): DOMPoint[] {
    return placementCorners(pl);
  }

  /** Dreh-Anfasser: kurz oberhalb der oberen Kante (in Seiten-mm). */
  private rotHandle(pl: Placement): { x: number; y: number; top: { x: number; y: number } } {
    const cs = placementCorners(pl);
    const top = { x: (cs[0].x + cs[1].x) / 2, y: (cs[0].y + cs[1].y) / 2 };
    const c = pl.m.transformPoint(new DOMPoint(pl.cx, pl.cy));
    const dx = top.x - c.x, dy = top.y - c.y;
    const len = Math.hypot(dx, dy) || 1;
    const off = (26 * (window.devicePixelRatio || 1)) / this.pxPerMm;
    return { x: top.x + (dx / len) * off, y: top.y + (dy / len) * off, top };
  }

  private inside(pl: Placement, p: { x: number; y: number }): boolean {
    const q = pl.m.inverse().transformPoint(new DOMPoint(p.x, p.y));
    const a = (-pl.rot * Math.PI) / 180;
    const dx = q.x - pl.cx, dy = q.y - pl.cy;
    const lx = dx * Math.cos(a) - dy * Math.sin(a), ly = dx * Math.sin(a) + dy * Math.cos(a);
    const mx = pl.kind === 'motif' ? pl.w * 0.46 : pl.w / 2 + 0.8;
    const my = pl.kind === 'motif' ? pl.h * 0.46 : pl.h / 2 + 0.8;
    return Math.abs(lx) <= mx && Math.abs(ly) <= my;
  }

  private hit(p: { x: number; y: number }): { pl: Placement; mode: 'move' | 'resize' | 'rotate' } | null {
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
  }

  private bindOverlay(): void {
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
  }

  /** Rahmen um Motiv unter der Maus bzw. ausgewähltes Motiv (eigene Ebene, nicht im Export). */
  private drawOverlay(): void {
    const ov = this.overlay;
    const g = ov.getContext('2d')!;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, ov.width, ov.height);
    const b = geometry(this.curFormat()).bleed;
    const toPx = (pt: DOMPoint): [number, number] => [(pt.x + b) * this.pxPerMm, (pt.y + b) * this.pxPerMm];
    const dpr = window.devicePixelRatio || 1;
    if (this.stringMode) return this.drawStringHandles(g, toPx, dpr);
    const outline = (pl: Placement, selected: boolean) => {
      const cs = this.corners(pl).map(toPx);
      g.beginPath();
      cs.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
      g.closePath();
      g.lineWidth = 1.5 * dpr;
      g.setLineDash([]);
      g.strokeStyle = 'rgba(255,255,255,0.9)';
      g.stroke();
      g.setLineDash(selected ? [7 * dpr, 4 * dpr] : [4 * dpr, 4 * dpr]);
      g.strokeStyle = '#2f6f8f';
      g.stroke();
      g.setLineDash([]);
      if (!selected) return;
      for (const [x, y] of cs) {
        g.fillStyle = '#ffffff';
        g.strokeStyle = '#2f6f8f';
        g.fillRect(x - 5 * dpr, y - 5 * dpr, 10 * dpr, 10 * dpr);
        g.strokeRect(x - 5 * dpr, y - 5 * dpr, 10 * dpr, 10 * dpr);
      }
      const ed = this.editsTarget()?.[pl.key];
      const rh = this.rotHandle(pl);
      const [hx, hy] = toPx(new DOMPoint(rh.x, rh.y));
      const [tx, ty] = toPx(new DOMPoint(rh.top.x, rh.top.y));
      g.strokeStyle = '#2f6f8f';
      g.lineWidth = 1.5 * dpr;
      g.beginPath();
      g.moveTo(tx, ty);
      g.lineTo(hx, hy);
      g.stroke();
      g.beginPath();
      g.arc(hx, hy, 7 * dpr, 0, Math.PI * 2);
      g.fillStyle = '#ffffff';
      g.fill();
      g.stroke();
      g.beginPath();
      g.arc(hx, hy, 3.6 * dpr, -Math.PI * 0.9, Math.PI * 0.55);
      g.stroke();
      const rot = Math.round(ed?.r ?? 0);
      const label = `${pl.label} · ${Math.round((ed?.s ?? 1) * 100)} %${rot ? ` · ${rot}°` : ''}`;
      const top = cs.reduce((a, c) => (c[1] < a[1] ? c : a));
      g.font = `${12 * dpr}px "Segoe UI", sans-serif`;
      const w = g.measureText(label).width + 12 * dpr;
      const lx = Math.min(Math.max(0, top[0] - w / 2), ov.width - w);
      const ly = Math.max(...cs.map((c) => c[1])) + 8 * dpr + 20 * dpr > ov.height ? Math.max(0, top[1] - 28 * dpr) : Math.max(...cs.map((c) => c[1])) + 8 * dpr;
      g.fillStyle = '#2f6f8f';
      g.fillRect(lx, ly, w, 20 * dpr);
      g.fillStyle = '#fff';
      g.fillText(label, lx + 6 * dpr, ly + 14.5 * dpr);
    };
    const hov = this.placements.find((p) => p.key === this.hoverKey && p.key !== this.selKey);
    if (hov) outline(hov, false);
    const sel = this.placements.find((p) => p.key === this.selKey);
    if (sel) outline(sel, true);
  }

  private arrangeSection(): HTMLElement | null {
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
        ' = Größe, ', h('b', {}, 'runder Anfasser'), ' oder ', h('kbd', {}, 'R'), ' = drehen (mit ', h('kbd', {}, '⇧'), ' in 15°-Schritten), ', h('b', {}, 'Doppelklick'), ' = zurücksetzen, ',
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
  }

  // ------------------------------------------------------------------ Export

  private async exportCurrent(): Promise<void> {
    if (this.busy) return;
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
  }

  private async exportAll(): Promise<void> {
    if (this.busy) return;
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
  }

  // ------------------------------------------------------------------ JSON

  private async exportJson(): Promise<void> {
    syncAllDesigns(this.project);
    const photos: Record<string, string> = {};
    for (const id of this.photoIds()) {
      const b = await loadPhotoBlob(id);
      if (b) photos[id] = await blobToDataUrl(b);
    }
    const data = { ...this.project, photos };
    downloadBlob(new Blob([JSON.stringify(data, null, 1)], { type: 'application/json' }), 'Reiseplan.json');
    toast('Reiseplan gespeichert' + (Object.keys(photos).length ? ' (inkl. Fotos).' : '.'));
  }

  private async importJson(e: Event): Promise<void> {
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
          this.photos.set(id, await blobToImage(blob));
        }
      }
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
  }

  private resetProject(): void {
    if (!confirm(this.dirty
      ? 'Neues Projekt mit der Beispiel-Reise beginnen? Nicht gespeicherte Änderungen gehen verloren.'
      : 'Neues Projekt mit der Beispiel-Reise beginnen? Der bisherige Projektordner bleibt unverändert.')) return;
    this.startNew();
  }

  private startNew(): void {
    this.project = defaultProject();
    this.folder = null;
    this.savedAt = null;
    this.undo = [];
    this.sel = { kind: 'row', id: this.project.rows[0].id };
    this.build();
    this.refreshAll();
    this.changed();
  }

  private photoIds(): string[] {
    const ids = new Set<string>();
    for (const r of this.project.rows) {
      if (r.photoId) ids.add(r.photoId);
      for (const d of r.designs ?? []) if (d.data.photoId) ids.add(d.data.photoId);
    }
    return Array.from(ids);
  }

  private async loadPhotos(): Promise<void> {
    const ids = this.photoIds();
    for (const id of ids) {
      const b = await loadPhotoBlob(id);
      if (b) this.photos.set(id, await blobToImage(b));
    }
    if (ids.length) {
      this.renderInspector();
      this.requestPreview();
    }
  }

  // ------------------------------------------------------------------ Design-Varianten

  private designSection(r: Row): HTMLElement {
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
  }

  private switchDesign(r: Row, id: string): void {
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
  }

  private addDesign(r: Row, copy: boolean): void {
    syncActiveDesign(r);
    const act = activeDesign(r);
    const name = prompt('Name des neuen Designs:', uniqueDesignName(r, copy ? `${act.name} Kopie` : LAYOUTS.find((l) => l.id === r.layout)?.name ?? 'Design'));
    if (name == null) return;
    const data = designDataOf(r);
    if (!copy) {
      data.seed = randomSeed();
      data.motifEdits = {};
      delete data.cityMap;
    }
    const d = { id: newId(), name: uniqueDesignName(r, name), updated: new Date().toISOString(), data };
    designsOf(r).push(d);
    applyDesign(r, d);
    this.undo = [];
    this.selKey = null;
    this.changed({ table: true, inspector: true });
  }

  private renameDesign(r: Row): void {
    const act = activeDesign(r);
    const name = prompt('Neuer Name für das Design:', act.name);
    if (name == null || !name.trim()) return;
    act.name = uniqueDesignName(r, name, act.id);
    this.changed({ table: true, inspector: true });
  }

  private deleteDesign(r: Row): void {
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
  }

  // ------------------------------------------------------------------ Projektordner

  /** Speichert in den verbundenen Projektordner (bzw. fragt nach einem). as = immer neu wählen. */
  async saveProject(as = false): Promise<void> {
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
        await writeDirectory(dir, files);
        this.folder = dir;
        await rememberFolder({ handle: dir, name: p.name, saved: new Date().toISOString() });
        toast(`Gespeichert im Ordner „${dir.name}“ (${p.rows.length} Tage, ${this.countDesigns()} Designs).`, 3500);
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
  }

  private countDesigns(): number {
    return this.project.rows.reduce((n, r) => n + designsOf(r).length, 0);
  }

  private confirmDiscard(): boolean {
    return !this.dirty || confirm('Es gibt ungespeicherte Änderungen. Trotzdem ein anderes Projekt öffnen?');
  }

  /** Projektordner wählen und laden. Liefert true, wenn ein Projekt geladen wurde. */
  async openProjectFolder(ask = true): Promise<boolean> {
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
  }

  private openProjectZip(): void {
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
  }

  private async openRecent(): Promise<boolean> {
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
  }

  /** Lädt ein Projekt aus Ordner- bzw. ZIP-Dateien und zeigt es genau so an, wie es gespeichert wurde. */
  private async loadFiles(files: FileMap, dir: DirHandle | null): Promise<boolean> {
    try {
      const { project, photos, warnings } = await projectFromFiles(files);
      for (const [id, blob] of photos) {
        await savePhoto(id, blob);
        this.photos.set(id, await blobToImage(blob));
      }
      this.project = project;
      this.folder = dir;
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
  }

  /** Startdialog (nur bei normaler Nutzung): zuletzt geöffnetes Projekt, Ordner öffnen, Browser-Stand oder neu. */
  async showStartDialog(): Promise<void> {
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
    const dlg = h('dialog', { class: 'start' });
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
    );
    // Escape = mit dem angezeigten Stand weiterarbeiten
    dlg.addEventListener('close', () => dlg.remove());
    document.body.append(dlg);
    dlg.showModal();
  }


  // ------------------------------------------------------------------ Test-Schnittstelle (für automatische Beispiel-Exporte)

  async exportPageBase64(i: number): Promise<{ name: string; b64: string; w: number; h: number }> {
    const pages = this.pages;
    const page: Page = i < 0 ? { kind: 'motifs' } : pages[i];
    const f = await renderPageFile(page, this.project, this.photos, 'png');
    let bin = '';
    for (let k = 0; k < f.data.length; k += 0x8000) bin += String.fromCharCode(...f.data.subarray(k, k + 0x8000));
    return { name: f.name, b64: btoa(bin), w: f.w, h: f.h };
  }

  /** Rundlauf-Test: Projekt → Ordnerdateien → Projekt. Liefert die abweichenden Felder (leer = identisch). */
  async folderRoundTrip(): Promise<{ files: string[]; diffs: string[] }> {
    const files = await projectToFiles(this.project);
    const { project } = await projectFromFiles(files);
    const a = JSON.parse(JSON.stringify(this.project)), b = JSON.parse(JSON.stringify(project));
    const diffs: string[] = [];
    const cmp = (x: any, y: any, path: string) => {
      for (const k of new Set([...Object.keys(x ?? {}), ...Object.keys(y ?? {})])) {
        if (k === 'rows') continue;
        if (JSON.stringify(x?.[k]) !== JSON.stringify(y?.[k])) diffs.push(path + k);
      }
    };
    cmp(a, b, '');
    if (a.rows.length !== b.rows.length) diffs.push('rows.length');
    a.rows.forEach((r: any, i: number) => cmp(r, b.rows[i], `rows[${i}].`));
    return { files: Array.from(files.keys()), diffs };
  }

  /** Test: Rundlauf über die ZIP-Datei (Speichern ohne Ordnerzugriff). true = identisch. */
  async zipRoundTrip(): Promise<boolean> {
    const files = await projectToFiles(this.project);
    const { project } = await projectFromFiles(await zipToFiles(await filesToZip(files, 'Test')));
    return JSON.stringify(project) === JSON.stringify(this.project);
  }

  /** Test: Projekt in einen Ordner-Handle (z. B. OPFS) schreiben bzw. von dort laden. */
  async folderTestWrite(dir: DirHandle): Promise<void> {
    await writeDirectory(dir, await projectToFiles(this.project));
  }

  async folderTestRead(dir: DirHandle): Promise<void> {
    await this.loadFiles(await readDirectory(dir), dir);
  }
}

const DIRTY_KEY = 'cartolina.ungespeichert';

// ---------- kleine UI-Bausteine ----------

/** Verschiebung in Seitenrichtung → lokale Richtung eines (evtl. gedrehten) Motivs. */
function localDelta(m: DOMMatrix, dx: number, dy: number): { x: number; y: number } {
  const inv = m.inverse();
  const a = inv.transformPoint(new DOMPoint(0, 0));
  const b = inv.transformPoint(new DOMPoint(dx, dy));
  return { x: b.x - a.x, y: b.y - a.y };
}

function append(el: HTMLElement, ...children: (Node | null | false | undefined)[]): void {
  for (const c of children) if (c) el.append(c);
}

function section(title: string, ...children: (HTMLElement | null)[]): HTMLElement {
  return h('fieldset', { class: 'sec' }, h('legend', {}, title), ...children);
}

function row2(a: HTMLElement, b: HTMLElement): HTMLElement {
  return h('div', { class: 'row2' }, a, b);
}

function zoomSelect(cur: MapZoom, set: (z: MapZoom) => void): HTMLElement {
  return h('select', { onchange: (e: Event) => set((e.target as HTMLSelectElement).value as MapZoom) },
    h('option', { value: 'region', selected: cur === 'region' }, 'Region (Ligurien/Toskana)'),
    h('option', { value: 'land', selected: cur === 'land' }, 'Ganz Italien'),
    h('option', { value: 'auto', selected: cur === 'auto' }, 'Automatisch (Route)'));
}
