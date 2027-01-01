import { useNow } from '../../components/useNow.ts';
import { useData } from '../../db/dataContext.ts';
import { freshData } from '../../domain/sampleData.ts';
import { eventsOn } from '../../domain/events.ts';
import { summarise } from '../../domain/summary.ts';
import { formatDate, toWallClock } from '../../domain/time.ts';
import { shouldRemind, snoozeReminder } from '../../domain/backup.ts';
import { leftoverTasks } from '../../domain/tasks.ts';
import { GymCard } from './GymCard.tsx';
import { MorningReview } from './MorningReview.tsx';
import { NowNextPanel } from './NowNextPanel.tsx';
import { Timeline } from './Timeline.tsx';
import { TopThree } from './TopThree.tsx';

export function TodayScreen() {
  const { data, saveSettings, replaceAll } = useData();
  const now = useNow();
  const { date } = toWallClock(now);
  const events = eventsOn(data, date);
  return (
    <main className="page today">
      <header className="today-head">
        <time dateTime={date}>{formatDate(date)}</time>
        <h1>{summarise(events, date, now)}</h1>
      </header>
      {data.settings.usingSample && (
        <section className="sample between" aria-label="Sample data">
          <p>This is sample data.</p>
          <button className="button quiet small" onClick={() => void replaceAll(freshData(data.settings.theme, now))}>Clear it</button>
        </section>
      )}
      <MorningReview leftovers={leftoverTasks(data.tasks, date)} tasks={data.tasks} date={date} />
      <NowNextPanel data={data} now={now} />
      <Timeline events={events} date={date} now={now} travel={data.settings.travel} />
      <TopThree tasks={data.tasks} date={date} />
      <GymCard date={date} now={now} />
      {shouldRemind(data, now) && (
        <section className="reminder" aria-label="Backup reminder">
          <p>It’s been a while since your last backup.</p>
          <div className="empty-actions">
            <a className="button quiet" href="#/settings/backup">Back up</a>
            <button className="text-button" onClick={() => void saveSettings(snoozeReminder(data.settings, now))}>Not now</button>
          </div>
        </section>
      )}
    </main>
  );
}
