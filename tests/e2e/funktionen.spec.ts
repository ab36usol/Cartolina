import { expect, test, type Page } from '@playwright/test';
import fs from 'node:fs';
import { warteBis } from '../helpers/warten';

/**
 * Weitere Bedienwege, die vorher nicht automatisch geprüft wurden: Export als ZIP und JPG, Erfolge-Export,
 * Stadtplan-Route, Pinnwand-Schnur und Speichern im Projektordner (über das Browser-eigene Dateisystem OPFS).
 */

const app = <T>(page: Page, fn: (a: any) => T | Promise<T>): Promise<T> =>
  page.evaluate(`(${fn.toString()})(window.__cartolina)`) as Promise<T>;

async function starteNeuesProjekt(page: Page) {
  await page.goto('/');
  await warteBis(page, () => (window as any).__ready === true);
  await page.locator('dialog.start').getByRole('button', { name: /Neues Projekt/ }).click();
}

async function waehleTag(page: Page, ort: string) {
  const id = await page.evaluate((ort) => (window as any).__cartolina.project.rows.find((r: any) => r.place === ort).id, ort);
  await page.locator(`table.plan tbody tr[data-id="${id}"] td.c-day`).click({ position: { x: 3, y: 3 } });
}

/** Einträge einer ZIP-Datei (Namen aus dem zentralen Verzeichnis). */
function zipNamen(buf: Buffer): string[] {
  let eocd = buf.length - 22;
  while (eocd >= 0 && buf.readUInt32LE(eocd) !== 0x06054b50) eocd--;
  const n = buf.readUInt16LE(eocd + 10);
  let off = buf.readUInt32LE(eocd + 16);
  const namen: string[] = [];
  for (let i = 0; i < n; i++) {
    const len = buf.readUInt16LE(off + 28), extra = buf.readUInt16LE(off + 30), comment = buf.readUInt16LE(off + 32);
    namen.push(buf.subarray(off + 46, off + 46 + len).toString('utf8'));
    off += 46 + len + extra + comment;
  }
  return namen;
}

/** Bildschirmposition eines Punkts in Seiten-mm. */
async function seitenPunkt(page: Page, x: number, y: number) {
  return page.evaluate(([x, y]) => {
    const a = (window as any).__cartolina;
    const ov: HTMLCanvasElement = document.querySelector('canvas.overlay')!;
    const r = ov.getBoundingClientRect();
    const bleed = Math.max(0, a.curFormat().bleedMm);
    return { x: r.left + ((x + bleed) * a.pxPerMm * r.width) / ov.width, y: r.top + ((y + bleed) * a.pxPerMm * r.height) / ov.height };
  }, [x, y]);
}

test('Alle Seiten als ZIP und einzelne Seite als JPG exportieren', async ({ page }) => {
  test.setTimeout(180_000);
  await starteNeuesProjekt(page);
  const zipDl = page.waitForEvent('download', { timeout: 150_000 });
  await page.getByRole('button', { name: '⬇ Alle als ZIP' }).click();
  const zip = await zipDl;
  expect(zip.suggestedFilename()).toBe('Kapitelseiten.zip');
  const namen = zipNamen(fs.readFileSync((await zip.path())!));
  expect(namen).toHaveLength(14);
  expect(namen[0]).toBe('00_Unsere-Reise.png');
  expect(namen).toContain('Tag03_Cinque-Terre.png');
  expect(namen).toContain('99_Erfolge.png');

  await waehleTag(page, 'Genua');
  await page.locator('select.ft').selectOption('jpg');
  const jpgDl = page.waitForEvent('download', { timeout: 60_000 });
  await page.getByRole('button', { name: '⬇ Seite exportieren' }).click();
  const jpg = await jpgDl;
  expect(jpg.suggestedFilename()).toBe('Tag08_Genua.jpg');
  const bytes = fs.readFileSync((await jpg.path())!);
  expect(bytes[0]).toBe(0xff);
  expect(bytes[1]).toBe(0xd8);
});

