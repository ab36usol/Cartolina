/** Datenmodell: Projekt, Tage (Zeilen), Design-Varianten, Seiten, Standardwerte der Beispielreise, Normalisierung eingelesener Dateien. */
import type { Colors, PaletteId } from './palettes';
import type { FontSetId } from './fonts';
import { DEFAULT_FORMAT, normalizeFormat, type PageFormat } from './formats';
import type { Achievement, BadgeStyle, BadgeTint } from './achievements/badge';
import { defaultAchievements } from './achievements/list';
import { mapForPlace } from './citymaps/catalog';
import type { MapStyle } from './citymaps/styles';

/** Eigenes Layout aus einem hochgeladenen Bild (PNG/JPG/SVG), siehe CustomLayout */
export type CustomLayoutId = `eigen_${string}`;
export type LayoutId = BuiltinLayoutId | CustomLayoutId;
export type BuiltinLayoutId =
  | 'postkarte' | 'grosseZahl' | 'stempel' | 'editorial' | 'skizzenbuch'
  | 'fotoBanner' | 'krimi' | 'unterwasser' | 'roadtrip' | 'stadtplan'
  | 'briefmarke' | 'fahrkarte' | 'polaroid' | 'fliesen' | 'speisekarte' | 'reisefuehrer' | 'wegweiser' | 'kofferlabel' | 'pinnwand';

export const LAYOUTS: { id: LayoutId; name: string; hint: string }[] = [
  { id: 'postkarte', name: 'Postkarte', hint: 'Ort groß in Schreibschrift, „TAG 3“ gesperrt mit Linien, Motiv darüber' },
  { id: 'grosseZahl', name: 'Große Zahl', hint: 'Riesige Tageszahl in zarter Farbe, Ort überlappend' },
  { id: 'stempel', name: 'Reisepass-Stempel', hint: 'Doppelter Kreis, Text im Bogen, Stempeltextur' },
  { id: 'editorial', name: 'Editorial', hint: 'Magazin-Stil, große Serif-Kursive, Mini-Karte' },
  { id: 'skizzenbuch', name: 'Skizzenbuch', hint: 'Handschrift, Aquarell-Kleckse, gestrichelte Route' },
  { id: 'fotoBanner', name: 'Foto-Banner', hint: 'Eigenes Foto als Hintergrund mit Verlauf (ohne Foto: gezeichnete Landschaft)' },
  { id: 'krimi', name: 'Krimi', hint: 'Noir-Stil, Schreibmaschine, Akte „STRENG GEHEIM“' },
  { id: 'unterwasser', name: 'Unterwasser', hint: 'Blautöne, Luftblasen, Quallen' },
  { id: 'roadtrip', name: 'Roadtrip', hint: 'Straße quer über die Seite, Ortsschild-Optik' },
  { id: 'stadtplan', name: 'Stadtplan', hint: 'Historischer Stadtplan (Genua, Lucca, La Spezia) mit eurer gelaufenen Route' },
  { id: 'briefmarke', name: 'Briefmarke', hint: 'Große gezähnte Briefmarke mit Motiv, Tag als Wertangabe, Poststempel mit Ort und Datum' },
  { id: 'fahrkarte', name: 'Zugfahrkarte', hint: 'Altes Bahnticket „Biglietto“: von gestern nach heute, Abriss, Entwerter-Stempel' },
  { id: 'polaroid', name: 'Polaroid-Collage', hint: 'Schräg geklebte Sofortbilder mit Klebeband und Handschrift (eigenes Foto im ersten Bild)' },
  { id: 'fliesen', name: 'Majolika-Fliesen', hint: 'Fliesenwand mit Ornamenten, große Bildfliese und Schriftband' },
  { id: 'speisekarte', name: 'Speisekarte', hint: 'Trattoria-Karte „Menù del Giorno“ auf kariertem Tischtuch, Motiv auf dem Teller' },
  { id: 'reisefuehrer', name: 'Reiseführer', hint: 'Seite aus einem alten Reiseführer: Spaltensatz, Initiale, Kupferstich-Tafel, Karte' },
  { id: 'wegweiser', name: 'Wegweiser', hint: 'Wanderwegweiser mit rot-weißer Markierung, Pfeilschildern und Höhenprofil' },
  { id: 'kofferlabel', name: 'Kofferaufkleber', hint: 'Retro-Hotel-Etiketten auf Lederkoffer, dazu ein Gepäckanhänger' },
  { id: 'pinnwand', name: 'Pinnwand (Krimi)', hint: 'Ermittler-Pinnwand: Beweisstücke und Verdächtige, verbunden mit roter Schnur' },
];

export type MapZoom = 'auto' | 'land' | 'region';

/** Manuelle Korrektur eines Motivs (Verschiebung in 1 % der kürzeren Seitenkante, Größenfaktor). */
export interface MotifEdit {
  dx: number;
  dy: number;
  s: number;
  /** Drehung in Grad */
  r?: number;
  hidden?: boolean;
  /** Anzeigename (für ausgeblendete Elemente) */
  label?: string;
}

export type RouteLineStyle = 'gestrichelt' | 'linie' | 'fussspuren';

/** Punkt der Route in Kartenkoordinaten (0–1 über die ganze historische Karte). */
export interface RoutePoint {
  u: number;
  v: number;
  /** true = nummerierter Stopp, false = Wegpunkt (formt nur die Linie) */
  stop: boolean;
  name: string;
}

/** Farbpalette eines Layouts samt eigener Farbanpassungen */
export interface LayoutPalette {
  palette: PaletteId;
  colors: Partial<Colors>;
}

export interface CityMapSettings {
  mapId: string;
  style: MapStyle;
  /** 1 = ganze Karte, größer = hineingezoomt */
  zoom: number;
  /** Mittelpunkt des Ausschnitts (0–1) */
  cx: number;
  cy: number;
  route: RoutePoint[];
  /** Route abgeschlossen → schöne Linie statt Entwurf */
  routeDone: boolean;
  lineStyle: RouteLineStyle;
  numbers: boolean;
  legend: boolean;
}

/** Standard-Karteneinstellungen: passende historische Karte zum Ortsnamen, ganze Karte, noch keine Route. */
export function defaultCityMap(place: string): CityMapSettings {
  return {
    mapId: mapForPlace(place).id, style: 'kupferstich', zoom: 1, cx: 0.5, cy: 0.5,
    route: [], routeDone: false, lineStyle: 'gestrichelt', numbers: true, legend: true,
  };
}

