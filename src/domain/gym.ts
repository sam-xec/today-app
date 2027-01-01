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

export interface GymSession {
  date: DateStr;
  type: GymType;
  start: TimeStr;
  done: boolean;
}

/** The session for this day, with everything filled in from the plan. */
export function gymOn(data: AppData, date: DateStr): GymSession {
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
  return [
    { date: from, type: gymOn(data, to).type, start: null, done: false },
    { date: to, type: gymOn(data, from).type, start, done: false },
  ];
}

/** Days this session could move to. Swapping the same type changes nothing, so those are left out. */
export function daysToMoveTo(data: AppData, date: DateStr, today: DateStr): DateStr[] {
  const { type } = gymOn(data, date);
  return weekDates(date).filter((day) => {
    const other = gymOn(data, day);
    if (day === date || day < today || other.done || other.type === type) return false;
    // From a day that has passed, a swap would put the other session in the past.
    return date >= today || other.type === 'rest';
  });
}

/**
 * Keeps saved days to real differences from the plan, so later changes to the
 * plan still reach every other day.
 */
export function tidyGymDays(settings: Settings, days: GymDay[]): { save: GymDay[]; remove: DateStr[] } {
  const tidy = days.map((day) =>
    !day.done && day.type === plannedType(settings, day.date) ? { ...day, type: null } : day,
  );
  const isPlain = (day: GymDay) => day.type === null && day.start === null && !day.done;
  return { save: tidy.filter((day) => !isPlain(day)), remove: tidy.filter(isPlain).map((day) => day.date) };
}

/** Changed days in a week that are not done. They are cleared when Busy week is switched. */
export function openGymDays(data: AppData, date: DateStr): GymDay[] {
  const days = weekDates(date);
  return data.gymDays.filter((day) => days.includes(day.date) && !day.done);
}

export function setBusyWeek(settings: Settings, date: DateStr, busy: boolean): Settings {
  const monday = mondayOf(date);
  const others = settings.busyWeeks.filter((week) => week !== monday);
  return { ...settings, busyWeeks: busy ? [...others, monday].sort() : others };
}
