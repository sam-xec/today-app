import { Icon, type IconName } from '../../components/Icon.tsx';
import { InstallHint } from '../../components/InstallHint.tsx';
import { useData } from '../../db/dataContext.ts';
import { sampleData } from '../../domain/sampleData.ts';
import { toWallClock } from '../../domain/time.ts';

/** First use: a short list, in any order. Every step can be skipped. */
export function SetupScreen() {
  const { data, saveSettings, replaceAll } = useData();
  const { settings } = data;
  const started = data.shifts.length + data.lectures.length > 0;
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
  return (
    <main className="page setup">
      <header className="page-head">
        <h1>Set up your day</h1>
        <p className="lead">Add what you like now and the rest later. It all stays on this device.</p>
      </header>
      <InstallHint />
      <ul className="rows">
        {steps.map((step) => (
          <li key={step.href}>
            <a className="row-main" href={step.href}>
              <Icon name={step.done ? 'check' : step.icon} />
              <span>{step.title}<small>{step.done ? 'Added' : step.detail}</small></span>
              <Icon name="right" size={20} />
            </a>
          </li>
        ))}
      </ul>
      <div className="setup-actions">
        <button className="button" onClick={() => void saveSettings({ ...settings, setupDone: true })}>
          {started ? 'Go to Today' : 'Skip for now'}
        </button>
        {!started && <button className="button quiet" onClick={trySample}>Try with sample data</button>}
        {!started && <a className="text-link" href="#/settings/backup">Bring back a backup</a>}
      </div>
    </main>
  );
}
