import type { DayEvent } from './events.ts';
import { toInstant, type Interval } from './time.ts';
import { goesHomeBetween, tripFromHome, tripTo } from './travel.ts';
import type { DateStr, Travel } from './types.ts';

const MINUTE = 60_000;
const SHORTEST_GAP = 45 * MINUTE;
const DAY_STARTS = '08:00';
const DAY_ENDS = '22:00';

/**
 * Free time between events, less the time needed to travel.
 * Only looks between 08:00 and 22:00, and ignores gaps under 45 minutes.
 */
export function freeGaps(all: DayEvent[], date: DateStr, travel: Travel): Interval[] {
  const open = toInstant(date, DAY_STARTS);
  const close = toInstant(date, DAY_ENDS);
  const gaps: Interval[] = [];
  const addGap = (from: number, to: number) => {
    const gap = { start: Math.max(from, open), end: Math.min(to, close) };
    if (gap.end - gap.start >= SHORTEST_GAP) gaps.push(gap);
  };

  const home = (event: DayEvent) => tripFromHome(travel, event.place).minutes * MINUTE;

  /** The event that has finished latest so far. Overlapping events can end out of order. */
  let last: DayEvent | undefined;
  for (const event of all.filter((item) => !item.done)) {
    const until = event.start - tripTo(travel, event, last).minutes * MINUTE;
    if (!last) addGap(open, until);
    else addGap(last.end + (goesHomeBetween(travel, last, event) ? home(last) : 0), until);
    if (!last || event.end > last.end) last = event;
  }
  if (last) addGap(last.end + home(last), close);
  return gaps;
}
