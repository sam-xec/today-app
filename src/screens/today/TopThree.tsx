import { useState } from 'react';
import { Icon } from '../../components/Icon.tsx';
import { useToast } from '../../components/toastContext.ts';
import { useData } from '../../db/dataContext.ts';
import { moveToLater, newTask, placeToday, toggleDone, TOP_LIMIT, topTasks } from '../../domain/tasks.ts';
import type { DateStr, Task } from '../../domain/types.ts';

export function TopThree({ tasks, date }: { tasks: Task[]; date: DateStr }) {
  const { change } = useData();
  const toast = useToast();
  const [title, setTitle] = useState('');
  const top = topTasks(tasks, date);
  const emptySlots = Array.from({ length: Math.max(0, TOP_LIMIT - top.length) }, (_, i) => top.length + i + 1);

  const add = async () => {
    if (!title.trim()) return;
    const task = placeToday(tasks, newTask(crypto.randomUUID(), title), date);
    setTitle('');
    await change('tasks', [task]);
    if (task.status === 'later') toast('Your Top 3 is full, so it went to Later.');
  };

  const sendToLater = async (task: Task) => {
    await change('tasks', [moveToLater(tasks, task)]);
    toast('Moved to Later.', { label: 'Undo', run: () => void change('tasks', [task]) });
  };

  return (
    <section className="top-three" aria-labelledby="top-title">
      <h2 id="top-title">Top 3</h2>
      <ol>
        {top.map((task) => (
          <li key={task.id} className={task.status === 'done' ? 'task done' : 'task'}>
            <label>
              <input
                type="checkbox"
                checked={task.status === 'done'}
                onChange={() => void change('tasks', [toggleDone(task, Date.now())])}
              />
              <span className="tick"><Icon name="check" size={18} /></span>
              <span className="task-title">{task.title}</span>
            </label>
            {task.status !== 'done' && (
              <button
                className="icon-button"
                onClick={() => void sendToLater(task)}
                aria-label={`Move ${task.title} to Later`}
              >
                <Icon name="later" size={20} />
              </button>
            )}
          </li>
        ))}
        {emptySlots.map((slot) => (
          <li key={slot} className="task open-slot"><span className="tick" />Open slot</li>
        ))}
      </ol>
      <form
        className="quick-add"
        onSubmit={(event) => {
          event.preventDefault();
          void add();
        }}
      >
        <input
          aria-label="New task"
          placeholder="Add a task"
          maxLength={200}
          enterKeyHint="done"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
        />
        <button className="icon-button filled" aria-label="Add task"><Icon name="plus" /></button>
      </form>
    </section>
  );
}
