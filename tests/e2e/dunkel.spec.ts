import { expect, test, type Page } from '@playwright/test';
import { warteBis } from '../helpers/warten';

/** Dunkles Erscheinungsbild: Umschalter mit Mond, wird gemerkt, Seiten bleiben unverändert. */

async function starteNeuesProjekt(page: Page) {
  await page.goto('/');
  await warteBis(page, () => (window as unknown as { __ready?: boolean }).__ready === true);
  const dlg = page.locator('dialog.start');
  await expect(dlg).toBeVisible();
  await dlg.getByRole('button', { name: /Neues Projekt/ }).click();
  await expect(dlg).toHaveCount(0);
}

const hintergrund = (page: Page) => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
/** Prüfsumme der Seitenvorschau (Pixel der gerenderten Seite) */
const seitenPixel = (page: Page) => page.evaluate(() => {
  const c = document.querySelector('canvas.preview') as HTMLCanvasElement;
  const d = c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data;
  let s = 0;
  for (let i = 0; i < d.length; i += 97) s = (s * 31 + d[i]) % 1_000_000_007;
  return s;
});

test('Dunkles Erscheinungsbild: Mond schaltet um, Wahl bleibt nach Neuladen, Seite unverändert', async ({ page }) => {
  const fehler: string[] = [];
  page.on('pageerror', (err) => fehler.push(err.message));
  await starteNeuesProjekt(page);
  const hell = await hintergrund(page);
  const seiteHell = await seitenPixel(page);

  const knopf = page.locator('button.theme-btn');
  await expect(knopf).toHaveText('🌙');
  await knopf.click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expect(knopf).toHaveText('☀');
  await expect(knopf).toHaveAttribute('aria-pressed', 'true');
  expect(await hintergrund(page)).not.toBe(hell);
  // die Fotobuch-Seite selbst sieht genauso aus wie im hellen Modus
  expect(await seitenPixel(page)).toBe(seiteHell);

  // nach dem Neuladen weiterhin dunkel
  await page.reload();
  await warteBis(page, () => (window as unknown as { __ready?: boolean }).__ready === true);
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  // auch der Startdialog erscheint dunkel
  const dlg = page.locator('dialog.start');
  await expect(dlg).toBeVisible();
  expect(await dlg.evaluate((d) => getComputedStyle(d).backgroundColor)).not.toBe('rgb(255, 255, 255)');
  await dlg.getByRole('button', { name: /Neues Projekt/ }).click();
  await expect(dlg).toHaveCount(0);

  // zurück auf hell
  await page.locator('button.theme-btn').click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  expect(await hintergrund(page)).toBe(hell);
  expect(fehler).toEqual([]);
});
