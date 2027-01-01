import { findClashes } from './clashes.ts';
import { fixedEventsOn, gymEvent } from './events.ts';
import { gymOn } from './gym.ts';
import { fromMinutes, toMinutes, weekDates } from './time.ts';
import type { AppData, DateStr, TimeStr } from './types.ts';

const EARLIEST = toMinutes('07:00');
const LATEST_FINISH = toMinutes('22:00');
const STEP = 15;

/** True if a session at this time has no overlap and leaves time to travel. */
export function gymFits(data: AppData, date: DateStr, start: TimeStr, now: number): boolean {
  const gym = { ...gymEvent(data, date, start), done: false };
  if (gym.start < now) return false;
  const events = [...fixedEventsOn(data, date), gym].sort((a, b) => a.start - b.start);
  return !findClashes(events, data.settings.travel).some((clash) => clash.first === gym || clash.second === gym);
}

/** The time that fits and is closest to the usual gym time. Tries every 15 minutes. */
export function bestGymTime(data: AppData, date: DateStr, now: number): TimeStr | null {
  const usual = toMinutes(data.settings.gymStart);
  const times = [usual];
  for (let time = EARLIEST; time + data.settings.gymMinutes <= LATEST_FINISH; time += STEP) times.push(time);
  const best = times
    .sort((a, b) => Math.abs(a - usual) - Math.abs(b - usual))
    .find((time) => gymFits(data, date, fromMinutes(time), now));
  return best === undefined ? null : fromMinutes(best);
}

export type GymSuggestion =
  | { kind: 'time'; start: TimeStr }
  | { kind: 'day'; date: DateStr; start: TimeStr }
  | { kind: 'none' };

/**
 * If the session does not fit, suggests another time that day, then the next
 * rest day this week with room. Returns null when nothing needs to change.
 */
export function suggestGym(data: AppData, date: DateStr, now: number): GymSuggestion | null {
  const gym = gymOn(data, date);
  if (gym.type === 'rest' || gym.done) return null;
  // Once it has started there is nothing to suggest.
  if (gymEvent(data, date, gym.start).start < now || gymFits(data, date, gym.start, now)) return null;

  const start = bestGymTime(data, date, now);
  if (start) return { kind: 'time', start };
  for (const day of weekDates(date)) {
    if (day <= date || gymOn(data, day).type !== 'rest') continue;
    const other = bestGymTime(data, day, now);
    if (other) return { kind: 'day', date: day, start: other };
  }
  return { kind: 'none' };
}
