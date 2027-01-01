import { openDB, type DBSchema, type IDBPDatabase, type IDBPTransaction } from 'idb';
import { DEFAULT_PRESETS } from '../domain/defaults.ts';
import type { GymDay, Lecture, Preset, Settings, Shift, Task } from '../domain/types.ts';

export interface TodaySchema extends DBSchema {
  lectures: { key: string; value: Lecture };
  shifts: { key: string; value: Shift };
  presets: { key: string; value: Preset };
  tasks: { key: string; value: Task };
  gymDays: { key: string; value: GymDay };
  /** Holds one record, under the key "main". */
  settings: { key: string; value: Settings };
}

export type StoreName = 'lectures' | 'shifts' | 'presets' | 'tasks' | 'gymDays' | 'settings';
export type TodayDb = IDBPDatabase<TodaySchema>;
type UpgradeTx = IDBPTransaction<TodaySchema, StoreName[], 'versionchange'>;
export type Migration = (db: TodayDb, tx: UpgradeTx) => void | Promise<void>;

/**
 * One step per database version, in order. Step 1 makes version 1, and so on.
 * Never edit a step that has shipped: add a new one to the end, so a phone on
 * any older version runs just the steps it has not had yet.
 */
export const MIGRATIONS: Migration[] = [
  async (db, tx) => {
    db.createObjectStore('lectures', { keyPath: 'id' });
    db.createObjectStore('shifts', { keyPath: 'id' });
    db.createObjectStore('presets', { keyPath: 'id' });
    db.createObjectStore('tasks', { keyPath: 'id' });
    db.createObjectStore('gymDays', { keyPath: 'date' });
    db.createObjectStore('settings');
    for (const preset of DEFAULT_PRESETS) await tx.objectStore('presets').put(preset);
  },
];

interface Options {
  name?: string;
  migrations?: Migration[];
  /** "updated": a newer version of the app needs the database. "lost": the browser dropped it. */
  onClosed?: (reason: 'updated' | 'lost') => void;
}

export function openTodayDb({ name = 'today-db', migrations = MIGRATIONS, onClosed }: Options = {}): Promise<TodayDb> {
  return openDB<TodaySchema>(name, migrations.length, {
    async upgrade(db, oldVersion, _newVersion, tx) {
      for (const migrate of migrations.slice(oldVersion)) await migrate(db, tx);
    },
    // Another tab wants to upgrade: let go so it is not stuck waiting.
    blocking(_current, _blocked, event) {
      (event.target as IDBDatabase).close();
      onClosed?.('updated');
    },
    terminated() {
      onClosed?.('lost');
    },
  });
}
