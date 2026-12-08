import { useMemo, useState, type FormEvent } from 'react';
import { Plus, Repeat2 } from 'lucide-react';
import { cn, TextInput } from '../../components/ui';
import { TaskItem } from './TaskItem';
import { sortTasks, useTodoStore } from './todoStore';
import { formatDayLabel } from './formatDayLabel';
import { MAX_TITLE_LENGTH } from './types';
import { useDayChange } from './useDayChange';

/** Body of the "Today" sheet (PRD F5). Always mounted, so the midnight reset runs even when hidden. */
export function TodoPanel() {
  useDayChange();
  const tasks = useTodoStore((s) => s.tasks);
  const lastResetDate = useTodoStore((s) => s.lastResetDate);
  const addTask = useTodoStore((s) => s.addTask);
  const [title, setTitle] = useState('');
  const [repeatDaily, setRepeatDaily] = useState(false);

  const sorted = useMemo(() => sortTasks(tasks), [tasks]);
  const total = tasks.length;
  const done = tasks.filter((t) => t.done).length;
  const percent = total === 0 ? 0 : Math.round((done / total) * 100);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (addTask(title, repeatDaily)) {
      setTitle('');
      setRepeatDaily(false);
    }
  };

  return (
    <div className="flex h-full flex-col gap-4">
      <p className="-mt-1 text-sm text-text-muted">{formatDayLabel(lastResetDate)}</p>

      <div>
        <p className="font-mono text-xs text-text-muted" aria-live="polite">
          {done} of {total} completed · {percent}%
        </p>
        <div
          role="progressbar"
          aria-label="Tasks completed"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={percent}
          className="mt-2 h-1 w-full overflow-hidden rounded-full bg-track"
        >
          <div
            className="h-full rounded-full bg-accent shadow-glow-sm transition-[width] duration-500 ease-(--ease-spring)"
            style={{ width: `${percent}%` }}
          />
        </div>
      </div>

      <form onSubmit={submit} className="flex items-center gap-2">
        <TextInput
          label="Add a task"
          placeholder="Add a task…"
          value={title}
          maxLength={MAX_TITLE_LENGTH}
          onChange={(e) => setTitle(e.target.value)}
          className="min-w-0 flex-1"
          enterKeyHint="done"
        />
        <button
          type="button"
          aria-label="Repeat daily"
          aria-pressed={repeatDaily}
          title="Repeat daily"
          onClick={() => setRepeatDaily((v) => !v)}
          className={cn(
            'inline-flex h-11 min-w-11 shrink-0 items-center justify-center gap-1.5 rounded-field border px-3 text-xs font-medium transition-colors',
            repeatDaily
              ? 'border-accent/40 bg-accent-soft text-accent'
              : 'border-border bg-track text-text-muted hover:text-text',
          )}
        >
          <Repeat2 className="size-4" aria-hidden />
          <span className="hidden md:inline">Repeat daily</span>
        </button>
        <button
          type="submit"
          aria-label="Add task"
          title="Add task"
          className="inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-accent text-canvas shadow-glow transition-all duration-300 ease-(--ease-spring) hover:scale-105 hover:bg-accent-dim active:scale-95"
        >
          <Plus className="size-5" strokeWidth={2.5} aria-hidden />
        </button>
      </form>

      {total === 0 ? (
        <p className="py-10 text-center text-sm text-text-muted">Plan your day — add your first task</p>
      ) : (
        <ul aria-label="Today's tasks" className="flex flex-col gap-2 md:gap-0.5">
          {sorted.map((t) => (
            <TaskItem key={t.id} task={t} />
          ))}
        </ul>
      )}

      <p className="mt-auto border-t border-border pt-4 text-center text-xs text-text-muted">
        Resets at midnight · repeating tasks stay, one-off tasks clear
      </p>
    </div>
  );
}
