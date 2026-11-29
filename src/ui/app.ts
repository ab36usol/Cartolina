/**
 * Die Oberfläche von Cartolina: Kopfzeile, Reiseplan-Tabelle, Inspektor und Vorschau.
 * Hier stehen der Zustand der App, das Grundgerüst und die zentrale Aktualisierung (changed, select).
 * Alle übrigen Funktionen liegen thematisch in den Nachbardateien (siehe Ende dieser Datei).
 */
import { buildPages, defaultProject, loadLocal, saveLocal, type MotifEdit, type Page, type Project, type Row } from '../model';
import type { Placement, TextSpot } from '../motifs/draw';
import type { PreflightIssue } from '../preflight';
import type { HistoryEntry } from './history';
import type { FileType } from '../export/exporter';
import { clear, h } from './dom';
import { migrateProject } from '../migrate';
import { versionLabel } from '../version';
import { onMapLoaded } from '../citymaps/catalog';
import { hasFolderApi, type DirHandle } from '../storage/folder';
import { keyboardMethods } from './keyboard';
import { formatMethods } from './format';
import { tableMethods } from './table';
import { inspectorMethods } from './inspector';
import { citymapRouteMethods } from './citymap-route';
import { pinboardStringsMethods } from './pinboard-strings';
import { achievementsMethods } from './achievements';
import { editorsMethods } from './editors';
import { previewMethods } from './preview';
import { motifEditsMethods } from './motif-edits';
import { dragMethods } from './drag';
import { exportMethods } from './export';
import { designsMethods } from './designs';
import { DIRTY_KEY, projectFolderMethods, readAutosave } from './project-folder';
import { testApiMethods } from './test-api';
import { textEditMethods } from './text-edit';
import { preflightUiMethods } from './preflight-ui';
import { styleTransferMethods } from './style-transfer';
import { pageGridMethods } from './page-grid';
import { historyMethods } from './history';
import { studioMethods } from './studio';
import { bindCustomMotifImages, syncCustomMotifs } from '../motifs/custom';
import { customMotifsMethods } from './custom-motifs';
import { customLayoutsMethods } from './custom-layouts';
import { syncCustomLayouts } from '../render/layouts/eigen';
import { applyTheme, loadTheme, themeButtonLabel, type Theme } from './theme';

export type Sel = { kind: 'overview' } | { kind: 'row'; id: string } | { kind: 'motifs' } | { kind: 'achievements' } | { kind: 'studio' };

// Mixin-Muster (siehe Ende der Datei): Klasse und gleichnamige Schnittstelle werden bewusst zusammengeführt.
// eslint-disable-next-line @typescript-eslint/no-unsafe-declaration-merging
export class App {
  project: Project;
  sel: Sel = { kind: 'overview' };
  photos = new Map<string, HTMLImageElement>();
  showGuides = true;
  fileType: FileType = 'png';
  busy = false;

