import { expect, test } from '@playwright/test';
import { warteBis } from '../helpers/warten';
import fs from 'node:fs';
import path from 'node:path';

/**
 * Migration alter Reisepläne mit echtem Rendering im Browser (die Unit-Tests ersetzen das Rendern).
 * Die Module werden direkt vom Vite-Dev-Server geladen.
 */
const fixture = (name: string) => JSON.parse(fs.readFileSync(path.resolve('tests/fixtures', name), 'utf8'));

test('Reiseplan v1 wird mit echtem Rendering migriert', async ({ page }) => {
  await page.goto('/#zoom=sonne');
  await warteBis(page, () => (window as any).__ready === true);
  const raw = fixture('reiseplan-v1.json');
  const r = await page.evaluate(async (raw) => {
    const model = await import('/src/model.ts' as string);
    const { migrateProject } = await import('/src/migrate.ts' as string);
    const p = model.normalizeProject(raw);
    const changed = migrateProject(p);
    return { changed, version: p.version, rows: p.rows.map((r: any) => ({ motifs: r.motifs, suggested: r.suggested, designs: r.designs.length })) };
  }, raw);
  expect(r.changed).toBe(true);
  expect(r.version).toBe(3);
  r.rows.forEach((row, i) => {
    const alle: string[] = raw.rows[i].motifs;
    expect(row.motifs[0]).toBe(alle[0]); // Hauptmotiv bleibt immer
    expect(row.motifs.length).toBeGreaterThanOrEqual(1);
    for (const m of alle) expect([...row.motifs, ...row.suggested]).toContain(m); // nichts geht verloren
    for (const m of row.motifs) expect(row.suggested).not.toContain(m);
    expect(row.designs).toBe(1);
  });
  // Ergebnis des heutigen Codes festhalten (Liste der aktiven Motive je Tag)
  expect(JSON.stringify(r.rows.map((x) => x.motifs), null, 1)).toMatchSnapshot('migration-v1-motive.json');
});
