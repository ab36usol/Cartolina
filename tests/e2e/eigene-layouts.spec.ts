import { expect, test, type Page } from '@playwright/test';
import fs from 'node:fs';
import { png } from '../helpers/png';
import { warteBis } from '../helpers/warten';

/** Eigene Layouts: SVG mit Platzhaltern und PNG hochladen, einstellen, im Projektordner speichern und laden, löschen. */

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- App-Instanz im Browser, bewusst ungetypt wie in den übrigen E2E-Tests
const app = <T>(page: Page, fn: (a: any) => T | Promise<T>): Promise<T> =>
  page.evaluate(`(${fn.toString()})(window.__cartolina)`) as Promise<T>;

async function starteNeuesProjekt(page: Page) {
  await page.goto('/');
  await warteBis(page, () => (window as unknown as { __ready?: boolean }).__ready === true);
  const dlg = page.locator('dialog.start');
  await expect(dlg).toBeVisible();
  await dlg.getByRole('button', { name: /Neues Projekt/ }).click();
  await expect(dlg).toHaveCount(0);
}

/** SVG im Seitenverhältnis 4:3 mit Platzhaltern rechts – dazu Dinge, die beim Bereinigen verschwinden müssen. */
const SVG = `<?xml version="1.0"?>
<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" xmlns:inkscape="http://www.inkscape.org/namespaces/inkscape"
     viewBox="0 0 400 300" onload="window.__xss = 1">
  <script>window.__xss = 2</script>
  <rect width="400" height="300" fill="#efe4cf"/>
  <rect x="10" y="10" width="380" height="280" fill="none" stroke="#7a3b2e" stroke-width="3"/>
  <image href="https://example.org/fremd.png" width="10" height="10"/>
  <rect id="foto" x="20" y="20" width="160" height="260" fill="#ccc"/>
  <g transform="translate(200 0)">
    <rect id="motiv-1" x="60" y="20" width="60" height="60" fill="#ddd"/>
    <text id="titel" x="90" y="150" font-size="30" fill="#7a3b2e" text-anchor="middle">Ort</text>
    <rect inkscape:label="untertitel" x="10" y="170" width="160" height="20"/>
    <rect data-name="motiv-2" x="10" y="220" width="40" height="40"/>
    <rect id="karte" x="70" y="210" width="110" height="70"/>
  </g>
</svg>`;

