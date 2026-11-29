/**
 * Erfolge: Abzeichen bearbeiten, Stil wählen und einzeln oder gesammelt exportieren.
 * Methoden der Klasse App (src/ui/app.ts), hier thematisch ausgelagert.
 */
import type { App } from './app';
import { newId } from '../model';
import { CUSTOM_CAT, MOTIFS, MOTIF_CATEGORIES, MOTIF_MAP, type Motif } from '../motifs/library';
import { downloadBlob } from '../export/binary';
import { clear, h, toast } from './dom';
import { BADGE_STYLES, BADGE_TINTS, drawBadge, type Achievement } from '../achievements/badge';
import { renderBadgeFile, renderBadgesZip } from '../export/badges';
import { append, section, row2 } from './widgets';
import type { Colors, PaletteId } from '../palettes';

/** Einstellungen für die Einzelauswahl eines Motivs */
export interface MotifChooserOpts {
  title: string;
  hint: string;
  /** Diese Motive stehen als eigene Gruppe oben */
  first?: string[];
  firstTitle?: string;
  /** Farben für die Vorschaubilder */
  look?: { palette: PaletteId; colors: Partial<Colors> };
}

export const achievementsMethods = {

  // ------------------------------------------------------------------ Erfolge

  badgeThumb(this: App, a: Achievement, px = 72): string {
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
  },

  renderAchievementsInspector(this: App, box: HTMLElement): void {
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
  },

  /** Einzelauswahl eines Motivs (für Erfolge; mit `opts` auch für die Stationen der Übersicht). */
  openMotifChooser(this: App, cur: string, pick: (id: string) => void, opts?: MotifChooserOpts): void {
    const d = this.picker;
    const look = opts?.look ?? { palette: 'meer', colors: {} };
    const tile = (m: Motif) => h('button', {
      class: 'pick' + (m.id === cur ? ' on' : ''),
      onclick: () => { d.close(); pick(m.id); },
    }, h('img', { src: this.thumb(m.id, look) }), h('span', {}, m.name));
    const render = () => {
      const top = d.querySelector('.picker-body')?.scrollTop ?? 0;
      clear(d);
      const lead = opts ? [] : ['Erfolge'];
      const groups: { cat: string; list: Motif[] }[] = [
        ...(opts?.first?.length ? [{ cat: opts.firstTitle ?? '★ Vorschläge', list: opts.first.map((id) => MOTIF_MAP[id]).filter(Boolean) }] : []),
        ...lead.map((cat) => ({ cat, list: MOTIFS.filter((m) => m.cat === cat) })),
        // eigene Motive (mit Kachel zum Hochladen)
        { cat: CUSTOM_CAT, list: MOTIFS.filter((m) => m.cat === CUSTOM_CAT) },
        ...MOTIF_CATEGORIES.filter((c) => !lead.includes(c)).map((cat) => ({ cat, list: MOTIFS.filter((m) => m.cat === cat) })),
      ];
      d.append(
        h('div', { class: 'picker-head' },
          h('h3', {}, opts?.title ?? 'Motiv für das Abzeichen'),
          h('span', { class: 'muted' }, opts?.hint ?? 'Ein Klick wählt das Motiv. Die Kategorie „Erfolge“ ist extra dafür gezeichnet.'),
          h('button', { onclick: () => d.close() }, 'Abbrechen'),
        ),
        h('div', { class: 'picker-body' }, groups.filter((g) => g.list.length || g.cat === CUSTOM_CAT).map(({ cat, list }) => cat === CUSTOM_CAT
          ? this.customMotifGroup(list, tile, () => render())
          : h('div', {}, h('h4', {}, cat), h('div', { class: 'picker-grid' }, list.map(tile))))),
      );
      const body = d.querySelector('.picker-body');
      if (body) body.scrollTop = top;
    };
    render();
    if (!d.open) d.showModal();
  },

  async exportBadge(this: App, a: Achievement): Promise<void> {
    const st = this.project.achievements;
    try {
      const f = await renderBadgeFile(a, st.style, st.glow);
      downloadBlob(new Blob([f.data], { type: 'image/png' }), f.name);
      toast(`Gespeichert: ${f.name}`);
    } catch (e) {
      toast('Export fehlgeschlagen: ' + (e as Error).message, 6000);
    }
  },

  async exportBadges(this: App): Promise<void> {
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
  },
};
