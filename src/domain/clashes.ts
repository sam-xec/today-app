import type { DayEvent } from './events.ts';
import { tripBetween } from './travel.ts';
import type { Travel } from './types.ts';

const MINUTE = 60_000;

export interface Clash {
  /** "overlap": both at once. "tight": not enough time to travel between them. */
  kind: 'overlap' | 'tight';
  first: DayEvent;
  second: DayEvent;
  /** For "tight": minutes available, and minutes the trip takes. */
  available: number;
  needed: number;
}

/** Problems between events on a day. Expects them in start order. */
export function findClashes(all: DayEvent[], travel: Travel): Clash[] {
  const events = all.filter((event) => !event.done);
  const clashes: Clash[] = [];
  events.forEach((second, index) => {
    const earlier = events.slice(0, index);
    const overlapping = earlier.filter((first) => first.end > second.start);
    for (const first of overlapping) clashes.push({ kind: 'overlap', first, second, available: 0, needed: 0 });
    if (overlapping.length > 0) return;

    const previous = earlier.sort((a, b) => a.end - b.end).at(-1);
    if (!previous) return;
    const available = Math.round((second.start - previous.end) / MINUTE);
    const needed = tripBetween(travel, previous.place, second.place).minutes;
    if (available < needed) clashes.push({ kind: 'tight', first: previous, second, available, needed });
  });
  return clashes;
}

export interface ClashNote {
  kind: Clash['kind'];
  text: string;
}

/** What to say on one event about its clashes. */
export function clashNotes(event: DayEvent, clashes: Clash[]): ClashNote[] {
  const notes: ClashNote[] = [];
  for (const { kind, first, second, available, needed } of clashes) {
    const isFirst = first.key === event.key;
    const isSecond = second.key === event.key;
    if (kind === 'overlap' && (isFirst || isSecond)) {
      notes.push({ kind, text: `Overlaps ${isFirst ? second.title : first.title}` });
    } else if (kind === 'tight' && isSecond) {
      notes.push({ kind, text: `${available} min to get here, the trip takes ${needed}` });
    }
  }
  return notes;
}
