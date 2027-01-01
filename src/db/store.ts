import { DEFAULT_SETTINGS } from '../domain/defaults.ts';
import type { AppData, Settings } from '../domain/types.ts';
import type { StoreName, TodayDb, TodaySchema } from './open.ts';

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
    lectures, shifts, tasks, gymDays,
    presets: presets.sort((a, b) => a.start.localeCompare(b.start)),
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

export type ListName = Exclude<StoreName, 'settings'>;
export type Item<Name extends ListName> = TodaySchema[Name]['value'];

/** Saves and removes items in one list together, so it all happens or none of it does. */
export async function change<Name extends ListName>(
  db: TodayDb,
  name: Name,
  save: Item<Name>[],
  removeKeys: string[] = [],
): Promise<void> {
  const tx = db.transaction(name, 'readwrite');
  const writes = [
    ...removeKeys.map((key) => tx.store.delete(key)),
    ...save.map((item) => tx.store.put(item)),
  ];
  tx.commit(); // Finish now rather than waiting, in case the app is closed straight after a tap.
  await Promise.all([...writes, tx.done]);
}

/** The same change made to data in memory, so the screen can update before the save finishes. */
export function withChange<Name extends ListName>(
  data: AppData,
  name: Name,
  save: Item<Name>[],
  removeKeys: string[] = [],
): AppData {
  const keyOf = (item: Item<ListName>) => ('id' in item ? item.id : item.date);
  const gone = new Set([...removeKeys, ...save.map(keyOf)]);
  const kept = (data[name] as Item<Name>[]).filter((item) => !gone.has(keyOf(item)));
  return { ...data, [name]: [...kept, ...save] };
}

export async function saveSettings(db: TodayDb, settings: Settings): Promise<void> {
  const tx = db.transaction('settings', 'readwrite');
  const write = tx.store.put(settings, SETTINGS_KEY);
  tx.commit();
  await Promise.all([write, tx.done]);
}
