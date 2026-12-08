import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { STORAGE_KEYS } from '../../shared/storage';

vi.mock('./chime', () => ({ playChime: vi.fn(), unlockAudio: vi.fn() }));
vi.mock('./notify', () => ({
  notificationPermission: vi.fn(() => 'default'),
  requestNotificationPermission: vi.fn(() => Promise.resolve('granted')),
  showNotification: vi.fn(() => true),
}));

import { playChime } from './chime';
import { requestNotificationPermission, showNotification } from './notify';
import {
  initialPomodoroData,
  sanitizePomodoro,
  usePomodoroStore,
  type PomodoroData,
} from './pomodoroStore';
import { DEFAULT_TIMER_SETTINGS, sanitizeSettings, useTimerSettingsStore } from './settingsStore';

const MIN = 60_000;
const T0 = new Date(2026, 11, 8, 10, 0, 0).getTime(); // local 2026-12-08 10:00

const store = () => usePomodoroStore.getState();
const advance = (ms: number) => vi.setSystemTime(Date.now() + ms);

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(T0);
  vi.clearAllMocks();
  useTimerSettingsStore.setState({ ...DEFAULT_TIMER_SETTINGS });
  usePomodoroStore.setState(initialPomodoroData(T0));
});
afterEach(() => vi.useRealTimers());

describe('start / pause / resume', () => {
  it('stores endAt while running and keeps exact remaining across pause/resume', () => {
    store().start();
    expect(store().status).toBe('running');
    expect(store().endAt).toBe(T0 + 25 * MIN);

    advance(5 * MIN);
    store().pause();
    expect(store().status).toBe('paused');
    expect(store().endAt).toBeNull();
    expect(store().remainingMs).toBe(20 * MIN);

    advance(3 * MIN); // paused time doesn't count
    store().start();
    expect(store().endAt).toBe(Date.now() + 20 * MIN);
    advance(2 * MIN);
    store().toggle();
    expect(store().remainingMs).toBe(18 * MIN);
    store().toggle();
    expect(store().status).toBe('running');
  });

  it('tab hidden for 10 minutes → about 15:00 left (±1s)', () => {
    store().start();
    advance(10 * MIN + 400);
    const left = (store().endAt ?? 0) - Date.now();
    expect(Math.abs(left - 15 * MIN)).toBeLessThanOrEqual(1000);
  });

  it('start is a no-op while running; pause is a no-op while idle', () => {
    store().start();
    const endAt = store().endAt;
    advance(MIN);
    store().start();
    expect(store().endAt).toBe(endAt);
    store().reset();
    store().pause();
    expect(store().status).toBe('idle');
  });

  it('asks notification permission on first Start only when the setting is on', () => {
    useTimerSettingsStore.setState({ notifications: false });
    store().start();
    expect(requestNotificationPermission).not.toHaveBeenCalled();
    store().reset();
    useTimerSettingsStore.setState({ notifications: true });
    store().start();
    expect(requestNotificationPermission).toHaveBeenCalledTimes(1);
  });

  it('pausing after endAt completes the session', () => {
    store().start();
    advance(26 * MIN);
    store().pause();
    expect(store().mode).toBe('shortBreak');
    expect(store().completedFocusToday).toBe(1);
  });
});

