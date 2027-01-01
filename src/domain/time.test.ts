import { describe, expect, it } from 'vitest';
import {
  addDays, dayInterval, daysBetween, formatDate, fromMinutes, isDate, isTime,
  minutesLong, mondayOf, toInstant, toInterval, toWallClock, weekDates, weekdayOf,
} from './time.ts';

const utc = (text: string) => Date.parse(text);

describe('calendar dates', () => {
  it('adds days across months, years and leap days', () => {
    expect(addDays('2027-12-31', 1)).toBe('2028-01-01');
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29');
    expect(addDays('2027-03-01', -1)).toBe('2027-02-28');
  });

  it('adds days across clock changes without slipping', () => {
    expect(addDays('2027-03-27', 2)).toBe('2027-03-29');
    expect(addDays('2027-10-30', 2)).toBe('2027-11-01');
    expect(daysBetween('2027-03-27', '2027-03-29')).toBe(2);
  });

  it('starts weeks on Monday', () => {
    expect(weekdayOf('2027-01-04')).toBe(1);
    expect(weekdayOf('2027-01-10')).toBe(7);
    expect(mondayOf('2027-01-10')).toBe('2027-01-04');
    expect(mondayOf('2027-01-01')).toBe('2026-12-28');
    expect(weekDates('2027-01-06')).toHaveLength(7);
    expect(weekDates('2027-01-06').at(-1)).toBe('2027-01-10');
  });

  it('rejects dates and times that do not exist', () => {
    expect(isDate('2027-02-28')).toBe(true);
    expect(isDate('2027-02-30')).toBe(false);
    expect(isDate('2027-13-01')).toBe(false);
    expect(isDate('4/1/2027')).toBe(false);
    expect(isDate(20270104)).toBe(false);
    expect(isTime('23:59')).toBe(true);
    expect(isTime('24:00')).toBe(false);
    expect(isTime('9:00')).toBe(false);
  });

  it('formats dates in plain words', () => {
    expect(formatDate('2027-01-04')).toBe('Monday 4 January');
  });

  it('wraps minutes round midnight', () => {
    expect(fromMinutes(1500)).toBe('01:00');
    expect(fromMinutes(-30)).toBe('23:30');
  });
});

describe('Irish time', () => {
  it('uses GMT in winter and is an hour ahead in summer', () => {
    expect(toInstant('2027-01-04', '17:00')).toBe(utc('2027-01-04T17:00Z'));
    expect(toInstant('2027-07-05', '17:00')).toBe(utc('2027-07-05T16:00Z'));
  });

  it('rolls the date over at Irish midnight, not UTC midnight', () => {
    expect(toWallClock(utc('2027-07-05T22:59:59Z'))).toEqual({ date: '2027-07-05', time: '23:59' });
    expect(toWallClock(utc('2027-07-05T23:00:00Z'))).toEqual({ date: '2027-07-06', time: '00:00' });
  });

  it('moves a time that is skipped in spring forward an hour', () => {
    const instant = toInstant('2027-03-28', '01:30');
    expect(toWallClock(instant)).toEqual({ date: '2027-03-28', time: '02:30' });
  });

  it('uses the first of the two 01:30s in autumn', () => {
    expect(toInstant('2027-10-31', '01:30')).toBe(utc('2027-10-31T00:30Z'));
  });

  it('is right on either side of both changes', () => {
    expect(toInstant('2027-03-28', '00:59')).toBe(utc('2027-03-28T00:59Z'));
    expect(toInstant('2027-03-28', '02:00')).toBe(utc('2027-03-28T01:00Z'));
    expect(toInstant('2027-10-31', '00:59')).toBe(utc('2027-10-30T23:59Z'));
    expect(toInstant('2027-10-31', '02:00')).toBe(utc('2027-10-31T02:00Z'));
  });

  it('round-trips every half hour of a year', () => {
    for (let t = utc('2027-01-01T00:00Z'); t < utc('2028-01-01T00:00Z'); t += 1_800_000) {
      const wall = toWallClock(t);
      const back = toInstant(wall.date, wall.time);
      // The only difference allowed is the repeated hour in autumn.
      if (back !== t) {
        expect(wall.date).toBe('2027-10-31');
        expect(wall.time.startsWith('01:')).toBe(true);
      }
    }
  });
});

describe('durations', () => {
  const hours = (date: string, start: string, end: string) =>
    minutesLong(toInterval(date, start, end)) / 60;

  it('finishes the next day when the end is not after the start', () => {
    expect(hours('2027-01-04', '17:00', '01:00')).toBe(8);
    expect(hours('2027-01-04', '17:00', '00:00')).toBe(7);
    expect(hours('2027-01-04', '09:00', '17:00')).toBe(8);
  });

  it('counts real hours for night shifts over a clock change', () => {
    expect(hours('2027-03-27', '22:00', '06:00')).toBe(7);
    expect(hours('2027-10-30', '22:00', '06:00')).toBe(9);
  });

  it('knows clock-change days are 23 and 25 hours long', () => {
    expect(minutesLong(dayInterval('2027-03-28'))).toBe(23 * 60);
    expect(minutesLong(dayInterval('2027-10-31'))).toBe(25 * 60);
  });
});
