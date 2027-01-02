import { useState } from 'react';
import { Field } from '../../components/fields.tsx';
import { Icon } from '../../components/Icon.tsx';
import { Sheet } from '../../components/Sheet.tsx';
import { useToast } from '../../components/toastContext.ts';
import { useRemove } from '../../components/useRemove.ts';
import { useData } from '../../db/dataContext.ts';
import { hasRoom, moveToLater } from '../../domain/tasks.ts';
import { isDate } from '../../domain/time.ts';
import type { DateStr, Task } from '../../domain/types.ts';

/** Rename a task, give it a date, move it to Later or delete it. */
export function TaskSheet({ task, date, onClose }: { task: Task; date: DateStr; onClose: () => void }) {
  const { data, change, latest } = useData();
  const toast = useToast();
  const remove = useRemove();
  const [title, setTitle] = useState(task.title);
  const [dueDate, setDueDate] = useState(task.dueDate ?? '');
  const [needsName, setNeedsName] = useState(false);
  const edited = { ...task, title: title.trim(), dueDate: isDate(dueDate) ? dueDate : null };

  /** Runs `action`, unless the name was left empty. */
  const ifNamed = (action: () => void) => {
    if (!edited.title) return setNeedsName(true);
    onClose();
    action();
  };
  const sendToLater = async () => {
    if (!(await change('tasks', [moveToLater(data.tasks, edited)]))) return;
    const undo = () => {
      // The slot may have been filled since.
      if (hasRoom(latest().tasks, date)) void change('tasks', [task]);
      else toast('Your Top 3 is full, so it stays in Later.');
    };
    toast('Moved to Later.', { label: 'Undo', run: undo });
  };

  return (
    <Sheet title="Edit task" onClose={onClose}>
      <form
        className="form"
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          ifNamed(() => void change('tasks', [edited]));
        }}
      >
        <Field label="Task" required maxLength={200} value={title} onChange={(event) => setTitle(event.target.value)} />
        <Field label="Due date (optional)" type="date" value={dueDate} onChange={(event) => setDueDate(event.target.value)} />
        {needsName && !edited.title && <p className="problem" role="alert">Add a name for the task.</p>}
        {task.status === 'today' && (
          <button type="button" className="button quiet" onClick={() => ifNamed(() => void sendToLater())}>
            <Icon name="later" size={20} /> Move to Later
          </button>
        )}
        <div className="form-actions">
          <button
            type="button"
            className="button danger"
            onClick={() => {
              onClose();
              void remove('tasks', task, 'Task deleted.');
            }}
          >
            Delete
          </button>
          <button className="button">Save</button>
        </div>
      </form>
    </Sheet>
  );
}