  root: HTMLElement;
  tableBody!: HTMLTableSectionElement;
  inspector!: HTMLElement;
  canvas!: HTMLCanvasElement;
  stage!: HTMLElement;
  pageLabel!: HTMLElement;
  infoLine!: HTMLElement;
  saveState!: HTMLElement;
  formatBox!: HTMLElement;
  picker!: HTMLDialogElement;
  raf = 0;
  saveTimer = 0;
  // Drag & Drop der Motive
  overlay!: HTMLCanvasElement;
  placements: Placement[] = [];
  // Texte der Seite bearbeiten
  textSpots: TextSpot[] = [];
  textEditor: HTMLInputElement | null = null;
  textsBox: HTMLElement | null = null;
  textsSig = '';
  // Druckprüfung
  preflightIssues: PreflightIssue[] = [];
  preflightBadge: HTMLButtonElement | null = null;
  preflightBox: HTMLElement | null = null;
  preflightShow = false;
  preflightHover: PreflightIssue | null = null;
  // Seitenübersicht
  gridMode = false;
  /** Große Vorschau: Tabelle und Detailbereich ausgeblendet */
  focusMode = false;
  focusButton!: HTMLButtonElement;
  theme: Theme = loadTheme();
  themeButton!: HTMLButtonElement;
  pageGrid!: HTMLElement;
  gridButton: HTMLButtonElement | null = null;
  gridRaf = 0;
  // Rückgängig/Wiederholen für alle Änderungen
  histPast: HistoryEntry[] = [];
  histFuture: HistoryEntry[] = [];
  histLast: HistoryEntry | null = null;
  histTime = 0;
  histRestoring = false;
  undoButton: HTMLButtonElement | null = null;
  redoButton: HTMLButtonElement | null = null;
  pxPerMm = 1;
  selKey: string | null = null;
  hoverKey: string | null = null;
  drag: null | { mode: 'move' | 'resize' | 'rotate'; key: string; start: { x: number; y: number }; startEdit: MotifEdit; center: { x: number; y: number }; m: DOMMatrix; moved: boolean } = null;
  undo: { target: Record<string, MotifEdit>; snap: string }[] = [];
  wheelTimer = 0;
  thumbCache = new Map<string, string>();
  // Routen-Modus (Layout „Stadtplan“)
  routeMode = false;
  routeDrag: { idx: number; moved: boolean } | null = null;
  // Schnur-Modus (Layout „Pinnwand“)
  stringMode = false;
  stringActive: { t: number; atStart: boolean } | null = null;
  stringSel: { t: number; i: number } | null = null;
  stringDrag: { t: number; i: number; moved: boolean } | null = null;
  stringUndo: string[] = [];
  // Projektordner
  folder: DirHandle | null = null;
  /** Zeitpunkt des Speicherns, den dieser Tab zuletzt im Projektordner gelesen bzw. geschrieben hat */
  folderStamp: string | null = null;
  /** Automatisch in den verbundenen Projektordner speichern (Einstellung bleibt im Browser) */
  autosave = readAutosave();
  /** Wartezeit nach der letzten Änderung (ms) */
  autosaveDelay = 60_000;
  autosaveTimer = 0;
  dirty = false;
  dirtySince = 0;
  lastReminder = 0;
  savedAt: Date | null = null;
  saving = false;
  projName!: HTMLElement;

  constructor(root: HTMLElement) {
    this.root = root;
    this.project = loadLocal() ?? defaultProject();
    if (migrateProject(this.project)) saveLocal(this.project);
    if (this.project.rows[0]) this.sel = { kind: 'row', id: this.project.rows[0].id };
    this.dirty = localStorage.getItem(DIRTY_KEY) === '1';
    this.dirtySince = Date.now();
    applyTheme(this.theme, false);
    bindCustomMotifImages(this.photos);
    syncCustomMotifs(this.project.customMotifs);
    syncCustomLayouts(this.project.customLayouts);
    this.build();
    this.loadPhotos();
    this.refreshAll();
    window.addEventListener('keydown', (e) => this.onKey(e));
    new ResizeObserver(() => this.requestPreview()).observe(this.stage);
    onMapLoaded(() => this.requestPreview());
  }

  // ------------------------------------------------------------------ Grundgerüst

  /** Zwischen hellem und dunklem Erscheinungsbild der Oberfläche wechseln (die Seiten bleiben unverändert). */
  toggleTheme(): void {
    this.theme = this.theme === 'dark' ? 'light' : 'dark';
    applyTheme(this.theme);
    this.updateThemeButton();
  }

  updateThemeButton(): void {
    const l = themeButtonLabel(this.theme);
    this.themeButton.textContent = l.text;
    this.themeButton.title = l.title;
    this.themeButton.setAttribute('aria-pressed', String(this.theme === 'dark'));
  }

