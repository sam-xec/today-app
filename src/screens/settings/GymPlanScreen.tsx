import { Field, SelectField } from '../../components/fields.tsx';
import { useData } from '../../db/dataContext.ts';
import { GYM_NAMES } from '../../domain/gym.ts';
import { isTime } from '../../domain/time.ts';
import type { GymType, WeekPlan } from '../../domain/types.ts';
import { SubHead } from './SubHead.tsx';
import { WEEKDAYS } from './weekdays.ts';

const TYPES = Object.entries(GYM_NAMES) as [GymType, string][];

export function GymPlanScreen() {
  const { data, saveSettings } = useData();
  const { settings } = data;

  const planFields = (key: 'gymPlan' | 'busyPlan') =>
    WEEKDAYS.map(({ value, name }) => (
      <SelectField
        key={value}
        label={name}
        value={settings[key][value - 1]}
        onChange={(event) => {
          const plan = [...settings[key]] as WeekPlan;
          plan[value - 1] = event.target.value as GymType;
          void saveSettings({ ...settings, [key]: plan });
        }}
      >
        {TYPES.map(([type, label]) => <option key={type} value={type}>{label}</option>)}
      </SelectField>
    ));

  return (
    <main className="page">
      <SubHead title="Gym plan" />
      <div className="pair">
        <Field
          label="Usual time"
          type="time"
          required
          value={settings.gymStart}
          onChange={(event) => isTime(event.target.value) && void saveSettings({ ...settings, gymStart: event.target.value })}
        />
        <Field
          label="Minutes"
          type="number"
          inputMode="numeric"
          min={15}
          max={240}
          defaultValue={settings.gymMinutes}
          onBlur={(event) => {
            const minutes = Math.min(240, Math.max(15, Math.round(Number(event.target.value)) || settings.gymMinutes));
            event.target.value = String(minutes);
            void saveSettings({ ...settings, gymMinutes: minutes });
          }}
        />
      </div>
      <section className="plan-list" aria-label="Normal week">
        <h2>Normal week</h2>
        {planFields('gymPlan')}
      </section>
      <section className="plan-list" aria-label="Busy week">
        <h2>Busy week</h2>
        <p className="hint">Used when you turn on Busy week on the Week screen.</p>
        {planFields('busyPlan')}
      </section>
    </main>
  );
}
