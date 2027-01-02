import type { DateStr, TimeStr, Weekday } from './types.ts';

/*
 * Two kinds of time are used in this app:
 *  - wall-clock values ("2027-01-04", "17:00"), which is what people type and read
 *  - instants (milliseconds since 1970), which is what real durations need
 * Everything here converts between them using the Europe/Dublin time zone,
 * whatever time zone the device is set to.
 */

const ZONE = 'Europe/Dublin';
const MINUTE = 60_000;
const DAY = 86_400_000;

const dublinParts = new Intl.DateTimeFormat('en-GB', {
  timeZone: ZONE,
  hourCycle: 'h23',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
});

export interface WallClock {
  date: DateStr;
  time: TimeStr;
}

function pad(value: number): string {
  return String(value).padStart(2, '0');
}

/** A date as UTC midnight, so adding days never meets a clock change. */
function utcMidnight(date: DateStr): number {
  return Date.parse(`${date}T00:00:00Z`);
}

export function isDate(value: unknown): value is DateStr {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const ms = utcMidnight(value);
  return !Number.isNaN(ms) && new Date(ms).toISOString().startsWith(value);
}

export function isTime(value: unknown): value is TimeStr {
  return typeof value === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
}

export function addDays(date: DateStr, days: number): DateStr {
  return new Date(utcMidnight(date) + days * DAY).toISOString().slice(0, 10);
}

export function daysBetween(from: DateStr, to: DateStr): number {
  return Math.round((utcMidnight(to) - utcMidnight(from)) / DAY);
}

export function weekdayOf(date: DateStr): Weekday {
  return (new Date(utcMidnight(date)).getUTCDay() || 7) as Weekday;
}

/** The Monday of the week this date is in. */
export function mondayOf(date: DateStr): DateStr {
  return addDays(date, 1 - weekdayOf(date));
}

/** The seven dates, Monday to Sunday, of the week this date is in. */
export function weekDates(date: DateStr): DateStr[] {
  const monday = mondayOf(date);
  return Array.from({ length: 7 }, (_, index) => addDays(monday, index));
}

export function toMinutes(time: TimeStr): number {
  return Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));
}

/** Minutes after midnight as a time. Values past 24:00 wrap round. */
export function fromMinutes(minutes: number): TimeStr {
  const wrapped = ((minutes % 1440) + 1440) % 1440;
  return `${pad(Math.floor(wrapped / 60))}:${pad(wrapped % 60)}`;
}

/** Minutes from one time to the next time the clock shows the other, so 17:00 to 01:00 is 480. */
export function lengthOf(start: TimeStr, end: TimeStr): number {
  return (toMinutes(end) - toMinutes(start) + 1440) % 1440;
}

/** The end that keeps the same length when the start moves. Left alone if either time is half typed. */
export function moveEnd(start: TimeStr, end: TimeStr, newStart: TimeStr): TimeStr {
  if (![start, end, newStart].every(isTime)) return end;
  return fromMinutes(toMinutes(newStart) + lengthOf(start, end));
}

/** What calendars and clocks in Ireland show at this instant. */
export function toWallClock(instant: number): WallClock {
  const part: Record<string, string> = {};
  for (const { type, value } of dublinParts.formatToParts(instant)) part[type] = value;
  return {
    date: `${part.year}-${part.month}-${part.day}`,
    time: `${part.hour}:${part.minute}`,
  };
}

/** How far Irish clocks are ahead of UTC at this instant, in milliseconds. */
function offsetAt(instant: number): number {
  const wall = toWallClock(instant);
  const asIfUtc = utcMidnight(wall.date) + toMinutes(wall.time) * MINUTE;
  return asIfUtc - Math.floor(instant / MINUTE) * MINUTE;
}

/**
 * The instant when Irish clocks show this date and time.
 *  - In spring, 01:00 to 01:59 does not exist, so it moves forward an hour.
 *  - In autumn, 01:00 to 01:59 happens twice, so the first one is used.
 */
export function toInstant(date: DateStr, time: TimeStr): number {
  const asIfUtc = utcMidnight(date) + toMinutes(time) * MINUTE;
  const offsetBefore = offsetAt(asIfUtc - DAY);
  const offsetAfter = offsetAt(asIfUtc + DAY);
  const first = asIfUtc - offsetBefore;
  if (offsetAt(first) === offsetBefore) return first;
  const second = asIfUtc - offsetAfter;
  if (offsetAt(second) === offsetAfter) return second;
  return first;
}

export interface Interval {
  start: number;
  end: number;
}

/** The real start and end. An end that is not after the start means the next day. */
export function toInterval(date: DateStr, start: TimeStr, end: TimeStr): Interval {
  const endDate = toMinutes(end) > toMinutes(start) ? date : addDays(date, 1);
  return { start: toInstant(date, start), end: toInstant(endDate, end) };
}

export function minutesLong(interval: Interval): number {
  return Math.round((interval.end - interval.start) / MINUTE);
}

/** From midnight to the next midnight. 23 or 25 hours long on clock-change days. */
export function dayInterval(date: DateStr): Interval {
  return { start: toInstant(date, '00:00'), end: toInstant(addDays(date, 1), '00:00') };
}

/** A length in short words: "40 min", "3 h", "1 h 15 min". */
export function formatMinutes(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  return [hours > 0 && `${hours} h`, (minutes % 60 > 0 || hours === 0) && `${minutes % 60} min`].filter(Boolean).join(' ');
}

/** Formats a date in plain words, such as "Monday 4 January". */
export function formatDate(
  date: DateStr,
  options: Intl.DateTimeFormatOptions = { weekday: 'long', day: 'numeric', month: 'long' },
): string {
  return new Intl.DateTimeFormat('en-IE', { ...options, timeZone: 'UTC' })
    .format(utcMidnight(date))
    .replace(',', '');
}
