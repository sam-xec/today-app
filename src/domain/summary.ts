import type { DayEvent } from './events.ts';
import type { DateStr } from './types.ts';

const GYM_DAY_WORDS: Record<string, string> = { Upper: 'upper day', Lower: 'lower day' };

export interface SummaryPart {
  text: string;
  /** What these words are about, so the screen can mark them in its colour. Null for "nothing on" and "rest day". */
  kind: DayEvent['kind'] | null;
}

/**
 * The day in a few words, such as "2 lectures", "close shift at 17:00", "upper day".
 * A shift from the night before is left out once it is over.
 */
export function summaryParts(all: DayEvent[], date: DateStr, now: number): SummaryPart[] {
  const events = all.filter((event) => event.date === date || event.end > now);
  const parts: SummaryPart[] = [];
  const classes = events.filter((event) => event.kind === 'lecture');
  if (classes.length > 0) {
    const kinds = new Set(classes.map((event) => event.detail.split(',')[0]!.toLowerCase()));
    const word = kinds.size === 1 ? [...kinds][0]! : 'class';
    const plural = word === 'class' ? 'classes' : `${word}s`;
    parts.push({ kind: 'lecture', text: `${classes.length} ${classes.length === 1 ? word : plural}` });
  }
  for (const shift of events.filter((event) => event.kind === 'shift')) {
    const name = shift.title.toLowerCase();
    parts.push({ kind: 'shift', text: shift.date === date ? `${name} at ${shift.startTime}` : `${name} until ${shift.endTime}` });
  }
  if (parts.length === 0) parts.push({ kind: null, text: 'nothing on' });
  const gym = events.find((event) => event.kind === 'gym');
  parts.push(gym ? { kind: 'gym', text: GYM_DAY_WORDS[gym.title] ?? gym.title.toLowerCase() } : { kind: null, text: 'rest day' });
  const [first, ...rest] = parts;
  return [{ ...first!, text: first!.text[0]!.toUpperCase() + first!.text.slice(1) }, ...rest];
}

/** The same as one line: "2 lectures, close shift at 17:00, upper day". */
export function summarise(all: DayEvent[], date: DateStr, now: number): string {
  return summaryParts(all, date, now).map((part) => part.text).join(', ');
}
