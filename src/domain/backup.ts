import { DEFAULT_SETTINGS } from './defaults.ts';
import { isSemester } from './lectures.ts';
import { isDate, isTime } from './time.ts';
import type { AppData, DateStr, GymType, Lecture, LectureType, Settings, TaskStatus, Theme, Travel, WeekPlan } from './types.ts';

/** Raise this when the shape of the data changes, and teach `readBackup` the old shape. */
export const BACKUP_FORMAT = 1;
const DAY = 86_400_000;
const REMIND_AFTER = 14 * DAY;
const SNOOZE = 3 * DAY;

export function makeBackup(data: AppData, now: number): string {
  return JSON.stringify(
    { app: 'today', format: BACKUP_FORMAT, exportedAt: new Date(now).toISOString(), data },
    null,
    2,
  );
}

/** Settings after a backup was saved. Used inside the file too, so importing it matches exactly. */
export function afterBackup(settings: Settings, now: number): Settings {
  return { ...settings, lastBackupAt: now, remindBackupAt: now + REMIND_AFTER };
}

export function startReminder(settings: Settings, now: number): Settings {
  return { ...settings, remindBackupAt: now + REMIND_AFTER };
}

export function snoozeReminder(settings: Settings, now: number): Settings {
  return { ...settings, remindBackupAt: now + SNOOZE };
}

export function shouldRemind({ shifts, lectures, tasks, settings }: AppData, now: number): boolean {
  const hasData = shifts.length + lectures.length + tasks.length > 0;
  return hasData && settings.remindBackupAt !== null && now >= settings.remindBackupAt;
}

/* ---------- Checking a file ----------
 * Each reader returns a clean value or throws with a path, such as
 * "shifts[2].start". Unknown fields are left out.
 */

class BackupError extends Error {}

type Reader<Value> = (value: unknown, path: string) => Value;

function reader<Value>(test: (value: unknown) => boolean): Reader<Value> {
  return (value, path) => {
    if (!test(value)) throw new BackupError(path);
    return value as Value;
  };
}

const text = (longest: number) =>
  reader<string>((value) => typeof value === 'string' && value.length <= longest);
const id = reader<string>((value) => typeof value === 'string' && value.length > 0 && value.length <= 100);
const number = (min: number, max = Number.MAX_SAFE_INTEGER) =>
  reader<number>((value) => typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max);
const yesNo = reader<boolean>((value) => typeof value === 'boolean');
const date = reader<string>(isDate);
const time = reader<string>(isTime);
const oneOf = <Value>(...options: Value[]) => reader<Value>((value) => options.includes(value as Value));
const orNull = <Value>(read: Reader<Value>): Reader<Value | null> => (value, path) =>
  value === null ? null : read(value, path);

const listOf = <Value>(read: Reader<Value>): Reader<Value[]> => (value, path) => {
  if (!Array.isArray(value)) throw new BackupError(path);
  return value.map((item, index) => read(item, `${path}[${index}]`));
};

const shape = <Value extends object>(fields: { [Key in keyof Value]: Reader<Value[Key]> }): Reader<Value> =>
  (value, path) => {
    if (typeof value !== 'object' || value === null || Array.isArray(value)) throw new BackupError(path);
    const result = {} as Value;
    for (const key of Object.keys(fields) as (keyof Value & string)[]) {
      result[key] = fields[key]((value as Record<string, unknown>)[key], path ? `${path}.${key}` : key);
    }
    return result;
  };

/** A list where no two items may share a key. */
const uniqueBy = <Value>(read: Reader<Value>, keyOf: (item: Value) => string): Reader<Value[]> => (value, path) => {
  const items = listOf(read)(value, path);
  if (new Set(items.map(keyOf)).size !== items.length) throw new BackupError(path);
  return items;
};

/** Adds a check on the whole item, after each field is checked. */
const checked = <Value>(read: Reader<Value>, test: (value: Value) => boolean): Reader<Value> => (value, path) => {
  const item = read(value, path);
  if (!test(item)) throw new BackupError(path);
  return item;
};

const byId = (item: { id: string }) => item.id;
const gymType = oneOf<GymType>('upper', 'lower', 'cardio', 'rest');
const weekPlan: Reader<WeekPlan> = (value, path) => {
  const days = listOf(gymType)(value, path);
  if (days.length !== 7) throw new BackupError(path);
  return days as WeekPlan;
};
const minutes = number(0, 300);

/** Settings added in later versions are missing from older backups, so those use the default. */
const withDefaults = (read: Reader<Settings>): Reader<Settings> => (value, path) => {
  if (typeof value !== 'object' || value === null) throw new BackupError(path);
  return read({ ...structuredClone(DEFAULT_SETTINGS), ...value }, path);
};