test('Erfolge: einzelnes Abzeichen als PNG und alle als ZIP', async ({ page }) => {
  test.setTimeout(120_000);
  await starteNeuesProjekt(page);
  await page.getByRole('button', { name: '🏆 Erfolge' }).click();
  const einzeln = page.waitForEvent('download');
  await page.locator('.inspector button[title="Als PNG speichern"]').first().click();
  const png = await einzeln;
  expect(png.suggestedFilename()).toMatch(/\.png$/);
  const b = fs.readFileSync((await png.path())!);
  expect(b.subarray(1, 4).toString()).toBe('PNG');
  const alle = page.waitForEvent('download', { timeout: 100_000 });
  await page.getByRole('button', { name: '⬇ Alle Abzeichen als ZIP' }).click();
  const zip = await alle;
  const n = await app(page, (a) => a.project.achievements.items.length as number);
  expect(zipNamen(fs.readFileSync((await zip.path())!)).length).toBeGreaterThanOrEqual(n);
});

test('Stadtplan: Route per Klick setzen und beenden', async ({ page }) => {
  await starteNeuesProjekt(page);
  await waehleTag(page, 'Genua');
  await page.locator('.layout-btn', { hasText: 'Stadtplan' }).click();
  await page.getByRole('button', { name: '✎ Route beginnen' }).click();
  // warten, bis das Kartenbild geladen und gezeichnet ist (erst dann kennt die App den Kartenausschnitt)
  await warteBis(page, () => { const t = (window as any).__cartolina.routeTarget(); return !!t && t.vp.box.w > 0; });
  // drei Klicks in den Kartenausschnitt
  const box = await app(page, (a) => a.routeTarget().vp.box);
  for (const [fx, fy] of [[0.35, 0.4], [0.5, 0.5], [0.65, 0.45]]) {
    const p = await seitenPunkt(page, box.x + box.w * fx, box.y + box.h * fy);
    await page.mouse.click(p.x, p.y);
  }
  expect(await app(page, (a) => a.selectedRow().cityMap.route.length)).toBe(3);
  await page.getByRole('button', { name: '✓ Route beenden' }).click();
  const cm = await app(page, (a) => a.selectedRow().cityMap);
  expect(cm.routeDone).toBe(true);
  expect(cm.route.every((p: any) => p.u >= 0 && p.u <= 1 && p.v >= 0 && p.v <= 1)).toBe(true);
});

test('Pinnwand: eigene Schnur setzen', async ({ page }) => {
  await starteNeuesProjekt(page);
  await waehleTag(page, 'Krimidinner');
  await page.locator('.design-row select').selectOption({ label: 'Pinnwand' });
  expect(await app(page, (a) => a.selectedRow().layout)).toBe('pinnwand');
  await page.getByRole('button', { name: '✎ Schnur bearbeiten' }).click();
  const g = await app(page, (a) => { const f = a.curFormat(); return { w: f.widthCm * 10, h: f.heightCm * 10 }; });
  const vorher = await app(page, (a) => a.selectedRow().pinboard?.threads?.length ?? 0);
  // Umschalt+Klick beginnt eine neue Schnur, weitere Klicks hängen Punkte an
  const p1 = await seitenPunkt(page, g.w * 0.08, g.h * 0.92);
  const p2 = await seitenPunkt(page, g.w * 0.3, g.h * 0.95);
  await page.keyboard.down('Shift');
  await page.mouse.click(p1.x, p1.y);
  await page.keyboard.up('Shift');
  await page.mouse.click(p2.x, p2.y);
  await page.getByRole('button', { name: '✓ Fertig' }).click();
  const threads = await app(page, (a) => a.selectedRow().pinboard.threads);
  expect(threads.length).toBeGreaterThan(vorher);
  expect(threads[threads.length - 1].points.length).toBeGreaterThanOrEqual(2);
});

