import { useState } from 'react';
import { Field } from '../../components/fields.tsx';
import { Icon } from '../../components/Icon.tsx';
import { Sheet } from '../../components/Sheet.tsx';
import { useToast } from '../../components/toastContext.ts';
import { useNow } from '../../components/useNow.ts';
import { useData } from '../../db/dataContext.ts';
import { hasRoom, laterTasks, moveToLater, newTask, placeToday, reorder } from '../../domain/tasks.ts';
import { isDate, toWallClock } from '../../domain/time.ts';
import type { Task } from '../../domain/types.ts';
import { LaterList } from './LaterList.tsx';

export function TasksScreen() {
  const { data, change } = useData();
  const { date } = toWallClock(useNow());
  const toast = useToast();
  const [title, setTitle] = useState('');
  const [editing, setEditing] = useState<Task | null>(null);
  const [needsName, setNeedsName] = useState(false);
  const later = laterTasks(data.tasks);
  const room = hasRoom(data.tasks, date);

  const add = async () => {
    if (!title.trim()) return;
    setTitle('');
    await change('tasks', [moveToLater(data.tasks, newTask(crypto.randomUUID(), title))]);
  };
  const toToday = async (task: Task) => {
    if (!room) return toast('Your Top 3 is full. Move one to Later first.');
    if (!(await change('tasks', [placeToday(data.tasks, task, date)]))) return;
    toast('Added to your Top 3.', { label: 'Undo', run: () => void change('tasks', [task]) });
  };
  const remove = async (id: string) => {
    const task = data.tasks.find((item) => item.id === id)!; // the saved one, not the edited draft
    setEditing(null);
    if (!(await change('tasks', [], [id]))) return;
    toast('Task deleted.', { label: 'Undo', run: () => void change('tasks', [task]) });
  };

  return (
    <main className="page tasks">
      <header className="page-head"><h1>Later</h1></header>
      {later.length === 0 ? (
        <p className="empty">Nothing waiting. Add anything you don’t need to do today.</p>
      ) : (
        <LaterList
          tasks={later}
          date={date}
          onEdit={setEditing}
          onToday={(task) => void toToday(task)}
          onMove={(from, to) => void change('tasks', reorder(later, from, to))}
        />
      )}
      <form
        className="quick-add docked"
        data-bottom-bar
        onSubmit={(event) => {
          event.preventDefault();
          void add();
        }}
      >
        <input
          aria-label="New task for later"
          placeholder="Add a task for later"
          maxLength={200}
          enterKeyHint="done"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
        />
        <button className="icon-button filled" aria-label="Add task"><Icon name="plus" /></button>
      </form>
      {editing && (
        <Sheet title="Edit task" onClose={() => setEditing(null)}>
          <form
            className="form"
            noValidate
            onSubmit={(event) => {
              event.preventDefault();
              if (!editing.title.trim()) return setNeedsName(true);
              void change('tasks', [{ ...editing, title: editing.title.trim() }]);
              setEditing(null);
            }}
          >
            <Field
              label="Task"
              required
              maxLength={200}
              value={editing.title}
              onChange={(event) => setEditing({ ...editing, title: event.target.value })}
            />
            <Field
              label="Due date (optional)"
              type="date"
              value={editing.dueDate ?? ''}
              onChange={(event) => setEditing({ ...editing, dueDate: isDate(event.target.value) ? event.target.value : null })}
            />
            {needsName && !editing.title.trim() && <p className="problem" role="alert">Add a name for the task.</p>}
            <div className="form-actions">
              <button type="button" className="button danger" onClick={() => void remove(editing.id)}>Delete</button>
              <button className="button">Save</button>
            </div>
          </form>
        </Sheet>
      )}
    </main>
  );
}
