import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { STORAGE_KEYS, persistStorage } from '../../shared/storage';
import { clampInt, type DurationSettings } from './timerEngine';

export const LIMITS = {
  focusMin: [1, 90],
  shortBreakMin: [1, 30],
  longBreakMin: [1, 30],
  longBreakInterval: [2, 8],
} as const satisfies Record<string, readonly [number, number]>;

export interface TimerSettings extends DurationSettings {
  longBreakInterval: number;
  autoStart: boolean;
  sound: boolean;
  notifications: boolean;
}

export type NumericSetting = keyof typeof LIMITS;

interface TimerSettingsState extends TimerSettings {
  setNumber: (key: NumericSetting, value: number) => void;
  setAutoStart: (on: boolean) => void;
  setSound: (on: boolean) => void;
  setNotifications: (on: boolean) => void;
  resetSettings: () => void;
}

export const DEFAULT_TIMER_SETTINGS: TimerSettings = {
  focusMin: 25,
  shortBreakMin: 5,
  longBreakMin: 15,
  longBreakInterval: 4,
  autoStart: false,
  sound: true,
  notifications: true,
};

/** Pomodoro settings (PRD F1.5, F1.8, F6.1). Persisted in `fs:settings`. */
export const useTimerSettingsStore = create<TimerSettingsState>()(
  persist(
    (set) => ({
      ...DEFAULT_TIMER_SETTINGS,
      setNumber: (key, value) => {
        const [min, max] = LIMITS[key];
        set({ [key]: clampInt(value, min, max) } as Pick<TimerSettings, NumericSetting>);
      },
      setAutoStart: (autoStart) => set({ autoStart }),
      setSound: (sound) => set({ sound }),
      setNotifications: (notifications) => set({ notifications }),
      resetSettings: () => set({ ...DEFAULT_TIMER_SETTINGS }),
    }),
    {
      name: STORAGE_KEYS.settings,
      storage: persistStorage,
      version: 1,
      partialize: (s): TimerSettings => ({
        focusMin: s.focusMin,
        shortBreakMin: s.shortBreakMin,
        longBreakMin: s.longBreakMin,
        longBreakInterval: s.longBreakInterval,
        autoStart: s.autoStart,
        sound: s.sound,
        notifications: s.notifications,
      }),
      // Unknown/older shapes: keep only valid fields, fall back to defaults.
      migrate: (persisted) => sanitizeSettings(persisted),
      merge: (persisted, current) => ({ ...current, ...sanitizeSettings(persisted) }),
    },
  ),
);

/** Coerce untrusted JSON into valid settings. */
export function sanitizeSettings(raw: unknown): TimerSettings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Partial<
    Record<keyof TimerSettings, unknown>
  >;
  const num = (k: NumericSetting) => {
    const v = r[k];
    const [min, max] = LIMITS[k];
    return typeof v === 'number' ? clampInt(v, min, max) : DEFAULT_TIMER_SETTINGS[k];
  };
  const bool = (k: 'autoStart' | 'sound' | 'notifications') => {
    const v = r[k];
    return typeof v === 'boolean' ? v : DEFAULT_TIMER_SETTINGS[k];
  };
  return {
    focusMin: num('focusMin'),
    shortBreakMin: num('shortBreakMin'),
    longBreakMin: num('longBreakMin'),
    longBreakInterval: num('longBreakInterval'),
    autoStart: bool('autoStart'),
    sound: bool('sound'),
    notifications: bool('notifications'),
  };
}
