import { mondayOf, weekDates, weekdayOf } from './time.ts';
import type { AppData, DateStr, GymDay, GymType, Settings, TimeStr } from './types.ts';

export const GYM_NAMES: Record<GymType, string> = {
  upper: 'Upper',
  lower: 'Lower',
  cardio: 'Cardio',
  rest: 'Rest',
};

export function isBusyWeek(settings: Settings, date: DateStr): boolean {
  return settings.busyWeeks.includes(mondayOf(date));
}

/** What the weekly plan says for this day, before any changes to the day itself. */
export function plannedType(settings: Settings, date: DateStr): GymType {
  const plan = isBusyWeek(settings, date) ? settings.busyPlan : settings.gymPlan;
  return plan[weekdayOf(date) - 1]!;
}

/** The session for this day, with a start time always filled in. */
export function gymOn(data: AppData, date: DateStr): GymDay & { start: TimeStr } {
  const saved = data.gymDays.find((day) => day.date === date);
  return {
    date,
    type: saved?.type ?? plannedType(data.settings, date),
    start: saved?.start ?? data.settings.gymStart,
    done: saved?.done ?? false,
  };
}

/** Sessions done this week against the number in the plan. */
export function gymWeek(data: AppData, date: DateStr): { done: number; target: number } {
  const days = weekDates(date);
  return {
    done: days.filter((day) => gymOn(data, day).done).length,
    target: days.filter((day) => plannedType(data.settings, day) !== 'rest').length,
  };
}

/** Moves a session to another day. If that day has a session too, they swap. */
export function moveGym(data: AppData, from: DateStr, to: DateStr, start: TimeStr): GymDay[] {
  const source = gymOn(data, from);
  const target = gymOn(data, to);
  return [
    { date: from, type: target.type, start: null, done: false },
    { date: to, type: source.type, start, done: false },
  ];
}

export function setBusyWeek(settings: Settings, date: DateStr, busy: boolean): Settings {
  const monday = mondayOf(date);
  const others = settings.busyWeeks.filter((week) => week !== monday);
  return { ...settings, busyWeeks: busy ? [...others, monday].sort() : others };
}
