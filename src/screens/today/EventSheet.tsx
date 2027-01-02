import { useState } from 'react';
import { Icon } from '../../components/Icon.tsx';
import { Sheet } from '../../components/Sheet.tsx';
import { useToast } from '../../components/toastContext.ts';
import { useRemove } from '../../components/useRemove.ts';
import { useData } from '../../db/dataContext.ts';
import type { DayEvent } from '../../domain/events.ts';
import { formatDate } from '../../domain/time.ts';
import type { Lecture } from '../../domain/types.ts';
import { LectureSheet } from '../settings/LectureSheet.tsx';
import { ShiftSheet } from '../settings/ShiftSheet.tsx';
import { MoveGymSheet } from './MoveGymSheet.tsx';

interface Props {
  event: DayEvent;
  now: number;
  onClose: () => void;
}

/** One class on one day: call off just this one, or change every week. */
function ClassSheet({ event, lecture, onClose }: { event: DayEvent; lecture: Lecture; onClose: () => void }) {
  const { change } = useData();
  const toast = useToast();
  const remove = useRemove();
  const [editing, setEditing] = useState(false);
  const day = formatDate(event.date);

  const callOff = async () => {
    onClose();
    const without = { ...lecture, cancelledDates: [...lecture.cancelledDates, event.date].sort() };
    if (!(await change('lectures', [without]))) return;
    toast(`Cancelled for ${day}.`, { label: 'Undo', run: () => void change('lectures', [lecture]) });
  };

  if (editing) {
    return (
      <LectureSheet
        lecture={lecture}
        isNew={false}
        onClose={onClose}
        onDelete={() => {
          onClose();
          void remove('lectures', lecture, 'Class deleted.');
        }}
        onSave={(edited) => {
          onClose();
          void change('lectures', [edited]);
        }}
      />
    );
  }
  return (
    <Sheet title={event.title} onClose={onClose}>
      <p className="event-facts">
        {day}, {event.startTime} to {event.endTime}
        <small>{event.detail}</small>
      </p>
      <div className="group">
        <button className="button quiet" onClick={() => void callOff()}>It’s cancelled this week</button>
        <button className="button quiet" onClick={() => setEditing(true)}><Icon name="edit" size={20} /> Edit class</button>
      </div>
    </Sheet>
  );
}

/** What opens when something on the timeline is tapped. */
export function EventSheet({ event, now, onClose }: Props) {
  const { data, change } = useData();
  const remove = useRemove();
  if (event.kind === 'gym') return <MoveGymSheet date={event.date} now={now} onClose={onClose} />;
  if (event.kind === 'lecture') {
    const lecture = data.lectures.find((item) => item.id === event.id);
    return lecture ? <ClassSheet event={event} lecture={lecture} onClose={onClose} /> : null;
  }
  const shift = data.shifts.find((item) => item.id === event.id);
  return shift ? (
    <ShiftSheet
      shift={shift}
      isNew={false}
      onClose={onClose}
      onDelete={() => {
        onClose();
        void remove('shifts', shift, 'Shift deleted.');
      }}
      onSave={(edited) => {
        onClose();
        void change('shifts', [edited]);
      }}
    />
  ) : null;
}
