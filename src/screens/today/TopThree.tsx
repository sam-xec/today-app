import { useId, useState } from 'react';
import { Icon } from '../../components/Icon.tsx';
import { useToast } from '../../components/toastContext.ts';
import { useData } from '../../db/dataContext.ts';
import { newTask, placeToday, TOP_LIMIT, topTasks } from '../../domain/tasks.ts';
import type { DateStr, Task } from '../../domain/types.ts';
import { TaskSheet } from '../tasks/TaskSheet.tsx';
import { TopTask } from '../tasks/TopTask.tsx';

/** Three slots. The first open one is where you type, so there is no separate form to find. */
export function TopThree({ tasks, date }: { tasks: Task[]; date: DateStr }) {
  const { change } = useData();
  const toast = useToast();
  const [title, setTitle] = useState('');
  const [editing, setEditing] = useState<Task | null>(null);
  const inputId = useId();
  const top = topTasks(tasks, date);
  const done = top.filter((task) => task.status === 'done').length;
  const open = Math.max(0, TOP_LIMIT - top.length);

  const add = async () => {
    if (!title.trim()) return;
    const task = placeToday(tasks, newTask(crypto.randomUUID(), title), date);
    setTitle('');
    const saved = await change('tasks', [task]);
    if (saved && task.status === 'later') toast('Your Top 3 is full, so it went to Later.');
  };

  return (
    <section className="top-three" aria-labelledby="top-title">
      <div className="section-head">
        <h2 id="top-title">Top 3</h2>
        {top.length > 0 && <p>{done === top.length ? 'All done' : `${done} of ${top.length} done`}</p>}
      </div>
      <div className="card">
        <ol>
          {top.map((task) => <TopTask key={task.id} task={task} date={date} onEdit={() => setEditing(task)} />)}
        </ol>
        <form
          className={open > 0 ? 'add-task open-slot' : 'add-task'}
          onSubmit={(event) => {
            event.preventDefault();
            void add();
          }}
        >
          <label htmlFor={inputId} className="tick"><Icon name="plus" size={18} /></label>
          <input
            id={inputId}
            aria-label="New task"
            placeholder={open > 0 ? 'Add a task' : 'Add one for later'}
            maxLength={200}
            enterKeyHint="done"
            autoComplete="off"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
          />
          {title.trim() && <button className="button small">Add</button>}
        </form>
        {Array.from({ length: Math.max(0, open - 1) }, (_, index) => (
          <label key={index} htmlFor={inputId} className="open-slot"><span className="tick" />Open slot</label>
        ))}
      </div>
      {editing && <TaskSheet key={editing.id} task={editing} date={date} onClose={() => setEditing(null)} />}
    </section>
  );
}
