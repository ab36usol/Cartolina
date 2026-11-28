import { defineConfig } from 'vitest/config';

/** Unit-Tests (npm test). Visuelle und E2E-Tests laufen über Playwright (playwright.config.ts). */
export default defineConfig({
  test: {
    include: ['tests/unit/**/*.test.ts'],
    environment: 'node',
    restoreMocks: true,
  },
});
