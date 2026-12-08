import { useEffect } from 'react';
import { msUntilNextMidnight } from '../../shared/date';
import { useTodoStore } from './todoStore';

/**
 * Runs the daily reset while the page is open (PRD F5.6):
 * a timeout to the next local midnight, plus a re-check whenever the tab
 * becomes visible again (handles sleeping laptops / throttled timers).
 */
export function useDayChange(): void {
  useEffect(() => {
    const check = () => useTodoStore.getState().resetIfNewDay();
    let timer: ReturnType<typeof setTimeout>;
    const schedule = () => {
      // +1s margin so the date has definitely rolled over when we wake up.
      timer = setTimeout(() => {
        check();
        schedule();
      }, msUntilNextMidnight() + 1000);
    };
    const onVisible = () => {
      if (document.visibilityState === 'visible') {
        check();
        clearTimeout(timer);
        schedule();
      }
    };
    check();
    schedule();
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, []);
}
