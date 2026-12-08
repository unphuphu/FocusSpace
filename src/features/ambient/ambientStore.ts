import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { persistStorage, STORAGE_KEYS } from '../../shared/storage';
import { PRESETS } from './presets';
import { SOUNDS, SOUND_IDS, type SoundId } from './sounds';

export interface SoundState {
  on: boolean;
  /** 0–100 */
  volume: number;
}

export type SoundsState = Record<SoundId, SoundState>;

export interface AmbientData {
  sounds: SoundsState;
  /** 0–100, default 80. */
  master: number;
  muted: boolean;
  activePreset: string | null;
  loading: Partial<Record<SoundId, boolean>>;
  errors: Partial<Record<SoundId, string>>;
}

export interface AmbientActions {
  setSoundOn: (id: SoundId, on: boolean) => void;
  toggleSound: (id: SoundId) => void;
  setVolume: (id: SoundId, volume: number) => void;
  setMaster: (volume: number) => void;
  setMuted: (muted: boolean) => void;
  toggleMuteAll: () => void;
  applyPreset: (presetId: string) => void;
  /** Engine callbacks. */
  setLoading: (id: SoundId, loading: boolean) => void;
  setError: (id: SoundId, message: string | null) => void;
}

export type AmbientState = AmbientData & AmbientActions;

export const DEFAULT_MASTER = 80;

const clampVolume = (v: number) => (Number.isFinite(v) ? Math.round(Math.min(100, Math.max(0, v))) : 0);

export function defaultSounds(): SoundsState {
  return Object.fromEntries(SOUNDS.map((s) => [s.id, { on: false, volume: s.defaultVolume }])) as SoundsState;
}

/** Returns the preset whose mix exactly matches `sounds` (same sounds on, same volumes), if any. */
export function matchPreset(sounds: SoundsState): string | null {
  const found = PRESETS.find((p) =>
    SOUND_IDS.every((id) => {
      const want = p.mix[id];
      const s = sounds[id];
      return want === undefined ? !s.on : s.on && s.volume === want;
    }),
  );
  return found?.id ?? null;
}

/** ≥1 sound on AND not muted AND master > 0. */
export function isAmbientActive(s: Pick<AmbientData, 'sounds' | 'master' | 'muted'>): boolean {
  return !s.muted && s.master > 0 && Object.values(s.sounds).some((t) => t.on);
}

type Persisted = Pick<AmbientData, 'sounds' | 'master' | 'muted'>;

export const partializeAmbient = (s: AmbientState): Persisted => ({ sounds: s.sounds, master: s.master, muted: s.muted });

/** Merge persisted data over defaults, tolerating missing/unknown sound ids and bad values. */
export function mergePersisted(persisted: unknown, current: AmbientState): AmbientState {
  const p = (persisted ?? {}) as Partial<Persisted>;
  const sounds = defaultSounds();
  for (const id of SOUND_IDS) {
    const saved = p.sounds?.[id];
    if (saved && typeof saved === 'object') {
      sounds[id] = {
        on: saved.on === true,
        volume: typeof saved.volume === 'number' ? clampVolume(saved.volume) : sounds[id].volume,
      };
    }
  }
  return {
    ...current,
    sounds,
    master: typeof p.master === 'number' ? clampVolume(p.master) : current.master,
    muted: p.muted === true,
    activePreset: matchPreset(sounds),
  };
}

const initialData = (): AmbientData => ({
  sounds: defaultSounds(),
  master: DEFAULT_MASTER,
  muted: false,
  activePreset: null,
  loading: {},
  errors: {},
});

export const useAmbientStore = create<AmbientState>()(
  persist(
    (set) => ({
      ...initialData(),

      setSoundOn: (id, on) =>
        set((s) => ({
          sounds: { ...s.sounds, [id]: { ...s.sounds[id], on } },
          activePreset: null,
          errors: on ? { ...s.errors, [id]: undefined } : s.errors,
        })),
      toggleSound: (id) =>
        set((s) => {
          const on = !s.sounds[id].on;
          return {
            sounds: { ...s.sounds, [id]: { ...s.sounds[id], on } },
            activePreset: null,
            errors: on ? { ...s.errors, [id]: undefined } : s.errors,
          };
        }),
      setVolume: (id, volume) =>
        set((s) => ({ sounds: { ...s.sounds, [id]: { ...s.sounds[id], volume: clampVolume(volume) } }, activePreset: null })),
      setMaster: (volume) => set({ master: clampVolume(volume) }),
      setMuted: (muted) => set({ muted }),
      toggleMuteAll: () => set((s) => ({ muted: !s.muted })),
      applyPreset: (presetId) =>
        set((s) => {
          const preset = PRESETS.find((p) => p.id === presetId);
          if (!preset) return s;
          const sounds = { ...s.sounds };
          for (const id of SOUND_IDS) {
            const v = preset.mix[id];
            sounds[id] = v === undefined ? { ...sounds[id], on: false } : { on: true, volume: v };
          }
          return { sounds, activePreset: preset.id, muted: false, errors: {} };
        }),

      setLoading: (id, loading) => set((s) => ({ loading: { ...s.loading, [id]: loading || undefined } })),
      setError: (id, message) =>
        set((s) =>
          message
            ? { errors: { ...s.errors, [id]: message }, sounds: { ...s.sounds, [id]: { ...s.sounds[id], on: false } } }
            : { errors: { ...s.errors, [id]: undefined } },
        ),
    }),
    {
      name: STORAGE_KEYS.ambient,
      version: 1,
      storage: persistStorage,
      partialize: partializeAmbient,
      merge: mergePersisted,
    },
  ),
);
