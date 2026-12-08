import { renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useKeyboardShortcuts } from '../../app/useKeyboardShortcuts';
import { STORAGE_KEYS } from '../../shared/storage';
import {
  DEFAULT_MASTER,
  defaultSounds,
  isAmbientActive,
  matchPreset,
  mergePersisted,
  partializeAmbient,
  useAmbientStore,
} from './ambientStore';
import type { AudioEngine } from './audioEngine';
import { bindAmbientEngine } from './engineBinding';
import { useIsAmbientActive } from './hooks';
import { SOUND_IDS } from './sounds';

const reset = () =>
  useAmbientStore.setState({
    sounds: defaultSounds(),
    master: DEFAULT_MASTER,
    muted: false,
    activePreset: null,
    loading: {},
    errors: {},
  });

const get = () => useAmbientStore.getState();
const onIds = () => SOUND_IDS.filter((id) => get().sounds[id].on);

describe('ambientStore', () => {
  beforeEach(reset);

  it('starts with every sound off and master 80', () => {
    expect(onIds()).toEqual([]);
    expect(get().master).toBe(80);
    expect(get().sounds.rain.volume).toBeGreaterThan(0);
  });

  it('applies a preset: exactly its sounds on at its volumes, others off', () => {
    get().setSoundOn('keyboard', true);
    get().setMuted(true);
    get().applyPreset('rainy-cafe');
    expect(onIds().sort()).toEqual(['cafe', 'rain', 'thunder']);
    expect(get().sounds.rain.volume).toBe(70);
    expect(get().sounds.cafe.volume).toBe(45);
    expect(get().sounds.thunder.volume).toBe(25);
    expect(get().activePreset).toBe('rainy-cafe');
    expect(get().muted).toBe(false);

    get().applyPreset('ocean-night');
    expect(onIds().sort()).toEqual(['ocean', 'wind']);
  });

  it('ignores unknown presets', () => {
    get().applyPreset('nope');
    expect(get().activePreset).toBeNull();
  });

  it('manual changes clear the active preset', () => {
    get().applyPreset('forest-camp');
    get().setVolume('forest', 10);
    expect(get().activePreset).toBeNull();

    get().applyPreset('forest-camp');
    get().toggleSound('rain');
    expect(get().activePreset).toBeNull();
    expect(get().sounds.rain.on).toBe(true);

    get().applyPreset('forest-camp');
    get().setSoundOn('wind', false);
    expect(get().activePreset).toBeNull();
  });

  it('clamps volumes to 0–100', () => {
    get().setVolume('rain', 140);
    expect(get().sounds.rain.volume).toBe(100);
    get().setMaster(-5);
    expect(get().master).toBe(0);
    get().setMaster(Number.NaN);
    expect(get().master).toBe(0);
  });

  it('toggles mute all', () => {
    get().toggleMuteAll();
    expect(get().muted).toBe(true);
    get().toggleMuteAll();
    expect(get().muted).toBe(false);
  });

  it('tracks loading and errors; an error turns the sound off, re-enabling clears it', () => {
    get().setSoundOn('rain', true);
    get().setLoading('rain', true);
    expect(get().loading.rain).toBe(true);
    get().setLoading('rain', false);
    expect(get().loading.rain).toBeUndefined();

    get().setError('rain', 'HTTP 404');
    expect(get().errors.rain).toBe('HTTP 404');
    expect(get().sounds.rain.on).toBe(false);
    get().toggleSound('rain');
    expect(get().errors.rain).toBeUndefined();

    get().setError('rain', 'x');
    get().setError('rain', null);
    expect(get().errors.rain).toBeUndefined();
  });

  it('persists only sounds, master and muted', () => {
    get().applyPreset('rainy-cafe');
    get().setLoading('rain', true);
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEYS.ambient) ?? '{}');
    expect(Object.keys(saved.state).sort()).toEqual(['master', 'muted', 'sounds']);
    expect(saved.version).toBe(1);
    expect(Object.keys(partializeAmbient(get())).sort()).toEqual(['master', 'muted', 'sounds']);
  });

  it('merges persisted data safely and re-derives the active preset', () => {
    const sounds = defaultSounds();
    sounds.ocean = { on: true, volume: 70 };
    sounds.wind = { on: true, volume: 25 };
    const merged = mergePersisted({ sounds, master: 60, muted: true }, get());
    expect(merged.activePreset).toBe('ocean-night');
    expect(merged.master).toBe(60);
    expect(merged.muted).toBe(true);

    const junk = mergePersisted({ sounds: { rain: { on: 'yes', volume: 'loud' }, bogus: {} }, master: 'x' }, get());
    expect(junk.sounds.rain).toEqual({ on: false, volume: 70 });
    expect(junk.master).toBe(DEFAULT_MASTER);
    expect('bogus' in junk.sounds).toBe(false);
    expect(mergePersisted(undefined, get()).sounds).toEqual(defaultSounds());
  });

  it('matchPreset returns null for a custom mix', () => {
    const s = defaultSounds();
    s.rain = { on: true, volume: 70 };
    expect(matchPreset(s)).toBeNull();
  });
});

