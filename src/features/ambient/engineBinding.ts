import { registerShortcut } from '../../app/useKeyboardShortcuts';
import { useAmbientStore, type AmbientState } from './ambientStore';
import { createAudioEngine, type AudioEngine, type MixState } from './audioEngine';
import { SOUND_BY_ID, type SoundId } from './sounds';

/** App-wide singleton: one AudioContext for all ambient sounds. */
export const ambientEngine: AudioEngine = createAudioEngine({
  resolveUrl: (id) => SOUND_BY_ID[id as SoundId].file,
});

const toMix = (s: AmbientState): MixState => ({ sounds: s.sounds, master: s.master, muted: s.muted });

type Store = Pick<typeof useAmbientStore, 'getState' | 'subscribe'>;

/**
 * Connects the store to the audio engine (store → engine.apply, engine → loading/errors)
 * and registers the `M` (mute all) shortcut. Returns a disposer.
 * Restored mixes do not play until the first user gesture (the engine arms a one-shot listener).
 */
export function bindAmbientEngine(engine: AudioEngine = ambientEngine, store: Store = useAmbientStore): () => void {
  engine.setListener({
    onLoading: (id, loading) => store.getState().setLoading(id as SoundId, loading),
    onError: (id, message) => store.getState().setError(id as SoundId, message),
  });
  engine.apply(toMix(store.getState()));
  const unsubscribe = store.subscribe((s, prev) => {
    if (s.sounds !== prev.sounds || s.master !== prev.master || s.muted !== prev.muted) engine.apply(toMix(s));
  });
  const unregister = registerShortcut('muteAll', () => {
    engine.unlock();
    store.getState().toggleMuteAll();
  });
  return () => {
    unsubscribe();
    unregister();
    engine.setListener({});
  };
}