/** Punkt einer roten Schnur (Pinnwand): an der Reißzwecke eines Zettels (anchor) oder frei (u, v = Anteil der Seite). */
export interface StringPoint {
  /** Kennung des Zettels, z. B. 'beweis1' oder 'fallkarte' */
  anchor?: string;
  u: number;
  v: number;
}

export interface StringThread {
  points: StringPoint[];
}

/** Eigene Schnüre der Pinnwand. Fehlt sie, verbindet das Layout die Zettel automatisch. */
export interface PinboardSettings {
  threads: StringThread[];
}

/** Karteneinstellungen einer Zeile (werden beim ersten Zugriff angelegt). */
export function cityMapOf(r: Row): CityMapSettings {
  if (!r.cityMap) r.cityMap = defaultCityMap(r.place);
  return r.cityMap;
}

export interface Row {
  id: string;
  day: number;
  place: string;
  date: string;
  subtitle: string;
  country: string;
  region: string;
  lat: number | null;
  lon: number | null;
  /** Motive, die auf der Seite erscheinen (erstes = Hauptmotiv) */
  motifs: string[];
  /** Passende Vorschläge, die man in der Motivauswahl mit einem Klick hinzufügen kann */
  suggested: string[];
  layout: LayoutId;
  palette: PaletteId;
  colors: Partial<Colors>;
  fontSet: FontSetId;
  seed: number;
  /** Mit der vorherigen Zeile auf einer gemeinsamen Seite zusammenfassen */
  mergeWithPrev: boolean;
  mapZoom: MapZoom;
  showMap: boolean;
  showCoords: boolean;
  /** ID eines lokal gespeicherten Fotos (IndexedDB) */
  photoId: string | null;
  photoFocusX: number;
  photoFocusY: number;
  note: string;
  /** Per Drag & Drop verschobene/skalierte Motive dieser Seite */
  motifEdits: Record<string, MotifEdit>;
  /** Layout „Stadtplan“: Karte, Stil, Ausschnitt und Route */
  cityMap?: CityMapSettings;
  /** Eigenes Seitenformat dieses Tages (fehlt = Projektformat) */
  format?: PageFormat;
  /** Layout „Pinnwand“: selbst gezogene rote Schnüre */
  pinboard?: PinboardSettings;
  /** Von Hand verschobene Elemente der anderen Layouts (beim Layoutwechsel aufgehoben, damit nichts verloren geht) */
  layoutEdits?: Partial<Record<LayoutId, Record<string, MotifEdit>>>;
  /** Farbpalette und eigene Farben der anderen Layouts (beim Layoutwechsel aufgehoben) */
  layoutPalettes?: Partial<Record<LayoutId, LayoutPalette>>;
  /** Eigene Texte je Layout: Kennung des Layout-Texts (ursprünglicher Text + Vorkommen, z. B. „€ 9,90#0“) → eigener Wert */
  texts?: Partial<Record<LayoutId, Record<string, string>>>;
  /** Benannte Design-Varianten dieses Tages. Die Designfelder oben sind die Arbeitskopie des aktiven Designs. */
  designs?: RowDesign[];
  activeDesignId?: string;
}

// ---------- Design-Varianten pro Tag ----------

/** Felder, die zum Design einer Seite gehören. Inhalte (Ort, Datum, Untertitel, Koordinaten, Notiz) gehören zum Tag. */
export const DESIGN_KEYS = [
  'layout', 'palette', 'colors', 'fontSet', 'seed', 'motifs', 'suggested', 'motifEdits', 'cityMap',
  'mapZoom', 'showMap', 'showCoords', 'photoId', 'photoFocusX', 'photoFocusY', 'format', 'pinboard', 'layoutEdits', 'layoutPalettes', 'texts',
] as const;
/** Designfelder, die fehlen dürfen (fehlt = Standard) */
const OPTIONAL_DESIGN_KEYS: readonly string[] = ['cityMap', 'format', 'pinboard', 'layoutEdits', 'layoutPalettes', 'texts'];
export type DesignKey = (typeof DESIGN_KEYS)[number];
export type DesignData = Pick<Row, DesignKey>;

export interface RowDesign {
  id: string;
  name: string;
  /** ISO-Zeitpunkt der letzten Übernahme */
  updated: string;
  data: DesignData;
}

function clone<T>(v: T): T {
  return v === undefined ? v : JSON.parse(JSON.stringify(v));
}

/** Tiefe Kopie aller Designfelder einer Zeile (fehlende optionale Felder bleiben weg). */
export function designDataOf(r: Row): DesignData {
  const d: Partial<Record<DesignKey, unknown>> = {};
  for (const k of DESIGN_KEYS) if (r[k] !== undefined) d[k] = clone(r[k]);
  return d as DesignData;
}

/** Alle Designs einer Zeile (legt beim ersten Zugriff „Standard“ aus dem aktuellen Stand an). */
export function designsOf(r: Row): RowDesign[] {
  if (!r.designs?.length) {
    const d: RowDesign = { id: newId(), name: 'Standard', updated: new Date().toISOString(), data: designDataOf(r) };
    r.designs = [d];
    r.activeDesignId = d.id;
  }
  if (!r.designs.some((d) => d.id === r.activeDesignId)) r.activeDesignId = r.designs[0].id;
  return r.designs;
}

/** Das gerade aktive Design einer Zeile. */
export function activeDesign(r: Row): RowDesign {
  return designsOf(r).find((d) => d.id === r.activeDesignId)!;
}

/** Schreibt die Arbeitskopie (Felder der Zeile) in das aktive Design zurück. */
export function syncActiveDesign(r: Row): void {
  const d = activeDesign(r);
  const data = designDataOf(r);
  if (JSON.stringify(data) !== JSON.stringify(d.data)) {
    d.data = data;
    d.updated = new Date().toISOString();
  }
}

/** Arbeitskopien aller Zeilen in ihre aktiven Designs übernehmen (vor dem Speichern). */
export function syncAllDesigns(p: Project): void {
  for (const r of p.rows) syncActiveDesign(r);
}

/** Übernimmt ein gespeichertes Design in die Arbeitskopie der Zeile. */
export function applyDesign(r: Row, d: RowDesign): void {
  const data = clone(d.data) as any;
  for (const k of DESIGN_KEYS) {
    if (k in data) (r as any)[k] = data[k];
    else if (OPTIONAL_DESIGN_KEYS.includes(k)) delete (r as any)[k];
  }
  r.activeDesignId = d.id;
}

/**
 * Layout einer Zeile wechseln, ohne Handarbeit zu verlieren: Die Anpassungen (motifEdits) und die Farbpalette des
 * bisherigen Layouts werden aufgehoben (layoutEdits, layoutPalettes), die des neuen Layouts – falls vorhanden –
 * wiederhergestellt. Hat das neue Layout noch keine eigene Palette, bleibt die aktuelle.
 */
