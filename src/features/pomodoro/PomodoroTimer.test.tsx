import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { initialPomodoroData, usePomodoroStore } from './pomodoroStore';
import { PomodoroTimer } from './PomodoroTimer';
import { DEFAULT_TIMER_SETTINGS, useTimerSettingsStore } from './settingsStore';
import { TimerSettings } from './TimerSettings';

vi.mock('./chime', () => ({ playChime: vi.fn(), unlockAudio: vi.fn() }));

beforeEach(() => {
  vi.stubGlobal('matchMedia', (q: string) => ({
    matches: false,
    media: q,
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
  useTimerSettingsStore.setState({ ...DEFAULT_TIMER_SETTINGS, notifications: false });
  usePomodoroStore.setState(initialPomodoroData());
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  document.title = 'FocusSpace';
});

describe('PomodoroTimer', () => {
  it('clicking Start shows Pause, and Pause shows Resume', async () => {
    const user = userEvent.setup();
    render(<PomodoroTimer />);
    expect(screen.getByRole('timer')).toHaveTextContent('25:00');
    await user.click(screen.getByRole('button', { name: /start/i }));
    expect(screen.getByRole('button', { name: /pause/i })).toBeInTheDocument();
    expect(usePomodoroStore.getState().status).toBe('running');
    await user.click(screen.getByRole('button', { name: /pause/i }));
    expect(screen.getByRole('button', { name: /resume/i })).toBeInTheDocument();
  });

  it('switches mode via tabs and shows the session label', async () => {
    const user = userEvent.setup();
    render(<PomodoroTimer />);
    expect(screen.getByText(/Session #1 · Focus/)).toBeInTheDocument();
    await user.click(screen.getByRole('tab', { name: /long break/i }));
    expect(screen.getByRole('timer')).toHaveTextContent('15:00');
    await user.click(screen.getByRole('button', { name: /skip/i }));
    expect(screen.getByRole('timer')).toHaveTextContent('25:00');
  });

  it('ticks from endAt, updates the tab title and completes the session', () => {
    vi.useFakeTimers({
      toFake: [
        'Date',
        'setTimeout',
        'clearTimeout',
        'setInterval',
        'clearInterval',
        'requestAnimationFrame',
        'cancelAnimationFrame',
      ],
    });
    vi.setSystemTime(new Date(2026, 11, 8, 10, 0, 0));
    render(<PomodoroTimer />);
    act(() => usePomodoroStore.getState().start());
    act(() => {
      vi.advanceTimersByTime(6 * 60_000 + 18_050); // land just past a frame boundary
    });
    expect(screen.getByRole('timer')).toHaveTextContent('18:42');
    expect(document.title).toBe('18:42 · Focus — FocusSpace');

    // Hidden tab: interval keeps the title current.
    Object.defineProperty(document, 'hidden', { configurable: true, value: true });
    act(() => {
      document.dispatchEvent(new Event('visibilitychange'));
      vi.advanceTimersByTime(10 * 60_000);
    });
    expect(document.title).toBe('08:42 · Focus — FocusSpace');

    act(() => {
      vi.advanceTimersByTime(9 * 60_000);
    });
    Object.defineProperty(document, 'hidden', { configurable: true, value: false });
    expect(usePomodoroStore.getState().mode).toBe('shortBreak');
    expect(usePomodoroStore.getState().completedFocusToday).toBe(1);
    expect(document.title).toBe('FocusSpace');
    expect(screen.getByText(/Focus session complete/)).toBeInTheDocument();
  });

  it('responds to registered keyboard shortcuts', async () => {
    const { useKeyboardShortcuts } = await import('../../app/useKeyboardShortcuts');
    function Harness() {
      useKeyboardShortcuts();
      return <PomodoroTimer />;
    }
    const user = userEvent.setup();
    render(<Harness />);
    await user.keyboard(' ');
    expect(usePomodoroStore.getState().status).toBe('running');
    await user.keyboard('r');
    expect(usePomodoroStore.getState().status).toBe('idle');
  });
});

describe('TimerSettings', () => {
  it('steppers clamp to limits and update the idle timer', async () => {
    const user = userEvent.setup();
    render(<TimerSettings />);
    await user.click(screen.getByRole('button', { name: 'Increase Focus minutes' }));
    expect(useTimerSettingsStore.getState().focusMin).toBe(26);
    expect(usePomodoroStore.getState().remainingMs).toBe(26 * 60_000);
    useTimerSettingsStore.setState({ longBreakInterval: 2 });
    expect(
      await screen.findByRole('button', { name: 'Decrease Sessions before long break' }),
    ).toBeDisabled();
    expect(screen.getByText('Long break after 2 sessions')).toBeInTheDocument();
  });

  it('toggles and shows a hint when notifications are blocked', async () => {
    vi.stubGlobal(
      'Notification',
      class {
        static permission = 'default';
        static requestPermission = () => Promise.resolve('denied');
      },
    );
    const user = userEvent.setup();
    render(<TimerSettings />);
    await user.click(screen.getByRole('switch', { name: 'Auto-start next session' }));
    expect(useTimerSettingsStore.getState().autoStart).toBe(true);
    await user.click(screen.getByRole('switch', { name: 'Desktop notifications' }));
    expect(await screen.findByText('Blocked in browser settings')).toBeInTheDocument();
    expect(useTimerSettingsStore.getState().notifications).toBe(false);
  });
});
