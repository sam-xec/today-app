import { addDays, minutesLong, toInterval, weekDates } from './time.ts';
import type { DateStr, Shift } from './types.ts';

/** Shifts that start in the week of this date, in time order. */
export function shiftsInWeek(shifts: Shift[], date: DateStr): Shift[] {
  const days = weekDates(date);
  return shifts
    .filter((shift) => days.includes(shift.date))
    .sort((a, b) => a.date.localeCompare(b.date) || a.start.localeCompare(b.start));
}

/** Real minutes worked. A night shift counts in the week it starts. */
export function shiftMinutes(shifts: Shift[]): number {
  return shifts.reduce(
    (total, shift) => total + minutesLong(toInterval(shift.date, shift.start, shift.end)),
    0,
  );
}

/** Copies of last week's shifts, moved on seven days. */
export function copyLastWeek(shifts: Shift[], date: DateStr, newId: () => string): Shift[] {
  return shiftsInWeek(shifts, addDays(date, -7)).map((shift) => ({
    ...shift,
    id: newId(),
    date: addDays(shift.date, 7),
  }));
}
