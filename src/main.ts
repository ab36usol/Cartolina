/** Einstieg: Schriften laden, dann die App starten – oder die Test-Ansicht (src/debug.ts), wenn der Link #page=…, #zoom=… oder #erfolge=… enthält. */
import './style.css';
import { loadFonts } from './fonts';
import { runDebug } from './debug';
import { App } from './ui/app';
import type { LayoutId } from './model';

async function boot() {
  const app = document.getElementById('app')!;
  try {
    await loadFonts();
  } catch (e) {
    console.warn(e);
  }
  const hash = new URLSearchParams(location.hash.slice(1));
  if (hash.has('page') || hash.has('zoom') || hash.has('erfolge')) {
    app.innerHTML = '';
    await runDebug(app, hash);
    window.__ready = true;
    return;
  }
  const ui = new App(app);
  // Startdialog nur bei normaler Nutzung (nicht bei Test-/Screenshot-Links)
  if (!hash.has('ansicht') && !hash.has('zeile')) ui.showStartDialog();
  if (hash.get('ansicht') === 'erfolge') ui.select({ kind: 'achievements' });
  // Direkt zu einer Zeile springen, z. B. #zeile=9 (für Tests/Screenshots)
  const zi = hash.get('zeile');
  const zr = zi != null ? ui.project.rows[+zi] : undefined;
  if (zr) {
    if (hash.get('layout')) zr.layout = hash.get('layout') as LayoutId;
    ui.select({ kind: 'row', id: zr.id });
  }
  // Schnittstelle für automatische Tests / Beispiel-Exporte
  window.__cartolina = ui;
  window.__ready = true;
}

boot();
