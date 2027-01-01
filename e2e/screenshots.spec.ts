import { test } from '@playwright/test';

// Saves pictures to look at by eye, in screenshots/ (not committed).
const sizes = { phone: { width: 390, height: 844 }, laptop: { width: 1440, height: 900 } };

for (const [name, viewport] of Object.entries(sizes)) {
  for (const colorScheme of ['light', 'dark'] as const) {
    test(`${name} ${colorScheme}`, async ({ page, browserName }) => {
      await page.setViewportSize(viewport);
      await page.emulateMedia({ colorScheme });
      await page.goto('./');
      await page.screenshot({ path: `screenshots/home-${name}-${colorScheme}-${browserName}.png` });
    });
  }
}