describe('complete', () => {
  it('counts focus, plays chime, notifies and moves to the next mode', () => {
    store().start();
    advance(25 * MIN);
    store().complete();
    const s = store();
    expect(s.completedFocusToday).toBe(1);
    expect(s.mode).toBe('shortBreak');
    expect(s.status).toBe('finished');
    expect(s.remainingMs).toBe(5 * MIN);
    expect(s.lastCompleted).toBe('focus');
    expect(playChime).toHaveBeenCalledTimes(1);
    expect(showNotification).toHaveBeenCalledWith('Focus session complete', 'Next up: Short Break');
  });

  it('respects sound/notification settings', () => {
    useTimerSettingsStore.setState({ sound: false, notifications: false });
    store().start();
    store().complete();
    expect(playChime).not.toHaveBeenCalled();
    expect(showNotification).not.toHaveBeenCalled();
  });

  it('long break after the 4th focus, then back to focus', () => {
    for (let i = 0; i < 4; i++) {
      store().setMode('focus');
      store().start();
      store().complete();
    }
    expect(store().completedFocusToday).toBe(4);
    expect(store().mode).toBe('longBreak');
    store().start();
    store().complete();
    expect(store().mode).toBe('focus');
    expect(store().completedFocusToday).toBe(4);
  });

  it('auto-starts the next session when enabled', () => {
    useTimerSettingsStore.setState({ autoStart: true });
    store().start();
    advance(25 * MIN);
    store().complete();
    expect(store().status).toBe('running');
    expect(store().mode).toBe('shortBreak');
    expect(store().endAt).toBe(Date.now() + 5 * MIN);
  });

  it('is ignored when not running', () => {
    store().complete();
    expect(store().mode).toBe('focus');
    expect(store().completedFocusToday).toBe(0);
  });
});

describe('skip / reset / setMode', () => {
  it('skip focus → short break without counting', () => {
    store().start();
    advance(MIN);
    store().skip();
    expect(store().mode).toBe('shortBreak');
    expect(store().status).toBe('idle');
    expect(store().completedFocusToday).toBe(0);
    expect(store().remainingMs).toBe(5 * MIN);
    store().skip();
    expect(store().mode).toBe('focus');
    expect(playChime).not.toHaveBeenCalled();
  });

  it('skip while running with auto-start keeps running', () => {
    useTimerSettingsStore.setState({ autoStart: true });
    store().start();
    store().skip();
    expect(store().status).toBe('running');
    expect(store().mode).toBe('shortBreak');
  });

  it('reset → full duration of current mode, idle', () => {
    store().setMode('longBreak');
    store().start();
    advance(4 * MIN);
    store().pause();
    store().reset();
    expect(store()).toMatchObject({
      mode: 'longBreak',
      status: 'idle',
      endAt: null,
      remainingMs: 15 * MIN,
    });
  });
});

describe('settings changes', () => {
  it('apply immediately when idle', () => {
    useTimerSettingsStore.getState().setNumber('focusMin', 50);
    expect(store().remainingMs).toBe(50 * MIN);
    expect(store().totalMs).toBe(50 * MIN);
  });

  it('apply to the next session while running', () => {
    store().start();
    useTimerSettingsStore.getState().setNumber('focusMin', 50);
    expect(store().endAt).toBe(T0 + 25 * MIN);
    store().complete();
    store().skip();
    expect(store().remainingMs).toBe(50 * MIN);
  });

  it('clamps numeric settings to their limits', () => {
    const s = useTimerSettingsStore.getState();
    s.setNumber('focusMin', 200);
    s.setNumber('shortBreakMin', 0);
    s.setNumber('longBreakInterval', 9);
    expect(useTimerSettingsStore.getState()).toMatchObject({
      focusMin: 90,
      shortBreakMin: 1,
      longBreakInterval: 8,
    });
    s.setAutoStart(true);
    s.setSound(false);
    s.setNotifications(false);
    expect(useTimerSettingsStore.getState()).toMatchObject({
      autoStart: true,
      sound: false,
      notifications: false,
    });
    s.resetSettings();
    expect(useTimerSettingsStore.getState().focusMin).toBe(25);
  });

  it('sanitizeSettings falls back to defaults for junk', () => {
    expect(sanitizeSettings(null)).toEqual(DEFAULT_TIMER_SETTINGS);
    expect(sanitizeSettings({ focusMin: 999, sound: 'yes', autoStart: true })).toMatchObject({
      focusMin: 90,
      sound: true,
      autoStart: true,
    });
  });
});

