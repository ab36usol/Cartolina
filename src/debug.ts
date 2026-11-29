// Test-Ansicht (nur für Entwicklung/Prüfung): #page=3&layout=stempel&dpi=100&w=21&h=28&spread=1&seed=5
// Übersicht mit historischer Karte: #page=0&ovkarte=italia_chauchard&mapstil=nacht&ovzoom=auto
import { buildPages, cityMapOf, defaultProject, type LayoutId, type Page, pageFormat, type RouteLineStyle, studioOf } from './model';
import { loadMap } from './citymaps/catalog';
import type { MapStyle } from './citymaps/styles';
import { pixelSize } from './formats';
import { drawGuides, renderPage } from './render/page';
import { drawMotif } from './motifs/draw';
import { PALETTES, type PaletteId } from './palettes';
import type { FontSetId } from './fonts';
import { BADGE_STYLES, drawBadge, type BadgeStyle } from './achievements/badge';
import { defaultAchievements } from './achievements/list';
import { geometry } from './formats';
import { bindCustomMotifImages } from './motifs/custom';
import { readLayoutFile, storedImage, templateSvg } from './svg-layout';

export async function runDebug(app: HTMLElement, hash: URLSearchParams): Promise<boolean> {
  if (hash.get('erfolge')) {
    // Musterblatt: alle Erfolge in allen (oder einem) Stil(en). #erfolge=1&stil=medaille&locked=3
    let list = defaultAchievements();
    if (hash.get('nur')) list = list.filter((a) => hash.get('nur')!.split(',').includes(a.id));
    const locked = hash.get('locked');
    if (locked) locked.split(',').forEach((i) => (list[+i].unlocked = false));
    const styles = hash.get('stil') ? [hash.get('stil') as BadgeStyle] : BADGE_STYLES.map((s) => s.id);
    const cell = +(hash.get('cell') ?? 230), cols = list.length, labelH = 54, rowLabel = 46;
    const canvas = document.createElement('canvas');
    canvas.width = cols * cell;
    canvas.height = styles.length * (cell + labelH + rowLabel);
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = hash.get('hell') ? '#F2EEE6' : '#1E2228';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    const fg = hash.get('hell') ? '#2A2520' : '#E8E2D4';
    styles.forEach((st, r) => {
      const y0 = r * (cell + labelH + rowLabel);
      ctx.fillStyle = fg;
      ctx.font = '600 26px "Playfair Display"';
      ctx.textAlign = 'left';
      ctx.fillText(BADGE_STYLES.find((b) => b.id === st)!.name, 16, y0 + 34);
      list.forEach((a, i) => {
        drawBadge(ctx, a, i * cell + cell / 2, y0 + rowLabel + cell / 2, cell * 0.68, st);
        ctx.fillStyle = fg;
        ctx.textAlign = 'center';
        ctx.font = '600 15px "Josefin Sans"';
        ctx.fillText(a.title.length > 28 ? a.title.slice(0, 27) + '…' : a.title, i * cell + cell / 2, y0 + rowLabel + cell + 18, cell - 8);
      });
    });
    app.appendChild(canvas);
    return true;
  }
  if (hash.get('zoom')) {
    const ids = hash.get('zoom')!.split(',');
    const pal = (hash.get('pal') ?? 'meer') as PaletteId;
    const cols = 4, cell = 400;
    const canvas = document.createElement('canvas');
    canvas.width = cols * cell;
    canvas.height = Math.ceil(ids.length / cols) * cell;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = PALETTES[pal].colors.bg;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ids.forEach((id, i) => drawMotif(ctx, id, (i % cols) * cell + cell / 2, Math.floor(i / cols) * cell + cell / 2, cell * 0.86, { colors: PALETTES[pal].colors }));
    app.appendChild(canvas);
    return true;
  }
  if (!hash.has('page')) return false;
  const project = defaultProject();
  if (hash.get('w')) project.format.widthCm = +hash.get('w')!;
  if (hash.get('h')) project.format.heightCm = +hash.get('h')!;
  if (hash.get('spread')) project.format.spread = true;
  if (hash.get('merge')) project.rows[5].mergeWithPrev = true;
  if (hash.get('fs')) project.rows.forEach((r) => (r.fontSet = hash.get('fs') as FontSetId));
  if (hash.get('ovkarte')) {
    project.overview.mapType = hash.get('ovkarte')!;
    if (hash.get('mapstil')) project.overview.mapStyle = hash.get('mapstil') as MapStyle;
    if (hash.get('ovzoom')) project.overview.mapZoom = hash.get('ovzoom') as typeof project.overview.mapZoom;
    await loadMap(project.overview.mapType).catch((e) => console.warn(e));
  }
  const pages = buildPages(project);
  const pi = hash.get('page')!;
  const page: Page = pi === 'motifs' ? { kind: 'motifs' } : pi === 'studio' ? { kind: 'studio' } : pages[+pi];
  if (page.kind === 'studio') {
    // #page=studio&item=badge:0&pal=terracotta&bg=transparent&ratio=4:3&text=Ciao|caveat
    const st = studioOf(project);
    const [kind, id] = (hash.get('item') ?? 'motif:lanterna').split(':');
    st.item = kind === 'badge' ? { kind: 'badge', id: project.achievements.items[+id]?.id ?? '' } : { kind: 'motif', id };
    if (hash.get('pal')) st.palette = hash.get('pal') as PaletteId;
    if (hash.get('bg')) st.background = hash.get('bg') as typeof st.background;
    if (hash.get('ratio')) st.ratio = hash.get('ratio') as typeof st.ratio;
    for (const t of hash.getAll('text')) {
      const [text, font = 'playfair', color = '#1d3557'] = t.split('|');
      st.texts.push({ id: `t${st.texts.length}`, text, font, color, size: 10 });
    }
    if (hash.get('dreh')) st.edits[`studiotext-t0#0`] = { dx: 0, dy: -8, s: 1.2, r: -8 };
  }
  if (page.kind === 'day') {
    if (hash.get('layout')) page.rows[0].layout = hash.get('layout') as LayoutId;
    if (hash.get('seed')) page.rows[0].seed = +hash.get('seed')!;
    if (hash.get('pal')) page.rows[0].palette = hash.get('pal') as PaletteId;
    if (hash.get('eigenlayout') === 'muster') {
      // eigenes Layout aus der Muster-SVG (im Seitenverhältnis der Seite): #page=3&eigenlayout=muster
      const g = geometry(pageFormat(page, project));
      const blob = new Blob([templateSvg(g.trimW / g.trimH)], { type: 'image/svg+xml' });
      const { blob: clean, def } = await readLayoutFile(blob, 'Muster.svg');
      project.customLayouts = [{ id: 'eigen_layout_muster', ...def }];
      page.rows[0].layout = 'eigen_layout_muster';
      bindCustomMotifImages(new Map([['eigen_layout_muster', await storedImage(clean)]]));
    }
  }
  if (page.kind === 'day' && page.rows[0].layout === 'stadtplan') {
    // #page=8&layout=stadtplan&mapstil=kupferstich&linie=fussspuren&route=1&karte=genova1766
    const cm = cityMapOf(page.rows[0]);
    if (hash.get('karte')) cm.mapId = hash.get('karte')!;
    if (hash.get('mapstil')) cm.style = hash.get('mapstil') as MapStyle;
    if (hash.get('linie')) cm.lineStyle = hash.get('linie') as RouteLineStyle;
    if (hash.get('zoom2')) cm.zoom = +hash.get('zoom2')!;
    if (hash.get('route')) {
      cm.route = [
        { u: 0.3, v: 0.35, stop: true, name: 'Start' }, { u: 0.42, v: 0.42, stop: false, name: '' }, { u: 0.5, v: 0.55, stop: true, name: 'Piazza' },
        { u: 0.62, v: 0.5, stop: true, name: 'Kathedrale' }, { u: 0.7, v: 0.62, stop: false, name: '' }, { u: 0.74, v: 0.72, stop: true, name: 'Hafen' },
      ];
      cm.routeDone = hash.get('route') !== 'entwurf';
    }
    // erst zeichnen (und „bereit“ melden), wenn das Kartenbild geladen ist
    await loadMap(cm.mapId).then(() => draw(), (e) => console.warn(e));
    return true;
  }
  draw();
  return true;

  function draw(): void {
  const dpi = +(hash.get('dpi') ?? 100);
  const { w, h } = pixelSize(pageFormat(page, project), dpi);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  const t0 = performance.now();
  renderPage(ctx, page, project, { pxPerMm: dpi / 25.4, preview: false, photos: new Map() });
  if (hash.get('guides')) drawGuides(ctx, pageFormat(page, project), dpi / 25.4);
  console.log(`render ${Math.round(performance.now() - t0)} ms, ${w}x${h}`);
  app.appendChild(canvas);
  }
}