const appData = shape<AppData>({
  lectures: uniqueBy(checked(shape<Lecture>({
    id, module: text(200), type: oneOf<LectureType>('lecture', 'lab', 'tutorial'), room: text(200),
    weekday: oneOf(1, 2, 3, 4, 5, 6, 7), start: time, end: time, firstDate: date, lastDate: date,
    skippedWeeks: listOf(date), cancelledDates: listOf(date),
  }), (lecture) => lecture.end > lecture.start && isSemester(lecture.firstDate, lecture.lastDate)), byId),
  shifts: uniqueBy(shape({ id, date, start: time, end: time, presetId: orNull(id), note: text(500) }), byId),
  presets: uniqueBy(shape({ id, name: text(100), start: time, end: time }), byId),
  tasks: uniqueBy(shape({
    id, title: text(1000), dueDate: orNull(date), status: oneOf<TaskStatus>('today', 'later', 'done', 'dropped'),
    day: orNull(date), order: number(0), completedAt: orNull(number(0)),
  }), byId),
  gymDays: uniqueBy(shape({ date, type: orNull(gymType), start: orNull(time), done: yesNo }), (day: { date: DateStr }) => day.date),
  settings: withDefaults(shape<Settings>({
    gymPlan: weekPlan, busyPlan: weekPlan, busyWeeks: listOf(date), gymStart: time, gymMinutes: number(15, 240),
    travel: shape<Travel>({
      homeToUni: minutes, homeToWork: minutes, homeToGym: minutes,
      uniToWork: orNull(minutes), uniToGym: orNull(minutes), workToGym: orNull(minutes),
    }),
    theme: oneOf<Theme>('auto', 'light', 'dark'), lastBackupAt: orNull(number(0)),
    remindBackupAt: orNull(number(0)), setupDone: yesNo, usingSample: yesNo,
  })),
});

export type BackupResult =
  | { ok: true; data: AppData; exportedAt: string }
  | { ok: false; problem: string };

/** Checks every field. Nothing is changed by reading a file. */
export function readBackup(file: string): BackupResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(file);
  } catch {
    return { ok: false, problem: 'This file is damaged or is not a backup.' };
  }
  const outer = (parsed ?? {}) as Record<string, unknown>;
  if (outer.app !== 'today' || typeof outer.format !== 'number') {
    return { ok: false, problem: 'This file is not a backup from Today.' };
  }
  if (outer.format > BACKUP_FORMAT) {
    return { ok: false, problem: 'This backup is from a newer version of Today. Update the app, then try again.' };
  }
  try {
    return { ok: true, data: appData(outer.data, ''), exportedAt: String(outer.exportedAt ?? '') };
  } catch (error) {
    if (!(error instanceof BackupError)) throw error;
    return { ok: false, problem: `Part of this backup is damaged${error.message && ` (${error.message})`}.` };
  }
}

/* ---------- Showing what an import will change ---------- */

/** Text that is the same for equal values, whatever order their fields are in. */
function fingerprint(value: unknown): string {
  return JSON.stringify(value, (_key, part: unknown) =>
    typeof part === 'object' && part !== null && !Array.isArray(part)
      ? Object.fromEntries(Object.entries(part).sort(([a], [b]) => a.localeCompare(b)))
      : part,
  );
}

export interface ListChange {
  label: string;
  added: number;
  changed: number;
  removed: number;
}

function compareList<Item>(label: string, now: Item[], next: Item[], keyOf: (item: Item) => string): ListChange {
  const before = new Map(now.map((item) => [keyOf(item), fingerprint(item)]));
  const after = new Map(next.map((item) => [keyOf(item), fingerprint(item)]));
  return {
    label,
    added: [...after.keys()].filter((key) => !before.has(key)).length,
    changed: [...after].filter(([key, value]) => before.has(key) && before.get(key) !== value).length,
    removed: [...before.keys()].filter((key) => !after.has(key)).length,
  };
}

export function compareData(now: AppData, next: AppData): { lists: ListChange[]; settings: boolean } {
  const lists = [
    compareList('Classes', now.lectures, next.lectures, byId),
    compareList('Shifts', now.shifts, next.shifts, byId),
    compareList('Shift presets', now.presets, next.presets, byId),
    compareList('Tasks', now.tasks, next.tasks, byId),
    compareList('Gym days', now.gymDays, next.gymDays, (day) => day.date),
  ].filter((list) => list.added + list.changed + list.removed > 0);
  // Backup dates always differ, so they do not count as a change worth showing.
  const plain = (settings: Settings) => fingerprint({ ...settings, lastBackupAt: null, remindBackupAt: null });
  return { lists, settings: plain(now.settings) !== plain(next.settings) };
}
