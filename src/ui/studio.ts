/**
 * Motiv-Studio: einzelnes Motiv oder Abzeichen ansehen, Farben und Hintergrund wählen, eigene Texte setzen
 * und das Bild in wählbarer Auflösung herunterladen. Methoden der Klasse App (src/ui/app.ts).
 */
import type { App } from './app';
import { STUDIO_RATIOS, STUDIO_SIZES, newId, studioOf, type StudioSettings } from '../model';
import { MOTIFS, MOTIF_MAP } from '../motifs/library';
import { BADGE_STYLES, BADGE_TINTS } from '../achievements/badge';
import { resolveColors } from '../palettes';
import { STUDIO_FONTS } from '../render/layouts/studio';
import { renderStudioFile, studioPixelSize } from '../export/studio';
import { downloadBlob } from '../export/binary';
import { h, toast } from './dom';
import { append, row2, section } from './widgets';

/** Alle Elemente zum Durchblättern: erst die Motive, dann die Erfolge des Projekts */
function itemsOf(app: App): StudioSettings['item'][] {
  return [
    ...MOTIFS.map((m) => ({ kind: 'motif' as const, id: m.id })),
    ...app.project.achievements.items.map((a) => ({ kind: 'badge' as const, id: a.id })),
  ];
}

export const studioMethods = {

  /** Zum vorherigen/nächsten Motiv bzw. Erfolg blättern. */
  studioStep(this: App, d: number): void {
    const st = studioOf(this.project);
    const all = itemsOf(this);
    const i = all.findIndex((x) => x.kind === st.item.kind && x.id === st.item.id);
    st.item = all[(Math.max(0, i) + d + all.length) % all.length];
    this.changed({ inspector: true });
  },

  /** Element wechseln; Verschiebungen des bisherigen Elements gelten nicht für das neue (Texte bleiben). */
  studioSetItem(this: App, item: StudioSettings['item']): void {
    const st = studioOf(this.project);
    st.item = item;
    this.changed({ inspector: true });
  },

  renderStudioInspector(this: App, box: HTMLElement): void {
    const st = studioOf(this.project);
    const ach = this.project.achievements;
    const isBadge = st.item.kind === 'badge';
    const badge = isBadge ? ach.items.find((a) => a.id === st.item.id) : undefined;
    const name = isBadge ? badge?.title || 'Erfolg' : MOTIF_MAP[st.item.id]?.name ?? st.item.id;
    const ink = resolveColors(st.palette, st.colors).ink;
    const px = studioPixelSize(this.project);

    const itemSection = section('Motiv oder Erfolg',
      h('div', { class: 'studio-nav' },
        h('button', { title: 'Vorheriges Motiv bzw. vorheriger Erfolg', onclick: () => this.studioStep(-1) }, '◀'),
        h('div', { class: 'studio-current' },
          !isBadge && MOTIF_MAP[st.item.id] ? h('img', { src: this.thumb(st.item.id, st) }) : null,
          h('span', {}, (isBadge ? '🏆 ' : '') + name)),
        h('button', { title: 'Nächstes Motiv bzw. nächster Erfolg', onclick: () => this.studioStep(1) }, '▶'),
      ),
      h('div', { class: 'row-actions' },
        h('button', {
          onclick: () => this.openMotifChooser(isBadge ? '' : st.item.id, (id) => this.studioSetItem({ kind: 'motif', id }), {
            title: 'Motiv für das Studio', hint: 'Ein Klick zeigt das Motiv im Studio.', look: st,
          }),
        }, '🖼 Motiv wählen …'),
        ach.items.length ? h('select', {
          class: 'studio-badge-select', title: 'Einen Erfolg als Abzeichen zeigen',
          onchange: (e: Event) => { const v = (e.target as HTMLSelectElement).value; if (v) this.studioSetItem({ kind: 'badge', id: v }); },
        }, h('option', { value: '', selected: !isBadge }, '🏆 Erfolg wählen …'),
        ach.items.map((a) => h('option', { value: a.id, selected: isBadge && a.id === st.item.id }, a.title || 'Erfolg'))) : null,
      ),
      h('p', { class: 'muted' }, 'Motiv, Abzeichen und Texte lassen sich in der Vorschau wie gewohnt verschieben, drehen und skalieren.'),
    );

    const colorSection = isBadge
      ? section('Abzeichen',
        h('div', { class: 'layout-grid' }, BADGE_STYLES.map((b) => h('button', {
          class: 'layout-btn' + (b.id === (st.badgeStyle ?? ach.style) ? ' active' : ''), title: b.hint,
          onclick: () => { st.badgeStyle = b.id; this.changed({ inspector: true }); },
        }, b.name))),
        row2(h('label', {}, 'Tönung'), h('select', {
          onchange: (e: Event) => { const v = (e.target as HTMLSelectElement).value; if (v) st.badgeTint = v as StudioSettings['badgeTint']; else delete st.badgeTint; this.changed({ inspector: true }); },
        }, h('option', { value: '', selected: !st.badgeTint }, 'wie beim Erfolg'), BADGE_TINTS.map((t) => h('option', { value: t.id, selected: t.id === st.badgeTint }, t.name)))),
        h('p', { class: 'muted' }, 'Der Erfolg selbst bleibt unverändert – Stil und Tönung gelten nur hier im Studio. Die Palette unten färbt Hintergrund und Texte.'),
      )
      : null;

    const texts = st.texts.map((t, i) => h('div', { class: 'studio-text' },
      h('input', {
        type: 'text', value: t.text, placeholder: 'Text', 'aria-label': `Text ${i + 1}`,
        oninput: (e: Event) => { t.text = (e.target as HTMLInputElement).value; this.changed(); },
      }),
      h('div', { class: 'studio-text-row' },
        h('select', {
          title: 'Schriftart',
          onchange: (e: Event) => { t.font = (e.target as HTMLSelectElement).value; this.changed(); },
        }, STUDIO_FONTS.map((f) => h('option', { value: f.id, selected: f.id === t.font }, f.name))),
        h('input', { type: 'color', value: t.color, title: 'Textfarbe', oninput: (e: Event) => { t.color = (e.target as HTMLInputElement).value; this.changed(); } }),
        h('button', {
          title: 'Text entfernen',
          onclick: () => { st.texts.splice(i, 1); delete st.edits[`studiotext-${t.id}#0`]; this.changed({ inspector: true }); },
        }, '✕'),
      ),
      h('label', { class: 'studio-size' }, 'Größe ',
        h('input', { type: 'range', min: '3', max: '40', step: '0.5', value: String(t.size), oninput: (e: Event) => { t.size = +(e.target as HTMLInputElement).value; this.changed(); } })),
    ));

    append(box,
      h('div', { class: 'insp-head' }, h('h3', {}, '🎨 Motiv-Studio')),
      h('p', { class: 'muted' }, 'Ein einzelnes Motiv oder Abzeichen mit eigenen Farben und Texten gestalten und als Bild herunterladen. Gehört nicht zum Fotobuch und ändert keine Seite.'),
      itemSection,
      colorSection,
      section('Farbpalette', ...this.paletteEditor(st, () => this.changed({ inspector: true }))),
      section('Hintergrund',
        h('div', { class: 'layout-grid' }, ([['palette', 'Palette'], ['white', 'Weiß'], ['transparent', 'Transparent']] as const).map(([id, label]) => h('button', {
          class: 'layout-btn' + (st.background === id ? ' active' : ''),
          title: id === 'transparent' ? 'Durchsichtig (nur PNG; JPG bekommt weißen Hintergrund)' : undefined,
          onclick: () => { st.background = id; this.changed({ inspector: true }); },
        }, label))),
      ),
      section('Texte',
        ...texts,
        h('button', {
          onclick: () => { st.texts.push({ id: newId(), text: 'Dein Text', font: 'playfair', color: ink, size: 9 }); this.changed({ inspector: true }); },
        }, '＋ Text hinzufügen'),
      ),
      section('Bild & Download',
        row2(h('label', {}, 'Seitenverhältnis'), h('select', {
          onchange: (e: Event) => { st.ratio = (e.target as HTMLSelectElement).value as StudioSettings['ratio']; this.changed({ inspector: true }); },
        }, STUDIO_RATIOS.map((r) => h('option', { value: r, selected: r === st.ratio }, r === '1:1' ? '1:1 (quadratisch)' : r)))),
        row2(h('label', {}, 'Auflösung'), h('select', {
          title: 'Pixel der längeren Bildkante',
          onchange: (e: Event) => { st.sizePx = +(e.target as HTMLSelectElement).value; this.changed({ inspector: true }); },
        }, STUDIO_SIZES.map((s) => h('option', { value: String(s), selected: s === st.sizePx }, `${s} px`)))),
        row2(h('label', {}, 'Dateityp'), h('select', {
          onchange: (e: Event) => { st.fileType = (e.target as HTMLSelectElement).value === 'jpg' ? 'jpg' : 'png'; this.changed({ inspector: true }); },
        }, h('option', { value: 'png', selected: st.fileType === 'png' }, 'PNG'), h('option', { value: 'jpg', selected: st.fileType === 'jpg' }, 'JPG'))),
        h('p', { class: 'muted studio-px' }, `${px.w} × ${px.h} px${st.background === 'transparent' && st.fileType === 'png' ? ', transparenter Hintergrund' : ''}`),
        h('div', { class: 'row-actions' },
          h('button', { class: 'primary studio-download', onclick: () => this.downloadStudio() }, '⬇ Bild herunterladen'),
          Object.keys(st.edits).length ? h('button', { title: 'Motiv und Texte wieder an ihre Ausgangslage', onclick: () => { st.edits = {}; this.changed({ inspector: true }); } }, '↺ Anordnung zurücksetzen') : null,
        ),
      ),
    );
  },

  async downloadStudio(this: App): Promise<void> {
    if (this.busy) return;
    this.busy = true;
    try {
      const f = await renderStudioFile(this.project, this.photos);
      downloadBlob(new Blob([f.data], { type: studioOf(this.project).fileType === 'jpg' ? 'image/jpeg' : 'image/png' }), f.name);
      toast(`Gespeichert: ${f.name} (${f.w} × ${f.h} px)`, 4000);
    } catch (e) {
      toast('Download fehlgeschlagen: ' + (e as Error).message, 6000);
    } finally {
      this.busy = false;
    }
  },
};
