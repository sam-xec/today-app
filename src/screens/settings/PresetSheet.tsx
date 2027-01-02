import { useState } from 'react';
import { Field } from '../../components/fields.tsx';
import { Icon } from '../../components/Icon.tsx';
import { Sheet } from '../../components/Sheet.tsx';
import { useData } from '../../db/dataContext.ts';
import { isTime } from '../../domain/time.ts';
import type { Preset } from '../../domain/types.ts';

/** Changes here affect new shifts only. Shifts already entered keep their times. */
export function PresetSheet({ onClose }: { onClose: () => void }) {
  const { data, change } = useData();
  const [presets, setPresets] = useState<Preset[]>(data.presets);
  const [incomplete, setIncomplete] = useState(false);
  const edit = (id: string, values: Partial<Preset>) =>
    setPresets(presets.map((preset) => (preset.id === id ? { ...preset, ...values } : preset)));

  return (
    <Sheet title="Shift presets" onClose={onClose}>
      <form
        className="form"
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          const complete = presets.every(({ name, start, end }) => name.trim() && isTime(start) && isTime(end) && start !== end);
          setIncomplete(!complete);
          if (!complete) return;
          const removed = data.presets.filter((old) => !presets.some((preset) => preset.id === old.id));
          void change('presets', presets.map((preset) => ({ ...preset, name: preset.name.trim() })), removed.map((old) => old.id));
          onClose();
        }}
      >
        <p className="hint">Shifts you already entered keep their times.</p>
        {presets.map((preset) => (
          <fieldset key={preset.id} className="preset-edit">
            <legend className="hidden">{preset.name || 'New preset'}</legend>
            <Field label="Name" required maxLength={20} autoFocus={!preset.name} value={preset.name} onChange={(event) => edit(preset.id, { name: event.target.value })} />
            <Field label="Starts" type="time" required value={preset.start} onChange={(event) => edit(preset.id, { start: event.target.value })} />
            <Field label="Ends" type="time" required value={preset.end} onChange={(event) => edit(preset.id, { end: event.target.value })} />
            <button type="button" className="icon-button" aria-label={`Delete ${preset.name || 'new preset'}`} onClick={() => setPresets(presets.filter((other) => other.id !== preset.id))}>
              <Icon name="trash" size={20} />
            </button>
          </fieldset>
        ))}
        {incomplete && <p className="problem" role="alert">Each preset needs a name, and a start and end that are different.</p>}
        <div className="form-actions">
          <button type="button" className="button quiet" onClick={() => setPresets([...presets, { id: crypto.randomUUID(), name: '', start: '09:00', end: '17:00' }])}>
            <Icon name="plus" size={18} /> Add preset
          </button>
          <button className="button">Save</button>
        </div>
      </form>
    </Sheet>
  );
}
