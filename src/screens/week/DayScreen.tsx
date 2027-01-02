import { DayTrack, TrackHours } from '../../components/DayTrack.tsx';
import { Icon } from '../../components/Icon.tsx';
import { Summary } from '../../components/Summary.tsx';
import { useNow } from '../../components/useNow.ts';
import { useData } from '../../db/dataContext.ts';
import { eventsOn } from '../../domain/events.ts';
import { summaryParts } from '../../domain/summary.ts';
import { addDays, dayInterval, formatDate, mondayOf, toWallClock } from '../../domain/time.ts';
import type { DateStr } from '../../domain/types.ts';
import { GymCard } from '../today/GymCard.tsx';
import { Timeline } from '../today/Timeline.tsx';
import { dayLink } from './dayLink.ts';

/** Any day opened from Week. Today has its own screen. */
export function DayScreen({ date }: { date: DateStr }) {
  const { data } = useData();
  const now = useNow();
  const today = toWallClock(now).date;
  const events = eventsOn(data, date);
  // For a past or future day, describe the whole day rather than what is left of it.
  const from = Math.min(now, dayInterval(date).start);
  return (
    <main className="page day">
      <header className="today-head">
        <div className="between">
          <a className="back" href={`#/week/${mondayOf(date)}`}><Icon name="left" size={20} /> Week</a>
          <nav className="arrows" aria-label="Change day">
            <a className="icon-button" href={dayLink(addDays(date, -1), today)} aria-label="Previous day"><Icon name="left" size={20} /></a>
            <a className="icon-button" href={dayLink(addDays(date, 1), today)} aria-label="Next day"><Icon name="right" size={20} /></a>
          </nav>
        </div>
        <time dateTime={date}>{formatDate(date)}</time>
        <Summary parts={summaryParts(events, date, from)} />
      </header>
      {events.length > 0 && (
        <div className="day-track">
          <DayTrack events={events} date={date} now={now} />
          <TrackHours />
        </div>
      )}
      <Timeline events={events} date={date} now={now} travel={data.settings.travel} />
      <GymCard date={date} now={now} />
    </main>
  );
}