describe('isAmbientActive / useIsAmbientActive', () => {
  beforeEach(reset);

  it('requires ≥1 sound on, not muted and master > 0', () => {
    const sounds = defaultSounds();
    expect(isAmbientActive({ sounds, master: 80, muted: false })).toBe(false);
    sounds.rain.on = true;
    expect(isAmbientActive({ sounds, master: 80, muted: false })).toBe(true);
    expect(isAmbientActive({ sounds, master: 80, muted: true })).toBe(false);
    expect(isAmbientActive({ sounds, master: 0, muted: false })).toBe(false);
  });

  it('hook follows the store', () => {
    const { result, rerender } = renderHook(() => useIsAmbientActive());
    expect(result.current).toBe(false);
    get().setSoundOn('rain', true);
    rerender();
    expect(result.current).toBe(true);
  });
});

describe('bindAmbientEngine', () => {
  beforeEach(reset);

  function fakeEngine() {
    const e = { apply: vi.fn(), unlock: vi.fn(), setListener: vi.fn() };
    return e as typeof e & AudioEngine;
  }

  it('pushes the mix to the engine on relevant changes only', () => {
    const engine = fakeEngine();
    const dispose = bindAmbientEngine(engine);
    expect(engine.apply).toHaveBeenCalledTimes(1);
    get().setSoundOn('rain', true);
    expect(engine.apply).toHaveBeenCalledTimes(2);
    expect(engine.apply).toHaveBeenLastCalledWith(expect.objectContaining({ master: 80, muted: false }));
    get().setLoading('rain', true);
    expect(engine.apply).toHaveBeenCalledTimes(2);
    dispose();
    get().setMaster(10);
    expect(engine.apply).toHaveBeenCalledTimes(2);
  });

  it('routes engine loading/error callbacks into the store', () => {
    const engine = fakeEngine();
    const dispose = bindAmbientEngine(engine);
    const listener = engine.setListener.mock.calls[0]![0] as {
      onLoading: (id: string, l: boolean) => void;
      onError: (id: string, m: string | null) => void;
    };
    listener.onLoading('rain', true);
    expect(get().loading.rain).toBe(true);
    listener.onError('rain', 'boom');
    expect(get().errors.rain).toBe('boom');
    dispose();
  });

  it('registers the M shortcut to toggle mute all', () => {
    const engine = fakeEngine();
    const dispose = bindAmbientEngine(engine);
    const { unmount } = renderHook(() => useKeyboardShortcuts());
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'm' }));
    expect(get().muted).toBe(true);
    expect(engine.unlock).toHaveBeenCalled();
    dispose();
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'm' }));
    expect(get().muted).toBe(true);
    unmount();
  });
});
