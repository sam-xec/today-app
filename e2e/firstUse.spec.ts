import { expect, test } from '@playwright/test';
import { collectErrors, NOW, openAt, reloadAfterSave } from './helpers.ts';

const heading = { level: 1 } as const;

test('first use: a step can be done, the rest skipped', async ({ page }) => {
  await page.clock.setFixedTime(NOW);
  await page.goto('./');
  await expect(page.getByRole('heading', heading)).toHaveText('Set up your day');
  await page.getByRole('link', { name: /Add this week’s shifts/ }).click();
  await page.locator('.preset-bar').getByRole('button', { name: /^Close/ }).click();
  await page.getByRole('link', { name: 'Setup' }).click();
  await expect(page.getByRole('link', { name: /shifts/ })).toContainText('Added');
  await page.getByRole('button', { name: 'Go to Today' }).click();
  await expect(page.getByRole('heading', heading)).toHaveText('Close shift at 17:00, upper day');
  await reloadAfterSave(page);
  await expect(page.getByRole('heading', heading)).toHaveText('Close shift at 17:00, upper day');
});

test('sample data fills the app and clears in one tap', async ({ page }) => {
  const errors = collectErrors(page);
  await page.clock.setFixedTime(NOW);
  await page.goto('./');
  await page.getByRole('button', { name: 'Try with sample data' }).click();
  await expect(page.locator('.timeline .block')).toHaveCount(3);
  await page.getByRole('button', { name: 'Clear it' }).click();
  await expect(page.getByRole('heading', heading)).toHaveText('Set up your day');
  await reloadAfterSave(page);
  await expect(page.getByRole('heading', heading)).toHaveText('Set up your day');
  expect(errors).toEqual([]);
});

test('moving to a new screen puts focus on its heading and names the tab', async ({ page }) => {
  await openAt(page);
  await page.getByRole('link', { name: 'Week', exact: true }).click();
  await expect(page.getByRole('heading', heading)).toBeFocused();
  await expect(page).toHaveTitle('This week · Today');
});

test('says plainly if saved data cannot be opened', async ({ page }) => {
  await page.addInitScript(() => {
    IDBFactory.prototype.open = () => {
      throw new DOMException('Blocked for this test', 'SecurityError');
    };
  });
  await page.goto('./');
  await expect(page.getByRole('heading', heading)).toHaveText('Your data could not be opened');
  await expect(page.getByRole('button', { name: 'Try again' })).toBeVisible();
});

test('says when a change could not be saved, and does not pretend it was', async ({ page }) => {
  await openAt(page);
  await page.evaluate(() => {
    IDBObjectStore.prototype.put = () => {
      throw new DOMException('Full for this test', 'QuotaExceededError');
    };
  });
  await page.getByLabel('New task', { exact: true }).fill('Will not fit');
  await page.getByLabel('New task', { exact: true }).press('Enter');
  await expect(page.getByText('That could not be saved.')).toBeVisible();
  await expect(page.locator('.task-title')).toHaveCount(0);
});

test('settings says when you are offline', async ({ page, context }) => {
  await openAt(page, 'settings');
  await expect(page.getByText('Ready to use offline.')).toBeVisible();
  await context.setOffline(true);
  await expect(page.getByText('You’re offline. Everything here still works.')).toBeVisible();
});
