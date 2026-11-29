/**
 * Seitenformat in der Kopfzeile: gilt für die angezeigte Seite, „Für alle Seiten“ macht es zum Standard.
 * Methoden der Klasse App (src/ui/app.ts), hier thematisch ausgelagert.
 */
import type { App } from './app';
import { pageFormat } from '../model';
import { FORMAT_PRESETS, formatLabel, sameFormat, type PageFormat } from '../formats';
import { clear, h, toast } from './dom';
import { append, section } from './widgets';

export const formatMethods = {

  // ------------------------------------------------------------------ Format

  /** Format der gerade gezeigten Seite */
  curFormat(this: App): PageFormat {
    return pageFormat(this.currentPage(), this.project);
  },

  renderFormat(this: App): void {
    const box = this.formatBox;
    clear(box);
    if (this.sel.kind === 'studio') {
      box.append(h('span', { class: 'fmt-label' }, 'Motiv-Studio'), h('span', { class: 'muted' }, 'Bildformat und Auflösung rechts unter „Bild & Download“ – das Projektformat bleibt unverändert.'));
      return;
    }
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
  },

  /** Format zum Standard machen und eigene Formate aller Seiten (auch in anderen Designs) entfernen. */
  applyFormatToAll(this: App, f: PageFormat): void {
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
  },


  /** Objekt, in dem das eigene Format der aktuellen Seite steht (erste Zeile, Übersicht, Erfolge). */
  ownFormatOwner(this: App): { format?: PageFormat } | null {
    const page = this.currentPage();
    if (page.kind === 'day') return page.rows[0];
    if (page.kind === 'overview') return this.project.overview;
    if (page.kind === 'achievements') return this.project.achievements;
    return null;
  },

  /** Bereich „Format dieser Seite“ im Detailbereich. */
  pageFormatSection(this: App): HTMLElement | null {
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
  },

  /** Eingabefelder für ein Format (Projekt- oder Seitenformat). */
  /** Eingabefelder für ein Format. target liefert das zu ändernde Format (wird bei Bedarf erst angelegt). */
  formatControls(this: App, f: PageFormat, changed: () => void, target: () => PageFormat = () => f): HTMLElement[] {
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
  },
};
