import { Icon } from '../../components/Icon.tsx';
import { useNow } from '../../components/useNow.ts';
import { useData } from '../../db/dataContext.ts';
import { eventsOn } from '../../domain/events.ts';
import { summarise } from '../../domain/summary.ts';
import { dayInterval, formatDate, mondayOf } from '../../domain/time.ts';
import type { DateStr } from '../../domain/types.ts';
import { GymCard } from '../today/GymCard.tsx';
import { Timeline } from '../today/Timeline.tsx';

/** Any day opened from Week. Today has its own screen. */
export function DayScreen({ date }: { date: DateStr }) {
  const { data } = useData();
  const now = useNow();
  const events = eventsOn(data, date);
  // For a past or future day, describe the whole day rather than what is left of it.
  const from = Math.min(now, dayInterval(date).start);
  return (
    <main className="page">
      <header className="page-head">
        <a className="back" href={`#/week/${mondayOf(date)}`}><Icon name="left" size={20} /> Week</a>
        <time className="lead" dateTime={date}>{formatDate(date)}</time>
        <h1>{summarise(events, date, from)}</h1>
      </header>
      <Timeline events={events} date={date} now={now} travel={data.settings.travel} />
      <GymCard date={date} now={now} />
    </main>
  );
}
