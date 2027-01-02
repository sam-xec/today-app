import { DayTrack, TrackHours } from '../../components/DayTrack.tsx';
import { Icon, type IconName } from '../../components/Icon.tsx';
import { InstallHint } from '../../components/InstallHint.tsx';
import { useData } from '../../db/dataContext.ts';
import { eventsOn } from '../../domain/events.ts';
import { isUntouched, sampleData } from '../../domain/sampleData.ts';
import { toInstant, toWallClock } from '../../domain/time.ts';

/** A made-up day for the picture at the top: a lecture, a close shift and the gym. */
const EXAMPLE_DAY = '2027-02-02';
const EXAMPLE_NOW = toInstant(EXAMPLE_DAY, '08:00');
const EXAMPLE = eventsOn(sampleData(EXAMPLE_DAY, 'auto', EXAMPLE_NOW), EXAMPLE_DAY);

/** First use: a short list, in any order. Every step can be skipped. */
export function SetupScreen() {
  const { data, saveSettings, replaceAll } = useData();
  const { settings } = data;
  const started = !isUntouched(data);
  const steps: { href: string; icon: IconName; title: string; detail: string; done: boolean }[] = [
    { href: '#/settings/shifts', icon: 'shift', title: 'Add this week’s shifts', detail: 'One tap a day', done: data.shifts.length > 0 },
    { href: '#/settings/lectures', icon: 'lecture', title: 'Add your lectures', detail: 'Once, for the whole semester', done: data.lectures.length > 0 },
    { href: '#/settings/gym', icon: 'gym', title: 'Check your gym days', detail: 'Starts as 4 days, upper and lower', done: false },
    { href: '#/settings/travel', icon: 'travel', title: 'Set travel times', detail: 'To know when to leave', done: Object.values(settings.travel).some(Boolean) },
  ];
  const trySample = () => {
    const now = Date.now();
    void replaceAll(sampleData(toWallClock(now).date, settings.theme, now));
  };
  const finish = () => void saveSettings({ ...settings, setupDone: true });
  return (
    <main className="page setup">
      <header className="focus welcome">
        <h1>Set up your day</h1>
        <p>Add what you like now and the rest later. It all stays on this device.</p>
        <DayTrack events={EXAMPLE} date={EXAMPLE_DAY} now={EXAMPLE_NOW} sky />
        <TrackHours />
      </header>
      <InstallHint />
      <ul className="card rows">
        {steps.map((step) => (
          <li key={step.href}>
            <a className="row-main" href={step.href}>
              <span className={step.done ? 'tile done' : `tile ${step.icon}`}><Icon name={step.done ? 'check' : step.icon} size={20} /></span>
              <span>{step.title}<small>{step.done ? 'Added' : step.detail}</small></span>
              <Icon name="right" size={20} />
            </a>
          </li>
        ))}
      </ul>
      <div className="setup-actions">
        {started ? (
          <button className="button" onClick={finish}>Go to Today</button>
        ) : (
          <>
            <button className="button quiet" onClick={trySample}>Try with sample data</button>
            <button className="text-button" onClick={finish}>Skip for now</button>
          </>
        )}
        <a className="text-link" href="#/settings/backup">Bring back a backup</a>
      </div>
    </main>
  );
}
