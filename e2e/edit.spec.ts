import { expect, test, type Page } from '@playwright/test';
import { moveToLater, NORMAL, openAt, reloadAfterSave, seed, WEEK } from './helpers.ts';

/* Changing things from the place you see them. */

const headline = (page: Page) => page.getByRole('heading', { level: 1 });

test('a class can be called off for one week from the timeline, and brought back', async ({ page }) => {
  await openAt(page);
  await seed(page, NORMAL);
  const block = page.locator('.block.lecture', { hasText: 'Example Databases' });
  await block.click();
  await page.getByRole('button', { name: 'It’s cancelled this week' }).click();
  await expect(headline(page)).toHaveText('1 lecture, close shift at 17:00, upper day');
  await expect(block).toHaveCount(0);
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(block).toHaveCount(1);

  await block.click();
  await page.getByRole('button', { name: 'It’s cancelled this week' }).click();
  await expect(block).toHaveCount(0);
  await page.goto('./#/day/2027-02-08');
  await expect(headline(page)).toHaveText('2 classes, upper day');
});

test('a class can be edited for every week from the timeline', async ({ page }) => {
  await openAt(page);
  await seed(page, NORMAL);
  await page.locator('.block.lecture', { hasText: 'Example Databases' }).click();
  await page.getByRole('button', { name: 'Edit class' }).click();
  await page.getByLabel('Room (optional)').fill('Lab 9');
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.locator('.timeline')).toContainText('Lab, Lab 9');
});

test('a shift can be changed, deleted and brought back from the timeline', async ({ page }) => {
  await openAt(page);
  await seed(page, NORMAL);
  const block = page.locator('.block.shift');
  await block.click();
  await page.getByLabel('Ends').fill('23:00');
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.locator('.slot', { has: block })).toContainText('23:00');
  await block.click();
  await page.getByRole('button', { name: 'Delete' }).click();
  await expect(block).toHaveCount(0);
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(block).toHaveCount(1);
});

test('a gym session can be moved from the timeline, until it is done', async ({ page }) => {
  await openAt(page);
  await seed(page, NORMAL);
  await page.locator('.block.gym').click();
  await page.getByLabel('Another time this day').fill('15:00');
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.locator('.slot', { has: page.locator('.block.gym') })).toContainText('15:00');
  await page.getByRole('region', { name: 'Gym' }).getByRole('button', { name: 'Done' }).click();
  await expect(page.locator('.block.gym')).toContainText('Done');
  await expect(page.locator('button.block.gym')).toHaveCount(0);
});

test('a Top 3 task can be renamed, given a date, deleted and moved from Today', async ({ page }) => {
  await openAt(page);
  await seed(page, NORMAL);
  await page.getByRole('button', { name: 'Edit Finish lab report' }).click();
  await page.getByLabel('Task', { exact: true }).fill('Finish lab 2');
  await page.getByLabel('Due date (optional)').fill('2027-02-02');
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.locator('.task').first()).toContainText('Finish lab 2Due tomorrow');

  await page.getByRole('button', { name: 'Edit Buy bus ticket' }).click();
  await expect(page.getByRole('button', { name: 'Move to Later' })).toHaveCount(0); // it is already done
  await page.getByRole('button', { name: 'Delete' }).click();
  await expect(page.locator('.task-title')).toHaveText(['Finish lab 2']);
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(page.locator('.task-title')).toHaveText(['Finish lab 2', 'Buy bus ticket']);

  await moveToLater(page, 'Finish lab 2');
  await reloadAfterSave(page);
  await expect(page.locator('.task-title')).toHaveText(['Buy bus ticket']);
});

test('Week opens the shifts of the week on screen, and Back returns to it', async ({ page }) => {
  await openAt(page, 'week');
  await seed(page, WEEK);
  await page.getByRole('link', { name: 'Next week' }).click();
  await page.getByRole('link', { name: 'Add shifts' }).click();
  await expect(headline(page)).toHaveText('Shifts');
  await expect(page.locator('.week-nav')).toContainText('Next week 8 Feb to 14 Feb');
  await expect(page.getByRole('link', { name: 'Week', exact: true }).last()).toHaveAttribute('aria-current', 'page');
  await page.locator('.preset-bar').getByRole('button', { name: /^Open/ }).click();
  await page.locator('.back').click();
  await expect(headline(page)).toHaveText('Next week');
  await expect(page.locator('.totals')).toContainText('8 h');
  await expect(page.getByRole('link', { name: 'Edit shifts' })).toBeVisible();
});

