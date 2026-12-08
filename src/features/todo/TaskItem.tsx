import { useState, type KeyboardEvent } from 'react';
import { Check, Pencil, Repeat2, Trash2 } from 'lucide-react';
import { cn } from '../../components/ui';
import { useIsMobile } from '../../shared/useMediaQuery';
import { useTodoStore } from './todoStore';
import { MAX_TITLE_LENGTH, type Task } from './types';

const SMALL_BTN =
  'inline-flex size-11 shrink-0 items-center justify-center rounded-full text-text-muted transition-colors hover:bg-track hover:text-text';

export function TaskItem({ task }: { task: Task }) {
  const isMobile = useIsMobile();
  const toggleTask = useTodoStore((s) => s.toggleTask);
  const editTask = useTodoStore((s) => s.editTask);
  const deleteTask = useTodoStore((s) => s.deleteTask);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(task.title);

  const startEdit = () => {
    setDraft(task.title);
    setEditing(true);
  };
  const save = () => {
    editTask(task.id, draft);
    setEditing(false);
  };
  const onEditKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      save();
    } else if (e.key === 'Escape') {
      // Don't let the Sheet's Esc handler close the panel.
      e.stopPropagation();
      setEditing(false);
    }
  };

  return (
    <li
      className={cn(
        'group flex min-h-13 items-center gap-1 rounded-card border border-border bg-track/40 pr-1 pl-1',
        'md:min-h-12 md:border-transparent md:bg-transparent md:hover:bg-track/50',
      )}
    >
      <button
        type="button"
        role="checkbox"
        aria-checked={task.done}
        aria-label={task.title}
        onClick={() => toggleTask(task.id)}
        className="inline-flex size-11 shrink-0 items-center justify-center rounded-full"
      >
        <span
          aria-hidden
          className={cn(
            'inline-flex size-7 items-center justify-center rounded-full border-2 transition-colors',
            task.done ? 'border-accent bg-accent text-canvas shadow-glow-sm' : 'border-text-muted/70 group-hover:border-text',
          )}
        >
          {task.done && <Check className="size-4" strokeWidth={3} />}
        </span>
      </button>

      {editing ? (
        <input
          autoFocus
          aria-label="Edit task title"
          value={draft}
          maxLength={MAX_TITLE_LENGTH}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={onEditKey}
          onBlur={save}
          className="h-10 min-w-0 flex-1 rounded-field border border-accent/60 bg-track px-2 text-sm text-text focus:outline-none"
        />
      ) : (
        <span
          className={cn(
            'min-w-0 flex-1 cursor-text py-2 text-sm font-medium break-words select-none',
            task.done && 'text-text-muted line-through opacity-50',
          )}
          onDoubleClick={isMobile ? undefined : startEdit}
          onClick={isMobile ? startEdit : undefined}
        >
          {task.title}
        </span>
      )}

      {task.repeatDaily && !editing && (
        <span
          role="img"
          aria-label="Repeats daily"
          title="Repeats daily"
          className="inline-flex size-7 shrink-0 items-center justify-center rounded-full bg-track text-text-muted"
        >
          <Repeat2 className="size-3.5" aria-hidden />
        </span>
      )}

      {!editing && (
        <div className="flex shrink-0 items-center md:opacity-0 md:transition-opacity md:group-focus-within:opacity-100 md:group-hover:opacity-100">
          <button type="button" aria-label={`Edit "${task.title}"`} title="Edit" onClick={startEdit} className={cn(SMALL_BTN, 'hidden md:inline-flex')}>
            <Pencil className="size-4" aria-hidden />
          </button>
          <button
            type="button"
            aria-label={`Delete "${task.title}"`}
            title="Delete"
            onClick={() => deleteTask(task.id)}
            className={cn(SMALL_BTN, 'hover:text-danger')}
          >
            <Trash2 className="size-4" aria-hidden />
          </button>
        </div>
      )}
    </li>
  );
}
