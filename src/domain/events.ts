import { LECTURE_NAMES, lecturesOn } from './lectures.ts';
import { addDays, dayInterval, toInterval, type Interval } from './time.ts';
import type { AppData, DateStr, Preset, Shift, TimeStr } from './types.ts';

export type Place = 'uni' | 'work' | 'gym';

/** Anything with a start and end that shows on the timeline. */
export interface DayEvent extends Interval {
  /** The same event has the same key on every day it touches. */
  key: string;
  kind: 'lecture' | 'shift' | 'gym';
  title: string;
  detail: string;
  place: Place;
  date: DateStr;
  startTime: TimeStr;
  endTime: TimeStr;
}

export function shiftName(shift: Shift, presets: Preset[]): string {
  const preset = presets.find((item) => item.id === shift.presetId);
  return preset ? `${preset.name} shift` : 'Shift';
}

/** Everything on this day, in time order, including a shift still running from last night. */
export function eventsOn(data: AppData, date: DateStr): DayEvent[] {
  const day = dayInterval(date);
  const events: DayEvent[] = lecturesOn(data.lectures, date).map((lecture) => ({
    key: `lecture-${lecture.id}-${date}`,
    kind: 'lecture',
    title: lecture.module,
    detail: [LECTURE_NAMES[lecture.type], lecture.room].filter(Boolean).join(', '),
    place: 'uni',
    date,
    startTime: lecture.start,
    endTime: lecture.end,
    ...toInterval(date, lecture.start, lecture.end),
  }));

  for (const shift of data.shifts) {
    if (shift.date !== date && shift.date !== addDays(date, -1)) continue;
    const interval = toInterval(shift.date, shift.start, shift.end);
    if (interval.end <= day.start) continue;
    events.push({
      key: `shift-${shift.id}`,
      kind: 'shift',
      title: shiftName(shift, data.presets),
      detail: shift.note,
      place: 'work',
      date: shift.date,
      startTime: shift.start,
      endTime: shift.end,
      ...interval,
    });
  }
  return events.sort((a, b) => a.start - b.start || a.end - b.end);
}