describe('restore after reload', () => {
  const persist = (state: Partial<PomodoroData>) =>
    localStorage.setItem(
      STORAGE_KEYS.pomodoro,
      JSON.stringify({ state: { ...initialPomodoroData(T0), ...state }, version: 1 }),
    );

  it('persists endAt to localStorage', () => {
    store().start();
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEYS.pomodoro) ?? '{}');
    expect(saved.state.endAt).toBe(T0 + 25 * MIN);
    expect(saved.state.status).toBe('running');
  });

  it('endAt still in the future → keeps running with correct remaining', async () => {
    persist({ status: 'running', endAt: T0 + 25 * MIN });
    advance(10 * MIN); // page was closed for 10 min
    await usePomodoroStore.persist.rehydrate();
    expect(store().status).toBe('running');
    expect((store().endAt ?? 0) - Date.now()).toBe(15 * MIN);
    expect(playChime).not.toHaveBeenCalled();
  });

  it('endAt passed while closed → finished, next mode, no chime', async () => {
    persist({ status: 'running', endAt: T0 + 25 * MIN, completedFocusToday: 1 });
    advance(40 * MIN);
    await usePomodoroStore.persist.rehydrate();
    expect(store()).toMatchObject({
      status: 'finished',
      mode: 'shortBreak',
      endAt: null,
      completedFocusToday: 2,
      remainingMs: 5 * MIN,
    });
    expect(playChime).not.toHaveBeenCalled();
    expect(showNotification).not.toHaveBeenCalled();
  });

  it('paused state is restored as-is', async () => {
    persist({ status: 'paused', endAt: null, remainingMs: 7 * MIN });
    await usePomodoroStore.persist.rehydrate();
    expect(store()).toMatchObject({ status: 'paused', remainingMs: 7 * MIN });
  });

  it('corrupt data falls back to a fresh idle timer', async () => {
    localStorage.setItem(
      STORAGE_KEYS.pomodoro,
      JSON.stringify({ state: { mode: 'nap', status: 42 }, version: 1 }),
    );
    await usePomodoroStore.persist.rehydrate();
    expect(store()).toMatchObject({ mode: 'focus', status: 'idle', remainingMs: 25 * MIN });
    expect(sanitizePomodoro('x')).toMatchObject({ mode: 'focus', status: 'idle' });
    expect(sanitizePomodoro({ status: 'running', endAt: null })).toMatchObject({
      status: 'idle',
      endAt: null,
    });
  });
});

describe('daily counter', () => {
  it('resets on hydrate when the local date changed', async () => {
    localStorage.setItem(
      STORAGE_KEYS.pomodoro,
      JSON.stringify({ state: { ...initialPomodoroData(T0), completedFocusToday: 5 }, version: 1 }),
    );
    vi.setSystemTime(new Date(2026, 11, 9, 8, 0, 0));
    await usePomodoroStore.persist.rehydrate();
    expect(store().completedFocusToday).toBe(0);
    expect(store().counterDate).toBe('2026-12-09');
  });

  it('resets across midnight on completion', () => {
    vi.setSystemTime(new Date(2026, 11, 8, 23, 50, 0));
    usePomodoroStore.setState({ completedFocusToday: 3, counterDate: '2026-12-08' });
    store().start();
    vi.setSystemTime(new Date(2026, 11, 9, 0, 15, 0));
    store().complete();
    // The session ended at 00:15 on the 9th, so it's the first of the new day.
    expect(store().completedFocusToday).toBe(1);
    expect(store().counterDate).toBe('2026-12-09');
  });

  it('a session that ended yesterday is counted for yesterday, then the counter resets', async () => {
    localStorage.setItem(
      STORAGE_KEYS.pomodoro,
      JSON.stringify({
        state: {
          ...initialPomodoroData(T0),
          status: 'running',
          endAt: T0 + 25 * MIN,
          completedFocusToday: 2,
        },
        version: 1,
      }),
    );
    vi.setSystemTime(new Date(2026, 11, 9, 9, 0, 0));
    await usePomodoroStore.persist.rehydrate();
    expect(store()).toMatchObject({
      completedFocusToday: 0,
      counterDate: '2026-12-09',
      mode: 'shortBreak',
    });
  });

  it('rollover() is a no-op on the same day', () => {
    usePomodoroStore.setState({ completedFocusToday: 2 });
    store().rollover();
    expect(store().completedFocusToday).toBe(2);
  });
});
