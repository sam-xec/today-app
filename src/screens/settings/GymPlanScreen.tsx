import { Choice, MinutesField } from '../../components/fields.tsx';
import { useData } from '../../db/dataContext.ts';
import { GYM_NAMES } from '../../domain/gym.ts';
import { isTime } from '../../domain/time.ts';
import type { GymType, WeekPlan } from '../../domain/types.ts';
import { SubHead } from './SubHead.tsx';
import { WEEKDAYS } from './weekdays.ts';

const TYPES = (Object.entries(GYM_NAMES) as [GymType, string][]).map(([value, label]) => ({ value, label }));

export function GymPlanScreen() {
  const { data, saveSettings } = useData();
  const { settings } = data;

  const planRows = (key: 'gymPlan' | 'busyPlan') => (
    <div className="card padded plan">
      {WEEKDAYS.map(({ value, name }) => (
        <Choice
          key={value}
          label={name}
          short={name.slice(0, 3)}
          options={TYPES}
          value={settings[key][value - 1]!}
          onChange={(type) => {
            const plan = [...settings[key]] as WeekPlan;
            plan[value - 1] = type;
            void saveSettings({ ...settings, [key]: plan });
          }}
        />
      ))}
    </div>
  );
  const sessions = (key: 'gymPlan' | 'busyPlan') => {
    const count = settings[key].filter((type) => type !== 'rest').length;
    return <p>{count} {count === 1 ? 'session' : 'sessions'}</p>;
  };

  return (
    <main className="page">
      <SubHead title="Gym plan" />
      <section className="group" aria-labelledby="normal-title">
        <div className="section-head"><h2 id="normal-title">Normal week</h2>{sessions('gymPlan')}</div>
        {planRows('gymPlan')}
      </section>
      <section className="group" aria-labelledby="busy-title">
        <div className="section-head"><h2 id="busy-title">Busy week</h2>{sessions('busyPlan')}</div>
        {planRows('busyPlan')}
        <p className="hint">Used when you turn on Busy week on the Week screen.</p>
      </section>
      <section className="group" aria-labelledby="session-title">
        <h2 id="session-title">Each session</h2>
        <div className="card rows">
          <div className="inline-field">
            <label htmlFor="gym-start">Usual time</label>
            <input
              id="gym-start"
              type="time"
              required
              value={settings.gymStart}
              onChange={(event) => isTime(event.target.value) && void saveSettings({ ...settings, gymStart: event.target.value })}
            />
          </div>
          <MinutesField
            label="How long"
            min={15}
            max={240}
            value={settings.gymMinutes}
            onSave={(minutes) => minutes !== null && void saveSettings({ ...settings, gymMinutes: minutes })}
          />
        </div>
      </section>
    </main>
  );
}
