import { compareData, startReminder } from './backup.ts';
import { emptyData } from './defaults.ts';
import { addDays, mondayOf } from './time.ts';
import type { AppData, DateStr, Lecture, LectureType, Theme, Weekday } from './types.ts';

/** An empty app, as on first use. Only the chosen theme is kept. */
export function freshData(theme: Theme, now: number): AppData {
  const data = emptyData();
  return { ...data, settings: { ...startReminder(data.settings, now), theme } };
}

/** True until something has been entered or changed. The theme does not count. */
export function isUntouched(data: AppData): boolean {
  const { lists, settings } = compareData(data, freshData(data.settings.theme, 0));
  return lists.length === 0 && !settings;
}

const SAMPLE_TRAVEL = { homeToUni: 35, homeToWork: 15, homeToGym: 10 };

/** Takes out the made-up data and keeps anything the user added or set themselves. */
export function clearSample(data: AppData, now: number): AppData {
  const isReal = (item: { id: string }) => !item.id.startsWith('sample-');
  const fresh = freshData(data.settings.theme, now).settings;
  const travel = { ...data.settings.travel };
  for (const key of Object.keys(SAMPLE_TRAVEL) as (keyof typeof SAMPLE_TRAVEL)[]) {
    if (travel[key] === SAMPLE_TRAVEL[key]) travel[key] = 0;
  }
  const kept: AppData = {
    ...data,
    lectures: data.lectures.filter(isReal),
    shifts: data.shifts.filter(isReal),
    tasks: data.tasks.filter(isReal),
    gymDays: [],
    settings: { ...data.settings, travel, usingSample: false, setupDone: false, remindBackupAt: fresh.remindBackupAt },
  };
  // Back to first use only if nothing real is left.
  return { ...kept, settings: { ...kept.settings, setupDone: !isUntouched(kept) } };
}

/** A made-up but realistic week around today, for trying the app. */
export function sampleData(today: DateStr, theme: Theme, now: number): AppData {
  const monday = mondayOf(today);
  const lecture = (module: string, type: LectureType, room: string, weekday: Weekday, start: string, end: string): Lecture => ({
    id: `sample-${weekday}-${start}`, module, type, room, weekday, start, end,
    firstDate: addDays(monday, -21), lastDate: addDays(monday, 69), skippedWeeks: [], cancelledDates: [],
  });
  const shift = (day: number, preset: string, start: string, end: string) => ({
    id: `sample-shift-${day}`, date: addDays(monday, day), start, end, presetId: preset, note: '',
  });
  const task = (order: number, title: string, later = false, dueDate: DateStr | null = null) => ({
    id: `sample-task-${order}`, title, dueDate, status: later ? 'later' as const : 'today' as const,
    day: later ? null : today, order, completedAt: null,
  });
  const fresh = freshData(theme, now);
  return {
    ...fresh,
    lectures: [
      lecture('Networks', 'lecture', 'Hall 1', 1, '10:00', '11:00'),
      lecture('Databases', 'lab', 'Lab 4', 1, '13:00', '15:00'),
      lecture('Algorithms', 'lecture', 'Hall 2', 2, '09:00', '11:00'),
      lecture('Networks', 'tutorial', 'Room 12', 3, '14:00', '15:00'),
      lecture('Databases', 'lecture', 'Hall 1', 4, '11:00', '12:00'),
      lecture('Algorithms', 'lab', 'Lab 2', 5, '10:00', '12:00'),
    ],
    shifts: [
      shift(1, 'preset-close', '17:00', '01:00'),
      shift(3, 'preset-close', '17:00', '01:00'),
      shift(5, 'preset-mid', '11:00', '19:00'),
      shift(6, 'preset-open', '07:00', '15:00'),
    ],
    tasks: [
      task(0, 'Finish the database worksheet'),
      task(1, 'Buy groceries'),
      task(2, 'Return library book', true, addDays(today, 3)),
      task(3, 'Plan the group project', true),
    ],
    settings: {
      ...fresh.settings,
      setupDone: true,
      usingSample: true,
      travel: { ...fresh.settings.travel, ...SAMPLE_TRAVEL },
    },
  };
}
