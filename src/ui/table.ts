/**
 * Reiseplan-Tabelle links: Zeilen anzeigen, auswählen, hinzufügen, duplizieren, löschen, sortieren.
 * Methoden der Klasse App (src/ui/app.ts), hier thematisch ausgelagert.
 */
import type { App } from './app';
import { LAYOUTS, newId, parseCoords, randomSeed, activeDesign, photoInUse, type LayoutId, type Row } from '../model';
import { resolveColors, type Colors, type PaletteId } from '../palettes';
import { MOTIF_MAP } from '../motifs/library';
import { drawMotif } from '../motifs/draw';
import { deletePhoto } from '../photos';
import { clear, h, toast } from './dom';

/** Beschriftung der Tabellenfelder für Screenreader */
const TABLE_LABELS = { place: 'Titel / Ort', date: 'Datum', subtitle: 'Untertitel', country: 'Land' } as const;

export const tableMethods = {

  // ------------------------------------------------------------------ Tabelle

  renderTable(this: App): void {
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
          type: 'text', value: r[key], placeholder: ph, 'aria-label': `${TABLE_LABELS[key]} (Tag ${r.day})`,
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
          this.changeLayout(r, sel.value as LayoutId);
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
  },

  /** Auswahl ändern, ohne die Tabelle neu aufzubauen (damit der Cursor im Feld bleibt). */
  selectQuiet(this: App, id: string): void {
    if (!(this.sel.kind === 'row' && this.sel.id === id)) this.selKey = this.hoverKey = null;
    this.sel = { kind: 'row', id };
    this.tableBody.querySelectorAll('tr').forEach((tr) => tr.classList.toggle('selected', tr.getAttribute('data-id') === id));
    this.renderInspector();
    this.requestPreview();
  },

  thumb(this: App, id: string, r: { palette: PaletteId; colors: Partial<Colors> }): string {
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
  },

  // ------------------------------------------------------------------ Zeilen bearbeiten

  insertAt(this: App): number {
    const r = this.selectedRow();
    return r ? this.project.rows.indexOf(r) + 1 : this.project.rows.length;
  },

  addRow(this: App): void {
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
  },

  duplicateRow(this: App): void {
    const r = this.selectedRow();
    if (!r) return toast('Bitte zuerst eine Zeile auswählen.');
    const copy: Row = { ...JSON.parse(JSON.stringify(r)), id: newId(), mergeWithPrev: false, seed: randomSeed() };
    this.project.rows.splice(this.insertAt(), 0, copy);
    this.sel = { kind: 'row', id: copy.id };
    this.changed({ table: true, inspector: true });
  },

  deleteRow(this: App): void {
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
  },

  moveRow(this: App, d: number): void {
    const r = this.selectedRow();
    if (!r) return;
    const rows = this.project.rows;
    const i = rows.indexOf(r), j = i + d;
    if (j < 0 || j >= rows.length) return;
    [rows[i], rows[j]] = [rows[j], rows[i]];
    if (rows[0]) rows[0].mergeWithPrev = false;
    this.changed({ table: true });
  },

  sortByDay(this: App): void {
    this.project.rows = this.project.rows
      .map((r, i) => ({ r, i }))
      .sort((a, b) => a.r.day - b.r.day || a.i - b.i)
      .map((x) => x.r);
    if (this.project.rows[0]) this.project.rows[0].mergeWithPrev = false;
    this.changed({ table: true });
    toast('Nach Tag sortiert.');
  },

  reroll(this: App): void {
    if (!this.confirmResetEdits()) return;
    const r = this.selectedRow();
    if (r) r.seed = randomSeed();
    else if (this.sel.kind === 'overview') this.project.overview.seed = randomSeed();
    this.changed({ inspector: true });
  },

  /** Neue Variante: manuelle Motiv-Positionen passen dann nicht mehr – nachfragen. */
  confirmResetEdits(this: App): boolean {
    const t = this.editsTarget();
    if (!t || !Object.keys(t).length) return true;
    if (!confirm('Auf dieser Seite hast du Elemente von Hand verschoben. Bei einer neuen Variante werden diese Anpassungen zurückgesetzt. Fortfahren?')) return false;
    this.pushUndo(t);
    for (const k of Object.keys(t)) delete t[k];
    this.selKey = null;
    return true;
  },
};
