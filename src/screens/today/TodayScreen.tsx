import { Icon } from '../../components/Icon.tsx';
import { Summary } from '../../components/Summary.tsx';
import { useToast } from '../../components/toastContext.ts';
import { useNow } from '../../components/useNow.ts';
import { useData } from '../../db/dataContext.ts';
import { shouldRemind, snoozeReminder } from '../../domain/backup.ts';
import { eventsOn } from '../../domain/events.ts';
import { clearSample } from '../../domain/sampleData.ts';
import { summarise, summaryParts } from '../../domain/summary.ts';
import { leftoverTasks } from '../../domain/tasks.ts';
import { addDays, dayInterval, formatDate, toWallClock } from '../../domain/time.ts';
import type { AppData, DateStr } from '../../domain/types.ts';
import { GymCard } from './GymCard.tsx';
import { MorningReview } from './MorningReview.tsx';
import { NowNextPanel } from './NowNextPanel.tsx';
import { Timeline } from './Timeline.tsx';
import { TopThree } from './TopThree.tsx';

/** A look at tomorrow, for the evening. Tonight's late shift is left out of it. */
function TomorrowLink({ data, date }: { data: AppData; date: DateStr }) {
  const events = eventsOn(data, date).filter((event) => event.date === date);
  return (
    <a className="tomorrow" href={`#/day/${date}`}>
      <span><strong>Tomorrow</strong> {summarise(events, date, dayInterval(date).start)}</span>
      <Icon name="right" size={20} />
    </a>
  );
}

export function TodayScreen() {
  const { data, saveSettings, replaceAll } = useData();
  const toast = useToast();
  const now = useNow();
  const { date } = toWallClock(now);
  const events = eventsOn(data, date);
  const clear = async () => {
    const before = data;
    if (!(await replaceAll(clearSample(before, Date.now())))) return;
    toast('Sample data cleared.', { label: 'Undo', run: () => void replaceAll(before) });
  };
  return (
    <main className="page today">
      <header className="today-head">
        <time dateTime={date}>{formatDate(date)}</time>
        <Summary parts={summaryParts(events, date, now)} />
      </header>
      {data.settings.usingSample && (
        <section className="sample between" aria-label="Sample data">
          <p>This is sample data.</p>
          <button className="button quiet small" onClick={() => void clear()}>Clear it</button>
        </section>
      )}
      <MorningReview leftovers={leftoverTasks(data.tasks, date)} tasks={data.tasks} date={date} />
      <NowNextPanel data={data} now={now} />
      {/* Before the timeline, so the whole answer to "what is my day?" fits on one phone screen. */}
      <TopThree tasks={data.tasks} date={date} />
      <Timeline events={events} date={date} now={now} travel={data.settings.travel}>
        <TomorrowLink data={data} date={addDays(date, 1)} />
      </Timeline>
      <GymCard date={date} now={now} />
      {shouldRemind(data, now) && (
        <section className="reminder card padded" aria-label="Backup reminder">
          <p>{data.settings.lastBackupAt ? 'It’s been a while since your last backup.' : 'Your data isn’t backed up yet.'}</p>
          <div className="empty-actions">
            <a className="button quiet" href="#/settings/backup">Back up</a>
            <button className="text-button" onClick={() => void saveSettings(snoozeReminder(data.settings, now))}>Not now</button>
          </div>
        </section>
      )}
    </main>
  );
}
