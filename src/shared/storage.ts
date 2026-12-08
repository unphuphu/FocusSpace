import { createJSONStorage, type StateStorage } from 'zustand/middleware';

/** Namespaced localStorage keys (TECH_ARCHITECTURE §6). */
export const STORAGE_KEYS = {
  pomodoro: 'fs:pomodoro',
  settings: 'fs:settings',
  music: 'fs:music',
  ambient: 'fs:ambient',
  background: 'fs:background',
  todo: 'fs:todo',
} as const;

/** localStorage wrapper that never throws (private mode, quota exceeded). */
export const safeLocalStorage: StateStorage = {
  getItem: (name) => {
    try {
      return localStorage.getItem(name);
    } catch {
      return null;
    }
  },
  setItem: (name, value) => {
    try {
      localStorage.setItem(name, value);
    } catch {
      /* ignore: app keeps working without persistence */
    }
  },
  removeItem: (name) => {
    try {
      localStorage.removeItem(name);
    } catch {
      /* ignore */
    }
  },
};

/** Use as `storage: persistStorage` in zustand `persist` options. */
export const persistStorage = createJSONStorage(() => safeLocalStorage);

/** Clears every FocusSpace key (used by "Reset all settings"). */
export function clearAllFocusSpaceData(): void {
  Object.values(STORAGE_KEYS).forEach((k) => safeLocalStorage.removeItem(k));
}
