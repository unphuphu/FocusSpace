/** Pure timer math (TECH_ARCHITECTURE §4.1). No React, no store, no Date.now(). */

export type Mode = 'focus' | 'shortBreak' | 'longBreak';
/** `finished` = a session just ended; next mode is loaded at full duration, waiting for Start (behaves like idle). */
export type Status = 'idle' | 'running' | 'paused' | 'finished';

export interface DurationSettings {
  focusMin: number;
  shortBreakMin: number;
  longBreakMin: number;
}

export const MODES: readonly Mode[] = ['focus', 'shortBreak', 'longBreak'];

export const MODE_LABEL: Record<Mode, string> = {
  focus: 'Focus',
  shortBreak: 'Short Break',
  longBreak: 'Long Break',
};

export const MODE_SHORT_LABEL: Record<Mode, string> = {
  focus: 'Focus',
  shortBreak: 'Short',
  longBreak: 'Long',
};

const MINUTE = 60_000;

/** Milliseconds left until `endAt`, never negative. */
export function computeRemaining(endAt: number, now: number): number {
  return Math.max(0, endAt - now);
}

/**
 * Mode that follows `mode`.
 * `completedToday` must already include the focus session that just finished.
 * After every `interval`-th focus session → long break; other focus → short break; any break → focus.
 */
export function nextMode(mode: Mode, completedToday: number, interval: number): Mode {
  if (mode !== 'focus') return 'focus';
  const n = Math.max(1, Math.floor(interval));
  return completedToday > 0 && completedToday % n === 0 ? 'longBreak' : 'shortBreak';
}

/** `MM:SS`, rounding UP to whole seconds (so 0.1s left still shows 00:01). Minutes are not capped at 59. */
export function formatMMSS(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

/** Full length of a session of `mode`, in ms. */
export function durationMs(mode: Mode, settings: DurationSettings): number {
  const min =
    mode === 'focus'
      ? settings.focusMin
      : mode === 'shortBreak'
        ? settings.shortBreakMin
        : settings.longBreakMin;
  return min * MINUTE;
}

/** Dots to fill under the controls: focus sessions completed in the current long-break cycle. */
export function completedInCycle(completedToday: number, interval: number, mode: Mode): number {
  const n = Math.max(1, Math.floor(interval));
  const r = completedToday % n;
  // During the long break the cycle is complete: show all dots filled.
  return r === 0 && completedToday > 0 && mode === 'longBreak' ? n : r;
}

/** Clamp an integer setting into [min, max]. */
export function clampInt(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, Math.round(value)));
}

/** `18:42 · Focus — FocusSpace` */
export function documentTitle(ms: number, mode: Mode): string {
  return `${formatMMSS(ms)} · ${MODE_LABEL[mode]} — FocusSpace`;
}

export const BASE_TITLE = 'FocusSpace';
