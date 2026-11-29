/**
 * Bausteine des Inspektors: Schrift-Set, Farbpalette, eigenes Foto und Motiv-Auswahl.
 * Methoden der Klasse App (src/ui/app.ts), hier thematisch ausgelagert.
 */
import type { App } from './app';
import { newId, syncActiveDesign, type Row } from '../model';
import { COLOR_LABELS, PALETTES, resolveColors, type ColorKey, type Colors, type PaletteId } from '../palettes';
import { FONT_SETS, type FontSetId } from '../fonts';
import { CUSTOM_CAT, MOTIFS, MOTIF_MAP, motifCategories, type Motif } from '../motifs/library';
import { blobToImage, paletteFromImage, prepareFile, savePhoto } from '../photos';
import { formatPhotoDate, readPhotoMeta, type PhotoMeta } from '../exif';
import { clear, h, toast } from './dom';

/**
 * Trägt Aufnahmedatum und GPS-Position aus den EXIF-Daten in leere Felder des Tages ein (überschreibt nie).
 * Liefert, was eingetragen wurde (für den Hinweis).
 */
export function applyPhotoMeta(r: Row, meta: PhotoMeta): string[] {
  const taken: string[] = [];
  if (meta.date && !r.date.trim()) {
    r.date = formatPhotoDate(meta.date);
    taken.push(`Datum ${r.date}`);
  }
  if (meta.lat !== undefined && meta.lon !== undefined && r.lat == null && r.lon == null) {
    r.lat = Math.round(meta.lat * 10000) / 10000;
    r.lon = Math.round(meta.lon * 10000) / 10000;
    taken.push('Koordinaten');
  }
  return taken;
}

export const editorsMethods = {

  fontSetButtons(this: App, cur: FontSetId, set: (v: FontSetId) => void): HTMLElement {
    return h('div', { class: 'fontsets' }, (Object.keys(FONT_SETS) as FontSetId[]).map((id) => {
      const fs = FONT_SETS[id];
      return h('button', { class: 'fontset' + (id === cur ? ' active' : ''), title: fs.hint, onclick: () => set(id) },
        h('span', { style: { fontFamily: `"${fs.roles.script.family}"`, fontSize: '1.6em', fontWeight: String(fs.roles.script.weight) } }, 'Lucca'),
        h('span', { style: { fontFamily: `"${fs.roles.caps.family}"`, letterSpacing: '0.25em', fontSize: '0.75em', fontWeight: String(fs.roles.caps.weight) } }, 'TAG 5'),
        h('span', { class: 'fs-name' }, fs.name),
      );
    }));
  },

  paletteEditor(this: App, t: { palette: PaletteId; colors: Partial<Colors> }, onChange: () => void): HTMLElement[] {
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
  },

  photoEditor(this: App, r: Row): HTMLElement[] {
    const img = r.photoId ? this.photos.get(r.photoId) : null;
    const fileIn = h('input', {
      type: 'file', accept: 'image/*', style: { display: 'none' },
      onchange: async (e: Event) => {
        const f = (e.target as HTMLInputElement).files?.[0];
        if (!f) return;
        toast('Foto wird vorbereitet …', 0);
        try {
          // Aufnahmedatum und GPS aus dem Original lesen (beim Verkleinern gehen die EXIF-Daten verloren)
          const meta = readPhotoMeta(await f.arrayBuffer());
          const blob = await prepareFile(f);
          const id = 'foto_' + newId();
          const image = await blobToImage(blob);
          this.photos.set(id, image);
          await savePhoto(id, blob);
          r.photoId = id;
          syncActiveDesign(r);
          // Fotos bleiben im Browser gespeichert, damit Rückgängig sie wiederherstellen kann (im Projektordner landen nur benutzte)
          if (r.layout !== 'fotoBanner') this.changeLayout(r, 'fotoBanner');
          const taken = applyPhotoMeta(r, meta);
          this.changed({ table: true, inspector: true });
          toast(taken.length ? `Foto übernommen – aus dem Foto eingetragen: ${taken.join(', ')}.` : 'Foto übernommen – es bleibt nur in diesem Browser.', taken.length ? 5000 : 2600);
        } catch (err) {
          toast('Foto konnte nicht geladen werden.');
        }
      },
    }) as HTMLInputElement;
    const els: HTMLElement[] = [
      h('p', { class: 'muted' }, 'Für das Layout „Foto-Banner“. Das Foto wird nur hier im Browser verarbeitet und nie hochgeladen.'),
      h('div', { class: 'row-actions' },
        h('button', { onclick: () => fileIn.click() }, img ? 'Anderes Foto …' : '📷 Foto wählen …'),
        img ? h('button', { onclick: () => { r.photoId = null; syncActiveDesign(r); this.changed({ inspector: true }); } }, 'Foto entfernen') : null,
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
  },

  // ------------------------------------------------------------------ Motiv-Auswahl

  openPicker(this: App, r: Row): void {
    const d = this.picker;
    const scroll = () => d.querySelector('.picker-body')?.scrollTop ?? 0;
    const tile = (m: Motif) => {
      const pos = r.motifs.indexOf(m.id);
      return h('button', {
        class: 'pick' + (pos >= 0 ? ' on' : ''),
        onclick: () => {
          if (pos >= 0) r.motifs.splice(pos, 1); else r.motifs.push(m.id);
          this.changed({ table: true, inspector: true });
          render();
        },
      }, pos >= 0 ? h('span', { class: 'badge' }, pos === 0 ? '★' : String(pos + 1)) : null, h('img', { src: this.thumb(m.id, r) }), h('span', {}, m.name));
    };
    const render = () => {
      const top = scroll();
      clear(d);
      d.append(
        h('div', { class: 'picker-head' },
          h('h3', {}, `Motive für „${r.place || 'ohne Titel'}“`),
          h('span', { class: 'muted' }, 'Klicken zum Hinzufügen/Entfernen. Das erste Motiv ist das Hauptmotiv.'),
          h('button', { class: 'primary', onclick: () => d.close() }, 'Fertig'),
        ),
        h('div', { class: 'picker-body' }, [{ cat: '★ Vorschläge für diesen Tag', list: (r.suggested ?? []).map((id) => MOTIF_MAP[id]).filter(Boolean) },
          // eigene Motive (mit Kachel zum Hochladen) immer gleich nach den Vorschlägen
          { cat: CUSTOM_CAT, list: MOTIFS.filter((m) => m.cat === CUSTOM_CAT) },
          ...motifCategories().filter((c) => c !== CUSTOM_CAT).map((cat) => ({ cat, list: MOTIFS.filter((m) => m.cat === cat) }))]
          .filter((g) => g.list.length || g.cat === CUSTOM_CAT).map(({ cat, list }) => cat === CUSTOM_CAT
            ? this.customMotifGroup(list, tile, () => render())
            : h('div', {}, h('h4', {}, cat), h('div', { class: 'picker-grid' }, list.map(tile))))),
      );
      const body = d.querySelector('.picker-body');
      if (body) body.scrollTop = top;
    };
    render();
    if (!d.open) d.showModal();
  },
};
