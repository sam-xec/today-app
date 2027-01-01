import { NumberField } from '../../components/fields.tsx';
import { useData } from '../../db/dataContext.ts';
import type { Travel } from '../../domain/types.ts';
import { SubHead } from './SubHead.tsx';

const FROM_HOME = [['homeToUni', 'University'], ['homeToWork', 'Work'], ['homeToGym', 'Gym']] as const;
const BETWEEN = [['uniToWork', 'University and work'], ['uniToGym', 'University and gym'], ['workToGym', 'Work and gym']] as const;

export function TravelScreen() {
  const { data, saveSettings } = useData();
  const { travel } = data.settings;

  const minutesField = (key: keyof Travel, label: string) => {
    const fromHome = key.startsWith('homeTo');
    return (
      <NumberField
        key={key}
        label={label}
        min={0}
        max={300}
        placeholder={fromHome ? '0' : 'Not set'}
        value={fromHome ? travel[key] || null : travel[key]}
        onSave={(minutes) =>
          void saveSettings({ ...data.settings, travel: { ...travel, [key]: minutes ?? (fromHome ? 0 : null) } })
        }
      />
    );
  };

  return (
    <main className="page">
      <SubHead title="Travel time" />
      <p className="lead">Minutes each way. Used for when to leave and how much free time you really have.</p>
      <section className="form">
        <h2>From home to</h2>
        {FROM_HOME.map(([key, label]) => minutesField(key, label))}
      </section>
      <section className="form">
        <h2>Straight between</h2>
        <p className="hint">Optional. If left empty, the longer trip from home is used as an estimate.</p>
        {BETWEEN.map(([key, label]) => minutesField(key, label))}
      </section>
    </main>
  );
}
