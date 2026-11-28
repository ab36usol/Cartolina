/**
 * Stil übertragen: Layout, Farbpalette (samt eigener Farben), Schrift-Set und Seitenformat des angezeigten Tages
 * auf andere Tage anwenden. Beim Layout bleiben die Anpassungen der Zieltage pro Layout erhalten (switchLayout).
 * Methoden der Klasse App (src/ui/app.ts), hier thematisch ausgelagert.
 */
import type { App } from './app';
import { LAYOUTS, switchLayout, type Row } from '../model';
import { PALETTES } from '../palettes';
import { FONT_SETS } from '../fonts';
import { formatLabel } from '../formats';
import { h, toast } from './dom';

/** Was übertragen werden kann */
export interface StyleParts {
  layout: boolean;
  palette: boolean;
  fontSet: boolean;
  format: boolean;
}

/** Überträgt die gewählten Teile des Stils von src auf target (ändert target). */
export function transferStyle(src: Row, target: Row, parts: StyleParts): void {
  if (parts.layout && target.layout !== src.layout) switchLayout(target, src.layout);
  if (parts.palette) {
    target.palette = src.palette;
    target.colors = JSON.parse(JSON.stringify(src.colors ?? {}));
  }
  if (parts.fontSet) target.fontSet = src.fontSet;
  if (parts.format) {
    if (src.format) target.format = { ...src.format };
    else delete target.format;
  }
}

export const styleTransferMethods = {

  /** Knopf im Inspektor */
  styleTransferButton(this: App, r: Row): HTMLElement {
    return h('button', { class: 'style-transfer-btn', onclick: () => this.openStyleTransfer(r), title: 'Layout, Farben, Schrift oder Format dieses Tages auf andere Tage übertragen' }, '🎨 Stil auf andere Tage übertragen …');
  },

  /** Dialog: was übertragen und auf welche Tage. */
  openStyleTransfer(this: App, src: Row): void {
    const others = this.project.rows.filter((x) => x !== src);
    if (!others.length) return void toast('Es gibt keine anderen Tage.');
    const dlg = h('dialog', { class: 'style-transfer', 'aria-label': 'Stil übertragen' }) as HTMLDialogElement;
    const parts: StyleParts = { layout: false, palette: true, fontSet: true, format: false };
    const layoutName = LAYOUTS.find((l) => l.id === src.layout)?.name ?? src.layout;
    const part = (key: keyof StyleParts, label: string, detail: string) =>
      h('label', { class: 'chk' }, h('input', { type: 'checkbox', checked: parts[key], 'data-part': key, onchange: (e: Event) => { parts[key] = (e.target as HTMLInputElement).checked; } }), ` ${label} `, h('span', { class: 'muted' }, detail));
    const targets = new Set<Row>();
    const dayBoxes = others.map((r) => h('label', { class: 'chk' },
      h('input', { type: 'checkbox', 'data-row': r.id, onchange: (e: Event) => { if ((e.target as HTMLInputElement).checked) targets.add(r); else targets.delete(r); } }),
      ` Tag ${r.day} · ${r.place || 'ohne Titel'} `, h('span', { class: 'muted' }, `(${LAYOUTS.find((l) => l.id === r.layout)?.name ?? r.layout})`)));
    const all = h('label', { class: 'chk all' }, h('input', {
      type: 'checkbox', onchange: (e: Event) => {
        const on = (e.target as HTMLInputElement).checked;
        dayBoxes.forEach((b) => { const inp = b.querySelector('input')!; inp.checked = on; });
        targets.clear();
        if (on) others.forEach((r) => targets.add(r));
      },
    }), ' Alle anderen Tage');
    const apply = () => {
      if (!targets.size) return void toast('Bitte mindestens einen Tag wählen.');
      if (!parts.layout && !parts.palette && !parts.fontSet && !parts.format) return void toast('Bitte wählen, was übertragen werden soll.');
      for (const t of targets) transferStyle(src, t, parts);
      this.undo = [];
      dlg.close();
      this.changed({ table: true, inspector: true });
      toast(`Stil auf ${targets.size} ${targets.size === 1 ? 'Tag' : 'Tage'} übertragen.`);
    };
    dlg.append(
      h('h3', {}, `Stil von „Tag ${src.day} · ${src.place || 'ohne Titel'}“ übertragen`),
      h('div', { class: 'st-cols' },
        h('div', {},
          h('h4', {}, 'Was?'),
          part('palette', 'Farbpalette', `(${PALETTES[src.palette]?.name ?? src.palette}${Object.keys(src.colors ?? {}).length ? ', mit eigenen Farben' : ''})`),
          part('fontSet', 'Schrift-Set', `(${FONT_SETS[src.fontSet]?.name ?? src.fontSet})`),
          part('layout', 'Layout', `(${layoutName} – Anpassungen der Zieltage bleiben pro Layout erhalten)`),
          part('format', 'Seitenformat', `(${src.format ? formatLabel(src.format) : 'Standardformat des Projekts'})`),
        ),
        h('div', {},
          h('h4', {}, 'Auf welche Tage?'),
          all,
          h('div', { class: 'st-days' }, dayBoxes),
        ),
      ),
      h('div', { class: 'st-actions' },
        h('button', { onclick: () => dlg.close() }, 'Abbrechen'),
        h('button', { class: 'primary', onclick: apply }, 'Übertragen'),
      ),
    );
    dlg.addEventListener('close', () => dlg.remove());
    document.body.append(dlg);
    dlg.showModal();
  },
};
