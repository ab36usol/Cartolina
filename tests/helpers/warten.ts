import { expect, type Page } from '@playwright/test';

/**
 * Wartet, bis fn im Browser true liefert. Ersatz für page.waitForFunction: Dieses übersetzt die Bedingung beim
 * wiederholten Abfragen per new Function – das blockiert die Content-Security-Policy der App (kein 'unsafe-eval').
 * page.evaluate unterliegt der CSP nicht.
 */
export async function warteBis<A>(page: Page, fn: (arg: A) => unknown, arg?: A, timeout = 30_000): Promise<void> {
  await expect.poll(() => page.evaluate(fn as (arg: A) => unknown, arg as A).then(Boolean, () => false), { timeout, intervals: [50, 100, 200] }).toBe(true);
}
