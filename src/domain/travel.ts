import type { DayEvent, Place } from './events.ts';
import type { Travel } from './types.ts';

const MINUTE = 60_000;
/** Going home is only worth it with at least this long there. */
const WORTH_GOING_HOME = 45 * MINUTE;

export interface Trip {
  minutes: number;
  /** True when this trip was not set, so the longer trip from home is used. */
  estimate: boolean;
}

const FROM_HOME = { uni: 'homeToUni', work: 'homeToWork', gym: 'homeToGym' } as const;

export function tripFromHome(travel: Travel, to: Place): Trip {
  return { minutes: travel[FROM_HOME[to]], estimate: false };
}

export function tripBetween(travel: Travel, from: Place, to: Place): Trip {
  if (from === to) return { minutes: 0, estimate: false };
  const pair = [from, to];
  const saved = !pair.includes('gym')
    ? travel.uniToWork
    : pair.includes('uni')
      ? travel.uniToGym
      : travel.workToGym;
  if (saved !== null) return { minutes: saved, estimate: false };
  const minutes = Math.max(tripFromHome(travel, from).minutes, tripFromHome(travel, to).minutes);
  return { minutes, estimate: minutes > 0 };
}

/** True if there is time to go home between two events and stay a while. */
export function goesHomeBetween(travel: Travel, previous: DayEvent, next: DayEvent): boolean {
  const trips = tripFromHome(travel, previous.place).minutes + tripFromHome(travel, next.place).minutes;
  return next.start - previous.end >= trips * MINUTE + WORTH_GOING_HOME;
}

/** The trip to an event: from home, or straight from the last place if there was no time to go home. */
export function tripTo(travel: Travel, event: DayEvent, previous: DayEvent | undefined): Trip {
  return !previous || goesHomeBetween(travel, previous, event)
    ? tripFromHome(travel, event.place)
    : tripBetween(travel, previous.place, event.place);
}
