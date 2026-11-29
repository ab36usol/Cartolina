import { expect, test, type Page } from '@playwright/test';
import { warteBis } from '../helpers/warten';

/** Große Vorschau: linker Bereich aus, Seite füllt die Bühne im richtigen Seitenverhältnis. */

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

async function canvasBox(page: Page) {
  return page.locator('canvas.preview').evaluate((c) => { const r = c.getBoundingClientRect(); return { w: r.width, h: r.height }; });
}

test('Große Vorschau: Knopf blendet den linken Bereich aus, Seitenverhältnis bleibt, Esc beendet', async ({ page }) => {
  const fehler: string[] = [];
  page.on('pageerror', (err) => fehler.push(err.message));
  await starteNeuesProjekt(page);
  await page.locator('table.plan tbody tr[data-id] td.c-day').nth(2).click({ position: { x: 3, y: 3 } });
  const klein = await canvasBox(page);

  await page.getByRole('button', { name: '⛶ Groß' }).click();
  await expect(page.locator('section.left')).toBeHidden();
  await warteBis(page, () => (document.querySelector('canvas.preview') as HTMLCanvasElement).getBoundingClientRect().width > 0);
  // deutlich größer; wie viel, hängt von Fenstergröße und Seitenformat ab (unter Linux in der CI etwa 1,27-fach)
  await expect.poll(async () => (await canvasBox(page)).w).toBeGreaterThan(klein.w * 1.15);
  const gross = await canvasBox(page);
  // gleiches Seitenverhältnis, nichts abgeschnitten: die Seite passt ganz in die Bühne
  expect(gross.w / gross.h).toBeCloseTo(klein.w / klein.h, 2);
  const buehne = await page.locator('.stage').evaluate((s) => { const r = s.getBoundingClientRect(); return { w: r.width, h: r.height }; });
  expect(gross.w).toBeLessThanOrEqual(buehne.w);
  expect(gross.h).toBeLessThanOrEqual(buehne.h);

  // Blättern und Verschieben funktionieren weiter
  await page.locator('.preview-bar button', { hasText: '▶' }).click();
  await expect(page.locator('.page-label')).toContainText('Seite 5');
  await warteBis(page, () => (window as unknown as { __cartolina: { placements: unknown[] } }).__cartolina.placements.length > 0);
  const key = await app(page, (a) => a.placements.find((p: { kind: string }) => p.kind === 'motif').key as string);
  const start = await elementPosition(page, key);
  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  await page.mouse.move(start.x + 40, start.y + 20, { steps: 6 });
  await page.mouse.up();
  expect(await app(page, (a) => Object.keys(a.selectedRow().motifEdits))).toContain(key);

  // Esc: zurück zur normalen Ansicht
  await page.keyboard.press('Escape');
  await expect(page.locator('section.left')).toBeVisible();
  await expect(page.getByRole('button', { name: '⛶ Groß' })).toBeVisible();
  await expect.poll(async () => (await canvasBox(page)).w).toBeLessThan(gross.w);
  expect(fehler).toEqual([]);
});