export function switchLayout(r: Row, to: LayoutId): void {
  if (r.layout === to) return;
  const stash = { ...(r.layoutEdits ?? {}) };
  if (Object.keys(r.motifEdits ?? {}).length) stash[r.layout] = r.motifEdits;
  else delete stash[r.layout];
  r.motifEdits = stash[to] ?? {};
  delete stash[to];
  if (Object.keys(stash).length) r.layoutEdits = stash;
  else delete r.layoutEdits;

  const pals = { ...(r.layoutPalettes ?? {}) };
  pals[r.layout] = { palette: r.palette, colors: r.colors ?? {} };
  const next = pals[to];
  if (next) {
    r.palette = next.palette;
    r.colors = next.colors;
  }
  delete pals[to];
  r.layoutPalettes = pals;
  r.layout = to;
}

/** Wird ein Foto noch von irgendeiner Zeile oder einem Design benutzt? */
export function photoInUse(p: Project, id: string): boolean {
  return p.rows.some((r) => r.photoId === id || (r.designs ?? []).some((d) => d.data.photoId === id));
}

/** Eindeutiger Designname innerhalb einer Zeile („Name“, „Name 2“, …). */
export function uniqueDesignName(r: Row, name: string, exceptId?: string): string {
  const base = name.trim() || 'Design';
  const taken = new Set(designsOf(r).filter((d) => d.id !== exceptId).map((d) => d.name.toLowerCase()));
  if (!taken.has(base.toLowerCase())) return base;
  for (let i = 2; ; i++) if (!taken.has(`${base} ${i}`.toLowerCase())) return `${base} ${i}`;
}

export interface OverviewSettings {
  title: string;
  subtitle: string;
  palette: PaletteId;
  colors: Partial<Colors>;
  fontSet: FontSetId;
  seed: number;
  mapZoom: MapZoom;
  showMotifs: boolean;
  motifEdits: Record<string, MotifEdit>;
  /** Eigenes Seitenformat der Übersicht (fehlt = Projektformat) */
  format?: PageFormat;
  /** Eigene Texte der Übersichtsseite (Kennung → eigener Wert) */
  texts?: Record<string, string>;
  /** Historische Karte als Grundlage (ID aus citymaps/regions.ts; fehlt = schlichte Umrisskarte) */
  mapType?: string;
  /** Kartenstil der historischen Karte (fehlt = Kupferstich) */
  mapStyle?: MapStyle;
  /** An- und Abreiseweg, der von außerhalb in die Karte führt (ID aus data/approach.ts; fehlt = keiner) */
  approach?: string;
  /** Stationen, die auf der Karte fehlen (Zeilen-IDs; in der Legende stehen sie weiter) */
  hidden?: string[];
  /** Motiv der Unterkunft auf der Karte (fehlt = Villa) */
  homeIcon?: string;
  /** Eigenes Motiv je Station auf Karte und Legende (Zeilen-ID → Motiv-ID; fehlt = Hauptmotiv der Zeile) */
  icons?: Record<string, string>;
}

/** Erfolge (Abzeichen) und die zugehörige Fotobuch-Seite */
export interface AchievementSettings {
  title: string;
  subtitle: string;
  style: BadgeStyle;
  /** Goldener Schein hinter freigeschalteten Erfolgen */
  glow: boolean;
  /** Erfolge-Seite beim ZIP-Export mitnehmen */
  showPage: boolean;
  palette: PaletteId;
  colors: Partial<Colors>;
  fontSet: FontSetId;
  items: Achievement[];
  /** Eigenes Seitenformat der Erfolge-Seite (fehlt = Projektformat) */
  format?: PageFormat;
}

/** Erfolge-Seite mit den Abzeichen der Beispielreise. */
export function defaultAchievementSettings(): AchievementSettings {
  return {
    title: 'Erfolge',
    subtitle: 'Freigeschaltet in Ligurien & Toskana',
    style: 'buchmalerei',
    glow: true,
    showPage: true,
    palette: 'noir',
    colors: {},
    fontSet: 'elegant',
    items: defaultAchievements(),
  };
}

export const PROJECT_VERSION = 3;

export interface Project {
  /** 1 = alte Version (alle Tabellen-Motive in einer Liste), 2 = sichtbare Motive + Vorschläge, 3 = Design-Varianten pro Tag */
  version: number;
  /** Projektname (Name des Projektordners) */
  name: string;
  format: PageFormat;
  paperTexture: boolean;
  overview: OverviewSettings;
  achievements: AchievementSettings;
  rows: Row[];
  /** Motiv-Studio: einzelnes Motiv oder Abzeichen mit eigenen Farben und Texten (fehlt = noch nie geöffnet) */
  studio?: StudioSettings;
  /** Eigene Motive aus hochgeladenen Bildern (PNG/JPG); das Bild liegt wie Fotos unter derselben id (fehlt = keine) */
  customMotifs?: CustomMotif[];
  /** Eigene Layouts aus hochgeladenen Bildern (PNG/JPG/SVG); das Bild liegt wie Fotos unter derselben id (fehlt = keine) */
  customLayouts?: CustomLayout[];
}

/** Stellen eines eigenen Layouts, an die Inhalte gesetzt werden (Namen der Platzhalter in der SVG-Datei) */
export const LAYOUT_SLOTS = ['titel', 'untertitel', 'tag', 'datum', 'koordinaten', 'motiv', 'foto', 'karte'] as const;
export type LayoutSlot = (typeof LAYOUT_SLOTS)[number];

/** Platzhalter im Bild: Anteile (0–1) von Breite/Höhe des Bilds; optional Farbe und Ausrichtung eines SVG-Texts */
export interface SlotBox {
  x: number;
  y: number;
  w: number;
  h: number;
  color?: string;
  align?: 'left' | 'center' | 'right';
}

/** Ein eigenes Layout: Bild als Hintergrund bzw. Rahmen, darauf Titel, Motive, Foto und Karte. */
export interface CustomLayout {
  /** beginnt immer mit „eigen_layout_“ */
  id: CustomLayoutId;
  name: string;
  kind: 'raster' | 'svg';
  /** Seitenverhältnis des Bilds (Breite / Höhe) – damit die Seite auch vor dem Laden des Bilds richtig aufgebaut ist */
  aspect: number;
  /** füllen = Seite inkl. Beschnitt bedecken (Ränder werden abgeschnitten), einpassen = ganz sichtbar im Endformat */
  fit: 'cover' | 'contain';
  /** Foto des Tages ganzseitig unter das Bild legen (für Rahmen mit durchsichtigen Stellen) */
  photoUnder?: boolean;
  /** erkannte Platzhalter (nur SVG); „motiv“ kann mehrfach vorkommen (motiv-1, motiv-2 …) */
  slots?: Partial<Record<LayoutSlot, SlotBox[]>>;
}

