import type { Page } from '@playwright/test';
import type { AppData, Lecture, Shift, Task } from '../src/domain/types.ts';

/** Monday 1 February 2027, 11:20 in Ireland. All data here is made up. */
export const NOW = new Date('2027-02-01T11:20:00Z');
export const MONDAY = '2027-02-01';

/** Opens a screen as someone who has finished, or skipped, first use. */
export async function openAt(page: Page, route = '', now = NOW) {
  await page.clock.setFixedTime(now);
  await page.goto('./#/today');
  await skipSetup(page);
  await page.goto(`./#/${route}`);
  await page.getByRole('heading', { level: 1 }).waitFor();
}

export async function skipSetup(page: Page) {
  await page.getByRole('heading', { level: 1 }).waitFor();
  const skip = page.getByRole('button', { name: 'Skip for now' });
  if (await skip.isVisible()) await skip.click();
  await skip.waitFor({ state: 'detached' });
}

/** Puts made-up data straight into storage, then reloads. */
export async function seed(page: Page, data: Partial<Omit<AppData, 'settings'>>) {
  await page.evaluate(async (lists) => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open('today-db');
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    const names = Object.keys(lists);
    const tx = db.transaction(names, 'readwrite');
    for (const [name, items] of Object.entries(lists)) for (const item of items) tx.objectStore(name).put(item);
    await new Promise((resolve) => (tx.oncomplete = resolve));
    db.close();
  }, data);
  await page.reload();
  await page.getByRole('heading', { level: 1 }).waitFor();
}

/** Reloads once earlier saves are finished. A read has to wait for the writes before it. */
export async function reloadAfterSave(page: Page) {
  await page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve) => {
      const request = indexedDB.open('today-db');
      request.onsuccess = () => resolve(request.result);
    });
    const tx = db.transaction([...db.objectStoreNames]);
    for (const name of db.objectStoreNames) tx.objectStore(name).count();
    await new Promise((resolve) => (tx.oncomplete = resolve));
    db.close();
  });
  await page.reload();
  await page.getByRole('heading', { level: 1 }).waitFor();
}

export const lecture = (id: string, module: string, start: string, end: string, more: Partial<Lecture> = {}): Lecture => ({
  id, module, type: 'lecture', room: 'Hall A', weekday: 1, start, end,
  firstDate: '2027-01-25', lastDate: '2027-04-23', skippedWeeks: [], cancelledDates: [], ...more,
});
export const shift = (id: string, date: string, start: string, end: string, presetId: string | null = null): Shift => ({
  id, date, start, end, presetId, note: '',
});
export const task = (id: string, title: string, order: number, more: Partial<Task> = {}): Task => ({
  id, title, dueDate: null, status: 'today', day: MONDAY, order, completedAt: null, ...more,
});

/** Moves one of the Top 3 to Later, from its panel. */
export async function moveToLater(page: Page, title: string) {
  await page.getByRole('button', { name: `Edit ${title}` }).click();
  await page.getByRole('button', { name: 'Move to Later' }).click();
}

/** Problems the browser reports. Check it is empty at the end of a test. */
export function collectErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('console', (message) => message.type() === 'error' && errors.push(message.text()));
  page.on('pageerror', (error) => errors.push(String(error)));
  return errors;
}

export const NORMAL = {
  lectures: [lecture('a', 'Example Networks', '10:00', '11:00'), lecture('b', 'Example Databases', '12:00', '14:00', { type: 'lab', room: 'Lab 2' })],
  shifts: [shift('s', MONDAY, '17:00', '01:00', 'preset-close')],
  tasks: [
    task('t1', 'Finish lab report', 0),
    task('t2', 'Buy bus ticket', 1, { status: 'done', completedAt: 1 }),
    task('t3', 'Book dentist', 2, { status: 'later', day: null }),
  ],
};

const LONG = 'Write up the very long example assignment about networks, including diagrams, references, a summary and Supercalifragilisticexpialidocious_appendix_names';
export const BUSY = {
  lectures: ['08:00', '09:00', '10:00', '11:00', '12:00', '13:00'].map((start, index) =>
    lecture(`l${index}`, index === 3 ? 'Introduction to Example Systems with a Very Long Module Name' : `Example ${index + 1}`, start, `${Number(start.slice(0, 2)) + 1}:00`.padStart(5, '0')),
  ),
  shifts: [shift('n', '2027-01-31', '20:00', '02:00'), shift('s', MONDAY, '17:00', '01:00', 'preset-close')],
  tasks: [task('t1', LONG, 0), task('t2', 'Short one', 1), task('t3', 'Another', 2), task('t4', LONG, 3, { status: 'later', day: null })],
};

export const REVIEW = {
  ...NORMAL,
  tasks: [
    task('y1', 'Reply to the landlord example', 0, { day: '2027-01-31' }),
    task('y2', 'Read chapter 4', 1, { day: '2027-01-31' }),
    task('t1', 'Finish lab report', 2),
  ],
};

export const WEEK = {
  lectures: [
    ...NORMAL.lectures,
    lecture('c', 'Example Systems', '09:00', '11:00', { weekday: 3 }),
    lecture('d', 'Example Maths', '16:00', '18:00', { weekday: 3, type: 'tutorial', room: 'Room 5' }),
    lecture('e', 'Example Networks', '13:00', '14:00', { weekday: 4 }),
  ],
  shifts: [
    shift('s', MONDAY, '17:00', '01:00', 'preset-close'),
    shift('w', '2027-02-03', '17:00', '01:00', 'preset-close'),
    shift('f', '2027-02-05', '11:00', '19:00', 'preset-mid'),
    shift('u', '2027-02-07', '07:00', '15:00', 'preset-open'),
  ],
  gymDays: [{ date: '2027-02-02', type: 'lower' as const, start: null, done: true }],
};
