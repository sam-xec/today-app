import { useState } from 'react';
import { Field } from '../../components/fields.tsx';
import { Sheet } from '../../components/Sheet.tsx';
import { formatDate, isTime, minutesLong, moveEnd, toInterval } from '../../domain/time.ts';
import type { Shift } from '../../domain/types.ts';

interface Props {
  shift: Shift;
  isNew: boolean;
  onSave: (shift: Shift) => void;
  onDelete: () => void;
  onClose: () => void;
}

export function ShiftSheet({ shift, isNew, onSave, onDelete, onClose }: Props) {
  const [start, setStart] = useState(shift.start);
  const [end, setEnd] = useState(shift.end);
  /** For a new shift, the end follows the start until the end is set. */
  const [endIsSet, setEndIsSet] = useState(!isNew);
  const [note, setNote] = useState(shift.note);
  const valid = isTime(start) && isTime(end) && start !== end;
  const hours = valid ? minutesLong(toInterval(shift.date, start, end)) / 60 : 0;
  const sameTimes = start === shift.start && end === shift.end;
  return (
    <Sheet title={formatDate(shift.date)} onClose={onClose}>
      <form
        className="form"
        onSubmit={(event) => {
          event.preventDefault();
          if (valid) onSave({ ...shift, start, end, note: note.trim(), presetId: sameTimes ? shift.presetId : null });
        }}
      >
        <div className="pair">
          <Field
            label="Starts"
            type="time"
            required
            value={start}
            onChange={(event) => {
              if (!endIsSet) setEnd(moveEnd(start, end, event.target.value));
              setStart(event.target.value);
            }}
          />
          <Field
            label="Ends"
            type="time"
            required
            value={end}
            onChange={(event) => {
              setEndIsSet(true);
              setEnd(event.target.value);
            }}
          />
        </div>
        {start === end && <p className="problem" role="alert">The end time needs to be different from the start.</p>}
        {valid && <p className="hint">{Number(hours.toFixed(2))} hours{end <= start && ', finishing the next day'}</p>}
        <Field label="Note (optional)" maxLength={100} value={note} onChange={(event) => setNote(event.target.value)} />
        <div className="form-actions">
          {!isNew && <button type="button" className="button danger" onClick={onDelete}>Delete</button>}
          <button className="button">Save</button>
        </div>
      </form>
    </Sheet>
  );
}