export const isCustomLayoutId = (id: string): id is CustomLayoutId => id.startsWith('eigen_layout_');

/** Eigene Layouts aus einer Datei prüfen; ungültige oder doppelte Einträge werden übersprungen. */
export function normalizeCustomLayouts(raw: unknown): CustomLayout[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const out: CustomLayout[] = [];
  const num = (v: unknown, lo: number, hi: number): number | null => (typeof v === 'number' && Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : null);
  for (const l of raw) {
    if (!l || typeof l !== 'object') continue;
    const o = l as Record<string, unknown>;
    if (typeof o.id !== 'string' || !isCustomLayoutId(o.id) || seen.has(o.id)) continue;
    seen.add(o.id);
    const slots: Partial<Record<LayoutSlot, SlotBox[]>> = {};
    if (o.slots && typeof o.slots === 'object') {
      for (const k of LAYOUT_SLOTS) {
        const list = (o.slots as Record<string, unknown>)[k];
        if (!Array.isArray(list)) continue;
        const boxes: SlotBox[] = [];
        for (const b of list) {
          if (!b || typeof b !== 'object') continue;
          const bb = b as Record<string, unknown>;
          const x = num(bb.x, -1, 2), y = num(bb.y, -1, 2), w = num(bb.w, 0, 3), h = num(bb.h, 0, 3);
          if (x == null || y == null || !w || !h) continue;
          const box: SlotBox = { x, y, w, h };
          if (typeof bb.color === 'string' && /^#[0-9a-f]{3,8}$/i.test(bb.color)) box.color = bb.color;
          if (bb.align === 'left' || bb.align === 'center' || bb.align === 'right') box.align = bb.align;
          boxes.push(box);
        }
        if (boxes.length) slots[k] = boxes;
      }
    }
    const c: CustomLayout = {
      id: o.id, name: typeof o.name === 'string' && o.name.trim() ? o.name.trim() : 'Eigenes Layout',
      kind: o.kind === 'svg' ? 'svg' : 'raster', aspect: num(o.aspect, 0.05, 20) ?? 4 / 3, fit: o.fit === 'contain' ? 'contain' : 'cover',
    };
    if (o.photoUnder === true) c.photoUnder = true;
    if (Object.keys(slots).length) c.slots = slots;
    out.push(c);
  }
  return out;
}

/** Ist das eine bekannte Layout-ID? (eigene Layouts gelten immer als bekannt – sie werden erst nach dem Laden eingetragen) */
export const isLayoutId = (k: string): k is LayoutId => LAYOUTS.some((l) => l.id === k) || isCustomLayoutId(k);

/** Ein eigenes Motiv aus einem hochgeladenen Bild. Im Projektordner liegt das Bild unter eigene-motive/. */
export interface CustomMotif {
  /** beginnt immer mit „eigen_“ (unterscheidet eigene von mitgelieferten Motiven) */
  id: string;
  name: string;
}

/** Liste eigener Motive aus einer Datei prüfen; ungültige oder doppelte Einträge werden übersprungen. */
export function normalizeCustomMotifs(raw: unknown): CustomMotif[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const out: CustomMotif[] = [];
  for (const m of raw) {
    if (!m || typeof m !== 'object') continue;
    const { id, name } = m as { id?: unknown; name?: unknown };
    if (typeof id !== 'string' || !id.startsWith('eigen_') || seen.has(id)) continue;
    seen.add(id);
    out.push({ id, name: typeof name === 'string' && name.trim() ? name.trim() : 'Eigenes Motiv' });
  }
  return out;
}

// ---------- Motiv-Studio ----------

/** Seitenverhältnisse des Studio-Bilds */
export type StudioRatio = '1:1' | '4:3' | '3:4' | '16:9' | '9:16';
export const STUDIO_RATIOS: StudioRatio[] = ['1:1', '4:3', '3:4', '16:9', '9:16'];

/** Ein eigener Text auf dem Studio-Bild (Lage, Größe und Drehung stehen in StudioSettings.edits) */
export interface StudioText {
  id: string;
  text: string;
  /** Schrift (ID aus STUDIO_FONTS in render/layouts/studio.ts) */
  font: string;
  color: string;
  /** Schriftgröße in % der kürzeren Bildkante */
  size: number;
}

export interface StudioSettings {
  /** Gezeigtes Element: ein Motiv der Bibliothek oder ein Erfolg (Abzeichen) des Projekts */
  item: { kind: 'motif' | 'badge'; id: string };
  palette: PaletteId;
  colors: Partial<Colors>;
  /** Abzeichen: Stil und Tönung (fehlt = wie auf der Erfolge-Seite bzw. beim Erfolg) */
  badgeStyle?: BadgeStyle;
  badgeTint?: BadgeTint;
  background: 'palette' | 'white' | 'transparent';
  ratio: StudioRatio;
  texts: StudioText[];
  /** Verschieben, Drehen, Skalieren (wie motifEdits der Seiten) */
  edits: Record<string, MotifEdit>;
  /** Download: Pixel der längeren Kante und Dateityp */
  sizePx: number;
  fileType: 'png' | 'jpg';
}

export const STUDIO_SIZES = [512, 1024, 2048, 3000, 4096];

export function defaultStudio(): StudioSettings {
  return {
    item: { kind: 'motif', id: 'lanterna' }, palette: 'meer', colors: {}, background: 'palette', ratio: '1:1',
    texts: [], edits: {}, sizePx: 2048, fileType: 'png',
  };
}

/** Einstellungen des Motiv-Studios (beim ersten Öffnen angelegt). */
export function studioOf(p: Project): StudioSettings {
  return (p.studio ??= defaultStudio());
}

/** Objekt mit beliebigen Feldern (für das Prüfen von Dateiinhalten) */
type Loose = Record<string, unknown>;
const isLoose = (v: unknown): v is Loose => !!v && typeof v === 'object' && !Array.isArray(v);

/** Studio-Einstellungen aus einer Datei prüfen; fehlende oder kaputte Werte werden ersetzt. */
export function normalizeStudio(raw: unknown): StudioSettings | undefined {
  if (!isLoose(raw)) return undefined;
  const d = defaultStudio();
  const it = raw.item;
  const item: StudioSettings['item'] = isLoose(it) && (it.kind === 'motif' || it.kind === 'badge') && typeof it.id === 'string' ? { kind: it.kind, id: it.id } : d.item;
  const texts: StudioText[] = Array.isArray(raw.texts)
    ? raw.texts.filter((t): t is Loose => isLoose(t) && typeof t.text === 'string').map((t) => ({
      id: typeof t.id === 'string' ? t.id : newId(),
      text: t.text as string,
      font: typeof t.font === 'string' ? t.font : 'playfair',
      color: typeof t.color === 'string' ? t.color : '#1d3557',
      size: typeof t.size === 'number' && Number.isFinite(t.size) ? Math.max(2, Math.min(60, t.size)) : 10,
    }))
    : [];
  const bg = raw.background;
  const ratio = raw.ratio;
  const out: StudioSettings = {
    item,
    palette: typeof raw.palette === 'string' ? (raw.palette as PaletteId) : d.palette,
    colors: isLoose(raw.colors) ? (raw.colors as Partial<Colors>) : {},
    background: bg === 'palette' || bg === 'white' || bg === 'transparent' ? bg : d.background,
    ratio: STUDIO_RATIOS.includes(ratio as StudioRatio) ? (ratio as StudioRatio) : d.ratio,
    texts,
    edits: isLoose(raw.edits) ? (raw.edits as Record<string, MotifEdit>) : {},
    sizePx: typeof raw.sizePx === 'number' && Number.isFinite(raw.sizePx) ? Math.max(128, Math.min(8192, Math.round(raw.sizePx))) : d.sizePx,
    fileType: raw.fileType === 'jpg' ? 'jpg' : 'png',
  };
  if (typeof raw.badgeStyle === 'string') out.badgeStyle = raw.badgeStyle as BadgeStyle;
  if (typeof raw.badgeTint === 'string') out.badgeTint = raw.badgeTint as BadgeTint;
  return out;
}

/** Bildformat des Studios: längere Kante 10 cm, ohne Beschnitt. */
export function studioFormat(st: StudioSettings): PageFormat {
  const [a, b] = st.ratio.split(':').map(Number);
  const long = 10;
  const w = a >= b ? long : (long * a) / b, h = a >= b ? (long * b) / a : long;
  return { presetId: 'studio', widthCm: w, heightCm: h, spread: false, bleedMm: 0, safeMm: 0, spreadTextSide: 'right' };
}

let idCounter = 0;
/** Eindeutige ID für Zeilen, Designs und Fotos (Zeit + Zähler + Zufall). */
export function newId(): string {
  idCounter++;
  return `r${Date.now().toString(36)}${idCounter.toString(36)}${Math.floor(Math.random() * 1e6).toString(36)}`;
}

/** Neue Varianten-Nummer für „Neu würfeln“. */
export function randomSeed(): number {
  return Math.floor(Math.random() * 1_000_000);
}

function row(p: Partial<Row> & Pick<Row, 'day' | 'place' | 'subtitle' | 'motifs' | 'layout' | 'palette'>): Row {
  return {
    id: newId(),
    date: '',
    country: 'Italien',
    region: '',
    lat: null,
    lon: null,
    suggested: [],
    colors: {},
    fontSet: 'elegant',
    seed: 1000 + p.day * 37 + p.place.length,
    mergeWithPrev: false,
    mapZoom: 'region',
    showMap: true,
    showCoords: true,
    photoId: null,
    photoFocusX: 0.5,
    photoFocusY: 0.5,
    note: '',
    motifEdits: {},
    ...p,
  };
}

/** Vorausgefüllter Reiseplan: Ligurien & Toskana, 11 Tage. [ORT] = bitte noch eintragen. */
export function defaultRows(): Row[] {
  return [
    row({ day: 1, place: 'Anreise', subtitle: 'Mit dem Auto nach Italien', motifs: ['auto', 'serpentinen', 'schild_italia'], suggested: ['kompass', 'kamera', 'pin', 'fiat500'], layout: 'roadtrip', palette: 'olive', fontSet: 'modern', mapZoom: 'land', region: 'Toskana', lat: 44.3154, lon: 9.9958, note: 'Unterkunft: Bagnone (Lunigiana), Anreise über den Brenner' }),
    row({ day: 2, place: 'La Spezia', subtitle: 'Stadt am Golf der Poeten', motifs: ['hafen', 'leuchtturm', 'palme'], suggested: ['fassade', 'boot', 'wellen', 'zitrone'], layout: 'postkarte', palette: 'meer', region: 'Ligurien', lat: 44.1025, lon: 9.8241 }),
    row({ day: 3, place: 'Cinque Terre', subtitle: 'Wanderung durch die fünf Dörfer', motifs: ['haeuser_steilkueste', 'wanderweg', 'wanderschuh'], suggested: ['weinterrassen', 'zug', 'boot', 'trauben'], layout: 'skizzenbuch', palette: 'bunt', fontSet: 'verspielt', region: 'Ligurien', lat: 44.135, lon: 9.6834, note: 'Koordinaten: Vernazza' }),
    row({ day: 4, place: 'Pool-Tag', subtitle: 'Einfach mal entspannen', motifs: ['pool', 'liegestuhl', 'sonnenschirm', 'sonnenbrille'], suggested: ['drink', 'sonne', 'gelato', 'zitrone'], layout: 'grosseZahl', palette: 'zitrone', fontSet: 'modern', region: 'Toskana', lat: 44.3154, lon: 9.9958, note: 'Unterkunft: Bagnone' }),
    row({ day: 5, place: 'Carrara', subtitle: 'Marmor-Steinbrüche', motifs: ['steinbruch', 'marmorblock', 'hammer_meissel', 'skulptur'], suggested: ['ape'], layout: 'stempel', palette: 'marmor', region: 'Toskana', lat: 44.0793, lon: 10.0977 }),
    row({ day: 5, place: 'Lucca', subtitle: 'Mittelalterliche Toskana-Stadt', motifs: ['torre_guinigi', 'stadtmauer', 'fahrrad'], suggested: ['anfiteatro', 'turm_pisa', 'gelato', 'zypresse'], layout: 'editorial', palette: 'terracotta', region: 'Toskana', lat: 43.8429, lon: 10.5027 }),
    row({ day: 6, place: 'Fluss & Joggen', subtitle: 'Morgenlauf und Flussbaden', motifs: ['fluss_steine'], suggested: ['laufschuh', 'sonnenaufgang', 'schwimmer'], layout: 'fotoBanner', palette: 'meer', fontSet: 'modern', region: 'Toskana', lat: 44.3154, lon: 9.9958, note: 'Fluss bei Bagnone' }),
    row({ day: 7, place: 'Krimidinner', subtitle: "Wer war's?", motifs: ['fingerabdruck', 'lupe', 'kerzenleuchter'], suggested: ['weinglas', 'fragezeichen', 'maske', 'kristallkugel', 'tarotkarten', 'mond_sterne', 'raeucherstaebchen', 'esoterik_laden'], layout: 'krimi', palette: 'noir', region: 'Toskana', lat: 44.3154, lon: 9.9958, note: 'Unterkunft: Bagnone', showMap: false }),
    row({ day: 8, place: 'Genua', subtitle: 'Hafenstadt mit Aquarium', motifs: ['qualle', 'lanterna', 'fisch', 'delfin'], suggested: ['kathedrale', 'porta_soprana', 'castello', 'altstadt_gasse', 'dudelsackspieler', 'pesto_moerser', 'hafen'], layout: 'unterwasser', palette: 'unterwasser', region: 'Ligurien', lat: 44.4056, lon: 8.9463 }),
    row({ day: 9, place: 'Klamm', subtitle: 'Flusswanderung durch die Schlucht', motifs: ['felsschlucht', 'wasserfall', 'haengebruecke'], suggested: ['wanderstoecke', 'wanderschuh'], layout: 'skizzenbuch', palette: 'olive', fontSet: 'verspielt', region: 'Toskana', lat: 44.3687, lon: 9.8437, note: 'Klamm: Stretti di Giaredo bei Pontremoli' }),
    row({ day: 10, place: 'Kiesstrand', subtitle: 'Wanderung ans Meer', motifs: ['steinmaennchen', 'wellen', 'strandtuch'], suggested: ['bucht', 'kiesel', 'sonnenbrille'], layout: 'editorial', palette: 'meer', region: 'Ligurien', lat: 44.0666, lon: 9.7965, note: 'Kiesstrand: Spiaggia del Persico' }),
    row({ day: 11, place: 'Abreise', subtitle: 'Arrivederci Italia', motifs: ['auto_heim', 'sonnenuntergang', 'koffer'], suggested: ['schild_arrivederci', 'kamera', 'moka', 'chianti'], layout: 'roadtrip', palette: 'terracotta', fontSet: 'modern', mapZoom: 'land', region: 'Toskana', lat: 44.3154, lon: 9.9958, note: 'Rückreise über den Brenner' }),
  ];
}

/** Neues Projekt mit der vorausgefüllten Beispielreise. */
export function defaultProject(): Project {
  const rows = withExampleDesigns(defaultRows());
  return {
    version: PROJECT_VERSION,
    name: '',
    format: { ...DEFAULT_FORMAT },
    paperTexture: true,
    overview: {
      title: 'Unsere Reise',
      subtitle: 'Ligurien & Toskana · 11 Tage',
      palette: 'meer',
      colors: {},
      fontSet: 'elegant',
      seed: 4711,
      mapZoom: 'auto',
      showMotifs: true,
      motifEdits: {},
      approach: 'brenner',
      // der Kiesstrand liegt dicht bei La Spezia – der Übersicht zuliebe nur in der Legende
      hidden: rows.filter((r) => r.place === 'Kiesstrand').map((r) => r.id),
    },
    achievements: defaultAchievementSettings(),
    rows,
  };
}

/** Leere Zeile für einen neuen Tag (Standardwerte, noch ohne Ort und Motive). */
export function emptyRow(day: number): Row {
  return row({ day, place: '', subtitle: '', motifs: [], layout: 'postkarte', palette: 'meer' });
}

/** Neues Projekt ohne Beispielreise: ein leerer Tag, Übersicht ohne Untertitel, keine Erfolge. */
export function emptyProject(): Project {
  const p = defaultProject();
  p.overview.title = 'Meine Reise';
  p.overview.subtitle = '';
  delete p.overview.approach;
  delete p.overview.hidden;
  p.achievements.subtitle = '';
  p.achievements.items = [];
  p.rows = [emptyRow(1)];
  return p;
}

/** Beispiel für Design-Varianten: Krimidinner als Noir-Akte und als Ermittler-Pinnwand. */
function withExampleDesigns(rows: Row[]): Row[] {
  const krimi = rows.find((r) => r.layout === 'krimi');
  if (krimi) {
    const [first] = designsOf(krimi);
    first.name = 'Noir-Akte';
    krimi.designs!.push({ id: newId(), name: 'Pinnwand', updated: first.updated, data: { ...designDataOf(krimi), layout: 'pinnwand', seed: krimi.seed + 3 } });
  }
  return rows;
}

// ---------- Seiten aus Zeilen bilden ----------

export interface DayPage {
  kind: 'day';
  rows: Row[];
}
export interface OverviewPage {
  kind: 'overview';
}
export interface MotifSheetPage {
  kind: 'motifs';
}
export interface AchievementsPage {
  kind: 'achievements';
}
/** Motiv-Studio (gehört nicht zum Fotobuch) */
export interface StudioPage {
  kind: 'studio';
}
export type Page = DayPage | OverviewPage | MotifSheetPage | AchievementsPage | StudioPage;

/** Format einer Seite: eigenes Format (erste Zeile, Übersicht bzw. Erfolge) oder das Projektformat. */
export function pageFormat(page: Page, p: Project): PageFormat {
  if (page.kind === 'day') return page.rows[0]?.format ?? p.format;
  if (page.kind === 'overview') return p.overview.format ?? p.format;
  if (page.kind === 'achievements') return p.achievements.format ?? p.format;
  if (page.kind === 'studio') return studioFormat(studioOf(p));
  return p.format;
}

/** Seiten des Fotobuchs: Übersicht, je Zeile eine Seite (zusammengefasste Zeilen teilen sich eine), Erfolge-Seite. */
export function buildPages(p: Project): Page[] {
  const pages: Page[] = [{ kind: 'overview' }];
  let cur: DayPage | null = null;
  for (const r of p.rows) {
    if (cur && r.mergeWithPrev) cur.rows.push(r);
    else {
      cur = { kind: 'day', rows: [r] };
      pages.push(cur);
    }
  }
  if (p.achievements?.showPage && p.achievements.items.length) pages.push({ kind: 'achievements' });
  return pages;
}

// ---------- Speichern / Laden ----------

const STORAGE_KEY = 'cartolina.projekt.v1';

/** Notfall-Kopie des Projekts im Browser (localStorage). Liefert false, wenn der Speicher voll ist. */
export function saveLocal(p: Project): boolean {
  try {
    syncAllDesigns(p);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(p));
    return true;
  } catch (e) {
    console.warn('Speichern im Browser nicht möglich:', e);
    return false;
  }
}

