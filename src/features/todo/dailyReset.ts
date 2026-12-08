import type { TodoData } from './types';

/**
 * Pure daily reset (PRD F5.6).
 * Same day → returned unchanged (same reference).
 * New day → repeating tasks kept and unchecked, one-off tasks dropped.
 */
export function applyDailyReset<T extends TodoData>(state: T, today: string): T {
  if (state.lastResetDate === today) return state;
  return {
    ...state,
    tasks: state.tasks.filter((t) => t.repeatDaily).map((t) => (t.done ? { ...t, done: false } : t)),
    lastResetDate: today,
  };
}
