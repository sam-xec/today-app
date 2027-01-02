import type { DateStr } from '../../domain/types.ts';

/** Today has a screen of its own, with tasks and the countdown. */
export function dayLink(date: DateStr, today: DateStr): string {
  return date === today ? '#/today' : `#/day/${date}`;
}
