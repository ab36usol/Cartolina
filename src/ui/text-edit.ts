/**
 * Texte der Seite bearbeiten: direkt in der Vorschau (ausgewähltes Element noch einmal auf den Text anklicken,
 * Doppelklick auf einen Text oder Enter auf einem ausgewählten Text)
 * und in der Liste „Texte auf der Seite“ im Inspektor. Titel, Untertitel, Datum und Region schreiben in die
 * Felder des Tages bzw. der Übersicht; alle anderen Texte eines Layouts (Preise, Kilometer, Schilder …) bekommen
 * einen eigenen Wert, der pro Layout und Design gespeichert wird. Ein leerer Wert stellt den Text des Layouts wieder her.
 * Methoden der Klasse App (src/ui/app.ts), hier thematisch ausgelagert.
 */
import type { App } from './app';
import type { TextSpot } from '../motifs/draw';
import { geometry } from '../formats';
import { h } from './dom';

/** Felder, die ein Text direkt zeigen kann, mit Beschriftung für den Inspektor */
const FIELD_LABELS: Record<string, string> = { place: 'Titel (Ort)', subtitle: 'Untertitel', date: 'Datum', region: 'Region', title: 'Titel' };

export const textEditMethods = {

  /** Eigene Texte der angezeigten Seite (zum Ändern), ggf. neu angelegt. */
  textOverrides(this: App, create: boolean): Record<string, string> | null {
    const page = this.currentPage();
    if (page.kind === 'overview') {
      const o = this.project.overview;
      if (!o.texts && create) o.texts = {};
      return o.texts ?? null;
    }
    if (page.kind !== 'day') return null;
    const r = page.rows[0];
    if (create) {
      r.texts ??= {};
      r.texts[r.layout] ??= {};
    }
    return r.texts?.[r.layout] ?? null;
  },

  /** Ändert einen Text: Feld des Tages/der Übersicht oder eigener Wert des Layouts (leer = ursprünglicher Text). */
  setTextValue(this: App, spot: TextSpot, value: string): void {
    const page = this.currentPage();
    if (spot.field) {
      if (page.kind === 'overview') {
        if (spot.field === 'title') this.project.overview.title = value;
        else if (spot.field === 'subtitle') this.project.overview.subtitle = value;
      } else if (page.kind === 'day') {
        const r = page.rows[0];
        if (spot.field === 'place' || spot.field === 'subtitle' || spot.field === 'date' || spot.field === 'region') r[spot.field] = value;
      }
      // Kennung folgt dem neuen Text, damit der Editor beim nächsten Rendern dieselbe Stelle findet
      spot.original = spot.text = value;
      spot.id = `${value}#0`;
      return;
    }
    const map = this.textOverrides(true);
    if (!map) return;
    if (!value || value === spot.original) delete map[spot.id];
    else map[spot.id] = value;
    spot.text = value || spot.original;
    this.pruneTextOverrides();
  },

  /** Leere Sammlungen eigener Texte entfernen (sie sollen nicht mitgespeichert werden). */
  pruneTextOverrides(this: App): void {
    const page = this.currentPage();
    if (page.kind === 'day') {
      const r = page.rows[0];
      if (r.texts && !Object.keys(r.texts[r.layout] ?? {}).length) delete r.texts[r.layout];
      if (r.texts && !Object.keys(r.texts).length) delete r.texts;
    } else if (page.kind === 'overview' && this.project.overview.texts && !Object.keys(this.project.overview.texts).length) {
      delete this.project.overview.texts;
    }
  },

  /** Kleinster Text unter einem Punkt (Seiten-mm). */
  textSpotAt(this: App, p: { x: number; y: number }): TextSpot | null {
    let best: TextSpot | null = null;
    for (const s of this.textSpots) {
      const q = s.m.inverse().transformPoint(new DOMPoint(p.x, p.y));
      const pad = s.rect.h * 0.15;
      if (q.x < s.rect.x - pad || q.x > s.rect.x + s.rect.w + pad || q.y < s.rect.y - pad || q.y > s.rect.y + s.rect.h + pad) continue;
      if (!best || s.rect.w * s.rect.h < best.rect.w * best.rect.h) best = s;
    }
    return best;
  },

  /**
   * Klick auf einen Text eines bereits ausgewählten Elements öffnet das Eingabefeld (wie beim Umbenennen einer Datei).
   * Der erste Klick wählt aus und bleibt fürs Verschieben frei. Doppelklick auf einen Text: siehe drag.ts.
   */
  bindTextEditing(this: App): void {
    const ov = this.overlay;
    let before: string | null = null;
    let start = { x: 0, y: 0 };
    // Capture: läuft vor dem Auswählen in drag.ts, merkt sich also die Auswahl vor diesem Klick
    ov.addEventListener('pointerdown', (e) => {
      before = this.selKey;
      start = { x: e.clientX, y: e.clientY };
    }, true);
    ov.addEventListener('click', (e) => {
      if (this.routeMode || this.stringMode || this.textEditor) return;
      if (Math.hypot(e.clientX - start.x, e.clientY - start.y) > 4) return; // wurde verschoben
      if (!before || before !== this.selKey) return;
      const spot = this.textSpotAt(this.eventMm(e));
      if (spot) this.openTextEditor(spot);
    });
  },

  /** Enter auf einem ausgewählten Text: Eingabefeld für diesen Text öffnen. Liefert false, wenn keiner passt. */
  editSelectedText(this: App): boolean {
    const pl = this.placements.find((p) => p.key === this.selKey);
    if (!pl || pl.kind !== 'text') return false;
    const c = pl.m.transformPoint(new DOMPoint(pl.cx, pl.cy));
    const spot = this.textSpotAt({ x: c.x, y: c.y });
    if (!spot) return false;
    this.openTextEditor(spot);
    return true;
  },

  /** Eingabefeld mit Textcursor direkt über dem Text; Änderungen erscheinen sofort, Enter übernimmt, Esc verwirft. */
  openTextEditor(this: App, spot: TextSpot): void {
    this.closeTextEditor(true);
    const ov = this.overlay;
    const k = ov.clientWidth / ov.width;
    const bleed = geometry(this.curFormat()).bleed;
    const toCss = (x: number, y: number) => {
      const p = spot.m.transformPoint(new DOMPoint(x, y));
      return { x: ov.offsetLeft + (p.x + bleed) * this.pxPerMm * k, y: ov.offsetTop + (p.y + bleed) * this.pxPerMm * k };
    };
    const { x, y, w, h: hh } = spot.rect;
    const a = toCss(x, y), b = toCss(x + w, y), d = toCss(x, y + hh), c = toCss(x + w / 2, y + hh / 2);
    const width = Math.max(140, Math.hypot(b.x - a.x, b.y - a.y) + 24);
    const height = Math.max(26, Math.hypot(d.x - a.x, d.y - a.y) + 8);
    const angle = Math.atan2(b.y - a.y, b.x - a.x);
    const start = spot.text;
    const input = h('input', {
      type: 'text', class: 'text-editor', value: spot.text, placeholder: spot.original,
      title: spot.field ? `${FIELD_LABELS[spot.field] ?? spot.field} – Enter übernimmt, Esc verwirft` : `Text des Layouts: „${spot.original}“ – leer lassen für den ursprünglichen Text. Enter übernimmt, Esc verwirft.`,
      style: {
        left: `${c.x - width / 2}px`, top: `${c.y - height / 2}px`, width: `${width}px`, height: `${height}px`,
        fontSize: `${Math.max(13, Math.min(28, height * 0.55))}px`, transform: angle ? `rotate(${angle}rad)` : '',
      },
    }) as HTMLInputElement;
    input.addEventListener('input', () => {
      this.setTextValue(spot, input.value);
      this.changed({ table: !!spot.field });
    });
    input.addEventListener('keydown', (e) => {
      e.stopPropagation();
      if (e.key === 'Enter') this.closeTextEditor(true);
      else if (e.key === 'Escape') {
        this.setTextValue(spot, spot.field ? start : start === spot.original ? '' : start);
        this.closeTextEditor(true);
      }
    });
    input.addEventListener('blur', () => this.closeTextEditor(true));
    this.textEditor = input;
    ov.parentElement!.append(input);
    input.focus();
    input.select();
  },

  /** Eingabefeld schließen; refresh = Tabelle, Inspektor und Vorschau aktualisieren. */
  closeTextEditor(this: App, refresh: boolean): void {
    const ed = this.textEditor;
    if (!ed) return;
    this.textEditor = null;
    ed.remove();
    if (refresh) this.changed({ table: true, inspector: true });
  },

  /** Abschnitt „Texte auf der Seite“ (Inhalt folgt nach dem Zeichnen der Vorschau). */
  textsSection(this: App): HTMLElement {
    this.textsBox = h('div', { class: 'texts-list' });
    this.textsSig = '';
    const det = h('details', { class: 'sec texts-sec' },
      h('summary', {}, 'Texte auf der Seite'),
      h('p', { class: 'muted' }, 'Jeden Text kannst du auch direkt in der Vorschau ändern: Element anklicken und noch einmal auf den Text klicken (oder Doppelklick auf den Text). Leer lassen = ursprünglicher Text. Eigene Texte gelten für dieses Layout und Design.'),
      this.textsBox,
    );
    this.refreshTextsSection();
    return det;
  },

  /** Liste der Texte nach dem Rendern aktualisieren (ohne ein gerade benutztes Eingabefeld zu stören). */
  refreshTextsSection(this: App): void {
    const box = this.textsBox;
    if (!box || !box.isConnected) return;
    const seen = new Set<string>();
    const spots = this.textSpots.filter((s) => !seen.has(s.id) && seen.add(s.id));
    // eigene Werte, deren Originaltext das Layout nicht mehr zeigt (z. B. nach „Neu würfeln“ oder anderer Tag-Nummer)
    const orphans = Object.entries(this.textOverrides(false) ?? {}).filter(([id]) => !seen.has(id));
    const sig = [...spots.map((s) => s.id), '--', ...orphans.map(([id, v]) => `${id}=${v}`)].join('\n');
    if (box.contains(document.activeElement) || sig === this.textsSig) {
      // Werte der übrigen Felder angleichen (z. B. nach Bearbeiten in der Vorschau)
      box.querySelectorAll('input').forEach((inp) => {
        const s = spots.find((x) => x.id === inp.dataset.id);
        if (s && inp !== document.activeElement && inp.value !== s.text) inp.value = s.text;
      });
      return;
    }
    this.textsSig = sig;
    box.replaceChildren(...spots.map((s) => {
      const label = s.field ? FIELD_LABELS[s.field] ?? s.field : s.original.length > 32 ? `„${s.original.slice(0, 30)}…“` : `„${s.original}“`;
      const own = !s.field && s.text !== s.original;
      const inp = h('input', {
        type: 'text', value: s.text, placeholder: s.original, 'data-id': s.id,
        oninput: (e: Event) => {
          const v = (e.target as HTMLInputElement).value;
          this.setTextValue(s, v);
          (e.target as HTMLInputElement).dataset.id = s.id;
          this.changed({ table: !!s.field });
        },
      }) as HTMLInputElement;
      return h('div', { class: 'row2' + (own ? ' own-text' : '') }, h('label', { title: s.original }, label), inp);
    }));
    if (!spots.length) box.append(h('p', { class: 'muted' }, 'Auf dieser Seite gibt es keine bearbeitbaren Texte.'));
    if (!orphans.length) return;
    const original = (id: string) => id.replace(/#\d+$/, '');
    box.append(h('div', { class: 'orphan-texts' },
      h('p', { class: 'note' }, `⚠ ${orphans.length === 1 ? 'Ein eigener Text wird' : `${orphans.length} eigene Texte werden`} nicht angezeigt, weil das Layout den ursprünglichen Text nicht mehr zeigt (z. B. nach „Neu würfeln“ oder einer anderen Tag-Nummer):`),
      ...orphans.map(([id, value]) => h('div', { class: 'orphan' },
        h('span', { title: `ursprünglicher Text: ${original(id)}` }, `„${original(id)}“ → „${value}“`),
        h('button', {
          title: 'Diesen eigenen Text löschen',
          onclick: () => {
            const map = this.textOverrides(false);
            if (map) delete map[id];
            this.pruneTextOverrides();
            this.changed({ inspector: true });
          },
        }, '✕ löschen'),
      )),
    ));
  },
};
