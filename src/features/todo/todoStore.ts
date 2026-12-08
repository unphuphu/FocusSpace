import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { localDateKey } from '../../shared/date';
import { persistStorage, STORAGE_KEYS } from '../../shared/storage';
import { applyDailyReset } from './dailyReset';
import { MAX_TITLE_LENGTH, type Task, type TodoData } from './types';

interface TodoActions {
  /** Returns false when the (trimmed) title is empty. Titles are capped at 120 chars. */
  addTask: (title: string, repeatDaily?: boolean) => boolean;
  toggleTask: (id: string) => void;
  /** Empty titles are ignored (the old title is kept). */
  editTask: (id: string, title: string) => void;
  deleteTask: (id: string) => void;
  /** Runs the daily reset if the local date changed. */
  resetIfNewDay: (today?: string) => void;
}

export type TodoState = TodoData & TodoActions;

export function normalizeTitle(raw: string): string {
  return raw.trim().slice(0, MAX_TITLE_LENGTH).trim();
}

function isTask(v: unknown): v is Task {
  if (typeof v !== 'object' || v === null) return false;
  const t = v as Record<string, unknown>;
  return (
    typeof t.id === 'string' &&
    typeof t.title === 'string' &&
    typeof t.done === 'boolean' &&
    typeof t.repeatDaily === 'boolean' &&
    typeof t.createdAt === 'number' &&
    typeof t.order === 'number'
  );
}

/** Defensive read of persisted JSON: drops anything malformed. */
function sanitize(persisted: unknown): TodoData | null {
  if (typeof persisted !== 'object' || persisted === null) return null;
  const p = persisted as Record<string, unknown>;
  if (typeof p.lastResetDate !== 'string' || !Array.isArray(p.tasks)) return null;
  return { lastResetDate: p.lastResetDate, tasks: p.tasks.filter(isTask) };
}

export const useTodoStore = create<TodoState>()(
  persist(
    (set, get) => ({
      tasks: [],
      lastResetDate: localDateKey(),

      addTask: (raw, repeatDaily = false) => {
        const title = normalizeTitle(raw);
        if (!title) return false;
        const { tasks } = get();
        const order = tasks.reduce((max, t) => Math.max(max, t.order), -1) + 1;
        const task: Task = { id: crypto.randomUUID(), title, done: false, repeatDaily, createdAt: Date.now(), order };
        set({ tasks: [...tasks, task] });
        return true;
      },
      toggleTask: (id) => set((s) => ({ tasks: s.tasks.map((t) => (t.id === id ? { ...t, done: !t.done } : t)) })),
      editTask: (id, raw) => {
        const title = normalizeTitle(raw);
        if (!title) return;
        set((s) => ({ tasks: s.tasks.map((t) => (t.id === id ? { ...t, title } : t)) }));
      },
      deleteTask: (id) => set((s) => ({ tasks: s.tasks.filter((t) => t.id !== id) })),
      resetIfNewDay: (today = localDateKey()) => {
        const s = get();
        const next = applyDailyReset({ tasks: s.tasks, lastResetDate: s.lastResetDate }, today);
        if (next.lastResetDate !== s.lastResetDate) set(next);
      },
    }),
    {
      name: STORAGE_KEYS.todo,
      storage: persistStorage,
      version: 1,
      partialize: (s): TodoData => ({ tasks: s.tasks, lastResetDate: s.lastResetDate }),
      // Reset on hydrate (page opened on a new day). Runs even with nothing stored.
      merge: (persisted, current) => {
        const data = sanitize(persisted) ?? { tasks: current.tasks, lastResetDate: current.lastResetDate };
        return { ...current, ...applyDailyReset(data, localDateKey()) };
      },
    },
  ),
);

/** Tasks in display order. */
export function sortTasks(tasks: Task[]): Task[] {
  return [...tasks].sort((a, b) => a.order - b.order || a.createdAt - b.createdAt);
}
