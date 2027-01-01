/** A calendar day in Ireland, such as "2027-01-04". */
export type DateStr = string;
/** A 24-hour wall-clock time in Ireland, such as "17:00". */
export type TimeStr = string;
/** 1 is Monday, 7 is Sunday. */
export type Weekday = 1 | 2 | 3 | 4 | 5 | 6 | 7;

export type LectureType = 'lecture' | 'lab' | 'tutorial';
export type GymType = 'upper' | 'lower' | 'cardio' | 'rest';
export type Theme = 'auto' | 'light' | 'dark';
export type TaskStatus = 'today' | 'later' | 'done' | 'dropped';

/** One weekly class. The dates it falls on are worked out, never stored. */
export interface Lecture {
  id: string;
  module: string;
  type: LectureType;
  room: string;
  weekday: Weekday;
  start: TimeStr;
  end: TimeStr;
  firstDate: DateStr;
  lastDate: DateStr;
  /** Mondays of weeks with no class, such as a reading week. */
  skippedWeeks: DateStr[];
  /** Single classes that were called off. */
  cancelledDates: DateStr[];
}

/** If `end` is not later than `start`, the shift finishes the next day. */
export interface Shift {
  id: string;
  date: DateStr;
  start: TimeStr;
  end: TimeStr;
  presetId: string | null;
  note: string;
}

export interface Preset {
  id: string;
  name: string;
  start: TimeStr;
  end: TimeStr;
}

export interface Task {
  id: string;
  title: string;
  dueDate: DateStr | null;
  status: TaskStatus;
  /** The day it was put in the Top 3. Null while it is in Later. */
  day: DateStr | null;
  order: number;
  completedAt: number | null;
}

/** Saved only when a day differs from the weekly plan, or is done. */
export interface GymDay {
  date: DateStr;
  /** Null means whatever the weekly plan says. Set when the session was moved or done. */
  type: GymType | null;
  start: TimeStr | null;
  done: boolean;
}

/** Index 0 is Monday, 6 is Sunday. */
export type WeekPlan = [GymType, GymType, GymType, GymType, GymType, GymType, GymType];

/** Travel times in minutes. Trips between places are null until set. */
export interface Travel {
  homeToUni: number;
  homeToWork: number;
  homeToGym: number;
  uniToWork: number | null;
  uniToGym: number | null;
  workToGym: number | null;
}

export interface Settings {
  gymPlan: WeekPlan;
  busyPlan: WeekPlan;
  /** Mondays of weeks switched to the busy plan. */
  busyWeeks: DateStr[];
  gymStart: TimeStr;
  gymMinutes: number;
  travel: Travel;
  theme: Theme;
  lastBackupAt: number | null;
  /** When to next suggest a backup. Null until the app is first opened. */
  remindBackupAt: number | null;
  setupDone: boolean;
  /** True while showing made-up data, so it can be cleared in one tap. */
  usingSample: boolean;
}

export interface AppData {
  lectures: Lecture[];
  shifts: Shift[];
  presets: Preset[];
  tasks: Task[];
  gymDays: GymDay[];
  settings: Settings;
}
