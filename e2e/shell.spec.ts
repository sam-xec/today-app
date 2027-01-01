import { expect, test } from '@playwright/test';

test('shows the Irish date and rolls over at midnight while open', async ({ page }) => {
  await page.clock.install({ time: new Date('2027-07-05T22:59:50Z') });
  await page.goto('./');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Monday 5 July');
  await page.clock.runFor(15_000);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Tuesday 6 July');
});

test('opens with no errors', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (message) => message.type() === 'error' && errors.push(message.text()));
  page.on('pageerror', (error) => errors.push(String(error)));
  await page.goto('./', { waitUntil: 'networkidle' });
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  expect(errors).toEqual([]);
});

test.describe('offline', () => {
  test.skip(({ browserName }) => browserName !== 'chromium', 'Playwright only supports service workers in Chromium');

  test('works offline, and leaves the caches of other apps alone', async ({ page, context }) => {
    // The icon is on the same site but does not start the app, so caches can be planted first.
    await page.goto('./icon.svg');
    await page.evaluate(async () => {
      await caches.open('gymlog-v0');
      await caches.open('today-shell-old');
    });
    await page.goto('./');
    await page.evaluate(() => navigator.serviceWorker.ready);
    await expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBe(true);

    await context.setOffline(true);
    await page.reload();
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    expect(await page.evaluate(() => caches.has('gymlog-v0'))).toBe(true);
    expect(await page.evaluate(() => caches.has('today-shell-old'))).toBe(false);
  });

  test('saves its files again if another app deleted them', async ({ page, context }) => {
    await page.goto('./');
    await page.evaluate(() => navigator.serviceWorker.ready);
    await expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBe(true);
    await page.evaluate(async () => {
      for (const name of await caches.keys()) await caches.delete(name);
    });
    await page.reload();
    await expect
      .poll(() => page.evaluate(async () => Boolean(await caches.match(new URL('index.html', location.href)))))
      .toBe(true);
    await context.setOffline(true);
    await page.reload();
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  });
});
