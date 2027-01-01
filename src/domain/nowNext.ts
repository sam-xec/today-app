import { eventsOn, type DayEvent } from './events.ts';
import { addDays, toWallClock } from './time.ts';
import { tripBetween, tripFromHome, type Trip } from './travel.ts';
import type { AppData, Travel } from './types.ts';

const MINUTE = 60_000;
const DAYS_AHEAD = 7;
/** Going home is only worth it with at least this long there. */
const WORTH_GOING_HOME = 45 * MINUTE;

export interface NowNext {
  now: DayEvent | null;
  next: DayEvent | null;
  /** When to set off for the next event. Null if no travel time is set. */
  leaveAt: number | null;
  leaveIsEstimate: boolean;
}

/** The trip to an event: straight from the last place if there was no time to go home. */
function tripTo(event: DayEvent, previous: DayEvent | undefined, travel: Travel): Trip {
  const home = tripFromHome(travel, event.place);
  if (!previous) return home;
  const viaHome = (tripFromHome(travel, previous.place).minutes + home.minutes) * MINUTE;
  const goesHome = event.start - previous.end >= viaHome + WORTH_GOING_HOME;
  return goesHome ? home : tripBetween(travel, previous.place, event.place);
}

export function nowAndNext(data: AppData, instant: number): NowNext {
  const today = toWallClock(instant).date;
  const events = new Map<string, DayEvent>();
  for (let day = 0; day <= DAYS_AHEAD; day += 1) {
    for (const event of eventsOn(data, addDays(today, day))) if (!event.done) events.set(event.key, event);
  }
  const all = [...events.values()].sort((a, b) => a.start - b.start);
  // With two at once, show the one that started most recently.
  const now = all.filter((event) => event.start <= instant && instant < event.end).at(-1) ?? null;
  const next = all.find((event) => event.start > instant) ?? null;
  if (!next) return { now, next, leaveAt: null, leaveIsEstimate: false };

  const previous = all.filter((event) => event !== next && event.start <= instant).sort((a, b) => a.end - b.end).at(-1);
  const trip = tripTo(next, previous, data.settings.travel);
  return {
    now,
    next,
    leaveAt: trip.minutes > 0 ? next.start - trip.minutes * MINUTE : null,
    leaveIsEstimate: trip.estimate,
  };
}

/** Time left in short words: "2 days", "3 h 20 min", "12 min", or "4:05" near the end. */
export function countdown(milliseconds: number): string {
  const seconds = Math.max(0, Math.ceil(milliseconds / 1000));
  if (seconds < 600) return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
  const minutes = Math.ceil(seconds / 60);
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  if (hours >= 48) return `${Math.floor(hours / 24)} days`;
  return minutes % 60 === 0 ? `${hours} h` : `${hours} h ${minutes % 60} min`;
}
