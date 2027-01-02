import { useId, type ComponentProps } from 'react';

export function Field({ label, hint, ...input }: { label: string; hint?: string } & ComponentProps<'input'>) {
  const id = useId();
  const emptyDate = input.type === 'date' && !input.value;
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <input id={id} className={emptyDate ? 'empty-date' : undefined} aria-describedby={hint ? `${id}-hint` : undefined} {...input} />
      {hint && <p className="hint" id={`${id}-hint`}>{hint}</p>}
    </div>
  );
}

interface MinutesProps {
  label: string;
  value: number | null;
  min: number;
  max: number;
  placeholder?: string;
  /** Gets null when the field is emptied. */
  onSave: (value: number | null) => void;
}

/** A row with a number of minutes. Saves each valid number as it is typed, so nothing is lost by leaving early. */
export function MinutesField({ label, value, min, max, placeholder, onSave }: MinutesProps) {
  const id = useId();
  return (
    <div className="inline-field">
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        type="number"
        inputMode="numeric"
        aria-describedby={`${id}-unit`}
        min={min}
        max={max}
        placeholder={placeholder}
        defaultValue={value ?? ''}
        onFocus={(event) => event.target.select()}
        onChange={(event) => {
          const typed = event.target.value;
          const number = Math.round(Number(typed));
          if (typed === '') onSave(null);
          else if (number >= min && number <= max) onSave(number);
        }}
        onBlur={(event) => {
          // Put back the saved number if what was typed is out of range.
          event.target.value = value === null ? '' : String(value);
        }}
      />
      <span id={`${id}-unit`}>min</span>
    </div>
  );
}

export function Switch({ label, hint, on, onChange }: { label: string; hint?: string; on: boolean; onChange: (on: boolean) => void }) {
  return (
    <label className="switch">
      <span>{label}{hint && <small>{hint}</small>}</span>
      <input type="checkbox" role="switch" checked={on} onChange={(event) => onChange(event.target.checked)} />
      <i aria-hidden="true" />
    </label>
  );
}

interface ChoiceProps<Value extends string> {
  label: string;
  options: readonly { value: Value; label: string; name?: string }[];
  value: Value;
  onChange: (value: Value) => void;
  /** Shown beside the buttons, in place of the label above them. */
  short?: string;
}

/** One choice from a few, as a row of buttons. */
export function Choice<Value extends string>({ label, short, options, value, onChange }: ChoiceProps<Value>) {
  const group = useId();
  return (
    <fieldset className={short ? 'choice beside' : 'choice field'}>
      <legend className={short && 'hidden'}>{label}</legend>
      {short && <b aria-hidden="true">{short}</b>}
      <div className="choice-row">
        {options.map((option) => (
          <label key={option.value} data-value={option.value}>
            <input
              type="radio"
              name={group}
              aria-label={option.name}
              checked={option.value === value}
              onChange={() => onChange(option.value)}
            />
            <span>{option.label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
