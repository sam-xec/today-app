import { useNow } from '../../components/useNow.ts';
import { useData } from '../../db/dataContext.ts';
import { eventsOn } from '../../domain/events.ts';
import { summarise } from '../../domain/summary.ts';
import { formatDate, toWallClock } from '../../domain/time.ts';
import { NowNextPanel } from './NowNextPanel.tsx';
import { Timeline } from './Timeline.tsx';
import { TopThree } from './TopThree.tsx';

export function TodayScreen() {
  const { data } = useData();
  const now = useNow();
  const { date } = toWallClock(now);
  const events = eventsOn(data, date);
  return (
    <main className="page today">
      <header className="today-head">
        <time dateTime={date}>{formatDate(date)}</time>
        <h1>{summarise(events, date, now)}</h1>
      </header>
      <NowNextPanel data={data} now={now} />
      <Timeline events={events} date={date} now={now} travel={data.settings.travel} />
      <TopThree tasks={data.tasks} date={date} />
    </main>
  );
}
