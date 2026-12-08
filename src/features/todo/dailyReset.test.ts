import { describe, expect, it } from 'vitest';
import { applyDailyReset } from './dailyReset';
import type { Task, TodoData } from './types';

const task = (over: Partial<Task>): Task => ({
  id: 'x',
  title: 'x',
  done: false,
  repeatDaily: false,
  createdAt: 0,
  order: 0,
  ...over,
});

describe('applyDailyReset', () => {
  it('PRD F5: keeps repeating task A unchecked and removes one-off task B', () => {
    const state: TodoData = {
      lastResetDate: '2026-12-07',
      tasks: [task({ id: 'A', repeatDaily: true, done: true }), task({ id: 'B', done: true, order: 1 })],
    };
    const next = applyDailyReset(state, '2026-12-08');
    expect(next.lastResetDate).toBe('2026-12-08');
    expect(next.tasks).toEqual([task({ id: 'A', repeatDaily: true, done: false })]);
  });

  it('is a no-op on the same day', () => {
    const state: TodoData = { lastResetDate: '2026-12-08', tasks: [task({ done: true })] };
    expect(applyDailyReset(state, '2026-12-08')).toBe(state);
  });

  it('handles several skipped days like a single reset', () => {
    const state: TodoData = {
      lastResetDate: '2026-11-01',
      tasks: [task({ id: 'r', repeatDaily: true }), task({ id: 'o', done: false })],
    };
    const next = applyDailyReset(state, '2026-12-08');
    expect(next.tasks.map((t) => t.id)).toEqual(['r']);
    expect(next.lastResetDate).toBe('2026-12-08');
  });

  it('handles an empty list', () => {
    expect(applyDailyReset({ lastResetDate: '2026-12-07', tasks: [] }, '2026-12-08')).toEqual({
      lastResetDate: '2026-12-08',
      tasks: [],
    });
  });

  it('does not mutate the input', () => {
    const state: TodoData = { lastResetDate: '2026-12-07', tasks: [task({ repeatDaily: true, done: true })] };
    applyDailyReset(state, '2026-12-08');
    expect(state.tasks[0]?.done).toBe(true);
  });
});