/** Projekt aus der Notfall-Kopie im Browser laden (null, wenn keine vorhanden oder unlesbar). */
export function loadLocal(): Project | null {
  try {
    const s = localStorage.getItem(STORAGE_KEY);
    if (!s) return null;
    return normalizeProject(JSON.parse(s));
  } catch (e) {
    console.warn('Gespeicherter Stand nicht lesbar:', e);
    return null;
  }
}

/** Füllt fehlende Felder auf (z. B. bei älteren oder importierten Dateien). */
export function normalizeProject(raw: any): Project {
  const d = defaultProject();
  if (!raw || typeof raw !== 'object' || !Array.isArray(raw.rows)) throw new Error('Keine gültige Reiseplan-Datei.');
  const rows: Row[] = raw.rows.map((r: any) => {
    const base = row({
      day: Number(r.day) || 1,
      place: String(r.place ?? ''),
      subtitle: String(r.subtitle ?? ''),
      motifs: Array.isArray(r.motifs) ? r.motifs.map(String) : [],
      layout: r.layout ?? 'postkarte',
      palette: r.palette ?? 'meer',
    });
    const out = {
      ...base, ...r, id: typeof r.id === 'string' ? r.id : newId(), colors: r.colors ?? {}, motifEdits: r.motifEdits ?? {},
      // bereinigte Werte statt der Rohwerte aus der Datei (z. B. „7“ als Text oder Zahlen in der Motivliste)
      day: base.day, place: base.place, subtitle: base.subtitle, motifs: base.motifs, layout: base.layout, palette: base.palette,
      suggested: Array.isArray(r.suggested) ? r.suggested.map(String) : [],
      designs: normalizeDesigns(r.designs),
    } as Row;
    if (out.format) out.format = normalizeFormat(out.format);
    else delete out.format;
    const pb = normalizePinboard(out.pinboard);
    if (pb) out.pinboard = pb;
    else delete out.pinboard;
    const le = normalizeLayoutEdits(out.layoutEdits);
    if (le) out.layoutEdits = le;
    else delete out.layoutEdits;
    const lp = normalizeLayoutPalettes(out.layoutPalettes);
    if (lp) out.layoutPalettes = lp;
    else delete out.layoutPalettes;
    const lt = normalizeLayoutTexts(out.texts);
    if (lt) out.texts = lt;
    else delete out.texts;
    designsOf(out);
    return out;
  });
  return {
    version: typeof raw.version === 'number' ? raw.version : 1,
    name: typeof raw.name === 'string' ? raw.name : '',
    format: normalizeFormat(raw.format),
    paperTexture: raw.paperTexture ?? true,
    overview: withMapType(withTexts(withFormat({ ...d.overview, approach: undefined, hidden: undefined, ...(raw.overview ?? {}) }))),
    achievements: normalizeAchievements(raw.achievements, d.achievements),
    rows,
    ...(normalizeStudio(raw.studio) ? { studio: normalizeStudio(raw.studio) } : {}),
    ...(normalizeCustomMotifs(raw.customMotifs).length ? { customMotifs: normalizeCustomMotifs(raw.customMotifs) } : {}),
    ...(normalizeCustomLayouts(raw.customLayouts).length ? { customLayouts: normalizeCustomLayouts(raw.customLayouts) } : {}),
  };
}

