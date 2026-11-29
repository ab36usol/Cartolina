import { expect, test, type Page } from '@playwright/test';
import fs from 'node:fs';
import { warteBis } from '../helpers/warten';

/** Motiv-Studio: Motiv/Erfolg wählen, Farben, Text setzen und verschieben, Download in gewählter Auflösung. */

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

/** Bildschirmposition (Mitte) eines verschiebbaren Elements in der Vorschau. */
async function elementPosition(page: Page, key: string) {
  return page.evaluate((key) => {
    type Pl = { key: string; m: DOMMatrix; cx: number; cy: number };
    const a = (window as unknown as { __cartolina: { placements: Pl[]; pxPerMm: number; curFormat(): { bleedMm: number } } }).__cartolina;
    const pl = a.placements.find((p) => p.key === key)!;
    const c = pl.m.transformPoint(new DOMPoint(pl.cx, pl.cy));
    const ov: HTMLCanvasElement = document.querySelector('canvas.overlay')!;
    const r = ov.getBoundingClientRect();
    const bleed = Math.max(0, a.curFormat().bleedMm);
    return {
      x: r.left + ((c.x + bleed) * a.pxPerMm * r.width) / ov.width,
      y: r.top + ((c.y + bleed) * a.pxPerMm * r.height) / ov.height,
    };
  }, key);
}

/** Breite und Höhe aus dem PNG-Kopf (IHDR) */
function pngSize(b: Buffer): [number, number] {
  return [b.readUInt32BE(16), b.readUInt32BE(20)];
}

test('Motiv-Studio: Motiv wählen, Text setzen und verschieben, PNG in gewählter Auflösung', async ({ page }) => {
  const fehler: string[] = [];
  page.on('pageerror', (err) => fehler.push(err.message));
  await starteNeuesProjekt(page);
  const vorher = await app(page, (a) => JSON.stringify({ rows: a.project.rows, overview: a.project.overview, format: a.project.format }));

  await page.getByRole('button', { name: '🎨 Motiv-Studio' }).click();
  await expect(page.locator('.inspector h3').first()).toHaveText('🎨 Motiv-Studio');
  await expect(page.locator('.page-label')).toContainText('Motiv-Studio');

  // Motiv über die Auswahl wählen
  await page.getByRole('button', { name: '🖼 Motiv wählen …' }).click();
  await page.locator('dialog.picker .pick', { hasText: 'Burg von Bagnone' }).click();
  expect(await app(page, (a) => a.project.studio.item)).toEqual({ kind: 'motif', id: 'burg_bagnone' });
  // blättern
  await page.locator('.studio-nav button').last().click();
  expect(await app(page, (a) => a.project.studio.item.id)).not.toBe('burg_bagnone');
  await page.locator('.studio-nav button').first().click();
  expect(await app(page, (a) => a.project.studio.item.id)).toBe('burg_bagnone');

  // Palette wechseln (wie bei den Tagen)
  const palVorher = await app(page, (a) => a.project.studio.palette);
  await page.locator('.inspector .palettes button.pal:not(.active)').nth(2).click();
  expect(await app(page, (a) => a.project.studio.palette)).not.toBe(palVorher);

  // Text hinzufügen, ändern, Schrift und Farbe wählen
  await page.getByRole('button', { name: '＋ Text hinzufügen' }).click();
  const feld = page.locator('.studio-text input[type=text]').first();
  await feld.fill('Bagnone 2026');
  await page.locator('.studio-text select').first().selectOption('greatvibes');
  await page.locator('.studio-text input[type=color]').first().fill('#7a3b2e');
  const t = await app(page, (a) => a.project.studio.texts[0]);
  expect(t).toMatchObject({ text: 'Bagnone 2026', font: 'greatvibes', color: '#7a3b2e' });

  // Text in der Vorschau verschieben (wie alle Elemente)
  const key = `studiotext-${t.id}#0`;
  await warteBis(page, (k) => (window as unknown as { __cartolina: { placements: { key: string }[] } }).__cartolina.placements.some((p) => p.key === k), key);
  const start = await elementPosition(page, key);
  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  await page.mouse.move(start.x + 30, start.y - 40, { steps: 8 });
  await page.mouse.up();
  const e = await app(page, (a) => a.project.studio.edits);
  expect(Math.abs(e[key].dx) + Math.abs(e[key].dy)).toBeGreaterThan(0);

  // Download: 1024 px, transparent, PNG
  await page.locator('.inspector .layout-btn', { hasText: 'Transparent' }).click();
  await page.locator('.inspector select[title="Pixel der längeren Bildkante"]').selectOption('1024');
  const dl = page.waitForEvent('download');
  await page.getByRole('button', { name: '⬇ Bild herunterladen' }).click();
  const datei = await dl;
  expect(datei.suggestedFilename()).toBe('Motiv_Burg-von-Bagnone.png');
  const png = fs.readFileSync((await datei.path())!);
  expect(png.subarray(1, 4).toString()).toBe('PNG');
  expect(pngSize(png)).toEqual([1024, 1024]);

  // 16:9 als JPG
  await page.locator('.inspector select').filter({ hasText: '1:1 (quadratisch)' }).selectOption('16:9');
  await page.locator('.inspector select').filter({ hasText: 'PNG' }).selectOption('jpg');
  await expect(page.locator('.studio-px')).toHaveText('1024 × 576 px');
  const dl2 = page.waitForEvent('download');
  await page.getByRole('button', { name: '⬇ Bild herunterladen' }).click();
  const jpg = fs.readFileSync((await (await dl2).path())!);
  expect([jpg[0], jpg[1]]).toEqual([0xff, 0xd8]);

  // Erfolg als Abzeichen zeigen
  const ersterErfolg = await app(page, (a) => a.project.achievements.items[0].id);
  await page.locator('.studio-badge-select').selectOption(ersterErfolg);
  expect(await app(page, (a) => a.project.studio.item)).toEqual({ kind: 'badge', id: ersterErfolg });
  await warteBis(page, () => (window as unknown as { __cartolina: { placements: { key: string }[] } }).__cartolina.placements.some((p) => p.key === 'abzeichen#0'));

  // Seiten des Fotobuchs bleiben unberührt, Studio wird mitgespeichert
  expect(await app(page, (a) => JSON.stringify({ rows: a.project.rows, overview: a.project.overview, format: a.project.format }))).toBe(vorher);
  expect(await app(page, async (a) => (await a.folderRoundTrip()).diffs)).toEqual([]);
  // zurück zur Übersicht: alles wie gehabt
  await page.locator('table.plan tbody tr.overview-row td').first().click();
  await expect(page.locator('.page-label')).not.toContainText('Motiv-Studio');
  expect(fehler).toEqual([]);
});