  build(): void {
    clear(this.root);
    this.formatBox = h('div', { class: 'format' });
    this.saveState = h('span', { class: 'save-state' });
    this.projName = h('span', { class: 'sub proj-name' });
    const fileInput = h('input', { type: 'file', accept: '.json,application/json', style: { display: 'none' }, onchange: (e: Event) => this.importJson(e) }) as HTMLInputElement;
    const header = h('header', { class: 'topbar' },
      h('div', { class: 'brand' }, h('span', { class: 'logo', title: `Cartolina · ${versionLabel()}` }, 'Cartolina'), this.projName),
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
            h('button', { onclick: () => this.resetProject(true) }, 'Neues leeres Projekt'),
            h('hr'),
            h('label', { class: 'menu-check', title: 'Speichert eine Minute nach der letzten Änderung von selbst in den verbundenen Projektordner (nur Chrome/Edge)' },
              h('input', { type: 'checkbox', checked: this.autosave, onchange: (e: Event) => this.setAutosave((e.target as HTMLInputElement).checked) }),
              ' Automatisch speichern'),
            h('hr'),
            h('div', { class: 'menu-version' }, `Cartolina · ${versionLabel()}`),
          ),
          fileInput,
        ),
        (this.themeButton = h('button', { class: 'theme-btn', 'aria-label': 'Erscheinungsbild wechseln', onclick: () => this.toggleTheme() }) as HTMLButtonElement),
      ),
    );
    this.updateThemeButton();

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
      h('span', { class: 'sep' }),
      (this.undoButton = h('button', { onclick: () => this.historyUndo(), title: 'Rückgängig (Strg+Z)', disabled: true }, '↶') as HTMLButtonElement),
      (this.redoButton = h('button', { onclick: () => this.historyRedo(), title: 'Wiederholen (Strg+Y)', disabled: true }, '↷') as HTMLButtonElement),
      h('span', { class: 'grow' }),
      h('span', { class: 'kbd-hint' }, h('kbd', {}, 'Alt'), '+', h('kbd', {}, '↑'), h('kbd', {}, '↓'), ' Zeile wechseln'),
    );
    this.inspector = h('div', { class: 'inspector' });
    const left = h('section', { class: 'left' }, tools, h('div', { class: 'table-wrap' }, table), this.inspector);

    this.canvas = h('canvas', { class: 'preview', 'aria-hidden': 'true' });
    this.overlay = h('canvas', { class: 'overlay', role: 'img', 'aria-label': 'Vorschau der Seite. Elemente mit der Maus verschieben, skalieren und drehen; Texte durch erneuten Klick bearbeiten.' });
    this.stage = h('div', { class: 'stage' }, h('div', { class: 'canvas-wrap' }, this.canvas, this.overlay));
    this.bindOverlay();
    this.bindTextEditing();
    this.pageLabel = h('span', { class: 'page-label' });
    this.infoLine = h('div', { class: 'info-line' });
    const right = h('section', { class: 'right' },
      h('div', { class: 'preview-bar' },
        h('button', { onclick: () => this.step(-1), title: 'Vorherige Seite (Alt+↑)' }, '◀'),
        this.pageLabel,
        h('button', { onclick: () => this.step(1), title: 'Nächste Seite (Alt+↓)' }, '▶'),
        (this.preflightBadge = h('button', { class: 'preflight-badge', onclick: () => this.togglePreflight() }, '✓ Druckprüfung') as HTMLButtonElement),
        (this.gridButton = h('button', { class: 'grid-btn', onclick: () => this.togglePageGrid(), title: 'Alle Seiten als kleine Vorschaubilder' }, '▦ Alle Seiten') as HTMLButtonElement),
        (this.focusButton = h('button', { class: 'focus-btn', onclick: () => this.toggleFocus(), title: 'Vorschau groß: Tabelle und Detailbereich ausblenden (Esc beendet)' }, '⛶ Groß') as HTMLButtonElement),
        h('span', { class: 'grow' }),
        h('label', { class: 'chk', title: 'Rot = Beschnitt (wird abgeschnitten), Blau = Sicherheitsabstand' },
          h('input', { type: 'checkbox', checked: this.showGuides, onchange: (e: Event) => { this.showGuides = (e.target as HTMLInputElement).checked; this.requestPreview(); } }),
          ' Sicherheitsrand zeigen'),
        h('label', { class: 'chk', title: 'Feine Papierstruktur auf allen Seiten' },
          h('input', { type: 'checkbox', checked: this.project.paperTexture, onchange: (e: Event) => { this.project.paperTexture = (e.target as HTMLInputElement).checked; this.changed(); } }),
          ' Papierstruktur'),
        h('button', { onclick: () => this.select({ kind: 'achievements' }), title: 'Erfolge als kleine Abzeichen gestalten und exportieren' }, '🏆 Erfolge'),
        h('button', { onclick: () => this.select({ kind: 'motifs' }), title: 'Alle Motive auf einer Seite ansehen' }, 'Motiv-Übersicht'),
        h('button', { class: 'studio-btn', onclick: () => this.select({ kind: 'studio' }), title: 'Einzelnes Motiv oder Abzeichen mit eigenen Farben und Texten gestalten und herunterladen' }, '🎨 Motiv-Studio'),
      ),
      this.stage,
      (this.pageGrid = h('div', { class: 'page-grid', hidden: true })),
      this.infoLine,
    );
    this.picker = h('dialog', { class: 'picker', 'aria-label': 'Motive auswählen' });
    this.root.append(header, h('main', {}, left, right), this.picker, h('div', { id: 'toast' }));
    document.addEventListener('click', (e) => {
      document.querySelectorAll('.menu.open').forEach((m) => { if (!m.contains(e.target as Node)) m.classList.remove('open'); });
    });
    this.resetHistory();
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
    if (this.sel.kind === 'studio') return { kind: 'studio' };
    if (this.sel.kind === 'overview') return { kind: 'overview' };
    const id = this.sel.id;
    return this.pages.find((p) => p.kind === 'day' && p.rows.some((r) => r.id === id)) ?? { kind: 'overview' };
  }

  /** Nach jeder Änderung: speichern + Vorschau aktualisieren. */
  changed(opts: { table?: boolean; inspector?: boolean } = {}): void {
    syncCustomMotifs(this.project.customMotifs);
    syncCustomLayouts(this.project.customLayouts);
    if (opts.table) this.renderTable();
    if (opts.inspector) {
      this.renderInspector();
      this.renderFormat();
    }
    this.requestPreview();
    this.setDirty(true);
    this.scheduleAutosave();
    this.recordHistory();
    clearTimeout(this.saveTimer);
    this.saveTimer = window.setTimeout(() => {
      // Notfall-Kopie im Browser; das eigentliche Speichern geht in den Projektordner
      if (!saveLocal(this.project)) this.saveState.title = 'Auch die Sicherung im Browser ist fehlgeschlagen – bitte im Projektordner speichern.';
    }, 400);
  }

  refreshAll(): void {
    syncCustomMotifs(this.project.customMotifs);
    syncCustomLayouts(this.project.customLayouts);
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
    let idx = s.kind === 'overview' || s.kind === 'motifs' || s.kind === 'achievements' || s.kind === 'studio' ? 0 : ids.findIndex((x) => x.kind === 'row' && x.id === s.id);
    idx = Math.max(0, Math.min(ids.length - 1, idx + d));
    this.select(ids[idx]);
    const tr = this.tableBody.querySelector('tr.selected');
    tr?.scrollIntoView({ block: 'nearest' });
  }
}


