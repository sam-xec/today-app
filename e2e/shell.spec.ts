import { expect, test } from '@playwright/test';
import { reloadAfterSave, skipSetup } from './helpers.ts';

test('shows the Irish date and rolls over at midnight while open', async ({ page }) => {
  await page.clock.install({ time: new Date('2027-07-05T22:59:50Z') });
  await page.goto('./');
  await skipSetup(page);
  await expect(page.locator('header time')).toHaveText('Monday 5 July');
  await page.clock.runFor(15_000);
  await expect(page.locator('header time')).toHaveText('Tuesday 6 July');
});

test('does not claim there is an update on a first visit', async ({ page }) => {
  await page.goto('./');
  await page.evaluate(() => navigator.serviceWorker.ready);
  await expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBe(true);
  await expect(page.getByText('A new version is ready')).toHaveCount(0);
});

test('offers a real update, keeps data, and moves to the new version', async ({ page, context }) => {
  // Plays the part of an older release: the same worker under another build id.
  const current = await (await context.request.get('./sw.js')).text();
  await context.route('**/today-app/sw.js', (route) =>
    route.fulfill({ contentType: 'text/javascript', body: current.replace(/const BUILD = '\w+'/, "const BUILD = 'older'") }));
  await page.goto('./');
  await page.evaluate(() => navigator.serviceWorker.ready);
  await expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBe(true);
  test.skip(!(await page.evaluate(() => caches.has('today-shell-older'))), 'This browser does not let tests replace the worker file');
  await skipSetup(page);
  await page.getByLabel('New task', { exact: true }).fill('Still here');
  await page.getByLabel('New task', { exact: true }).press('Enter');
  await expect(page.locator('.task-title')).toHaveText('Still here');

  await context.unroute('**/today-app/sw.js');
  await reloadAfterSave(page);
  const reloaded = page.waitForEvent('load');
  await page.getByRole('button', { name: 'Update' }).click();
  await reloaded;
  await expect.poll(() => page.evaluate(() => caches.has('today-shell-older'))).toBe(false);
  await expect(page.locator('.task-title')).toHaveText('Still here');
  await expect(page.getByText('A new version is ready')).toHaveCount(0);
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