/** Liste gespeicherter Designs prüfen; ungültige Einträge werden übersprungen. */
export function normalizeDesigns(raw: any): RowDesign[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  const out: RowDesign[] = [];
  for (const d of raw) {
    if (!d || typeof d !== 'object' || !d.data || typeof d.data !== 'object') continue;
    out.push({
      id: typeof d.id === 'string' && d.id ? d.id : newId(),
      name: String(d.name ?? '').trim() || 'Design',
      updated: typeof d.updated === 'string' ? d.updated : new Date().toISOString(),
      data: normalizeDesignData(d.data),
    });
  }
  return out.length ? out : undefined;
}

/** Füllt fehlende Designfelder mit Standardwerten auf. */
export function normalizeDesignData(raw: any): DesignData {
  const base = row({ day: 1, place: '', subtitle: '', motifs: [], layout: 'postkarte', palette: 'meer' });
  const d: any = designDataOf(base);
  for (const k of DESIGN_KEYS) if (raw[k] !== undefined && raw[k] !== null) d[k] = clone(raw[k]);
  if (raw.photoId === null) d.photoId = null;
  if (!Array.isArray(d.motifs)) d.motifs = [];
  if (!Array.isArray(d.suggested)) d.suggested = [];
  d.motifs = d.motifs.map(String);
  d.suggested = d.suggested.map(String);
  if (typeof d.colors !== 'object' || !d.colors) d.colors = {};
  if (typeof d.motifEdits !== 'object' || !d.motifEdits) d.motifEdits = {};
  if (d.format) d.format = normalizeFormat(d.format);
  if (d.pinboard) d.pinboard = normalizePinboard(d.pinboard);
  if (!d.pinboard) delete d.pinboard;
  d.layoutEdits = normalizeLayoutEdits(d.layoutEdits);
  if (!d.layoutEdits) delete d.layoutEdits;
  d.layoutPalettes = normalizeLayoutPalettes(d.layoutPalettes);
  if (!d.layoutPalettes) delete d.layoutPalettes;
  d.texts = normalizeLayoutTexts(d.texts);
  if (!d.texts) delete d.texts;
  return d;
}

