import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderHook } from '@testing-library/react';
import { STORAGE_KEYS } from '../../shared/storage';
import { sortTasks, useTodoStore } from './todoStore';
import { useDayChange } from './useDayChange';

const reset = (lastResetDate = '2026-12-08') => useTodoStore.setState({ tasks: [], lastResetDate });
const first = () => {
  const t = useTodoStore.getState().tasks[0];
  if (!t) throw new Error('no task');
  return t;
};

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'] });
  vi.setSystemTime(new Date(2026, 11, 8, 10, 0, 0));
  reset();
});
afterEach(() => {
  vi.useRealTimers();
});

describe('todoStore actions', () => {
  it('adds a trimmed task at the end', () => {
    const { addTask } = useTodoStore.getState();
    expect(addTask('  Write spec  ')).toBe(true);
    expect(addTask('Read', true)).toBe(true);
    const [a, b] = useTodoStore.getState().tasks;
    expect(a).toMatchObject({ title: 'Write spec', done: false, repeatDaily: false, order: 0 });
    expect(b).toMatchObject({ title: 'Read', repeatDaily: true, order: 1 });
    expect(a?.id).not.toBe(b?.id);
  });

  it('ignores empty / whitespace titles', () => {
    expect(useTodoStore.getState().addTask('   ')).toBe(false);
    expect(useTodoStore.getState().tasks).toHaveLength(0);
  });

  it('caps titles at 120 chars', () => {
    useTodoStore.getState().addTask('a'.repeat(200));
    expect(first().title).toHaveLength(120);
  });

  it('toggles, edits and deletes', () => {
    const s = useTodoStore.getState();
    s.addTask('Task');
    const { id } = first();
    s.toggleTask(id);
    expect(first().done).toBe(true);
    s.toggleTask(id);
    expect(first().done).toBe(false);
    s.editTask(id, '  Renamed ');
    expect(first().title).toBe('Renamed');
    s.editTask(id, '   ');
    expect(first().title).toBe('Renamed');
    s.deleteTask(id);
    expect(useTodoStore.getState().tasks).toHaveLength(0);
  });

  it('sortTasks orders by order then createdAt', () => {
    const base = { title: '', done: false, repeatDaily: false };
    const sorted = sortTasks([
      { ...base, id: 'c', order: 1, createdAt: 1 },
      { ...base, id: 'b', order: 0, createdAt: 2 },
      { ...base, id: 'a', order: 0, createdAt: 1 },
    ]);
    expect(sorted.map((t) => t.id)).toEqual(['a', 'b', 'c']);
  });

  it('resetIfNewDay only resets when the date changed', () => {
    const s = useTodoStore.getState();
    s.addTask('one-off');
    s.addTask('repeat', true);
    s.resetIfNewDay('2026-12-08');
    expect(useTodoStore.getState().tasks).toHaveLength(2);
    s.resetIfNewDay('2026-12-09');
    expect(useTodoStore.getState().tasks.map((t) => t.title)).toEqual(['repeat']);
    expect(useTodoStore.getState().lastResetDate).toBe('2026-12-09');
  });
});

describe('persistence', () => {
  it('persists tasks under fs:todo with version 1', () => {
    useTodoStore.getState().addTask('Saved');
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEYS.todo) ?? '{}') as {
      version: number;
      state: { tasks: { title: string }[]; lastResetDate: string };
    };
    expect(raw.version).toBe(1);
    expect(raw.state.tasks[0]?.title).toBe('Saved');
    expect(raw.state.lastResetDate).toBe('2026-12-08');
  });

  it('rehydrating on a new day triggers the daily reset', async () => {
    localStorage.setItem(
      STORAGE_KEYS.todo,
      JSON.stringify({
        version: 1,
        state: {
          lastResetDate: '2026-12-07',
          tasks: [
            { id: 'A', title: 'A', done: true, repeatDaily: true, createdAt: 1, order: 0 },
            { id: 'B', title: 'B', done: true, repeatDaily: false, createdAt: 2, order: 1 },
          ],
        },
      }),
    );
    await useTodoStore.persist.rehydrate();
    const { tasks, lastResetDate } = useTodoStore.getState();
    expect(lastResetDate).toBe('2026-12-08');
    expect(tasks).toEqual([{ id: 'A', title: 'A', done: false, repeatDaily: true, createdAt: 1, order: 0 }]);
  });

  it('rehydrating on the same day keeps state', async () => {
    localStorage.setItem(
      STORAGE_KEYS.todo,
      JSON.stringify({
        version: 1,
        state: {
          lastResetDate: '2026-12-08',
          tasks: [{ id: 'B', title: 'B', done: true, repeatDaily: false, createdAt: 2, order: 0 }],
        },
      }),
    );
    await useTodoStore.persist.rehydrate();
    expect(useTodoStore.getState().tasks).toHaveLength(1);
  });

  it('ignores malformed stored data', async () => {
    localStorage.setItem(
      STORAGE_KEYS.todo,
      JSON.stringify({ version: 1, state: { lastResetDate: '2026-12-08', tasks: [{ id: 1 }, null] } }),
    );
    await useTodoStore.persist.rehydrate();
    expect(useTodoStore.getState().tasks).toEqual([]);
    localStorage.setItem(STORAGE_KEYS.todo, JSON.stringify({ version: 1, state: 'garbage' }));
    await useTodoStore.persist.rehydrate();
    expect(useTodoStore.getState().lastResetDate).toBe('2026-12-08');
  });
});

describe('useDayChange', () => {
  it('resets at midnight while the page is open', () => {
    useTodoStore.getState().addTask('one-off');
    useTodoStore.getState().addTask('repeat', true);
    useTodoStore.getState().toggleTask(useTodoStore.getState().tasks[1]!.id);
    const { unmount } = renderHook(() => useDayChange());
    expect(useTodoStore.getState().tasks).toHaveLength(2);
    vi.advanceTimersByTime(14 * 60 * 60 * 1000 + 2000); // past midnight
    const { tasks, lastResetDate } = useTodoStore.getState();
    expect(lastResetDate).toBe('2026-12-09');
    expect(tasks).toMatchObject([{ title: 'repeat', done: false }]);
    unmount();
  });

  it('re-checks when the tab becomes visible again', () => {
    useTodoStore.getState().addTask('one-off');
    const { unmount } = renderHook(() => useDayChange());
    vi.setSystemTime(new Date(2026, 11, 9, 8, 0, 0)); // laptop slept overnight
    document.dispatchEvent(new Event('visibilitychange'));
    expect(useTodoStore.getState().tasks).toHaveLength(0);
    expect(useTodoStore.getState().lastResetDate).toBe('2026-12-09');
    unmount();
  });
});
