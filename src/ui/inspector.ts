/**
 * Einstellungen der ausgewählten Seite (Inspektor unter der Tabelle) für Tagesseiten und die Übersicht.
 * Methoden der Klasse App (src/ui/app.ts), hier thematisch ausgelagert.
 */
import type { App } from './app';
import { LAYOUTS, formatCoords, pageFileName, pageTitle } from '../model';
import { MOTIFS, MOTIF_MAP } from '../motifs/library';
import { REGION_MAPS, REGION_MAP_MAP, defaultRegionStyle } from '../citymaps/regions';
import { DEFAULT_HOME_ICON, homeIcon, overviewIcon } from '../render/layouts/overview';
import { APPROACH_ROUTES } from '../data/approach';
import { MAP_STYLES } from '../citymaps/styles';
import { clear, h } from './dom';
import { append, section, row2, zoomSelect } from './widgets';

export const inspectorMethods = {

  // ------------------------------------------------------------------ Inspektor

  renderInspector(this: App): void {
    const box = this.inspector;
    clear(box);
    if (this.sel.kind === 'motifs') {
      box.append(h('h3', {}, 'Motiv-Übersicht'), h('p', { class: 'muted' }, `Alle ${MOTIFS.length} Motive auf einer Seite. Mit „Seite exportieren“ als Bild speichern. Farben = Palette der Übersichtsseite.`));
      return;
    }
    if (this.sel.kind === 'overview') return this.renderOverviewInspector(box);
    if (this.sel.kind === 'achievements') return this.renderAchievementsInspector(box);
    if (this.sel.kind === 'studio') return this.renderStudioInspector(box);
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
      this.styleTransferButton(r),
      page.kind === 'day' && page.rows.length > 1 && page.rows[0].id !== r.id
        ? h('p', { class: 'note merged-note' }, `🔗 Diese Zeile steht auf der gemeinsamen Seite „${pageTitle(page.rows)}“. Layout, Farben, Schrift und Variante werden in der ersten Zeile („${page.rows[0].place}“) eingestellt.`)
        : null,
      section('Layout',
        h('div', { class: 'layout-grid' }, LAYOUTS.map((l) => h('button', {
          class: 'layout-btn' + (l.id === r.layout ? ' active' : ''), title: l.hint,
          onclick: () => { if (l.id === r.layout) return; this.changeLayout(r, l.id); this.changed({ table: true, inspector: true }); },
        }, l.name))),
        h('p', { class: 'muted' }, lay?.hint ?? ''),
        this.customLayoutButtons(r),
      ),
      page.kind === 'day' && page.rows[0].id === r.id ? this.customLayoutSection(r) : null,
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
      this.preflightSection(),
      this.textsSection(),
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
  },

  /** Übersicht: Motiv je Station für Karte und Legende wählen (ohne die Motive der Tagesseite zu ändern). */
  overviewIconsSection(this: App): HTMLElement {
    const o = this.project.overview;
    const look = { palette: o.palette, colors: o.colors };
    const reset = (title: string, fn: () => void) => h('button', { class: 'ov-reset', title, onclick: () => { fn(); this.changed({ inspector: true }); } }, '↺');
    // Unterkunft: erscheint, wenn mindestens drei Tage am selben Ort liegen
    const home = homeIcon(o);
    const homeRow = h('div', { class: 'ov-icon' },
      h('span', { class: 'ov-day' }, '⌂'),
      h('button', {
        class: 'ov-pick', title: 'Motiv der Unterkunft wählen',
        onclick: () => this.openMotifChooser(home, (id) => { o.homeIcon = id; this.changed({ inspector: true }); }, {
          title: 'Motiv der Unterkunft auf der Übersicht',
          hint: 'Ein Klick wählt das Motiv. Die Unterkunft erscheint, wenn mindestens drei Tage am selben Ort liegen.',
          first: MOTIFS.filter((m) => m.cat === 'Unterkunft').map((m) => m.id),
          firstTitle: '★ Unterkünfte',
          look,
        }),
      }, h('img', { src: this.thumb(home, look) }), h('span', {}, 'Unterkunft'), h('span', { class: 'muted' }, MOTIF_MAP[home]?.name ?? home)),
      o.homeIcon && o.homeIcon !== DEFAULT_HOME_ICON ? reset('Zurück zur Villa', () => { delete o.homeIcon; }) : null);
    return section('Motive der Stationen',
      h('p', { class: 'muted' }, 'Motiv, das auf Karte und Legende neben der Station erscheint (die Motive der Tagesseite bleiben unverändert). Ohne Häkchen fehlt die Station auf der Karte und steht nur in der Legende.'),
      h('div', { class: 'ov-icons' }, homeRow, this.project.rows.map((r) => {
        const icon = overviewIcon(o, r);
        const own = !!(o.icons?.[r.id] && MOTIF_MAP[o.icons[r.id]]);
        const onMap = !o.hidden?.includes(r.id);
        const pick = () => this.openMotifChooser(icon ?? '', (id) => {
          o.icons = { ...(o.icons ?? {}), [r.id]: id };
          this.changed({ inspector: true });
        }, {
          title: `Motiv für „${r.place || 'ohne Titel'}“ auf der Übersicht`,
          hint: 'Ein Klick wählt das Motiv für Karte und Legende.',
          first: [...new Set([...r.motifs, ...(r.suggested ?? [])])],
          firstTitle: '★ Motive und Vorschläge dieses Tages',
          look,
        });
        return h('div', { class: 'ov-icon' + (onMap ? '' : ' off') },
          h('input', {
            type: 'checkbox', class: 'ov-show', checked: onMap, title: 'Auf der Karte zeigen',
            onchange: (e: Event) => {
              const show = (e.target as HTMLInputElement).checked;
              const rest = (o.hidden ?? []).filter((id) => id !== r.id);
              if (!show) rest.push(r.id);
              if (rest.length) o.hidden = rest; else delete o.hidden;
              this.changed({ inspector: true });
            },
          }),
          h('span', { class: 'ov-day' }, String(r.day)),
          h('button', { class: 'ov-pick', title: 'Motiv wählen', onclick: pick },
            icon ? h('img', { src: this.thumb(icon, look) }) : h('span', { class: 'ov-none' }, '＋'),
            h('span', {}, r.place || '…'),
            h('span', { class: 'muted' }, icon ? (MOTIF_MAP[icon]?.name ?? icon) + (own ? '' : ' (Hauptmotiv)') : 'kein Motiv')),
          own ? reset('Zurück zum Hauptmotiv der Tagesseite', () => {
            const rest = { ...(o.icons ?? {}) };
            delete rest[r.id];
            if (Object.keys(rest).length) o.icons = rest; else delete o.icons;
          }) : null);
      })));
  },

  renderOverviewInspector(this: App, box: HTMLElement): void {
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
        row2(h('label', {}, 'Kartentyp'), h('select', {
          title: 'Schlichte Umrisskarte oder historische Karte als Grundlage',
          onchange: (e: Event) => {
            const v = (e.target as HTMLSelectElement).value;
            if (v) o.mapType = v;
            else delete o.mapType;
            this.changed({ inspector: true });
          },
        }, h('option', { value: '', selected: !o.mapType }, 'Schlicht (Umrisse)'),
        REGION_MAPS.map((m) => h('option', { value: m.id, selected: m.id === o.mapType }, `Historisch · ${m.title} (${m.year})`)))),
        ...(o.mapType && REGION_MAP_MAP[o.mapType] ? [
          h('p', { class: 'muted' }, REGION_MAP_MAP[o.mapType].credit),
          h('div', { class: 'layout-grid' }, MAP_STYLES.map((s) => h('button', {
            class: 'layout-btn' + (s.id === (o.mapStyle ?? defaultRegionStyle(REGION_MAP_MAP[o.mapType ?? ''])) ? ' active' : ''), title: s.hint,
            onclick: () => { o.mapStyle = s.id; this.changed({ inspector: true }); },
          }, s.name))),
        ] : []),
        row2(h('label', {}, 'Kartenausschnitt'), zoomSelect(o.mapZoom, (z) => { o.mapZoom = z; this.changed(); })),
        row2(h('label', {}, 'An- & Abreise'), h('select', {
          title: 'Weg von außerhalb der Karte bis zur ersten bzw. letzten Station einzeichnen',
          onchange: (e: Event) => {
            const v = (e.target as HTMLSelectElement).value;
            if (v) o.approach = v;
            else delete o.approach;
            this.changed();
          },
        }, h('option', { value: '', selected: !o.approach }, 'nicht einzeichnen'),
        APPROACH_ROUTES.map((a) => h('option', { value: a.id, selected: a.id === o.approach }, a.name)))),
        h('label', { class: 'chk' }, h('input', { type: 'checkbox', checked: o.showMotifs, onchange: (e: Event) => { o.showMotifs = (e.target as HTMLInputElement).checked; this.changed(); } }), ' Kleine Motive an den Stationen'),
        h('p', { class: 'muted' }, 'Auf der Karte erscheinen alle Zeilen mit Koordinaten – in der Reihenfolge der Tabelle.'),
      ),
      this.overviewIconsSection(),
      this.preflightSection(),
      this.textsSection(),
      this.arrangeSection(),
      section('Schrift-Set', this.fontSetButtons(o.fontSet, (v) => { o.fontSet = v; this.changed({ inspector: true }); })),
      section('Farbpalette', ...this.paletteEditor(o, () => this.changed({ inspector: true }))),
      this.pageFormatSection(),
    );
  },
};
