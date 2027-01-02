import type { DayEvent } from './events.ts';
import { dayInterval, type Interval } from './time.ts';
import type { DateStr } from './types.ts';

export type EventState = 'past' | 'current' | 'ahead';

export type TimelineRow =
  | { kind: 'event'; key: string; start: number; event: DayEvent; state: EventState }
  /** `started` means we are in this gap now. */
  | { kind: 'gap'; key: string; start: number; gap: Interval; started: boolean }
  | { kind: 'now'; key: string; start: number };

export function stateOf(event: DayEvent, now: number): EventState {
  if (event.end <= now || event.done) return 'past';
  return event.start <= now ? 'current' : 'ahead';
}

/**
 * Events, the free time still to come, and where we are in the day, in order.
 * The "now" row is left out while something is on, because that event says so itself.
 * A shift from the night before is left out once it is over, as in the summary.
 */
export function timelineRows(events: DayEvent[], gaps: Interval[], date: DateStr, now: number): TimelineRow[] {
  const rows: TimelineRow[] = events
    .filter((event) => event.date === date || event.end > now)
    .map((event) => ({ kind: 'event', key: event.key, start: event.start, event, state: stateOf(event, now) }));
  const day = dayInterval(date);
  const isToday = day.start <= now && now < day.end;
  if (isToday && !rows.some((row) => row.kind === 'event' && row.state === 'current')) {
    rows.push({ kind: 'now', key: 'now', start: now });
  }
  for (const gap of gaps) {
    if (gap.end <= now) continue;
    const started = gap.start <= now;
    rows.push({ kind: 'gap', key: `gap-${gap.end}`, start: started ? now : gap.start, gap, started });
  }
  return rows.sort((a, b) => a.start - b.start);
}
