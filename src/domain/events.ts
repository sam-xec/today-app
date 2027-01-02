import { GYM_NAMES, gymOn } from './gym.ts';
import { LECTURE_NAMES, lecturesOn } from './lectures.ts';
import { addDays, dayInterval, fromMinutes, toInterval, toMinutes, type Interval } from './time.ts';
import type { AppData, DateStr, Preset, Shift, TimeStr } from './types.ts';

export type Place = 'uni' | 'work' | 'gym';

/** Anything with a start and end that shows on the timeline. */
export interface DayEvent extends Interval {
  /** The same event has the same key on every day it touches. */
  key: string;
  /** The lecture or shift this came from. Empty for a gym session, which goes by its date. */
  id: string;
  kind: 'lecture' | 'shift' | 'gym';
  title: string;
  detail: string;
  place: Place;
  date: DateStr;
  startTime: TimeStr;
  endTime: TimeStr;
  /** Only a gym session can be marked done. */
  done: boolean;
}

export function shiftName(shift: Shift, presets: Preset[]): string {
  const preset = presets.find((item) => item.id === shift.presetId);
  return preset ? `${preset.name} shift` : 'Shift';
}

function inOrder(events: DayEvent[]): DayEvent[] {
  return events.sort((a, b) => a.start - b.start || a.end - b.end);
}

/** The gym session at a given start time, as an event. */
export function gymEvent(data: AppData, date: DateStr, start: TimeStr): DayEvent {
  const gym = gymOn(data, date);
  const end = fromMinutes(toMinutes(start) + data.settings.gymMinutes);
  return {
    key: `gym-${date}`,
    id: '',
    kind: 'gym',
    title: GYM_NAMES[gym.type],
    detail: '',
    place: 'gym',
    date,
    startTime: start,
    endTime: end,
    done: gym.done,
    ...toInterval(date, start, end),
  };
}

/** Everything on this day, in time order, including a shift still running from last night. */
export function eventsOn(data: AppData, date: DateStr): DayEvent[] {
  const events = fixedEventsOn(data, date);
  const gym = gymOn(data, date);
  if (gym.type !== 'rest') events.push(gymEvent(data, date, gym.start));
  return inOrder(events);
}

/** Lectures and shifts only: the things a gym session has to fit around. */
export function fixedEventsOn(data: AppData, date: DateStr): DayEvent[] {
  const day = dayInterval(date);
  const events: DayEvent[] = lecturesOn(data.lectures, date).map((lecture) => ({
    key: `lecture-${lecture.id}-${date}`,
    id: lecture.id,
    kind: 'lecture',
    title: lecture.module,
    detail: [LECTURE_NAMES[lecture.type], lecture.room].filter(Boolean).join(', '),
    place: 'uni',
    date,
    startTime: lecture.start,
    endTime: lecture.end,
    done: false,
    ...toInterval(date, lecture.start, lecture.end),
  }));

  for (const shift of data.shifts) {
    if (shift.date !== date && shift.date !== addDays(date, -1)) continue;
    const interval = toInterval(shift.date, shift.start, shift.end);
    if (interval.end <= day.start) continue;
    events.push({
      key: `shift-${shift.id}`,
      id: shift.id,
      kind: 'shift',
      title: shiftName(shift, data.presets),
      detail: shift.note,
      place: 'work',
      date: shift.date,
      startTime: shift.start,
      endTime: shift.end,
      done: false,
      ...interval,
    });
  }
  return inOrder(events);
}
