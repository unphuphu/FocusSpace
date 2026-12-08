import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { localDateKey } from '../../shared/date';
import { STORAGE_KEYS, persistStorage } from '../../shared/storage';
import { playChime, unlockAudio } from './chime';
import { notificationPermission, requestNotificationPermission, showNotification } from './notify';
import { useTimerSettingsStore } from './settingsStore';
import {
  MODES,
  MODE_LABEL,
  computeRemaining,
  durationMs,
  nextMode,
  type Mode,
  type Status,
} from './timerEngine';

export interface PomodoroData {
  mode: Mode;
  status: Status;
  /** Epoch ms when the running session ends. Only set while `running`. */
  endAt: number | null;
  /** Time left while paused/idle/finished. Never decremented per tick. */
  remainingMs: number;
  /** Full length of the current session (for the progress ring). */
  totalMs: number;
  /** Focus sessions completed on `counterDate` (PRD F1.10). */
  completedFocusToday: number;
  /** Local 'YYYY-MM-DD' the counter belongs to. */
  counterDate: string;
  /** Mode of the session that just ended (for the a11y announcement); null otherwise. */
  lastCompleted: Mode | null;
}

interface PomodoroActions {
  start: (now?: number) => void;
  pause: (now?: number) => void;
  toggle: (now?: number) => void;
  reset: () => void;
  skip: (now?: number) => void;
  setMode: (mode: Mode) => void;
  /** Called by the tick when the running session reaches 0. `silent` = no chime/notification/auto-start. */
  complete: (opts?: { now?: number; silent?: boolean }) => void;
  /** Reset the daily counter if the local date changed. */
  rollover: (now?: number) => void;
  /** After hydrate: resume, or finish a session that ended while the page was closed. */
  reconcile: (now?: number) => void;
  /** Settings changed: refresh the full duration if not mid-session. */
  syncDurations: () => void;
}

export type PomodoroState = PomodoroData & PomodoroActions;

const settings = () => useTimerSettingsStore.getState();
const fullMs = (mode: Mode) => durationMs(mode, settings());
const dateKey = (ms: number) => localDateKey(new Date(ms));

export function initialPomodoroData(now: number = Date.now()): PomodoroData {
  const total = fullMs('focus');
  return {
    mode: 'focus',
    status: 'idle',
    endAt: null,
    remainingMs: total,
    totalMs: total,
    completedFocusToday: 0,
    counterDate: dateKey(now),
    lastCompleted: null,
  };
}

/** Full-duration, not-running state for `mode`. */
function loaded(mode: Mode, status: 'idle' | 'finished'): Partial<PomodoroData> {
  const total = fullMs(mode);
  return { mode, status, endAt: null, remainingMs: total, totalMs: total };
}

