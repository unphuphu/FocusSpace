export interface Task {
  id: string;
  title: string;
  done: boolean;
  repeatDaily: boolean;
  createdAt: number;
  order: number;
}

/** Persisted slice of the todo store (TECH_ARCHITECTURE §4.5). */
export interface TodoData {
  tasks: Task[];
  /** Local calendar date 'YYYY-MM-DD' of the last daily reset. */
  lastResetDate: string;
}

export const MAX_TITLE_LENGTH = 120;
