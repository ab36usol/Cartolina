import type { Page } from '@playwright/test';
import { warteBis } from '../helpers/warten';

/**
 * Öffnet die Test-Ansicht (src/debug.ts) mit den gegebenen Hash-Parametern und liefert das gerenderte
 * Canvas als PNG. Wartet auf die Schriften und darauf, dass das Canvas eingehängt ist – beim Stadtplan
 * passiert das erst, wenn das Kartenbild geladen ist (also nach window.__ready).
 */
export async function renderDebug(page: Page, hash: string): Promise<Buffer> {
  // Nur den Hash zu ändern lädt die App nicht neu – deshalb erst eine leere Seite.
  await page.goto('about:blank');
  await page.goto('/#' + hash);
  await warteBis(page, () => (window as any).__ready === true);
  await page.evaluate(() => document.fonts.ready);
  const canvas = page.locator('#app canvas');
  await canvas.waitFor({ state: 'attached' });
  const dataUrl = await canvas.evaluate((c: HTMLCanvasElement) => c.toDataURL('image/png'));
  return Buffer.from(dataUrl.split(',')[1], 'base64');
}