// ---------- Thematische Module ----------
// Die Methoden der App liegen nach Themen getrennt in eigenen Dateien (src/ui/*.ts). Sie werden hier an die
// Klasse gehängt (Mixin-Muster aus dem TypeScript-Handbuch): Die Schnittstelle unten macht sie für TypeScript
// bekannt, Object.assign legt sie zur Laufzeit auf den Prototyp. Innerhalb der Methoden ist this die App.

/** Methodensammlung → Methoden ohne den this-Parameter (so erscheinen sie an der Klasse) */
type Methods<T> = { [K in keyof T]: OmitThisParameter<T[K]> };

// eslint-disable-next-line @typescript-eslint/no-unsafe-declaration-merging
export interface App extends
  Methods<typeof keyboardMethods>,
  Methods<typeof formatMethods>,
  Methods<typeof tableMethods>,
  Methods<typeof inspectorMethods>,
  Methods<typeof citymapRouteMethods>,
  Methods<typeof pinboardStringsMethods>,
  Methods<typeof achievementsMethods>,
  Methods<typeof editorsMethods>,
  Methods<typeof previewMethods>,
  Methods<typeof motifEditsMethods>,
  Methods<typeof dragMethods>,
  Methods<typeof exportMethods>,
  Methods<typeof designsMethods>,
  Methods<typeof projectFolderMethods>,
  Methods<typeof testApiMethods>,
  Methods<typeof textEditMethods>,
  Methods<typeof preflightUiMethods>,
  Methods<typeof styleTransferMethods>,
  Methods<typeof pageGridMethods>,
  Methods<typeof historyMethods>,
  Methods<typeof studioMethods>,
  Methods<typeof customMotifsMethods>,
  Methods<typeof customLayoutsMethods> {}

Object.assign(
  App.prototype,
  keyboardMethods,
  formatMethods,
  tableMethods,
  inspectorMethods,
  citymapRouteMethods,
  pinboardStringsMethods,
  achievementsMethods,
  editorsMethods,
  previewMethods,
  motifEditsMethods,
  dragMethods,
  exportMethods,
  designsMethods,
  projectFolderMethods,
  testApiMethods,
  textEditMethods,
  preflightUiMethods,
  styleTransferMethods,
  pageGridMethods,
  historyMethods,
  studioMethods,
  customMotifsMethods,
  customLayoutsMethods,
);
