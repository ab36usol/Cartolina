import { expect, test, type Page } from '@playwright/test';
import { png } from '../helpers/png';
import { warteBis } from '../helpers/warten';

/** Eigene Motive: PNG/JPG hochladen, verwenden, umbenennen, im Projektordner speichern und wieder laden, löschen. */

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

test('Eigene Motive: hochladen, verwenden, umbenennen, im Projektordner speichern und laden, löschen', async ({ page }) => {
  const fehler: string[] = [];
  page.on('pageerror', (err) => fehler.push(err.message));
  await starteNeuesProjekt(page);

  // Motiv-Auswahl von Tag 1 öffnen: Gruppe „Eigene Motive“ mit Kachel zum Hochladen
  await page.locator('table.plan tbody tr[data-id] .motif-btn').first().click();
  const picker = page.locator('dialog.picker');
  await expect(picker.locator('.custom-group h4')).toHaveText('Eigene Motive');
  const chooser = page.waitForEvent('filechooser');
  await picker.locator('.pick-upload').click();
  await (await chooser).setFiles([
    { name: 'Strandkorb_Bagnone.png', mimeType: 'image/png', buffer: png(120, [214, 40, 40]) },
    { name: 'notizen.txt', mimeType: 'text/plain', buffer: Buffer.from('kein Bild') },
  ]);
  await expect(picker.locator('.custom-group .pick-wrap')).toHaveCount(1);
  const cm = await app(page, (a) => a.project.customMotifs);
  expect(cm).toHaveLength(1);
  expect(cm[0].name).toBe('Strandkorb Bagnone');
  expect(cm[0].id).toMatch(/^eigen_/);
  const id: string = cm[0].id;

  // wie jedes andere Motiv zum Tag hinzufügen
  await picker.locator('.custom-group .pick', { hasText: 'Strandkorb Bagnone' }).click();
  expect(await app(page, (a) => a.selectedRow().motifs)).toContain(id);
  await picker.getByRole('button', { name: 'Fertig' }).click();
  await warteBis(page, (k) => (window as unknown as { __cartolina: { placements: { id?: string }[] } }).__cartolina.placements.some((p) => p.id === k), id);
  // das Bild wird wirklich gezeichnet (Vorschaubild hat rote Pixel)
  const rot = await app(page, (a) => {
    const id = a.project.customMotifs[0].id;
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const img = new Image();
    return new Promise<boolean>((res) => {
      img.onload = () => {
        const g = c.getContext('2d')!;
        g.drawImage(img, 0, 0);
        const d = g.getImageData(32, 32, 1, 1).data;
        res(d[0] > 180 && d[1] < 90 && d[2] < 90);
      };
      img.src = a.thumb(id, { palette: 'meer', colors: {} });
    });
  });
  expect(rot).toBe(true);

  // umbenennen
  page.once('dialog', (d) => d.accept('Strandkorb'));
  await page.locator('table.plan tbody tr[data-id] .motif-btn').first().click();
  await picker.locator('.custom-group .pick-rename').click({ force: true });
  await expect(picker.locator('.custom-group .pick')).toContainText(['Strandkorb']);
  expect(await app(page, (a) => a.project.customMotifs[0].name)).toBe('Strandkorb');
  await picker.getByRole('button', { name: 'Fertig' }).click();

  // Speichern im Projektordner: Bild unter eigene-motive/, Rundlauf ohne Unterschiede
  const rt = await app(page, async (a) => a.folderRoundTrip());
  expect(rt.diffs).toEqual([]);
  expect(rt.files).toContain('eigene-motive/Strandkorb.png');
  expect(await app(page, async (a) => a.zipRoundTrip())).toBe(true);

  // in einen echten Ordner schreiben, ein Bild von Hand dazulegen, wieder öffnen
  const geladen = await page.evaluate(async ([extra]) => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- OPFS und App-Instanz im Browser
    const a = (window as any).__cartolina;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const root = await (navigator as any).storage.getDirectory();
    const ordner = `eigene-${Date.now()}`;
    const dir = await root.getDirectoryHandle(ordner, { create: true });
    await a.folderTestWrite(dir);
    const motive = await dir.getDirectoryHandle('eigene-motive');
    const names: string[] = [];
    for await (const k of motive.keys()) names.push(k);
    const fh = await motive.getFileHandle('Gelato.png', { create: true });
    const w = await fh.createWritable();
    await w.write(new Uint8Array(extra));
    await w.close();
    a.photos.clear();
    await a.folderTestRead(dir);
    return {
      ordner,
      names,
      motive: a.project.customMotifs.map((m: { name: string }) => m.name),
      bilder: a.project.customMotifs.every((m: { id: string }) => a.photos.get(m.id)?.naturalWidth > 0),
      tag1: a.project.rows[0].motifs,
    };
  }, [Array.from(png(80, [40, 120, 214]))]);
  expect(geladen.names).toEqual(['Strandkorb.png']);
  expect(geladen.motive).toEqual(['Strandkorb', 'Gelato']);
  expect(geladen.bilder).toBe(true);
  expect(geladen.tag1).toContain(id);

  // löschen: verschwindet auch vom Tag; Rückgängig holt es zurück
  page.once('dialog', (d) => d.accept());
  await page.locator('table.plan tbody tr[data-id] .motif-btn').first().click();
  await picker.locator('.custom-group .pick-wrap', { hasText: 'Strandkorb' }).locator('.pick-delete').click({ force: true });
  await expect(picker.locator('.custom-group .pick-wrap')).toHaveCount(1);
  expect(await app(page, (a) => a.project.rows[0].motifs)).not.toContain(id);
  await picker.getByRole('button', { name: 'Fertig' }).click();
  // erneut speichern: das gelöschte Motiv verschwindet auch aus dem Ordner
  const danach = await page.evaluate(async (ordner) => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- OPFS und App-Instanz im Browser
    const a = (window as any).__cartolina;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const dir = await (await (navigator as any).storage.getDirectory()).getDirectoryHandle(ordner);
    await a.folderTestWrite(dir);
    const names: string[] = [];
    for await (const k of (await dir.getDirectoryHandle('eigene-motive')).keys()) names.push(k);
    return names;
  }, geladen.ordner);
  expect(danach).toEqual(['Gelato.png']);
  await app(page, (a) => a.historyUndo());
  expect(await app(page, (a) => a.project.customMotifs.map((m: { name: string }) => m.name))).toEqual(['Strandkorb', 'Gelato']);
  expect(await app(page, (a) => a.project.rows[0].motifs)).toContain(id);

  // eigene Motive stehen auch in der Einzelauswahl (z. B. Motiv-Studio) zur Verfügung
  await page.getByRole('button', { name: '🎨 Motiv-Studio' }).click();
  await page.getByRole('button', { name: '🖼 Motiv wählen …' }).click();
  await picker.locator('.custom-group .pick', { hasText: 'Gelato' }).click();
  expect(await app(page, (a) => a.project.studio.item.id)).toMatch(/^eigen_/);
  expect(fehler).toEqual([]);
});