/** Aufgehobene Anpassungen anderer Layouts prüfen; leere oder ungültige Einträge entfallen. */
export function normalizeLayoutEdits(raw: unknown): Row['layoutEdits'] | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined;
  const out: Row['layoutEdits'] = {};
  for (const [k, v] of Object.entries(raw)) {
    if (!isLayoutId(k) || !v || typeof v !== 'object' || Array.isArray(v) || !Object.keys(v).length) continue;
    out[k as LayoutId] = v as Record<string, MotifEdit>;
  }
  return Object.keys(out).length ? out : undefined;
}

/** Aufgehobene Paletten anderer Layouts prüfen; Einträge ohne gültige Palette entfallen. */
export function normalizeLayoutPalettes(raw: unknown): Row['layoutPalettes'] | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined;
  const out: Row['layoutPalettes'] = {};
  for (const [k, entry] of Object.entries(raw)) {
    const v = entry as { palette?: unknown; colors?: unknown } | null;
    if (!isLayoutId(k) || !v || typeof v !== 'object' || typeof v.palette !== 'string') continue;
    out[k as LayoutId] = { palette: v.palette as PaletteId, colors: v.colors && typeof v.colors === 'object' && !Array.isArray(v.colors) ? v.colors as Partial<Colors> : {} };
  }
  return Object.keys(out).length ? out : undefined;
}

