import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { collectErrors, MONDAY, NORMAL, openAt, reloadAfterSave, REVIEW, seed, shift, task, WEEK } from './helpers.ts';

test('gym: suggests a time that fits, can be done, undone and moved', async ({ page }) => {
  await openAt(page);
  await seed(page, NORMAL); // the close shift covers the usual gym time
  const card = page.getByRole('region', { name: 'Gym' });
  await expect(card).toContainText('18:00 doesn’t fit today. The closest free time is 15:45.');
  await expect(page.locator('.clash.overlap')).toHaveCount(2);
  await card.getByRole('button', { name: 'Use 15:45' }).click();
  await expect(card).toContainText('15:45 to 17:00');
  await expect(page.locator('.clash')).toHaveCount(0);

  await card.getByRole('button', { name: 'Done' }).click();
  await reloadAfterSave(page);
  await expect(card.getByRole('button', { name: 'Not done yet' })).toBeVisible();
  await card.getByRole('button', { name: 'Not done yet' }).click();

  await card.getByRole('button', { name: 'Move' }).click();
  await page.getByRole('button', { name: /Wednesday/ }).click();
  await expect(card).toContainText('Rest day');
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(card).toContainText('15:45 to 17:00');
  await expect(card.getByRole('link', { name: 'Open Gym Log' })).toHaveAttribute('href', 'https://sam-xec.github.io/gymlog-app/');
});

test('week: totals, clashes, busy week, and opening a day', async ({ page }) => {
  await openAt(page, 'week');
  await seed(page, WEEK);
  await expect(page.locator('.totals')).toContainText('32 h');
  await expect(page.locator('.totals')).toContainText('1 of 4');
  await expect(page.locator('.week-days li').nth(2)).toContainText('Clash');
  await page.getByRole('switch', { name: /Busy week/ }).click();
  await expect(page.locator('.totals')).toContainText('1 of 2');
  await page.getByRole('link', { name: 'Next week' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Next week');
  await expect(page.locator('.totals')).toContainText('0 of 4');
  await page.goBack();
  await page.locator('.week-days a').nth(2).click();
  await expect(page.getByText('Wednesday 3 February')).toBeVisible();
  await expect(page.getByText('Overlaps Example Maths')).toBeVisible();
  await page.getByRole('link', { name: 'Week', exact: true }).first().click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('This week');
});

test('shifts: warns when a shift overlaps a lecture', async ({ page }) => {
  await openAt(page, 'settings/shifts');
  await seed(page, { lectures: NORMAL.lectures });
  await page.locator('.preset-bar').getByRole('button', { name: /^Mid/ }).click();
  await expect(page.getByText('Overlaps Example Databases')).toBeVisible();
});

test('morning review: keep, later and drop', async ({ page }) => {
  await openAt(page);
  await seed(page, REVIEW);
  const review = page.getByRole('region', { name: 'Carry over?' });
  await review.getByRole('group', { name: /landlord/ }).getByRole('button', { name: 'Keep' }).click();
  await expect(page.locator('.top-three')).toContainText('landlord');
  await review.getByRole('button', { name: 'Drop' }).click();
  await expect(review).toHaveCount(0);
  await page.getByRole('button', { name: 'Undo' }).click();
  await review.getByRole('button', { name: 'Later' }).click();
  await page.getByRole('link', { name: 'Tasks' }).click();
  await expect(page.getByRole('button', { name: 'Read chapter 4', exact: true })).toBeVisible();
});

test.describe('later list', () => {
  const titles = (page: Page) => page.locator('.later .row-main');
  const later = ['First', 'Second', 'Third'].map((title, order) => task(title, title, order, { status: 'later', day: null }));

  test('reorders by dragging and by keyboard, and is kept', async ({ page }) => {
    await openAt(page, 'tasks');
    await seed(page, { tasks: later });
    const from = (await page.getByRole('button', { name: 'Move First' }).boundingBox())!;
    const to = (await page.getByRole('button', { name: 'Move Third' }).boundingBox())!;
    await page.mouse.move(from.x + 20, from.y + 20);
    await page.mouse.down();
    await page.mouse.move(to.x + 20, to.y + 24, { steps: 8 });
    await page.mouse.up();
    await expect(titles(page)).toHaveText(['Second', 'Third', 'First']);
    await reloadAfterSave(page);
    await expect(titles(page)).toHaveText(['Second', 'Third', 'First']);

    await page.getByRole('button', { name: 'Move First' }).focus();
    await page.keyboard.press('Space');
    await expect(page.getByText('Place 3 of 3.')).toBeAttached();
    await page.waitForTimeout(150); // the drag library starts listening for arrows just after pick-up
    await page.keyboard.press('ArrowUp');
    await expect(page.getByText('Place 2 of 3.')).toBeAttached();
    await page.keyboard.press('Space');
    await expect(titles(page)).toHaveText(['Second', 'First', 'Third']);
  });

  test('edits, adds a due date and deletes', async ({ page }) => {
    await openAt(page, 'tasks');
    await seed(page, { tasks: later });
    await page.getByRole('button', { name: 'Second', exact: true }).click();
    await page.getByLabel('Task', { exact: true }).fill('Second, edited');
    await page.getByLabel('Due date (optional)').fill('2027-02-05');
    await page.getByRole('button', { name: 'Save' }).click();
    await expect(titles(page).nth(1)).toHaveText('Second, editedDue Fri 5 Feb');
    await titles(page).nth(0).click();
    await page.getByRole('button', { name: 'Delete' }).click();
    await expect(titles(page)).toHaveCount(2);
    await page.getByRole('button', { name: 'Undo' }).click();
    await expect(titles(page)).toHaveCount(3);
  });
});

/** Every record in storage, to compare before and after. */
const stored = (page: Page) =>
  page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve) => {
      const request = indexedDB.open('today-db');
      request.onsuccess = () => resolve(request.result);
    });
    const names = [...db.objectStoreNames];
    const tx = db.transaction(names);
    const all = await Promise.all(names.map((name) => new Promise((resolve) => {
      const request = tx.objectStore(name).getAll();
      request.onsuccess = () => resolve([name, request.result]);
    })));
    db.close();
    return Object.fromEntries(all as [string, unknown[]][]);
  });

