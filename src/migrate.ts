/** Migration älterer Projektstände (Version 1 und 2) auf das aktuelle Format (Version 3). */
import { buildPages, defaultRows, designsOf, PROJECT_VERSION, syncActiveDesign, type Project } from './model';
import { renderPage } from './render/page';
import { lastContentIds } from './motifs/draw';

/**
 * Version 1 → 2: Bisher wurden nur so viele Motive gezeigt, wie das Layout Plätze hatte.
 * Jetzt erscheinen alle gewählten Motive. Damit sich keine Seite plötzlich füllt, bleiben nur die
 * bisher sichtbaren Motive aktiv – die übrigen wandern in die Vorschläge (nichts geht verloren).
 */
export function migrateProject(p: Project): boolean {
  if (p.version >= PROJECT_VERSION) return false;
  if (p.version < 2) migrateV1(p);
  // Version 2 → 3: jede Zeile bekommt ihr erstes Design „Standard“ aus dem bisherigen Stand.
  // syncActiveDesign: Das Design entsteht schon beim Einlesen – es soll den migrierten Stand enthalten.
  for (const r of p.rows) {
    designsOf(r);
    syncActiveDesign(r);
  }
  p.version = PROJECT_VERSION;
  return true;
}

function migrateV1(p: Project): void {
  const canvas = document.createElement('canvas');
  canvas.width = 120;
  canvas.height = 90;
  const ctx = canvas.getContext('2d')!;
  const defaults = defaultRows();
  for (const page of buildPages(p)) {
    if (page.kind !== 'day') continue;
    // grob rendern und merken, welche Motive das Layout tatsächlich gezeigt hat
    renderPage(ctx, page, p, { pxPerMm: 0.3, preview: true, photos: new Map(), noExtras: true });
    const shown = lastContentIds();
    for (const r of page.rows) {
      const keep = r.motifs.filter((id, i) => i === 0 || shown.has(id));
      const dropped = r.motifs.filter((id) => !keep.includes(id));
      const def = defaults.find((d) => d.place === r.place);
      const sug = [...(r.suggested ?? []), ...dropped, ...(def?.suggested ?? [])];
      r.suggested = Array.from(new Set(sug)).filter((id) => !keep.includes(id));
      r.motifs = keep;
    }
  }
}
