import { expect, test, type Page } from '@playwright/test';
import { makeBackup } from '../src/domain/backup.ts';
import { emptyData } from '../src/domain/defaults.ts';
import { MONDAY, NORMAL, NOW, openAt, reloadAfterSave, seed, shift, skipSetup, task } from './helpers.ts';

/* One test for each problem an independent review found, so none of them come back. */

const breakSaving = (page: Page) =>
  page.evaluate(() => {
    IDBObjectStore.prototype.put = () => {
      throw new DOMException('Full for this test', 'QuotaExceededError');
    };
  });
const addTask = async (page: Page, title: string) => {
  await page.getByLabel('New task', { exact: true }).fill(title);
  await page.getByLabel('New task', { exact: true }).press('Enter');
};

test('clearing sample data keeps a real task, and can be undone', async ({ page }) => {
  await page.clock.setFixedTime(NOW);
  await page.goto('./');
  await page.getByRole('button', { name: 'Try with sample data' }).click();
  await addTask(page, 'My real task');
  await page.getByRole('button', { name: 'Clear it' }).click();
  await expect(page.locator('.task-title')).toHaveText(['My real task']);
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(page.locator('.task-title')).toHaveCount(3);
});

test('sample data is not offered once something has been entered', async ({ page }) => {
  await page.clock.setFixedTime(NOW);
  await page.goto('./#/settings/travel');
  await page.getByLabel('Gym', { exact: true }).fill('10');
  await page.getByRole('link', { name: 'Setup' }).click();
  await expect(page.getByRole('button', { name: 'Go to Today' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Try with sample data' })).toHaveCount(0);
});

test('a failed import or move never claims to have worked', async ({ page }) => {
  await openAt(page);
  await addTask(page, 'Stays put');
  await expect(page.locator('.task-title')).toHaveText('Stays put');
  await breakSaving(page);
  await page.getByRole('button', { name: 'Move Stays put to Later' }).click();
  await expect(page.getByText('That could not be saved.')).toBeVisible();
  await expect(page.locator('.task-title')).toHaveText('Stays put');

  await page.goto('./#/settings/backup');
  const data = { ...emptyData(), shifts: [shift('s', MONDAY, '09:00', '17:00')] };
  await page.getByLabel('Backup file').setInputFiles({ name: 'b.json', mimeType: 'application/json', buffer: Buffer.from(makeBackup(data, 0)) });
  await page.getByRole('button', { name: 'Replace' }).click();
  await expect(page.getByText('That could not be saved.')).toBeVisible();
  await expect(page.getByText('Backup brought back.')).toHaveCount(0);
  await page.goto('./#/today');
  await expect(page.locator('.task-title')).toHaveText('Stays put');
});

test('undo cannot put a fourth task in the Top 3', async ({ page }) => {
  await openAt(page);
  await seed(page, { tasks: ['A', 'B', 'C'].map((title, order) => task(title, title, order)) });
  await page.getByRole('button', { name: 'Move A to Later' }).click();
  await addTask(page, 'D');
  await expect(page.locator('.task-title')).toHaveText(['B', 'C', 'D']);
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(page.getByText('so it stays in Later')).toBeVisible();
  await expect(page.locator('.task-title')).toHaveText(['B', 'C', 'D']);
});

test('busy week drops to 2 sessions even after a gym time was changed', async ({ page }) => {
  await openAt(page);
  await seed(page, NORMAL);
  await page.getByRole('button', { name: 'Use 15:45' }).click();
  await page.getByRole('button', { name: 'Move', exact: true }).click();
  await page.getByRole('button', { name: /Wednesday/ }).click();
  await page.getByRole('link', { name: 'Week', exact: true }).click();
  await expect(page.locator('.chip.gym')).toHaveCount(4);
  await page.getByRole('switch', { name: /Busy week/ }).click();
  await expect(page.locator('.chip.gym')).toHaveCount(2);
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(page.locator('.chip.gym')).toHaveText(['Lower 18:00', 'Upper 18:00', 'Upper 18:00', 'Lower 18:00']);
});

test('messages do not cover the gym buttons or a tall preset bar', async ({ page }) => {
  await openAt(page);
  await seed(page, { ...NORMAL, presets: ['A', 'B', 'C', 'D', 'E'].map((id) => ({ id, name: `Extra ${id}`, start: '08:00', end: '12:00' })) });
  const clearOf = async (selector: string) => {
    const message = (await page.locator('.toast').boundingBox())!;
    const target = (await page.locator(selector).boundingBox())!;
    return message.y + message.height <= target.y || target.y + target.height <= message.y;
  };
  await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
  await page.getByRole('button', { name: 'Use 15:45' }).click();
  await expect.poll(() => clearOf('.gym-actions')).toBe(true);
  await page.goto('./#/settings/shifts');
  await page.locator('.preset-bar').getByRole('button', { name: /^Open/ }).click();
  await expect(page.getByText('Monday changed.')).toBeVisible();
  await expect.poll(() => clearOf('.preset-bar')).toBe(true);
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(page.locator('.shift-pill')).toHaveText('17:00 to 01:00');
});

test('travel keeps a zero, and keeps a number when leaving with Back', async ({ page }) => {
  await openAt(page, 'settings');
  await page.getByRole('link', { name: /Travel time/ }).click();
  await page.getByLabel('University and gym').fill('0');
  await page.getByLabel('University', { exact: true }).fill('35');
  await page.goBack();
  await page.getByRole('link', { name: /Travel time/ }).click();
  await expect(page.getByLabel('University', { exact: true })).toHaveValue('35');
  await expect(page.getByLabel('University and gym')).toHaveValue('0');
  await page.getByLabel('Work', { exact: true }).fill('999');
  await page.getByLabel('Work', { exact: true }).blur();
  await expect(page.getByLabel('Work', { exact: true })).toHaveValue('');
});

test('asks for a reload when a newer version has taken over the database', async ({ page }) => {
  await openAt(page);
  await page.evaluate(() => new Promise((resolve) => {
    const request = indexedDB.open('today-db', 99);
    request.onsuccess = resolve;
  }));
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Today was updated in another tab');
});

test('forms explain what is wrong', async ({ page }) => {
  await openAt(page, 'settings/lectures');
  await page.getByRole('button', { name: 'Add a class' }).click();
  await page.getByLabel('Module').fill('Example');
  await page.getByLabel('Semester starts').fill('0202-01-25');
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByRole('alert')).toContainText('up to a year');

  await page.goto('./#/settings/shifts');
  await page.getByRole('button', { name: 'Edit presets' }).click();
  await page.getByLabel('Name').first().fill('  ');
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByRole('alert')).toContainText('needs a name');
  await page.getByRole('button', { name: 'Close', exact: true }).click();
  await page.getByRole('button', { name: 'Custom' }).click();
  await page.getByLabel('Ends').fill('12:00');
  await expect(page.getByRole('alert')).toContainText('different from the start');

  await openAt(page, 'tasks');
  await seed(page, { tasks: [task('l', 'Keep my name', 0, { status: 'later', day: null })] });
  await page.getByRole('button', { name: 'Keep my name', exact: true }).click();
  await page.getByLabel('Task', { exact: true }).fill('   ');
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByRole('alert')).toHaveText('Add a name for the task.');
  await page.getByRole('button', { name: 'Delete' }).click();
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(page.getByRole('button', { name: 'Keep my name', exact: true })).toBeVisible();
});

