/**
 * Layout „Stadtplan“: Karte, Stil und Ausschnitt einstellen, Route per Klick setzen.
 * Methoden der Klasse App (src/ui/app.ts), hier thematisch ausgelagert.
 */
import type { App } from './app';
import { cityMapOf, type CityMapSettings, type RouteLineStyle, type Row } from '../model';
import { h, toast } from './dom';
import { CITY_MAPS, CITY_MAP_MAP } from '../citymaps/catalog';
import { MAP_STYLES } from '../citymaps/styles';
import { fitRoute, mapToPage, mapViewport, type MapViewport } from '../render/layouts/stadtplan';
import { section, row2 } from './widgets';

export const citymapRouteMethods = {

  // ------------------------------------------------------------------ Stadtplan & Route

  /** Aktuelle Stadtplan-Seite mit Karte (für den Routen-Modus), sonst null. */
  routeTarget(this: App): { row: Row; cm: CityMapSettings; vp: MapViewport } | null {
    const page = this.currentPage();
    if (page.kind !== 'day' || page.rows[0].layout !== 'stadtplan') return null;
    const vp = mapViewport();
    if (!vp || vp.rowId !== page.rows[0].id) return null;
    return { row: page.rows[0], cm: cityMapOf(page.rows[0]), vp };
  },

  /** Index des Routenpunkts unter p (Seiten-mm) oder -1. */
  routePointAt(this: App, t: { cm: CityMapSettings; vp: MapViewport }, p: { x: number; y: number }): number {
    const tol = Math.min(t.vp.box.w, t.vp.box.h) * 0.022;
    let best = -1, bd = tol;
    t.cm.route.forEach((rp, i) => {
      const [x, y] = mapToPage(t.vp, rp.u, rp.v);
      const d = Math.hypot(x - p.x, y - p.y);
      if (d < bd) { bd = d; best = i; }
    });
    return best;
  },

  setRouteMode(this: App, on: boolean): void {
    const t = this.routeTarget();
    this.routeMode = on;
    if (t) {
      if (on) t.cm.routeDone = false;
      else {
        t.cm.routeDone = t.cm.route.length >= 2;
        // Erster und letzter Punkt sind immer Stopps
        if (t.cm.route.length) {
          t.cm.route[0].stop = true;
          t.cm.route[t.cm.route.length - 1].stop = true;
        }
      }
    }
    this.overlay.style.cursor = on ? 'crosshair' : 'default';
    this.changed({ inspector: true });
    if (on) toast('Klicke in die Karte: Klick = Stopp, Umschalt+Klick = Wegpunkt. Enter beendet die Route.', 5000);
  },

  cityMapSection(this: App, r: Row): HTMLElement[] {
    const cm = cityMapOf(r);
    const cur = CITY_MAP_MAP[cm.mapId];
    const stops = cm.route.filter((p) => p.stop).length;
    const ways = cm.route.length - stops;
    const slider = (label: string, min: number, max: number, step: number, val: number, set: (v: number) => void) =>
      h('label', { class: 'slider' }, label, h('input', { type: 'range', min, max, step, value: val, oninput: (e: Event) => { set(+(e.target as HTMLInputElement).value); this.changed(); } }));
    const mapSec = section('Stadtplan',
      row2(h('label', {}, 'Historische Karte'), h('select', {
        onchange: (e: Event) => {
          const id = (e.target as HTMLSelectElement).value;
          if (cm.route.length && !confirm('Die Route ist auf die bisherige Karte bezogen und wird gelöscht. Karte trotzdem wechseln?')) {
            (e.target as HTMLSelectElement).value = cm.mapId;
            return;
          }
          cm.mapId = id;
          cm.route = [];
          cm.routeDone = false;
          cm.zoom = 1;
          cm.cx = cm.cy = 0.5;
          this.changed({ inspector: true });
        },
      }, CITY_MAPS.map((m) => h('option', { value: m.id, selected: m.id === cm.mapId }, `${m.city} · ${m.year} · ${m.title}`)))),
      cur ? h('p', { class: 'muted' }, cur.credit) : null,
      h('div', { class: 'layout-grid' }, MAP_STYLES.map((s) => h('button', {
        class: 'layout-btn' + (s.id === cm.style ? ' active' : ''), title: s.hint,
        onclick: () => { cm.style = s.id; this.changed({ inspector: true }); },
      }, s.name))),
      h('p', { class: 'muted' }, MAP_STYLES.find((s) => s.id === cm.style)?.hint ?? ''),
      slider('Zoom', 1, 6, 0.05, cm.zoom, (v) => (cm.zoom = v)),
      slider('Ausschnitt waagrecht', 0, 1, 0.005, cm.cx, (v) => (cm.cx = v)),
      slider('Ausschnitt senkrecht', 0, 1, 0.005, cm.cy, (v) => (cm.cy = v)),
      h('div', { class: 'row-actions' },
        h('button', { onclick: () => { cm.zoom = 1; cm.cx = cm.cy = 0.5; this.changed({ inspector: true }); } }, 'Ganze Karte'),
        h('button', {
          disabled: cm.route.length < 1, title: 'Zoom und Ausschnitt so wählen, dass die ganze Route zu sehen ist',
          onclick: () => { const t = this.routeTarget(); if (t) { fitRoute(cm, t.vp); this.changed({ inspector: true }); } },
        }, '⤢ Auf Route zoomen'),
      ),
    );
    const status = this.routeMode
      ? '✎ Route wird gezeichnet – klicke in die Karte.'
      : cm.route.length
        ? `${stops} ${stops === 1 ? 'Stopp' : 'Stopps'}${ways ? `, ${ways} Wegpunkt${ways === 1 ? '' : 'e'}` : ''}${cm.routeDone ? '' : ' · Entwurf (noch nicht beendet)'}`
        : 'Noch keine Route.';
    let n = 0;
    const list = h('div', { class: 'route-list' }, cm.route.map((p, i) => {
      if (p.stop) n++;
      return h('div', { class: 'route-pt' + (p.stop ? '' : ' way') },
        h('span', { class: 'route-num', title: p.stop ? 'Stopp' : 'Wegpunkt' }, p.stop ? String(n) : '·'),
        p.stop
          ? h('input', { type: 'text', value: p.name, placeholder: 'Name (erscheint in der Legende)', oninput: (e: Event) => { p.name = (e.target as HTMLInputElement).value; this.changed(); } })
          : h('span', { class: 'muted grow' }, 'Wegpunkt'),
        h('button', { title: p.stop ? 'Zum Wegpunkt machen (ohne Nummer)' : 'Zum Stopp machen', onclick: () => { p.stop = !p.stop; this.changed({ inspector: true }); } }, p.stop ? '◦' : '●'),
        h('button', { title: 'Punkt löschen', onclick: () => { cm.route.splice(i, 1); if (cm.route.length < 2) cm.routeDone = false; this.changed({ inspector: true }); } }, '✕'),
      );
    }));
    const routeSec = section('Route',
      h('p', { class: 'route-status' + (this.routeMode ? ' active' : '') }, status),
      h('div', { class: 'row-actions' },
        this.routeMode
          ? h('button', { class: 'primary', onclick: () => this.setRouteMode(false), title: 'Enter' }, '✓ Route beenden')
          : h('button', { class: 'primary', onclick: () => this.setRouteMode(true) }, cm.route.length ? '✎ Route weiterzeichnen' : '✎ Route beginnen'),
        h('button', { disabled: !cm.route.length, title: 'Rücktaste', onclick: () => { cm.route.pop(); this.changed({ inspector: true }); } }, '↶ Letzter Punkt'),
        h('button', { disabled: !cm.route.length, onclick: () => { if (!confirm('Ganze Route löschen?')) return; cm.route = []; cm.routeDone = false; this.changed({ inspector: true }); } }, 'Route löschen'),
      ),
      h('p', { class: 'muted' }, 'Klick in die Karte = Stopp (nummeriert) · Umschalt+Klick = Wegpunkt (formt nur die Linie, z. B. entlang einer Gasse) · Punkte mit der Maus verschieben · Alt+Klick löscht einen Punkt · Enter beendet die Route.'),
      h('div', { class: 'layout-grid' }, ([['gestrichelt', 'Gestrichelt'], ['linie', 'Linie'], ['fussspuren', 'Fußspuren']] as [RouteLineStyle, string][]).map(([id, name]) => h('button', {
        class: 'layout-btn' + (id === cm.lineStyle ? ' active' : ''), onclick: () => { cm.lineStyle = id; this.changed({ inspector: true }); },
      }, name))),
      h('label', { class: 'chk' }, h('input', { type: 'checkbox', checked: cm.numbers, onchange: (e: Event) => { cm.numbers = (e.target as HTMLInputElement).checked; this.changed(); } }), ' Stopps nummerieren'),
      h('label', { class: 'chk' }, h('input', { type: 'checkbox', checked: cm.legend, onchange: (e: Event) => { cm.legend = (e.target as HTMLInputElement).checked; this.changed(); } }), ' Legende mit Stopp-Namen in der Kartusche'),
      cm.route.length ? list : null,
    );
    return [mapSec, routeSec];
  },
};
