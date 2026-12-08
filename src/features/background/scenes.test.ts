import { describe, expect, it } from 'vitest';
import { validateCustomUrl, CUSTOM_URL_ERRORS } from './customUrl';
import {
  buildSceneUrl,
  currentImageWidth,
  DEFAULT_SCENE_ID,
  getScene,
  isSceneId,
  pickImageWidth,
  SCENES,
} from './scenes';

describe('scenes', () => {
  it('has the 8 PRD scenes with Pine Forest as default', () => {
    expect(SCENES.map((s) => s.label)).toEqual([
      'Pine Forest',
      'Ocean',
      'Mountains',
      'Beach',
      'Rainy Window',
      'Cozy Café',
      'Cozy Room',
      'City Night',
    ]);
    expect(new Set(SCENES.map((s) => s.id)).size).toBe(8);
    expect(DEFAULT_SCENE_ID).toBe('pine-forest');
  });

  it('isSceneId / getScene', () => {
    expect(isSceneId('ocean')).toBe(true);
    expect(isSceneId('nope')).toBe(false);
    expect(isSceneId(42)).toBe(false);
    expect(getScene('beach').label).toBe('Beach');
  });

  it('buildSceneUrl builds an Unsplash CDN URL', () => {
    expect(buildSceneUrl({ photoId: 'abc-123' }, 1920)).toBe(
      'https://images.unsplash.com/photo-abc-123?auto=format&fit=crop&q=75&w=1920',
    );
    expect(buildSceneUrl({ photoId: 'abc-123' }, 400, 250)).toBe(
      'https://images.unsplash.com/photo-abc-123?auto=format&fit=crop&q=75&w=400&h=250',
    );
  });
});

describe('pickImageWidth', () => {
  it.each([
    [360, 1, 1080],
    [360, 3, 1080],
    [390, 3, 1920],
    [1080, 1, 1080],
    [1081, 1, 1920],
    [1440, 1, 1920],
    [1440, 2, 2560],
    [3840, 1, 2560],
  ])('%i css px @%ix -> %i', (w, dpr, expected) => {
    expect(pickImageWidth(w, dpr)).toBe(expected);
  });

  it('treats invalid DPR as 1', () => {
    expect(pickImageWidth(1500, 0)).toBe(1920);
    expect(pickImageWidth(1500, Number.NaN)).toBe(1920);
    expect(pickImageWidth(1000)).toBe(1080);
  });

  it('currentImageWidth reads the window', () => {
    expect([1080, 1920, 2560]).toContain(currentImageWidth());
  });
});

describe('validateCustomUrl', () => {
  it('accepts https URLs', () => {
    expect(validateCustomUrl('  https://example.com/a.jpg ')).toEqual({ ok: true, url: 'https://example.com/a.jpg' });
  });
  it('rejects empty, invalid and non-https input', () => {
    expect(validateCustomUrl('   ')).toEqual({ ok: false, error: CUSTOM_URL_ERRORS.empty });
    expect(validateCustomUrl('not a url')).toEqual({ ok: false, error: CUSTOM_URL_ERRORS.invalid });
    expect(validateCustomUrl('http://example.com/a.jpg')).toEqual({ ok: false, error: CUSTOM_URL_ERRORS.https });
    expect(validateCustomUrl('javascript:alert(1)')).toEqual({ ok: false, error: CUSTOM_URL_ERRORS.https });
    expect(validateCustomUrl('data:image/png;base64,AAAA')).toEqual({ ok: false, error: CUSTOM_URL_ERRORS.https });
  });
});