test('Projektordner: speichern, laden und Warnung, wenn der Ordner anderswo gespeichert wurde', async ({ page }) => {
  const dialoge: string[] = [];
  page.on('dialog', (d) => { dialoge.push(d.message()); d.dismiss(); });
  await starteNeuesProjekt(page);
  const ordner = `test-${Date.now()}`;
  // in einen Ordner des Browser-eigenen Dateisystems schreiben und von dort laden (wie ein echter Projektordner)
  const geladen = await page.evaluate(async (ordner) => {
    const a = (window as any).__cartolina;
    a.project.name = 'OPFS-Test';
    const root = await (navigator as any).storage.getDirectory();
    const dir = await root.getDirectoryHandle(ordner, { create: true });
    dir.queryPermission = async () => 'granted';
    await a.folderTestWrite(dir);
    await a.folderTestRead(dir);
    (window as any).__testDir = dir;
    return { name: a.project.name, rows: a.project.rows.length, stamp: a.folderStamp };
  }, ordner);
  expect(geladen).toMatchObject({ name: 'OPFS-Test', rows: 12 });
  expect(geladen.stamp).toBeTruthy();

  // ändern und speichern: geht ohne Nachfrage in denselben Ordner
  await page.evaluate(async () => {
    const a = (window as any).__cartolina;
    a.project.rows[0].palette = 'noir';
    a.changed();
    await a.saveProject();
  });
  expect(dialoge).toEqual([]);
  const palette = await page.evaluate(async () => {
    const dir = (window as any).__testDir;
    const tage = await dir.getDirectoryHandle('tage');
    const tag1 = await tage.getDirectoryHandle('Tag01_Anreise');
    const f = await (await tag1.getFileHandle('Standard.json')).getFile();
    return JSON.parse(await f.text()).design.palette;
  });
  expect(palette).toBe('noir');

  // ein anderer Tab speichert in denselben Ordner → beim nächsten Speichern kommt eine Warnung
  await page.evaluate(async () => {
    const dir = (window as any).__testDir;
    const h = await dir.getFileHandle('cartolina-projekt.json');
    const m = JSON.parse(await (await h.getFile()).text());
    m.saved = '2030-01-01T00:00:00.000Z';
    const w = await h.createWritable();
    await w.write(JSON.stringify(m, null, 2) + '\n');
    await w.close();
    const a = (window as any).__cartolina;
    a.project.rows[0].palette = 'meer';
    await a.saveProject();
  });
  expect(dialoge).toHaveLength(1);
  expect(dialoge[0]).toContain('inzwischen an anderer Stelle gespeichert');
  // abgelehnt → der Stand des anderen Tabs bleibt
  const saved = await page.evaluate(async () => {
    const dir = (window as any).__testDir;
    return JSON.parse(await (await (await dir.getFileHandle('cartolina-projekt.json')).getFile()).text()).saved;
  });
  expect(saved).toBe('2030-01-01T00:00:00.000Z');
});

test('Druckprüfung: Text über die Schnittkante geschoben → Warnung, Markierung und Nachfrage vor dem Export', async ({ page }) => {
  const dialoge: string[] = [];
  page.on('dialog', (d) => { dialoge.push(d.message()); d.dismiss(); });
  await starteNeuesProjekt(page);
  await waehleTag(page, 'La Spezia');
  const badge = page.locator('.preflight-badge');
  await expect(badge).toHaveText('✓ Druckprüfung');

  // Untertitel per Maus weit nach rechts über den Rand ziehen
  await warteBis(page, () => (window as any).__cartolina.placements.some((p: any) => p.id === 'untertitel'));
  const start = await page.evaluate(() => {
    const a = (window as any).__cartolina;
    const pl = a.placements.find((p: any) => p.id === 'untertitel');
    const c = pl.m.transformPoint(new DOMPoint(pl.cx, pl.cy));
    const ov: HTMLCanvasElement = document.querySelector('canvas.overlay')!;
    const r = ov.getBoundingClientRect();
    const b = a.curFormat().bleedMm;
    return { x: r.left + ((c.x + b) * a.pxPerMm * r.width) / ov.width, y: r.top + ((c.y + b) * a.pxPerMm * r.height) / ov.height, right: r.right };
  });
  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  await page.mouse.move(start.right - 5, start.y, { steps: 10 });
  await page.mouse.up();
  await expect(badge).toContainText('Warnung');
  expect(await app(page, (a) => a.preflightIssues.some((i: any) => i.level === 'warn' && i.text.includes('Stadt am Golf der Poeten')))).toBe(true);

  // Markierung ein, Liste im Inspektor
  await badge.click();
  await expect(page.locator('details.preflight-sec')).toHaveAttribute('open', '');
  await expect(page.locator('.preflight-item.warn').first()).toContainText('Stadt am Golf der Poeten');

  // Export fragt nach; abgelehnt → kein Download
  let heruntergeladen = false;
  page.on('download', () => { heruntergeladen = true; });
  await page.getByRole('button', { name: '⬇ Seite exportieren' }).click();
  await expect.poll(() => dialoge.length).toBe(1);
  expect(dialoge[0]).toContain('Druckprüfung');
  expect(dialoge[0]).toContain('Trotzdem exportieren?');
  await page.waitForTimeout(500);
  expect(heruntergeladen).toBe(false);
});

