import type { Place } from './events.ts';
import type { Travel } from './types.ts';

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