test('Eigene Layouts: SVG mit Platzhaltern und PNG hochladen, einstellen, speichern, laden, löschen', async ({ page }) => {
  const fehler: string[] = [];
  page.on('pageerror', (err) => fehler.push(err.message));
  await starteNeuesProjekt(page);
  await page.locator('table.plan tbody tr[data-id] td.c-day').nth(2).click({ position: { x: 3, y: 3 } });

  // SVG hochladen: wird gleich für den Tag übernommen, Platzhalter werden erkannt
  const ch = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: '＋ Eigenes Layout hochladen …' }).click();
  await (await ch).setFiles([{ name: 'Rahmen_Toskana.svg', mimeType: 'image/svg+xml', buffer: Buffer.from(SVG) }]);
  await expect(page.locator('.inspector .custom-layout-slots')).toContainText('Platzhalter: titel, untertitel, motiv-1, motiv-2, foto, karte');
  const l = await app(page, (a) => a.project.customLayouts[0]);
  expect(l).toMatchObject({ name: 'Rahmen Toskana', kind: 'svg', fit: 'cover' });
  expect(l.aspect).toBeCloseTo(4 / 3, 5);
  expect(l.slots.titel[0]).toMatchObject({ color: '#7a3b2e', align: 'center' });
  expect(l.slots.motiv).toHaveLength(2);
  // Lage über die Gruppen-Verschiebung hinweg: motiv-1 bei x = 260 von 400
  expect(l.slots.motiv[0].x).toBeCloseTo(0.65, 2);
  expect(l.slots.motiv[0].y).toBeCloseTo(20 / 300, 2);
  expect(await app(page, (a) => a.selectedRow().layout)).toBe(l.id);
  // Skripte und Ereignisse aus der Datei laufen nie
  expect(await page.evaluate(() => (window as unknown as { __xss?: number }).__xss)).toBeUndefined();

  // Titel steht im Platzhalter rechts (nicht am Standardplatz in der Mitte)
  await warteBis(page, () => (window as unknown as { __cartolina: { placements: { key: string }[] } }).__cartolina.placements.some((p) => p.key.startsWith('titel')));
  const titel = await app(page, (a) => {
    const p = a.placements.find((x: { key: string }) => x.key.startsWith('titel'));
    const c = p.m.transformPoint(new DOMPoint(p.cx, p.cy));
    return c.x / a.curFormat().widthCm / 10;
  });
  expect(titel).toBeGreaterThan(0.6);

  // einstellen: einpassen und umbenennen
  await page.locator('.inspector .layout-btn', { hasText: 'Ganz einpassen' }).click();
  expect(await app(page, (a) => a.project.customLayouts[0].fit)).toBe('contain');
  await page.locator('.inspector .custom-layout-name').fill('Toskana');
  await page.locator('.inspector .custom-layout-name').press('Enter');
  await page.locator('.inspector .custom-layout-name').blur();
  await expect(page.locator('.inspector .layout-btn', { hasText: 'Toskana' })).toHaveClass(/active/);
  // auch in der Tabelle wählbar
  await expect(page.locator('table.plan tbody tr[data-id]').nth(2).locator('select option', { hasText: 'Toskana' })).toHaveCount(1);

  // PNG als zweites Layout: Rahmen mit Foto darunter
  const ch2 = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: '＋ Eigenes Layout hochladen …' }).click();
  await (await ch2).setFiles([{ name: 'Polaroid-Rahmen.png', mimeType: 'image/png', buffer: png(200, [240, 240, 230]) }]);
  await expect(page.locator('.inspector .custom-layout-name')).toHaveValue('Polaroid Rahmen');
  await page.locator('.inspector label.chk', { hasText: 'Foto des Tages ganzseitig' }).locator('input').check();
  const l2 = await app(page, (a) => a.project.customLayouts[1]);
  expect(l2).toMatchObject({ kind: 'raster', aspect: 1, photoUnder: true });

  // Projektordner: lesbare Dateinamen, Rundlauf ohne Unterschiede
  const rt = await app(page, async (a) => a.folderRoundTrip());
  expect(rt.diffs).toEqual([]);
  expect(rt.files).toEqual(expect.arrayContaining(['eigene-layouts/Toskana.svg', 'eigene-layouts/Polaroid-Rahmen.png']));
  expect(await app(page, async (a) => a.zipRoundTrip())).toBe(true);

  // echter Ordner: gespeicherte SVG ist bereinigt; eine von Hand dazugelegte SVG wird beim Öffnen übernommen
  const handSvg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 400"><rect width="300" height="400" fill="#dde8ee"/><rect id="title" x="30" y="300" width="240" height="50"/></svg>';
  const geladen = await page.evaluate(async (hand) => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- OPFS und App-Instanz im Browser
    const a = (window as any).__cartolina;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const root = await (navigator as any).storage.getDirectory();
    const ordner = `layouts-${Date.now()}`;
    const dir = await root.getDirectoryHandle(ordner, { create: true });
    await a.folderTestWrite(dir);
    const lay = await dir.getDirectoryHandle('eigene-layouts');
    const svg = await (await (await lay.getFileHandle('Toskana.svg')).getFile()).text();
    const w = await (await lay.getFileHandle('Handgemacht.svg', { create: true })).createWritable();
    await w.write(hand);
    await w.close();
    a.photos.clear();
    await a.folderTestRead(dir);
    return {
      ordner,
      bereinigt: !/<script|onload|example\.org/i.test(svg) && svg.includes('id="titel"'),
      namen: a.project.customLayouts.map((l: { name: string }) => l.name),
      hand: a.project.customLayouts.find((l: { name: string }) => l.name === 'Handgemacht'),
      bilder: a.project.customLayouts.every((l: { id: string }) => a.photos.get(l.id)?.naturalWidth > 0),
      tag3: a.project.rows[2].layout,
    };
  }, handSvg);
  expect(geladen.bereinigt).toBe(true);
  expect(geladen.namen).toEqual(['Toskana', 'Polaroid Rahmen', 'Handgemacht']);
  expect(geladen.hand.kind).toBe('svg');
  expect(geladen.hand.aspect).toBeCloseTo(0.75, 5);
  expect(geladen.hand.slots.titel[0].y).toBeCloseTo(0.75, 2);
  expect(geladen.bilder).toBe(true);
  expect(geladen.tag3).toBe(l2.id);

  // löschen: Tag wechselt auf Postkarte, Datei verschwindet beim nächsten Speichern
  await page.locator('table.plan tbody tr[data-id] td.c-day').nth(2).click({ position: { x: 3, y: 3 } });
  page.once('dialog', (d) => d.accept());
  await page.locator('.inspector .custom-layout-delete').click();
  expect(await app(page, (a) => a.project.rows[2].layout)).toBe('postkarte');
  const danach = await page.evaluate(async (ordner) => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- OPFS und App-Instanz im Browser
    const a = (window as any).__cartolina;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const dir = await (await (navigator as any).storage.getDirectory()).getDirectoryHandle(ordner);
    await a.folderTestWrite(dir);
    const names: string[] = [];
    for await (const k of (await dir.getDirectoryHandle('eigene-layouts')).keys()) names.push(k);
    return names.sort();
  }, geladen.ordner);
  expect(danach).toEqual(['Handgemacht.svg', 'Toskana.svg']);

  // Muster-SVG zum Selbstgestalten
  const dl = page.waitForEvent('download');
  await page.getByRole('button', { name: '⬇ Muster-SVG' }).click();
  const datei = await dl;
  expect(datei.suggestedFilename()).toBe('Cartolina-Layout-Muster.svg');
  const muster = fs.readFileSync((await datei.path())!, 'utf8');
  for (const id of ['titel', 'untertitel', 'tag', 'motiv-1', 'foto', 'karte']) expect(muster).toContain(`id="${id}"`);
  expect(fehler).toEqual([]);
});