test('Druckprüfung: Doppelseite meldet Text im Falz', async ({ page }) => {
  await starteNeuesProjekt(page);
  await waehleTag(page, 'Carrara');
  await page.locator('.format input[type=checkbox]').first().check(); // Doppelseite
  await expect(page.locator('.preflight-badge')).toContainText('Warnung');
  expect(await app(page, (a) => a.preflightIssues.map((i: any) => i.text).join(' | '))).toContain('Falz');
});

test('Leeres Projekt aus dem Startdialog', async ({ page }) => {
  await page.goto('/');
  await warteBis(page, () => (window as any).__ready === true);
  await page.locator('dialog.start').getByRole('button', { name: /Leeres Projekt/ }).click();
  const p = await app(page, (a) => ({ rows: a.project.rows.length, place: a.project.rows[0].place, titel: a.project.overview.title, erfolge: a.project.achievements.items.length, seiten: a.pages.length }));
  expect(p).toEqual({ rows: 1, place: '', titel: 'Meine Reise', erfolge: 0, seiten: 2 });
  await expect(page.locator('.inspector h3').first()).toHaveText('Tag 1 · ohne Titel');
});

test('Automatisch speichern in den verbundenen Projektordner', async ({ page }) => {
  await starteNeuesProjekt(page);
  await page.evaluate(async () => {
    const a = (window as any).__cartolina;
    a.project.name = 'Auto-Test';
    const root = await (navigator as any).storage.getDirectory();
    const dir = await root.getDirectoryHandle(`auto-${Date.now()}`, { create: true });
    dir.queryPermission = async () => 'granted';
    await a.folderTestWrite(dir);
    await a.folderTestRead(dir);
    (window as any).__testDir = dir;
    a.autosaveDelay = 500;
  });
  // einschalten über das Projektmenü
  await page.getByRole('button', { name: 'Projekt ▾' }).click();
  await page.getByLabel('Automatisch speichern').check();
  expect(await page.evaluate(() => localStorage.getItem('cartolina.automatisch-speichern'))).toBe('1');
  // Änderung → nach kurzer Zeit automatisch gespeichert
  await page.evaluate(() => { const a = (window as any).__cartolina; a.project.rows[1].palette = 'noir'; a.changed(); });
  await expect.poll(async () => page.evaluate(async () => {
    const dir = (window as any).__testDir;
    const f = await (await (await (await dir.getDirectoryHandle('tage')).getDirectoryHandle('Tag02_La-Spezia')).getFileHandle('Standard.json')).getFile();
    return JSON.parse(await f.text()).design.palette;
  }), { timeout: 10_000 }).toBe('noir');
  expect(await app(page, (a) => a.dirty)).toBe(false);
});

test('Stil übertragen: Palette und Schrift auf alle anderen Tage', async ({ page }) => {
  await starteNeuesProjekt(page);
  await waehleTag(page, 'Krimidinner'); // Palette noir, Schrift elegant
  await page.getByRole('button', { name: /Stil auf andere Tage übertragen/ }).click();
  const dlg = page.locator('dialog.style-transfer');
  await expect(dlg).toBeVisible();
  await dlg.getByLabel('Alle anderen Tage').check();
  await dlg.getByRole('button', { name: 'Übertragen' }).click();
  await expect(dlg).toHaveCount(0);
  const r = await app(page, (a) => a.project.rows.map((x: any) => `${x.palette}/${x.fontSet}`));
  expect(new Set(r)).toEqual(new Set(['noir/elegant']));
  // Layouts sind unverändert (nicht ausgewählt)
  expect(await app(page, (a) => a.project.rows[0].layout)).toBe('roadtrip');
});

