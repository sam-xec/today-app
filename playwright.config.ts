import { defineConfig } from '@playwright/test';

const phone = { viewport: { width: 390, height: 844 }, hasTouch: true };

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  workers: process.env.CI ? 2 : 6,
  // Everything is local, so anything slower than this is stuck.
  timeout: 12_000,
  expect: { timeout: 3_000 },
  reporter: 'list',
  use: { baseURL: 'http://localhost:4173/today-app/', timezoneId: 'Europe/Dublin', locale: 'en-IE' },
  projects: [
    { name: 'chromium', use: { browserName: 'chromium', ...phone } },
    { name: 'webkit', use: { browserName: 'webkit', ...phone } },
  ],
  webServer: {
    command: 'npm run build && npm run preview',
    url: 'http://localhost:4173/today-app/',
    reuseExistingServer: false,
  },
});
