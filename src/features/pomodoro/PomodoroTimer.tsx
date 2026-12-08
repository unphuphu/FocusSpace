import { Pause, Play, RotateCcw, SkipForward } from 'lucide-react';
import { useEffect } from 'react';
import { registerShortcut } from '../../app/useKeyboardShortcuts';
import { Button, IconButton, PillTabs, ProgressRing, cn, type PillTab } from '../../components/ui';
import { useIsMobile } from '../../shared/useMediaQuery';
import { usePomodoroStore } from './pomodoroStore';
import { useTimerSettingsStore } from './settingsStore';
import {
  MODES,
  MODE_LABEL,
  MODE_SHORT_LABEL,
  completedInCycle,
  formatMMSS,
  type Mode,
} from './timerEngine';
import { useTimerTick } from './useTimerTick';

const TABS: PillTab<Mode>[] = MODES.map((m) => ({
  value: m,
  label: MODE_LABEL[m],
  shortLabel: MODE_SHORT_LABEL[m],
}));

/** Center hero: mode tabs, progress ring with MM:SS, controls and session dots (PRD F1). */
export function PomodoroTimer() {
  const isMobile = useIsMobile();
  const mode = usePomodoroStore((s) => s.mode);
  const status = usePomodoroStore((s) => s.status);
  const totalMs = usePomodoroStore((s) => s.totalMs);
  const completed = usePomodoroStore((s) => s.completedFocusToday);
  const lastCompleted = usePomodoroStore((s) => s.lastCompleted);
  const interval = useTimerSettingsStore((s) => s.longBreakInterval);
  const remaining = useTimerTick();

  useEffect(() => {
    const offToggle = registerShortcut('toggleTimer', () => usePomodoroStore.getState().toggle());
    const offReset = registerShortcut('resetTimer', () => usePomodoroStore.getState().reset());
    return () => {
      offToggle();
      offReset();
    };
  }, []);

  const { toggle, reset, skip, setMode } = usePomodoroStore.getState();
  const running = status === 'running';
  const sessionNo = completed + (mode === 'focus' ? 1 : 0);
  const filled = completedInCycle(completed, interval, mode);
  const announcement = lastCompleted
    ? `${MODE_LABEL[lastCompleted]} session complete. Next up: ${MODE_LABEL[mode]}.`
    : `${MODE_LABEL[mode]} mode.`;

  return (
    <section aria-label="Pomodoro timer" className="flex flex-col items-center gap-6 md:gap-8">
      <PillTabs tabs={TABS} value={mode} onChange={setMode} ariaLabel="Timer mode" />

      <ProgressRing
        progress={totalMs > 0 ? remaining / totalMs : 0}
        size={isMobile ? 240 : 300}
        breathing={running}
      >
        <div
          role="timer"
          aria-label={`${MODE_LABEL[mode]} time remaining`}
          className="font-mono text-[56px] leading-none font-medium tracking-tight text-accent tabular-nums md:text-[80px]"
          style={{ textShadow: '0 0 24px rgb(107 251 154 / 0.45)' }}
        >
          {formatMMSS(remaining)}
        </div>
        <p className="label-caps mt-4">
          Session #{Math.max(1, sessionNo)} · {MODE_LABEL[mode]}
        </p>
      </ProgressRing>

      <div className="flex items-center gap-4">
        <IconButton label="Reset timer" size="md" onClick={reset}>
          <RotateCcw className="size-5" aria-hidden />
        </IconButton>
        <Button size="lg" className="min-w-36" onClick={() => toggle()}>
          {running ? (
            <Pause className="size-5" aria-hidden />
          ) : (
            <Play className="size-5" aria-hidden />
          )}
          {running ? 'Pause' : status === 'paused' ? 'Resume' : 'Start'}
        </Button>
        <IconButton label="Skip to next session" size="md" onClick={() => skip()}>
          <SkipForward className="size-5" aria-hidden />
        </IconButton>
      </div>

      <div className="flex flex-col items-center gap-2">
        <div className="flex items-center gap-2" aria-hidden>
          {Array.from({ length: interval }, (_, i) => (
            <span
              key={i}
              className={cn(
                'size-2 rounded-full transition-colors duration-300',
                i < filled
                  ? 'bg-accent shadow-glow-sm'
                  : i === filled && mode === 'focus'
                    ? 'bg-accent/50 ring-2 ring-accent/25'
                    : 'bg-track',
              )}
            />
          ))}
        </div>
        <p className="text-xs text-text-muted">
          <span className="sr-only">
            {filled} of {interval} focus sessions done this cycle.{' '}
          </span>
          Long break after {interval}
        </p>
      </div>

      <div aria-live="polite" aria-atomic className="sr-only">
        {announcement}
      </div>
    </section>
  );
}
