import { describe, expect, it } from 'vitest';
import {
  clampInt,
  completedInCycle,
  computeRemaining,
  documentTitle,
  durationMs,
  formatMMSS,
  nextMode,
} from './timerEngine';

const S = { focusMin: 25, shortBreakMin: 5, longBreakMin: 15 };

describe('computeRemaining', () => {
  it('returns endAt - now', () => expect(computeRemaining(10_000, 4_000)).toBe(6_000));
  it('never goes negative', () => expect(computeRemaining(1_000, 5_000)).toBe(0));
  it('is 0 exactly at endAt', () => expect(computeRemaining(5_000, 5_000)).toBe(0));
});

describe('nextMode', () => {
  it('breaks always lead to focus', () => {
    expect(nextMode('shortBreak', 3, 4)).toBe('focus');
    expect(nextMode('longBreak', 4, 4)).toBe('focus');
  });
  it('short break after focus 1..3, long break after the 4th (interval 4)', () => {
    expect([1, 2, 3, 4, 5, 8].map((n) => nextMode('focus', n, 4))).toEqual([
      'shortBreak',
      'shortBreak',
      'shortBreak',
      'longBreak',
      'shortBreak',
      'longBreak',
    ]);
  });
  it('interval 2', () => {
    expect([1, 2, 3, 4].map((n) => nextMode('focus', n, 2))).toEqual([
      'shortBreak',
      'longBreak',
      'shortBreak',
      'longBreak',
    ]);
  });
  it('interval 8', () => {
    expect(nextMode('focus', 7, 8)).toBe('shortBreak');
    expect(nextMode('focus', 8, 8)).toBe('longBreak');
    expect(nextMode('focus', 16, 8)).toBe('longBreak');
  });
  it('0 completed is never a long break; bad intervals are clamped', () => {
    expect(nextMode('focus', 0, 4)).toBe('shortBreak');
    expect(nextMode('focus', 3, 0)).toBe('longBreak');
  });
});

describe('formatMMSS', () => {
  it.each([
    [0, '00:00'],
    [-500, '00:00'],
    [100, '00:01'],
    [1_000, '00:01'],
    [59_100, '01:00'],
    [59_000, '00:59'],
    [61_000, '01:01'],
    [25 * 60_000, '25:00'],
    [90 * 60_000, '90:00'],
    [(18 * 60 + 41) * 1000 + 1, '18:42'],
  ])('%i ms → %s', (ms, out) => expect(formatMMSS(ms)).toBe(out));
});

describe('durationMs', () => {
  it('maps each mode to its minutes', () => {
    expect(durationMs('focus', S)).toBe(25 * 60_000);
    expect(durationMs('shortBreak', S)).toBe(5 * 60_000);
    expect(durationMs('longBreak', S)).toBe(15 * 60_000);
  });
});

describe('helpers', () => {
  it('completedInCycle', () => {
    expect(completedInCycle(0, 4, 'focus')).toBe(0);
    expect(completedInCycle(2, 4, 'focus')).toBe(2);
    expect(completedInCycle(4, 4, 'longBreak')).toBe(4);
    expect(completedInCycle(4, 4, 'focus')).toBe(0);
    expect(completedInCycle(5, 4, 'shortBreak')).toBe(1);
  });
  it('clampInt', () => {
    expect(clampInt(0, 1, 90)).toBe(1);
    expect(clampInt(91, 1, 90)).toBe(90);
    expect(clampInt(4.6, 2, 8)).toBe(5);
    expect(clampInt(Number.NaN, 2, 8)).toBe(2);
  });
  it('documentTitle', () => {
    expect(documentTitle((18 * 60 + 42) * 1000, 'focus')).toBe('18:42 · Focus — FocusSpace');
    expect(documentTitle(300_000, 'shortBreak')).toBe('05:00 · Short Break — FocusSpace');
  });
});
