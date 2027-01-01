import { expect, test } from '@playwright/test';
import { MONDAY, NORMAL, openAt, reloadAfterSave, seed } from './helpers.ts';

test('a full week of shifts takes one tap a day, and is kept', async ({ page }) => {
  await openAt(page, 'settings/shifts');
  const bar = page.locator('.preset-bar');
  for (const name of [/^Close/, /^Mid/, 'Off', /^Open/, /^Close/, 'Off', /^Mid/]) {
    await bar.getByRole('button', { name }).click();
  }
  await expect(page.locator('.shift-pill')).toHaveText([
    '17:00 to 01:00', '11:00 to 19:00', '07:00 to 15:00', '17:00 to 01:00', '11:00 to 19:00',
  ]);
  await expect(page.getByText('40 hours')).toBeVisible();

  await page.getByRole('button', { name: 'Next week' }).click();
  await expect(page.locator('.shift-pill')).toHaveCount(0);
  await page.getByRole('button', { name: 'Copy last week' }).click();
  await expect(page.locator('.shift-pill')).toHaveCount(5);
  const message = (await page.locator('.toast').boundingBox())!;
  const buttons = (await page.locator('.preset-bar').boundingBox())!;
  expect(message.y + message.height).toBeLessThanOrEqual(buttons.y);
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(page.locator('.shift-pill')).toHaveCount(0);

  await openAt(page, 'today');
  await reloadAfterSave(page);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Close shift at 17:00, upper day');
});

test('custom shifts can be added, edited, deleted and brought back', async ({ page }) => {
  await openAt(page, 'settings/shifts');
  await page.getByRole('button', { name: 'Custom' }).click();
  await page.getByLabel('Starts').fill('22:00');
  await page.getByLabel('Ends').fill('06:30');
  await expect(page.getByText('8.5 hours, finishing the next day')).toBeVisible();
  await page.getByRole('button', { name: 'Save' }).click();
  await page.getByRole('button', { name: /^Edit shift/ }).click();
  await page.getByLabel('Ends').fill('05:00');
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.locator('.shift-pill')).toHaveText('22:00 to 05:00');
  await page.getByRole('button', { name: /^Edit shift/ }).click();
  await page.getByRole('button', { name: 'Delete' }).click();
  await expect(page.locator('.shift-pill')).toHaveCount(0);
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(page.locator('.shift-pill')).toHaveCount(1);
});

test('a class can be added, cancelled once, and skipped for a week', async ({ page }) => {
  await openAt(page, 'settings/lectures');
  await page.getByRole('button', { name: 'Add a class' }).click();
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByRole('alert')).toHaveText('Add a module name.');
  await page.getByLabel('Module').fill('Example Networks');
  await page.getByLabel('Lab', { exact: true }).check();
  await page.getByLabel('Starts', { exact: true }).fill('14:00');
  await page.getByLabel('Ends', { exact: true }).fill('16:00');
  await page.getByRole('button', { name: 'Save' }).click();
  await page.goto('./#/today');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('1 lab, upper day');

  await page.goto('./#/settings/lectures');
  await page.getByRole('button', { name: /Example Networks/ }).click();
  await page.getByText('Cancel a single class').click();
  await page.getByLabel('Monday 1 February is cancelled').check();
  await page.getByRole('button', { name: 'Save' }).click();
  await page.goto('./#/today');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Nothing on, upper day');

  await page.goto('./#/settings/lectures');
  await page.getByText('Weeks off').click();
  await page.getByLabel(/^Week 2/).check();
  await expect(page.getByText('Weeks off (1)')).toBeVisible();
});

test('a fourth task goes to Later, and done tasks stay done', async ({ page }) => {
  await openAt(page);
  const input = page.getByLabel('New task', { exact: true });
  for (const title of ['One', 'Two', 'Three', 'Four']) {
    await input.fill(title);
    await input.press('Enter');
    await expect(input).toHaveValue('');
    await expect(title === 'Four' ? page.getByText('so it went to Later') : page.getByText(title, { exact: true })).toBeVisible();
  }
  await expect(page.locator('.top-three .task')).toHaveCount(3);
  await page.getByRole('checkbox', { name: 'One' }).check();
  await expect(page.getByRole('checkbox', { name: 'One' })).toBeChecked();
  await reloadAfterSave(page);
  await expect(page.getByRole('checkbox', { name: 'One' })).toBeChecked();

  await page.getByRole('link', { name: 'Tasks' }).click();
  await expect(page.getByRole('button', { name: 'Four', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Do Four today' }).click();
  await expect(page.getByText('Your Top 3 is full. Move')).toBeVisible();
  await page.getByRole('link', { name: 'Today', exact: true }).click();
  await page.getByRole('button', { name: 'Move Two to Later' }).click();
  await expect(page.locator('.open-slot')).toHaveCount(1);
});

test('shows what is next, when to leave and free time', async ({ page }) => {
  await openAt(page, 'settings/travel');
  await page.getByLabel('University', { exact: true }).fill('40');
  await page.getByLabel('Work', { exact: true }).fill('10');
  await page.getByLabel('Work', { exact: true }).blur();
  await seed(page, { ...NORMAL, gymDays: [{ date: MONDAY, type: 'rest', start: null, done: false }] });
  await page.goto('./#/today');
  const panel = page.getByRole('region', { name: 'Next' });
  await expect(panel).toContainText('Example Databases');
  await expect(panel).toContainText('40 min');
  await expect(page.locator('.gap')).toHaveText(['Free 11:00 to 12:00', 'Free 14:00 to 16:20']);
});

test('the chosen theme is kept', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await openAt(page, 'settings');
  await page.getByLabel('Dark').check();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await reloadAfterSave(page);
  await expect(page.getByLabel('Dark')).toBeChecked();
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(18, 32, 27)');
});
