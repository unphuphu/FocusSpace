import { useEffect, useState } from 'react';
import { msUntilNextMidnight } from '../../shared/date';
import { usePomodoroStore } from './pomodoroStore';
import { BASE_TITLE, computeRemaining, documentTitle } from './timerEngine';

/** Re-render granularity while running (ms). Smooth enough for the ring, cheap on CPU. */
const STEP = 100;

/**
 * Drives the running timer and returns the ms left to display.
 * Never decrements: every tick recomputes `endAt - now` (TECH_ARCHITECTURE §4.1).
 * requestAnimationFrame while the tab is visible; a 1s interval while hidden (rAF is paused
 * there) so the tab title stays current and the session completes on time in the background.
 */
export function useTimerTick(): number {
  const status = usePomodoroStore((s) => s.status);
  const endAt = usePomodoroStore((s) => s.endAt);
  const mode = usePomodoroStore((s) => s.mode);
  const remainingMs = usePomodoroStore((s) => s.remainingMs);
  const totalMs = usePomodoroStore((s) => s.totalMs);
  const [tick, setTick] = useState<{ endAt: number | null; ms: number }>({ endAt: null, ms: 0 });

  useEffect(() => {
    if (status !== 'running' || endAt === null) {
      document.title = BASE_TITLE;
      return;
    }
    let raf = 0;
    let interval: ReturnType<typeof setInterval> | undefined;

    const update = (): boolean => {
      const left = computeRemaining(endAt, Date.now());
      if (left <= 0) {
        usePomodoroStore.getState().complete();
        return false;
      }
      const quantized = Math.ceil(left / STEP) * STEP;
      setTick((t) => (t.endAt === endAt && t.ms === quantized ? t : { endAt, ms: quantized }));
      document.title = documentTitle(left, mode);
      return true;
    };
    const frame = () => {
      if (update()) raf = requestAnimationFrame(frame);
    };
    const stop = () => {
      cancelAnimationFrame(raf);
      if (interval !== undefined) clearInterval(interval);
      interval = undefined;
    };
    const schedule = () => {
      stop();
      if (!update()) return;
      if (document.hidden) interval = setInterval(update, 1000);
      else raf = requestAnimationFrame(frame);
    };

    schedule();
    document.addEventListener('visibilitychange', schedule);
    return () => {
      stop();
      document.removeEventListener('visibilitychange', schedule);
    };
  }, [status, endAt, mode]);

  // Daily counter resets at local midnight even if the app stays open.
  useEffect(() => {
    let id: ReturnType<typeof setTimeout>;
    const arm = () => {
      id = setTimeout(() => {
        usePomodoroStore.getState().rollover();
        arm();
      }, msUntilNextMidnight() + 1000);
    };
    arm();
    return () => clearTimeout(id);
  }, []);

  if (status === 'running' && endAt !== null) {
    // Before the first tick for this endAt lands, show the full remaining at start.
    return tick.endAt === endAt ? tick.ms : Math.min(totalMs, remainingMs);
  }
  return remainingMs;
}
