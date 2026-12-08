import { beforeEach, describe, expect, it } from 'vitest';
import { STORAGE_KEYS } from '../../shared/storage';
import {
  clampOverlay,
  effectiveOverlay,
  LOAD_ERRORS,
  OVERLAY_DEFAULT,
  partializeBackground,
  sanitizePersisted,
  selectionSrc,
  useBackgroundStore,
} from './backgroundStore';
import { buildSceneUrl, getScene } from './scenes';

const initial = useBackgroundStore.getState();

beforeEach(() => {
  useBackgroundStore.setState(initial, true);
});

describe('backgroundStore', () => {
  it('defaults to Pine Forest, 25% overlay', () => {
    const s = useBackgroundStore.getState();
    expect(s.sceneId).toBe('pine-forest');
    expect(s.customUrl).toBeNull();
    expect(s.overlay).toBe(25);
  });

  it('applying a custom URL deselects the scene, picking a scene clears the URL', () => {
    const s = useBackgroundStore.getState();
    s.applyCustomUrl('https://example.com/a.jpg');
    expect(useBackgroundStore.getState()).toMatchObject({ sceneId: null, customUrl: 'https://example.com/a.jpg' });
    useBackgroundStore.getState().selectScene('ocean');
    expect(useBackgroundStore.getState()).toMatchObject({ sceneId: 'ocean', customUrl: null });
  });

  it('reselecting the current scene / URL does not record a fallback', () => {
    useBackgroundStore.getState().selectScene('pine-forest');
    expect(useBackgroundStore.getState().previous).toBeNull();
    useBackgroundStore.getState().applyCustomUrl('https://x.dev/a.jpg');
    useBackgroundStore.getState().confirmLoaded();
    useBackgroundStore.getState().applyCustomUrl('https://x.dev/a.jpg');
    expect(useBackgroundStore.getState().previous).toBeNull();
  });

  it('a failed custom image reverts to the previous selection with an error', () => {
    useBackgroundStore.getState().selectScene('ocean');
    useBackgroundStore.getState().confirmLoaded();
    useBackgroundStore.getState().applyCustomUrl('https://example.com/broken.jpg');
    useBackgroundStore.getState().reportLoadError();
    expect(useBackgroundStore.getState()).toMatchObject({
      sceneId: 'ocean',
      customUrl: null,
      previous: null,
      error: LOAD_ERRORS.custom,
    });
    useBackgroundStore.getState().clearError();
    expect(useBackgroundStore.getState().error).toBeNull();
  });

  it('a failed load without a fallback only sets the error', () => {
    useBackgroundStore.getState().reportLoadError();
    expect(useBackgroundStore.getState()).toMatchObject({ sceneId: 'pine-forest', error: LOAD_ERRORS.scene });
  });

  it('clamps overlay to 0–70', () => {
    useBackgroundStore.getState().setOverlay(95);
    expect(useBackgroundStore.getState().overlay).toBe(70);
    useBackgroundStore.getState().setOverlay(-5);
    expect(useBackgroundStore.getState().overlay).toBe(0);
    expect(clampOverlay(33.6)).toBe(34);
    expect(clampOverlay(Number.NaN)).toBe(OVERLAY_DEFAULT);
  });

  it('effectiveOverlay respects a scene minOverlay but not for custom URLs', () => {
    const beachMin = getScene('beach').minOverlay ?? 0;
    expect(beachMin).toBeGreaterThan(25);
    expect(effectiveOverlay({ sceneId: 'beach', customUrl: null, overlay: 10 })).toBe(beachMin);
    expect(effectiveOverlay({ sceneId: 'beach', customUrl: null, overlay: 60 })).toBe(60);
    expect(effectiveOverlay({ sceneId: null, customUrl: 'https://a.b/c.jpg', overlay: 10 })).toBe(10);
    expect(effectiveOverlay({ sceneId: 'pine-forest', customUrl: null, overlay: 0 })).toBe(0);
  });

  it('selectionSrc resolves custom URL, scene URL or null', () => {
    expect(selectionSrc({ sceneId: null, customUrl: 'https://a.b/c.jpg' }, 1920)).toBe('https://a.b/c.jpg');
    expect(selectionSrc({ sceneId: 'ocean', customUrl: null }, 1080)).toBe(buildSceneUrl(getScene('ocean'), 1080));
    expect(selectionSrc({ sceneId: null, customUrl: null }, 1080)).toBeNull();
  });

  it('persists only sceneId, customUrl, overlay under fs:background v1', () => {
    expect(partializeBackground(useBackgroundStore.getState())).toEqual({
      sceneId: 'pine-forest',
      customUrl: null,
      overlay: 25,
    });
    useBackgroundStore.getState().setOverlay(40);
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEYS.background) ?? '{}');
    expect(raw).toEqual({ state: { sceneId: 'pine-forest', customUrl: null, overlay: 40 }, version: 1 });
  });

  it('sanitizes persisted data', () => {
    expect(sanitizePersisted(null)).toEqual({ sceneId: 'pine-forest', customUrl: null, overlay: 25 });
    expect(sanitizePersisted({ sceneId: 'bogus', overlay: 500 })).toEqual({
      sceneId: 'pine-forest',
      customUrl: null,
      overlay: 70,
    });
    expect(sanitizePersisted({ sceneId: 'ocean', customUrl: 'https://a.b/c.jpg', overlay: 5 })).toEqual({
      sceneId: null,
      customUrl: 'https://a.b/c.jpg',
      overlay: 5,
    });
    expect(sanitizePersisted({ sceneId: 'ocean', customUrl: 'http://a.b/c.jpg' })).toMatchObject({
      sceneId: 'ocean',
      customUrl: null,
    });
  });

  it('rehydrates from storage', async () => {
    localStorage.setItem(
      STORAGE_KEYS.background,
      JSON.stringify({ state: { sceneId: 'city-night', customUrl: null, overlay: 50 }, version: 1 }),
    );
    await useBackgroundStore.persist.rehydrate();
    expect(useBackgroundStore.getState()).toMatchObject({ sceneId: 'city-night', overlay: 50 });
  });
});