export const usePomodoroStore = create<PomodoroState>()(
  persist(
    (set, get) => ({
      ...initialPomodoroData(),

      start: (now = Date.now()) => {
        const s = get();
        if (s.status === 'running') return;
        get().rollover(now);
        const cfg = settings();
        // F1.6: ask once, on the first Start, from a user gesture.
        if (cfg.notifications && notificationPermission() === 'default')
          void requestNotificationPermission();
        if (cfg.sound) unlockAudio();
        const fresh = s.status !== 'paused';
        const total = fresh ? fullMs(s.mode) : s.totalMs;
        const remaining = fresh ? total : s.remainingMs;
        set({
          status: 'running',
          endAt: now + remaining,
          remainingMs: remaining,
          totalMs: total,
          lastCompleted: null,
        });
      },

      pause: (now = Date.now()) => {
        const s = get();
        if (s.status !== 'running' || s.endAt === null) return;
        const remaining = computeRemaining(s.endAt, now);
        if (remaining <= 0) {
          get().complete({ now });
          return;
        }
        set({ status: 'paused', endAt: null, remainingMs: remaining });
      },

      toggle: (now = Date.now()) => {
        if (get().status === 'running') get().pause(now);
        else get().start(now);
      },

      reset: () => set({ ...loaded(get().mode, 'idle'), lastCompleted: null }),

      skip: (now = Date.now()) => {
        const s = get();
        // Skipping a focus session doesn't count it, so it always leads to a short break.
        const next: Mode = s.mode === 'focus' ? 'shortBreak' : 'focus';
        set({ ...loaded(next, 'idle'), lastCompleted: null });
        if (settings().autoStart && s.status === 'running') get().start(now);
      },

      setMode: (mode) => set({ ...loaded(mode, 'idle'), lastCompleted: null }),

      complete: ({ now = Date.now(), silent = false } = {}) => {
        const s = get();
        if (s.status !== 'running') return;
        const endedAt = s.endAt ?? now;
        // Count the session on the day it actually ended.
        let completed = s.counterDate === dateKey(endedAt) ? s.completedFocusToday : 0;
        if (s.mode === 'focus') completed += 1;
        const cfg = settings();
        const next = nextMode(s.mode, completed, cfg.longBreakInterval);
        set({
          ...loaded(next, 'finished'),
          completedFocusToday: completed,
          counterDate: dateKey(endedAt),
          lastCompleted: s.mode,
        });
        get().rollover(now);
        if (silent) return;
        if (cfg.sound) playChime();
        if (cfg.notifications) {
          const title =
            s.mode === 'focus' ? 'Focus session complete' : `${MODE_LABEL[s.mode]} over`;
          showNotification(title, `Next up: ${MODE_LABEL[next]}`);
        }
        if (cfg.autoStart) get().start(now);
      },

      rollover: (now = Date.now()) => {
        const today = dateKey(now);
        if (get().counterDate !== today) set({ completedFocusToday: 0, counterDate: today });
      },

      reconcile: (now = Date.now()) => {
        const s = get();
        get().rollover(now);
        if (s.status === 'running') {
          if (s.endAt === null) set({ ...loaded(s.mode, 'idle') });
          else if (s.endAt <= now) get().complete({ now, silent: true });
        } else if (s.status !== 'paused') {
          set({ ...loaded(s.mode, s.status) });
        }
      },

      syncDurations: () => {
        const s = get();
        if (s.status === 'idle' || s.status === 'finished') set({ ...loaded(s.mode, s.status) });
      },
    }),
    {
      name: STORAGE_KEYS.pomodoro,
      storage: persistStorage,
      version: 1,
      partialize: (s): PomodoroData => ({
        mode: s.mode,
        status: s.status,
        endAt: s.endAt,
        remainingMs: s.remainingMs,
        totalMs: s.totalMs,
        completedFocusToday: s.completedFocusToday,
        counterDate: s.counterDate,
        lastCompleted: s.lastCompleted,
      }),
      migrate: (persisted) => sanitizePomodoro(persisted),
      merge: (persisted, current) => ({ ...current, ...sanitizePomodoro(persisted) }),
      onRehydrateStorage: () => (state) => state?.reconcile(Date.now()),
    },
  ),
);

const STATUSES: readonly Status[] = ['idle', 'running', 'paused', 'finished'];
const isMode = (v: unknown): v is Mode =>
  typeof v === 'string' && (MODES as readonly string[]).includes(v);
const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

/** Coerce untrusted persisted JSON into valid data; anything broken falls back to a fresh idle timer. */
export function sanitizePomodoro(raw: unknown): PomodoroData {
  const base = initialPomodoroData();
  if (!raw || typeof raw !== 'object') return base;
  const r = raw as Partial<Record<keyof PomodoroData, unknown>>;
  const mode = isMode(r.mode) ? r.mode : base.mode;
  const status = STATUSES.includes(r.status as Status) ? (r.status as Status) : 'idle';
  const endAt = isNum(r.endAt) ? r.endAt : null;
  const totalMs = isNum(r.totalMs) && r.totalMs > 0 ? r.totalMs : fullMs(mode);
  const remainingMs =
    isNum(r.remainingMs) && r.remainingMs >= 0 ? Math.min(r.remainingMs, totalMs) : totalMs;
  return {
    mode,
    status: status === 'running' && endAt === null ? 'idle' : status,
    endAt: status === 'running' ? endAt : null,
    remainingMs,
    totalMs,
    completedFocusToday: isNum(r.completedFocusToday)
      ? Math.max(0, Math.floor(r.completedFocusToday))
      : 0,
    counterDate: typeof r.counterDate === 'string' ? r.counterDate : base.counterDate,
    lastCompleted: isMode(r.lastCompleted) ? r.lastCompleted : null,
  };
}

// Durations edited in Settings apply immediately when idle, otherwise to the next session.
useTimerSettingsStore.subscribe((s, p) => {
  if (
    s.focusMin !== p.focusMin ||
    s.shortBreakMin !== p.shortBreakMin ||
    s.longBreakMin !== p.longBreakMin
  ) {
    usePomodoroStore.getState().syncDurations();
  }
});