test('dragging out of a form does not close it, tapping outside does', async ({ page }) => {
  await openAt(page, 'settings/shifts');
  await page.getByRole('button', { name: 'Custom' }).click();
  const title = (await page.getByRole('dialog').getByRole('heading').boundingBox())!;
  await page.mouse.move(title.x + 5, title.y + 5);
  await page.mouse.down();
  await page.mouse.move(100, 20, { steps: 4 });
  await page.mouse.up();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.mouse.click(100, 20);
  await expect(page.getByRole('dialog')).toHaveCount(0);
});

test('updating works in every open tab', async ({ page, context }) => {
  const current = await (await context.request.get('./sw.js')).text();
  let build = 'older';
  await context.route('**/today-app/sw.js', (route) =>
    route.fulfill({ contentType: 'text/javascript', body: current.replace(/const BUILD = '\w+'/, `const BUILD = '${build}'`) }));
  await page.goto('./');
  await expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBe(true);
  await skipSetup(page);
  const second = await context.newPage();
  await second.goto('./');

  // The first tab has been open since the very first visit, and still hears about the update.
  build = 'newer';
  await page.evaluate(async () => void (await (await navigator.serviceWorker.ready).update()));
  for (const tab of [page, second]) {
    const button = tab.getByRole('button', { name: 'Update' });
    await button.waitFor();
    const loaded = tab.waitForEvent('load');
    await button.click();
    await loaded;
    await expect(button).toHaveCount(0);
  }
  await reloadAfterSave(page);
});
