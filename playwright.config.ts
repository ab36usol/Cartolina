import { defineConfig, devices } from '@playwright/test';

/**
 * Browser-Tests (Chromium):
 *  - visual: rendert Seiten über die Test-Ansicht (src/debug.ts) und vergleicht die Canvas-Pixel mit
 *    Referenzbildern in tests/visual/__screenshots__/ (npm run test:visual)
 *  - e2e: bedient die App wie ein Mensch (npm run test:e2e)
 * Der Vite-Dev-Server wird automatisch gestartet. Es wird nichts aus dem Internet geladen.
 */
export default defineConfig({
  testDir: 'tests',
  outputDir: 'test-results',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: 0,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  // Referenzbilder je Betriebssystem (Schriftglättung unterscheidet sich zwischen Windows und Linux)
  snapshotPathTemplate: '{testDir}/visual/__screenshots__/{platform}/{arg}{ext}',
  expect: {
    toMatchSnapshot: { maxDiffPixels: 0, threshold: 0 },
  },
  use: {
    baseURL: 'http://127.0.0.1:5173/',
    ...devices['Desktop Chrome'],
    deviceScaleFactor: 1,
    locale: 'de-DE',
    timezoneId: 'Europe/Berlin',
  },
  projects: [
    { name: 'visual', testMatch: 'visual/**/*.spec.ts' },
    { name: 'e2e', testMatch: 'e2e/**/*.spec.ts', use: { viewport: { width: 1600, height: 1000 }, acceptDownloads: true } },
  ],
  webServer: {
    command: 'npx vite --port 5173 --strictPort --host 127.0.0.1',
    url: 'http://127.0.0.1:5173/',
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
