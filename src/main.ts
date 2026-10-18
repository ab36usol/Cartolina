import './style.css';
import { loadFonts } from './fonts';
import { runDebug } from './debug';
import { App } from './ui/app';

async function boot() {
  const app = document.getElementById('app')!;
  try {
    await loadFonts();
  } catch (e) {
    console.warn(e);
  }
  const hash = new URLSearchParams(location.hash.slice(1));
  if (hash.has('page') || hash.has('zoom')) {
    app.innerHTML = '';
    runDebug(app, hash);
    (window as any).__ready = true;
    return;
  }
  const ui = new App(app);
  // Schnittstelle für automatische Tests / Beispiel-Exporte
  (window as any).__cartolina = ui;
  (window as any).__ready = true;
}

boot();
