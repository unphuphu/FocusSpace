import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { persistStorage, STORAGE_KEYS } from '../../shared/storage';
import { buildSceneUrl, DEFAULT_SCENE_ID, getScene, isSceneId, type SceneId } from './scenes';

export const OVERLAY_MIN = 0;
export const OVERLAY_MAX = 70;
export const OVERLAY_DEFAULT = 25;

export const LOAD_ERRORS = {
  custom: 'Couldn’t load that image — keeping the current background.',
  scene: 'Couldn’t load that scene — keeping the current background.',
} as const;

/** What is shown: a built-in scene, or a custom URL (exactly one is non-null). */
export interface BackgroundSelection {
  sceneId: SceneId | null;
  customUrl: string | null;
}

export interface PersistedBackground extends BackgroundSelection {
  /** Overlay darkness in percent (0–70). */
  overlay: number;
}

interface BackgroundState extends PersistedBackground {
  /** Last load error message (not persisted). */
  error: string | null;
  /** Selection to fall back to if the newly chosen image fails to load (not persisted). */
  previous: BackgroundSelection | null;
  selectScene: (id: SceneId) => void;
  /** Expects an already-validated https URL (see validateCustomUrl). */
  applyCustomUrl: (url: string) => void;
  setOverlay: (value: number) => void;
  /** Called by BackgroundLayer when the current selection's image loaded. */
  confirmLoaded: () => void;
  /** Called by BackgroundLayer when the current selection's image failed to load. */
  reportLoadError: () => void;
  clearError: () => void;
}

export function clampOverlay(value: number): number {
  if (!Number.isFinite(value)) return OVERLAY_DEFAULT;
  return Math.min(OVERLAY_MAX, Math.max(OVERLAY_MIN, Math.round(value)));
}

/** Overlay actually applied: never below the scene's `minOverlay` (contrast guard). */
export function effectiveOverlay(state: PersistedBackground): number {
  const min = state.sceneId && !state.customUrl ? (getScene(state.sceneId).minOverlay ?? 0) : 0;
  return Math.max(clampOverlay(state.overlay), min);
}

/** Full-size image URL for a selection, or null when nothing is selected. */
export function selectionSrc(sel: BackgroundSelection, width: number): string | null {
  if (sel.customUrl) return sel.customUrl;
  if (sel.sceneId) return buildSceneUrl(getScene(sel.sceneId), width);
  return null;
}

const DEFAULTS: PersistedBackground = { sceneId: DEFAULT_SCENE_ID, customUrl: null, overlay: OVERLAY_DEFAULT };

/** Only the user's choices are persisted (TECH_ARCHITECTURE §6). */
export function partializeBackground(s: PersistedBackground): PersistedBackground {
  return { sceneId: s.sceneId, customUrl: s.customUrl, overlay: s.overlay };
}

/** Sanitises whatever came out of localStorage. */
export function sanitizePersisted(raw: unknown): PersistedBackground {
  const p = (raw && typeof raw === 'object' ? raw : {}) as Partial<Record<keyof PersistedBackground, unknown>>;
  const customUrl = typeof p.customUrl === 'string' && p.customUrl.startsWith('https://') ? p.customUrl : null;
  const sceneId = customUrl ? null : isSceneId(p.sceneId) ? p.sceneId : DEFAULT_SCENE_ID;
  const overlay = typeof p.overlay === 'number' ? clampOverlay(p.overlay) : OVERLAY_DEFAULT;
  return { sceneId, customUrl, overlay };
}

function currentSelection(s: BackgroundSelection): BackgroundSelection {
  return { sceneId: s.sceneId, customUrl: s.customUrl };
}

export const useBackgroundStore = create<BackgroundState>()(
  persist(
    (set) => ({
      ...DEFAULTS,
      error: null,
      previous: null,
      selectScene: (id) =>
        set((s) =>
          s.sceneId === id && !s.customUrl
            ? { error: null }
            : { sceneId: id, customUrl: null, error: null, previous: currentSelection(s) },
        ),
      applyCustomUrl: (url) =>
        set((s) =>
          s.customUrl === url
            ? { error: null }
            : { sceneId: null, customUrl: url, error: null, previous: currentSelection(s) },
        ),
      setOverlay: (value) => set({ overlay: clampOverlay(value) }),
      confirmLoaded: () => set({ previous: null }),
      reportLoadError: () =>
        set((s) => {
          const error = s.customUrl ? LOAD_ERRORS.custom : LOAD_ERRORS.scene;
          return s.previous ? { ...s.previous, previous: null, error } : { error };
        }),
      clearError: () => set({ error: null }),
    }),
    {
      name: STORAGE_KEYS.background,
      version: 1,
      storage: persistStorage,
      partialize: (s): PersistedBackground => partializeBackground(s),
      merge: (persisted, current) => ({ ...current, ...sanitizePersisted(persisted) }),
    },
  ),
);