/** Eigene Texte (Kennung → Wert) prüfen; nur nicht leere Zeichenketten bleiben. */
export function normalizeTexts(raw: unknown): Record<string, string> | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined;
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(raw)) if (typeof v === 'string' && v !== '') out[k] = v;
  return Object.keys(out).length ? out : undefined;
}

/** Eigene Texte je Layout prüfen; unbekannte Layouts und leere Einträge entfallen. */
export function normalizeLayoutTexts(raw: unknown): Row['texts'] | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined;
  const out: Row['texts'] = {};
  for (const [k, v] of Object.entries(raw)) {
    const t = normalizeTexts(v);
    if (t && isLayoutId(k)) out[k as LayoutId] = t;
  }
  return Object.keys(out).length ? out : undefined;
}

/** Übersicht: ungültige Angaben zur historischen Karte entfernen (unbekannte Karten zeigt die App schlicht). */
function withMapType(o: OverviewSettings): OverviewSettings {
  if (typeof o.mapType !== 'string' || !o.mapType) delete o.mapType;
  if (typeof o.mapStyle !== 'string' || !o.mapStyle) delete o.mapStyle;
  if (typeof o.approach !== 'string' || !o.approach) delete o.approach;
  if (typeof o.homeIcon !== 'string' || !o.homeIcon) delete o.homeIcon;
  const hidden = Array.isArray(o.hidden) ? o.hidden.filter((x): x is string => typeof x === 'string' && !!x) : [];
  if (hidden.length) o.hidden = hidden;
  else delete o.hidden;
  const icons: Record<string, string> = {};
  if (o.icons && typeof o.icons === 'object') for (const [k, v] of Object.entries(o.icons)) if (typeof v === 'string' && v) icons[k] = v;
  if (Object.keys(icons).length) o.icons = icons;
  else delete o.icons;
  return o;
}

function withTexts<T extends { texts?: Record<string, string> }>(o: T): T {
  const t = normalizeTexts(o.texts);
  if (t) o.texts = t;
  else delete o.texts;
  return o;
}

/** Schnüre der Pinnwand prüfen; Punkte werden auf -0,1 … 1,1 der Seite begrenzt. */
export function normalizePinboard(raw: any): PinboardSettings | undefined {
  if (!raw || !Array.isArray(raw.threads)) return undefined;
  const num = (v: unknown) => (typeof v === 'number' && isFinite(v) ? Math.max(-0.1, Math.min(1.1, v)) : 0.5);
  return {
    threads: raw.threads
      .filter((t: any) => t && Array.isArray(t.points))
      .map((t: any) => ({
        points: t.points.map((p: any) => ({ ...(typeof p?.anchor === 'string' && p.anchor ? { anchor: p.anchor } : {}), u: num(p?.u), v: num(p?.v) })),
      })),
  };
}

function normalizeAchievements(raw: any, d: AchievementSettings): AchievementSettings {
  if (!raw || typeof raw !== 'object') return d;
  const items: Achievement[] = Array.isArray(raw.items)
    ? raw.items.map((a: any): Achievement => ({
        id: typeof a.id === 'string' ? a.id : newId(),
        title: String(a.title ?? ''),
        short: String(a.short ?? ''),
        note: String(a.note ?? ''),
        letter: String(a.letter ?? ''),
        motif: String(a.motif ?? 'sonne'),
        tint: a.tint ?? 'gruen',
        unlocked: a.unlocked !== false,
      }))
    : d.items;
  return withFormat({ ...d, ...raw, colors: raw.colors ?? {}, items });
}

function withFormat<T extends { format?: PageFormat }>(o: T): T {
  if (o.format) o.format = normalizeFormat(o.format);
  else delete o.format;
  return o;
}

// ---------- Hilfen ----------

export function formatCoords(lat: number | null, lon: number | null, digits = 2): string {
  if (lat == null || lon == null) return '';
  const ns = lat >= 0 ? 'N' : 'S';
  const ew = lon >= 0 ? 'E' : 'W';
  return `${Math.abs(lat).toFixed(digits)}° ${ns} · ${Math.abs(lon).toFixed(digits)}° ${ew}`;
}

export function parseCoords(s: string): { lat: number | null; lon: number | null } {
  const t = s.trim();
  if (!t) return { lat: null, lon: null };
  const nums = t.replace(/,(?=\d)/g, '.').match(/-?\d+(?:\.\d+)?/g);
  if (!nums || nums.length < 2) return { lat: null, lon: null };
  let lat = parseFloat(nums[0]);
  let lon = parseFloat(nums[1]);
  if (/S/i.test(t.split(/[·;]/)[0] ?? '')) lat = -Math.abs(lat);
  if (/W\b/i.test(t)) lon = -Math.abs(lon);
  if (Math.abs(lat) > 90 || Math.abs(lon) > 180) return { lat: null, lon: null };
  return { lat, lon };
}

const UMLAUT: Record<string, string> = { ä: 'ae', ö: 'oe', ü: 'ue', Ä: 'Ae', Ö: 'Oe', Ü: 'Ue', ß: 'ss' };

/** Text → Datei- bzw. Ordnername (Umlaute ausgeschrieben, nur Buchstaben, Ziffern und Bindestriche). */
export function slug(s: string): string {
  return s
    .replace(/[äöüÄÖÜß]/g, (c) => UMLAUT[c])
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/&/g, ' ')
    .replace(/[^A-Za-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'Seite';
}

export function pageTitle(rows: Row[]): string {
  const names = rows.map((r) => r.place.trim()).filter(Boolean);
  if (names.length <= 1) return names[0] ?? '';
  return names.slice(0, -1).join(', ') + ' & ' + names[names.length - 1];
}

/** Dateiname einer Seite beim Export, z. B. „Tag03_Cinque-Terre.png“. */
export function pageFileName(page: Page, project: Project): string {
  if (page.kind === 'overview') return `00_${slug(project.overview.title || 'Unsere Reise')}.png`;
  if (page.kind === 'motifs') return 'Motiv-Uebersicht.png';
  if (page.kind === 'studio') return 'Motiv-Studio.png';
  if (page.kind === 'achievements') return `99_${slug(project.achievements.title || 'Erfolge')}.png`;
  const day = page.rows[0].day;
  return `Tag${String(day).padStart(2, '0')}_${slug(page.rows.map((r) => r.place).join(' '))}.png`;
}
