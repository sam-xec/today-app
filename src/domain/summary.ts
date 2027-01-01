import type { DayEvent } from './events.ts';
import type { DateStr } from './types.ts';

const GYM_DAY_WORDS: Record<string, string> = { Upper: 'upper day', Lower: 'lower day' };

/**
 * The day in one line, such as "2 lectures, close shift at 17:00, upper day".
 * A shift from the night before is left out once it is over.
 */
export function summarise(all: DayEvent[], date: DateStr, now: number): string {
  const events = all.filter((event) => event.date === date || event.end > now);
  const parts: string[] = [];
  const classes = events.filter((event) => event.kind === 'lecture');
  if (classes.length > 0) {
    const kinds = new Set(classes.map((event) => event.detail.split(',')[0]!.toLowerCase()));
    const word = kinds.size === 1 ? [...kinds][0]! : 'class';
    const plural = word === 'class' ? 'classes' : `${word}s`;
    parts.push(`${classes.length} ${classes.length === 1 ? word : plural}`);
  }
  for (const shift of events.filter((event) => event.kind === 'shift')) {
    const name = shift.title.toLowerCase();
    parts.push(shift.date === date ? `${name} at ${shift.startTime}` : `${name} until ${shift.endTime}`);
  }
  if (parts.length === 0) parts.push('nothing on');
  const gym = events.find((event) => event.kind === 'gym');
  parts.push(gym ? GYM_DAY_WORDS[gym.title] ?? gym.title.toLowerCase() : 'rest day');
  const line = parts.join(', ');
  return line[0]!.toUpperCase() + line.slice(1);
}