test('backup: save, wipe, then bring back gives exactly the same data', async ({ page }) => {
  const errors = collectErrors(page);
  await page.addInitScript(() => Object.defineProperty(navigator, 'canShare', { value: undefined })); // as on a laptop
  await openAt(page, 'settings/backup');
  await seed(page, { ...WEEK, tasks: NORMAL.tasks });
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Save a backup' }).click();
  const file = await download;
  expect(file.suggestedFilename()).toBe('today-backup-2027-02-01.json');
  const path = await file.path();
  await expect(page.getByText('Last saved Monday 1 February.')).toBeVisible();
  const before = await stored(page);
  expect(before.shifts).toHaveLength(4);

  await page.getByRole('button', { name: 'Delete everything' }).click();
  await page.getByRole('button', { name: 'Delete', exact: true }).click();
  await expect(page.getByText('Everything was deleted.')).toBeVisible();
  expect((await stored(page)).shifts).toHaveLength(0);

  // Wiping goes back to first use, which is also where a new phone starts.
  await page.getByRole('link', { name: 'Bring back a backup' }).click();
  await page.getByLabel('Backup file').setInputFiles({ name: 'b.json', mimeType: 'application/json', buffer: readFileSync(path) });
  await expect(page.getByText('Shifts 4 added')).toBeVisible();
  await page.getByRole('button', { name: 'Replace' }).click();
  await expect(page.getByText('Backup brought back.')).toBeVisible();
  expect(await stored(page)).toEqual(before);
  expect(errors).toEqual([]);
});

test('backup: uses the share sheet on a phone, and cancelling does not count as saved', async ({ page }) => {
  await page.addInitScript(() => {
    const shared: string[] = [];
    Object.assign(window, { shared, cancelShare: true });
    Object.defineProperty(navigator, 'canShare', { value: () => true });
    Object.defineProperty(navigator, 'share', {
      value: async ({ files }: { files: File[] }) => {
        if ((window as never as { cancelShare: boolean }).cancelShare) throw new DOMException('', 'AbortError');
        shared.push(files[0]!.name);
      },
    });
  });
  await openAt(page, 'settings/backup');
  await page.getByRole('button', { name: 'Save a backup' }).click();
  await expect(page.getByText('Not backed up yet.')).toBeVisible();
  await page.evaluate(() => Object.assign(window, { cancelShare: false }));
  await page.getByRole('button', { name: 'Save a backup' }).click();
  await expect(page.getByText('Backup saved.')).toBeVisible();
  expect(await page.evaluate(() => (window as never as { shared: string[] }).shared)).toEqual(['today-backup-2027-02-01.json']);
});

test('backup: a broken file changes nothing', async ({ page }) => {
  await openAt(page, 'settings/backup');
  await seed(page, { shifts: [shift('s', MONDAY, '17:00', '01:00')] });
  const before = await stored(page);
  for (const text of ['{"app":"today","form', '{"hello":1}', '{"app":"today","format":1,"data":{"lectures":[]}}']) {
    await page.getByLabel('Backup file').setInputFiles({ name: 'b.json', mimeType: 'application/json', buffer: Buffer.from(text) });
    await expect(page.getByRole('alert')).toContainText('Nothing was changed.');
  }
  await expect(page.getByRole('dialog')).toHaveCount(0);
  expect(await stored(page)).toEqual(before);
});

test('backup: reminds after 14 days, and can wait', async ({ page }) => {
  await openAt(page);
  await seed(page, { shifts: [shift('s', MONDAY, '17:00', '01:00')] });
  const reminder = page.getByRole('region', { name: 'Backup reminder' });
  await expect(reminder).toHaveCount(0);
  await page.clock.setFixedTime(new Date('2027-02-16T12:00:00Z'));
  await page.reload();
  await reminder.getByRole('button', { name: 'Not now' }).click();
  await expect(reminder).toHaveCount(0);
});
