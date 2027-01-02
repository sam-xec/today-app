import { useState } from 'react';
import { Icon } from '../../components/Icon.tsx';
import { useToast } from '../../components/toastContext.ts';
import { useNow } from '../../components/useNow.ts';
import { useData } from '../../db/dataContext.ts';
import { laterTasks, moveToLater, newTask, placeToday, reorder, TOP_LIMIT, topTasks } from '../../domain/tasks.ts';
import { toWallClock } from '../../domain/time.ts';
import type { Task } from '../../domain/types.ts';
import { LaterList } from './LaterList.tsx';
import { TaskSheet } from './TaskSheet.tsx';
import { TopTask } from './TopTask.tsx';

export function TasksScreen() {
  const { data, change } = useData();
  const { date } = toWallClock(useNow());
  const toast = useToast();
  const [title, setTitle] = useState('');
  const [editing, setEditing] = useState<Task | null>(null);
  const top = topTasks(data.tasks, date);
  const later = laterTasks(data.tasks);

  const add = async () => {
    if (!title.trim()) return;
    setTitle('');
    await change('tasks', [moveToLater(data.tasks, newTask(crypto.randomUUID(), title))]);
  };
  const toToday = async (task: Task) => {
    if (top.length >= TOP_LIMIT) return toast('Your Top 3 is full. Move one to Later first.');
    if (!(await change('tasks', [placeToday(data.tasks, task, date)]))) return;
    toast('Added to your Top 3.', { label: 'Undo', run: () => void change('tasks', [task]) });
  };

  return (
    <main className="page tasks">
      <header className="page-head"><h1>Tasks</h1></header>
      <section className="group" aria-labelledby="picked-title">
        <div className="section-head">
          <h2 id="picked-title">Today</h2>
          <p>{top.length} of {TOP_LIMIT}</p>
        </div>
        {top.length === 0 ? (
          <p className="empty">Nothing picked yet. {later.length > 0 ? 'Tap Today on a task below.' : 'Add up to three on Today.'}</p>
        ) : (
          <ol className="card">
            {top.map((task) => <TopTask key={task.id} task={task} date={date} onEdit={() => setEditing(task)} />)}
          </ol>
        )}
      </section>
      <section className="group" aria-labelledby="later-title">
        <h2 id="later-title">Later</h2>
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
      </section>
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
          autoComplete="off"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
        />
        <button className="icon-button filled" aria-label="Add task"><Icon name="plus" /></button>
      </form>
      {editing && <TaskSheet key={editing.id} task={editing} date={date} onClose={() => setEditing(null)} />}
    </main>
  );
}