test('Seitenübersicht: alle Seiten als Vorschaubilder, Klick springt zur Seite', async ({ page }) => {
  await starteNeuesProjekt(page);
  await page.getByRole('button', { name: '▦ Alle Seiten' }).click();
  const tiles = page.locator('.page-grid .grid-tile');
  await expect(tiles).toHaveCount(14);
  await expect(page.locator('.stage')).toBeHidden();
  // alle Seiten gezeichnet und geprüft
  await expect.poll(() => page.locator('.page-grid .grid-badge').evaluateAll((els) => els.every((e) => e.textContent !== '…')), { timeout: 15_000 }).toBe(true);
  await tiles.filter({ hasText: 'Tag 8 · Genua' }).click();
  await expect(page.locator('.page-grid')).toBeHidden();
  await expect(page.locator('.stage')).toBeVisible();
  await expect(page.locator('.page-label')).toContainText('Genua');
  // Esc schließt die Übersicht
  await page.getByRole('button', { name: '▦ Alle Seiten' }).click();
  await expect(page.locator('.page-grid')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('.page-grid')).toBeHidden();
});

test('Rückgängig und Wiederholen für alle Änderungen (Strg+Z / Strg+Y)', async ({ page }) => {
  page.on('dialog', (d) => d.accept());
  await starteNeuesProjekt(page);
  await waehleTag(page, 'Cinque Terre');
  const undo = page.locator('.table-tools button[title="Rückgängig (Strg+Z)"]');
  await expect(undo).toBeDisabled();

  // 1) Palette ändern (Inspektor), 2) Untertitel tippen (Tabelle), 3) Tag löschen
  const palette0 = await app(page, (a) => a.selectedRow().palette);
  await page.evaluate(() => { const a = (window as any).__cartolina; a.selectedRow().palette = 'noir'; a.changed({ inspector: true }); });
  await page.waitForTimeout(1100); // eigener Schritt
  const zeile = await app(page, (a) => a.selectedRow().id as string);
  await page.locator(`tr[data-id="${zeile}"] td.c-sub input`).fill('Neuer Untertitel');
  await page.waitForTimeout(1100);
  await page.getByRole('button', { name: '✕ Löschen' }).click();
  expect(await app(page, (a) => a.project.rows.length)).toBe(11);
  await expect(undo).toBeEnabled();

  // Strg+Z nimmt Schritt für Schritt zurück (Fokus nicht in einem Eingabefeld)
  await page.locator('.page-label').click();
  await page.keyboard.press('Control+z');
  expect(await app(page, (a) => a.project.rows.length)).toBe(12);
  expect(await app(page, (a) => a.project.rows[2].subtitle)).toBe('Neuer Untertitel');
  await page.keyboard.press('Control+z');
  expect(await app(page, (a) => a.project.rows[2].subtitle)).toBe('Wanderung durch die fünf Dörfer');
  expect(await app(page, (a) => a.project.rows[2].palette)).toBe('noir');
  await page.keyboard.press('Control+z');
  expect(await app(page, (a) => a.project.rows[2].palette)).toBe(palette0);
  await expect(undo).toBeDisabled();

  // Strg+Y stellt wieder her
  await page.keyboard.press('Control+y');
  await page.keyboard.press('Control+y');
  await page.keyboard.press('Control+y');
  expect(await app(page, (a) => a.project.rows.length)).toBe(11);
  // Tabelle zeigt den wiederhergestellten Stand
  await expect(page.locator('table.plan tbody tr[data-id]')).toHaveCount(11);
});

