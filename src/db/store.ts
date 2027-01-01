import { DEFAULT_SETTINGS } from '../domain/defaults.ts';
import type { AppData } from '../domain/types.ts';
import type { StoreName, TodayDb } from './open.ts';

const SETTINGS_KEY = 'main';
const ALL_STORES: StoreName[] = ['lectures', 'shifts', 'presets', 'tasks', 'gymDays', 'settings'];

/** Reads everything. The data is small, so this stays fast and keeps screens simple. */
export async function loadAll(db: TodayDb): Promise<AppData> {
  const tx = db.transaction(ALL_STORES);
  const [lectures, shifts, presets, tasks, gymDays, settings] = await Promise.all([
    tx.objectStore('lectures').getAll(),
    tx.objectStore('shifts').getAll(),
    tx.objectStore('presets').getAll(),
    tx.objectStore('tasks').getAll(),
    tx.objectStore('gymDays').getAll(),
    tx.objectStore('settings').get(SETTINGS_KEY),
  ]);
  return {
    lectures, shifts, presets, tasks, gymDays,
    // Defaults first, so a setting added in a later version always has a value.
    settings: { ...structuredClone(DEFAULT_SETTINGS), ...settings },
  };
}

/**
 * Replaces everything in one transaction. If any part fails, none of it is
 * saved and the old data stays as it was.
 */
export async function replaceAll(db: TodayDb, data: AppData): Promise<void> {
  const tx = db.transaction(ALL_STORES, 'readwrite');
  const writes: Promise<unknown>[] = [];
  try {
    for (const name of ALL_STORES) writes.push(tx.objectStore(name).clear());
    for (const item of data.lectures) writes.push(tx.objectStore('lectures').put(item));
    for (const item of data.shifts) writes.push(tx.objectStore('shifts').put(item));
    for (const item of data.presets) writes.push(tx.objectStore('presets').put(item));
    for (const item of data.tasks) writes.push(tx.objectStore('tasks').put(item));
    for (const item of data.gymDays) writes.push(tx.objectStore('gymDays').put(item));
    writes.push(tx.objectStore('settings').put(data.settings, SETTINGS_KEY));
  } catch (error) {
    tx.abort();
    await Promise.allSettled([...writes, tx.done]);
    throw error;
  }
  await Promise.all([...writes, tx.done]);
}
