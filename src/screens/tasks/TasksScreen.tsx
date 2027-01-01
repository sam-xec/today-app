import { useState } from 'react';
import { Field } from '../../components/fields.tsx';
import { Icon } from '../../components/Icon.tsx';
import { Sheet } from '../../components/Sheet.tsx';
import { useToast } from '../../components/toastContext.ts';
import { useNow } from '../../components/useNow.ts';
import { useData } from '../../db/dataContext.ts';
import { hasRoom, laterTasks, moveToLater, newTask, placeToday } from '../../domain/tasks.ts';
import { toWallClock } from '../../domain/time.ts';
import type { Task } from '../../domain/types.ts';

export function TasksScreen() {
  const { data, change } = useData();
  const { date } = toWallClock(useNow());
  const toast = useToast();
  const [title, setTitle] = useState('');
  const [editing, setEditing] = useState<Task | null>(null);
  const later = laterTasks(data.tasks, date);
  const room = hasRoom(data.tasks, date);

  const add = async () => {
    if (!title.trim()) return;
    setTitle('');
    await change('tasks', [moveToLater(data.tasks, newTask(crypto.randomUUID(), title))]);
  };
  const toToday = async (task: Task) => {
    if (!room) return toast('Your Top 3 is full. Move one to Later first.');
    await change('tasks', [placeToday(data.tasks, task, date)]);
    toast('Added to your Top 3.', { label: 'Undo', run: () => void change('tasks', [task]) });
  };
  const remove = async (task: Task) => {
    setEditing(null);
    await change('tasks', [], [task.id]);
    toast('Task deleted.', { label: 'Undo', run: () => void change('tasks', [task]) });
  };

  return (
    <main className="page tasks">
      <header className="page-head"><h1>Later</h1></header>
      {later.length === 0 ? (
        <p className="empty">Nothing waiting. Add anything you don’t need to do today.</p>
      ) : (
        <ul className="rows">
          {later.map((task) => (
            <li key={task.id}>
              <button className="row-main" onClick={() => setEditing(task)}>{task.title}</button>
              <button className="button quiet small" onClick={() => void toToday(task)} aria-label={`Do ${task.title} today`}>
                <Icon name="up" size={18} /> Today
              </button>
            </li>
          ))}
        </ul>
      )}
      <form
        className="quick-add docked"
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
            onSubmit={(event) => {
              event.preventDefault();
              if (!editing.title.trim()) return;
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
            <div className="form-actions">
              <button type="button" className="button danger" onClick={() => void remove(editing)}>Delete</button>
              <button className="button">Save</button>
            </div>
          </form>
        </Sheet>
      )}
    </main>
  );
}