test('Übersicht: Motiv einer Station rechts ändern und zurücksetzen', async ({ page }) => {
  const fehler: string[] = [];
  page.on('pageerror', (err) => fehler.push(err.message));
  await starteNeuesProjekt(page);
  await page.locator('table.plan tbody tr.overview-row td').first().click();
  const zeile = page.locator('.inspector .ov-icon', { hasText: 'Anreise' });
  const id = await app(page, (a) => a.project.rows[0].id);
  const motiveVorher = await app(page, (a) => [...a.project.rows[0].motifs]);
  await zeile.locator('.ov-pick').click();
  const dialog = page.locator('dialog.picker');
  await expect(dialog).toContainText('auf der Übersicht');
  // ein Motiv wählen, das nicht das Hauptmotiv ist
  const wahl = dialog.locator('.pick:not(.on)').nth(5);
  await wahl.click();
  await expect(dialog).not.toBeVisible();
  const icons = await app(page, (a) => a.project.overview.icons);
  expect(icons?.[id]).toBeTruthy();
  expect(icons?.[id]).not.toBe(motiveVorher[0]);
  // die Motive der Tagesseite bleiben unverändert
  expect(await app(page, (a) => a.project.rows[0].motifs)).toEqual(motiveVorher);
  // gespeichert wird die Wahl mit
  expect(await app(page, async (a) => (await a.folderRoundTrip()).diffs)).toEqual([]);
  // zurück zum Hauptmotiv
  await page.locator('.inspector .ov-icon', { hasText: 'Anreise' }).locator('.ov-reset').click();
  expect(await app(page, (a) => 'icons' in a.project.overview)).toBe(false);
  // An- und Abreiseweg: in der Beispielreise über den Brenner, abschaltbar
  const weg = page.locator('.inspector select[title^="Weg von außerhalb"]');
  expect(await app(page, (a) => a.project.overview.approach)).toBe('brenner');
  await weg.selectOption('');
  expect(await app(page, (a) => 'approach' in a.project.overview)).toBe(false);
  await weg.selectOption('brenner');
  // Kiesstrand ist in der Beispielreise ausgeblendet; per Häkchen wieder auf die Karte
  const kies = await app(page, (a) => a.project.rows.find((r: { place: string }) => r.place === 'Kiesstrand').id);
  expect(await app(page, (a) => a.project.overview.hidden)).toEqual([kies]);
  await page.locator('.inspector .ov-icon', { hasText: 'Kiesstrand' }).locator('.ov-show').check();
  expect(await app(page, (a) => 'hidden' in a.project.overview)).toBe(false);
  // Motiv der Unterkunft wählen
  await page.locator('.inspector .ov-icon', { hasText: 'Unterkunft' }).locator('.ov-pick').click();
  await page.locator('dialog.picker .pick', { hasText: 'Villa mit Pool' }).first().click();
  expect(await app(page, (a) => a.project.overview.homeIcon)).toBe('villa_pool');
  expect(await app(page, async (a) => (await a.folderRoundTrip()).diffs)).toEqual([]);
  expect(fehler).toEqual([]);
});

test('Übersicht: historische Karte als Kartentyp wählen und Stil wechseln', async ({ page }) => {
  const fehler: string[] = [];
  page.on('pageerror', (err) => fehler.push(err.message));
  await starteNeuesProjekt(page);
  await page.locator('table.plan tbody tr.overview-row td').first().click();
  const typ = page.locator('.inspector select[title^="Schlichte Umrisskarte"]');
  await typ.selectOption('italia_chauchard');
  expect(await app(page, (a) => a.project.overview.mapType)).toBe('italia_chauchard');
  await expect(page.locator('.inspector')).toContainText('Bibliothèque nationale de France, gemeinfrei');
  await page.locator('.inspector .layout-btn', { hasText: 'Nacht & Gold' }).click();
  expect(await app(page, (a) => a.project.overview.mapStyle)).toBe('nacht');
  // Karte geladen und gezeichnet: Stationen liegen in der Kartenfläche
  await warteBis(page, () => (window as any).__cartolina.placements.some((p: any) => p.key.startsWith('karte')));
  // zurück auf schlicht
  await typ.selectOption('');
  expect(await app(page, (a) => 'mapType' in a.project.overview)).toBe(false);
  // gespeichert wird alles
  expect(await app(page, async (a) => (await a.folderRoundTrip()).diffs)).toEqual([]);
  expect(fehler).toEqual([]);
});