test('the gym plan changes with one tap a day', async ({ page }) => {
  await openAt(page, 'settings/gym');
  await page.getByRole('group', { name: 'Monday' }).first().getByLabel('Rest').check();
  await expect(page.getByText('3 sessions')).toBeVisible();
  await page.goto('./#/today');
  await expect(headline(page)).toHaveText('Nothing on, rest day');
});

test('a new shift or class keeps its length when the start moves, until the end is set', async ({ page }) => {
  await openAt(page, 'settings/shifts');
  await page.getByRole('button', { name: 'Custom' }).click();
  await page.getByLabel('Starts').fill('20:00');
  await expect(page.getByLabel('Ends')).toHaveValue('02:00');
  await page.getByLabel('Ends').fill('04:00');
  await page.getByLabel('Starts').fill('21:00');
  await expect(page.getByLabel('Ends')).toHaveValue('04:00');

  await page.goto('./#/settings/lectures');
  await page.getByRole('button', { name: 'Add a class' }).click();
  await page.getByLabel('Starts', { exact: true }).fill('15:00');
  await expect(page.getByLabel('Ends', { exact: true })).toHaveValue('16:00');
});

test('a shift preset can be added, and is ready to use', async ({ page }) => {
  await openAt(page, 'settings/shifts');
  await page.getByRole('button', { name: 'Edit presets' }).click();
  await page.getByRole('button', { name: 'Add preset' }).click();
  const added = page.getByRole('group', { name: 'New preset' });
  await expect(added.getByLabel('Name')).toBeFocused();
  await expect(added.getByLabel('Name')).toBeInViewport({ ratio: 1 });
  await page.keyboard.type('Short');
  await page.getByRole('button', { name: 'Save' }).click();
  await page.locator('.preset-bar').getByRole('button', { name: /^Short/ }).click();
  await expect(page.locator('.shift-pill')).toHaveText('09:00 to 17:00');
});

test('days can be stepped through from Today and back', async ({ page }) => {
  await openAt(page);
  await seed(page, NORMAL);
  await page.getByRole('link', { name: /^Tomorrow/ }).click();
  await expect(page.locator('header time')).toHaveText('Tuesday 2 February');
  await page.getByRole('link', { name: 'Next day' }).click();
  await expect(page.locator('header time')).toHaveText('Wednesday 3 February');
  await page.getByRole('link', { name: 'Previous day' }).click();
  await expect(page.locator('header time')).toHaveText('Tuesday 2 February');
  await page.getByRole('link', { name: 'Previous day' }).click();
  await expect(page.getByRole('region', { name: 'Next' })).toBeVisible();
});

test('pulling a panel down closes it, and a small pull does not', async ({ page }) => {
  await openAt(page);
  await seed(page, NORMAL);
  await page.getByRole('button', { name: 'Edit Finish lab report' }).click();
  const dialog = page.getByRole('dialog');
  const pull = async (distance: number) => {
    const finger = { pointerType: 'touch', pointerId: 7, bubbles: true };
    const top = dialog.locator('header');
    await top.dispatchEvent('pointerdown', { ...finger, clientY: 400 });
    await top.dispatchEvent('pointermove', { ...finger, clientY: 400 + distance });
    await top.dispatchEvent('pointerup', { ...finger, clientY: 400 + distance });
  };
  await pull(40);
  await expect(dialog).toBeVisible();
  await expect(dialog).toHaveCSS('translate', 'none');
  await pull(160);
  await expect(dialog).toHaveCount(0);
});

test('the page stays where it was while a panel opens and closes', async ({ page }) => {
  await openAt(page);
  await seed(page, NORMAL);
  await page.evaluate(() => Promise.all(document.getAnimations().map((animation) => animation.finished)));
  const place = () => page.evaluate(() => scrollY);
  await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
  const before = await place();
  expect(before).toBeGreaterThan(300);
  await page.getByRole('button', { name: 'Move', exact: true }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  expect(await place()).toBe(before);
  await page.getByRole('button', { name: 'Close', exact: true }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  expect(await place()).toBe(before);
});

test('Save stays on screen in a form that is longer than the phone', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await openAt(page, 'settings/lectures');
  await page.getByRole('button', { name: 'Add a class' }).click();
  const save = page.getByRole('button', { name: 'Save' });
  await expect(save).toBeInViewport({ ratio: 1 });
  // A field that is reached with the keyboard is never left behind the button.
  const room = page.getByLabel('Room (optional)');
  await room.focus();
  const field = (await room.boundingBox())!;
  expect(field.y + field.height).toBeLessThanOrEqual((await save.boundingBox())!.y);
});
