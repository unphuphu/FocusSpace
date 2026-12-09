import { beforeEach, describe, expect, it, vi } from 'vitest';
import { STORAGE_KEYS } from '../../shared/storage';
import { CURATED_STREAMS, curatedToSource } from './curatedStreams';
import { canSkip, errorMessage, useMusicStore } from './musicStore';
import type { MusicSource } from './types';

vi.mock('./youtubePlayer', () => ({
  setPlayerEvents: vi.fn(),
  preload: vi.fn(),
  load: vi.fn(),
  play: vi.fn(),
  pause: vi.fn(),
  setVolume: vi.fn(),
  setMuted: vi.fn(),
  next: vi.fn(),
  prev: vi.fn(),
}));
const yt = await import('./youtubePlayer');

const initial = useMusicStore.getState();
const s = () => useMusicStore.getState();
const curated = (i: number) => curatedToSource(CURATED_STREAMS[i]!);
const custom: MusicSource = { kind: 'video', videoId: 'dQw4w9WgXcQ' };
const playlist: MusicSource = { kind: 'playlist', listId: 'PLabcdefghij' };

beforeEach(() => {
  useMusicStore.setState(initial, true);
  vi.clearAllMocks();
});

describe('defaults & persistence', () => {
  it('defaults to the first vibe-space video, not playing', () => {
    expect(s().source).toEqual(curated(0));
    expect(CURATED_STREAMS[0]!.videoId).toBe('lTRiuFIWV54');
    expect(s().source.isLive).toBe(false);
    expect(s().status).toBe('idle');
    expect(s().wantsPlay).toBe(false);
  });

  it('persists only source, volume and muted', () => {
    s().playSource(custom);
    s().setVolume(33);
    s().setMuted(true);
    s().handleStatus('playing');
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEYS.music)!);
    expect(stored.state).toEqual({ source: custom, volume: 33, muted: true });
    expect(stored.version).toBe(1);
  });

  it('rehydrates saved values, rejecting malformed data, without autoplay', async () => {
    localStorage.setItem(STORAGE_KEYS.music, JSON.stringify({ state: { source: playlist, volume: 250, muted: true }, version: 1 }));
    await useMusicStore.persist.rehydrate();
    expect(s().source).toEqual(playlist);
    expect(s().volume).toBe(100);
    expect(s().muted).toBe(true);
    expect(s().status).toBe('idle');
    expect(yt.load).not.toHaveBeenCalled();
    expect(yt.play).not.toHaveBeenCalled();

    localStorage.setItem(STORAGE_KEYS.music, JSON.stringify({ state: { source: { kind: 'nope' }, volume: 'x' }, version: 1 }));
    useMusicStore.setState(initial, true);
    await useMusicStore.persist.rehydrate();
    expect(s().source).toEqual(curated(0));
    expect(s().volume).toBe(60);
    expect(s().muted).toBe(false);
  });

  it('resets a saved source from the retired default list to the new default', async () => {
    const old = { kind: 'video', videoId: 'rFZHOHl-L8A', title: 'old', channel: 'Lofi Girl', isLive: true };
    localStorage.setItem(STORAGE_KEYS.music, JSON.stringify({ state: { source: old, volume: 40, muted: false }, version: 1 }));
    await useMusicStore.persist.rehydrate();
    expect(s().source).toEqual(curated(0));
    expect(s().volume).toBe(40);
  });
});

describe('end of a curated video', () => {
  it('moves on to the next curated video while playing', () => {
    s().playSource(curated(1));
    vi.clearAllMocks();
    s().handleStatus('ended');
    expect(s().source).toEqual(curated(2));
    expect(yt.load).toHaveBeenCalledWith(curated(2), true);
  });

  it('does nothing for a pasted video or when paused', () => {
    s().playSource(custom);
    vi.clearAllMocks();
    s().handleStatus('ended');
    expect(s().source).toEqual(custom);
    expect(yt.load).not.toHaveBeenCalled();

    useMusicStore.setState({ source: curated(0), wantsPlay: false });
    s().handleStatus('ended');
    expect(s().source).toEqual(curated(0));
    expect(yt.load).not.toHaveBeenCalled();
  });
});

describe('next / prev rules', () => {
  it('canSkip only for playlists and curated streams', () => {
    expect(canSkip(curated(2))).toBe(true);
    expect(canSkip(playlist)).toBe(true);
    expect(canSkip(custom)).toBe(false);
  });

  it('cycles the curated list in both directions', () => {
    s().next();
    expect(s().source).toEqual(curated(1));
    expect(yt.load).toHaveBeenLastCalledWith(curated(1), true);
    s().prev();
    s().prev();
    expect(s().source).toEqual(curated(CURATED_STREAMS.length - 1));
    s().next();
    expect(s().source).toEqual(curated(0));
  });

  it('delegates to the player for playlists', () => {
    useMusicStore.setState({ source: playlist });
    s().next();
    expect(yt.next).toHaveBeenCalledOnce();
    s().prev();
    expect(yt.prev).toHaveBeenCalledOnce();
    expect(s().source).toEqual(playlist);
  });

  it('does nothing for a single custom video', () => {
    useMusicStore.setState({ source: custom });
    s().next();
    s().prev();
    expect(s().source).toEqual(custom);
    expect(yt.load).not.toHaveBeenCalled();
    expect(yt.next).not.toHaveBeenCalled();
  });
});

describe('playback actions', () => {
  it('togglePlay plays then pauses', () => {
    s().togglePlay();
    expect(yt.play).toHaveBeenCalledWith(s().source);
    expect(s().wantsPlay).toBe(true);
    s().handleStatus('buffering');
    s().togglePlay();
    expect(yt.pause).toHaveBeenCalledOnce();
    expect(s().wantsPlay).toBe(false);
    s().handleStatus('paused');
    s().togglePlay();
    expect(yt.play).toHaveBeenCalledTimes(2);
  });

  it('preload cues the current source', () => {
    s().preload();
    expect(yt.preload).toHaveBeenCalledWith(curated(0));
  });

  it('clamps volume and unmutes when the slider moves', () => {
    s().setMuted(true);
    s().setVolume(140.4);
    expect(s().volume).toBe(100);
    expect(s().muted).toBe(false);
    expect(yt.setVolume).toHaveBeenLastCalledWith(100);
    expect(yt.setMuted).toHaveBeenLastCalledWith(false);
    s().setVolume(-5);
    expect(s().volume).toBe(0);
    s().setVolume(Number.NaN);
    expect(s().volume).toBe(60);
  });

  it('toggleMute flips muted (M shortcut)', () => {
    s().toggleMute();
    expect(s().muted).toBe(true);
    s().toggleMute();
    expect(s().muted).toBe(false);
  });
});

describe('player events', () => {
  it('updates title/channel/live from video data for the current video only', () => {
    useMusicStore.setState({ source: custom });
    s().handleMeta({ videoId: 'otherVideo1', title: 'Wrong' });
    expect(s().source.title).toBeUndefined();
    s().handleMeta({ videoId: custom.videoId, title: 'Never Gonna', channel: 'Rick', isLive: false });
    expect(s().source).toEqual({ ...custom, title: 'Never Gonna', channel: 'Rick', isLive: false });
  });

  it('tracks the current playlist item', () => {
    useMusicStore.setState({ source: playlist });
    s().handleMeta({ videoId: 'abcdefghijk', title: 'Track 2' });
    expect(s().source).toEqual({ ...playlist, videoId: 'abcdefghijk', title: 'Track 2' });
  });

  it('clears error and fail streak once playing', () => {
    useMusicStore.setState({ error: 'x', failStreak: 2 });
    s().handleStatus('playing');
    expect(s().error).toBeNull();
    expect(s().failStreak).toBe(0);
    s().clearError();
  });

  it('advances to the next curated stream on embed errors', () => {
    s().play();
    s().handleError(150);
    expect(s().source).toEqual(curated(1));
    expect(s().error).toMatch(/Switched to 2 A.M Study Session/);
    expect(yt.load).toHaveBeenLastCalledWith(curated(1), true);
  });

  it('stops cycling after every curated stream failed', () => {
    for (let i = 0; i < CURATED_STREAMS.length; i++) s().handleError(100);
    expect(yt.load).toHaveBeenCalledTimes(CURATED_STREAMS.length - 1);
    expect(s().error).toBe(errorMessage(100));
    expect(s().wantsPlay).toBe(false);
  });

  it('shows a message without skipping for custom sources', () => {
    useMusicStore.setState({ source: custom });
    s().handleError(101);
    expect(s().source).toEqual(custom);
    expect(s().error).toBe(errorMessage(101));
    expect(s().status).toBe('idle');
  });

  it('has a message for every known code', () => {
    for (const c of [2, 5, 100, 101, 150, -1, 999]) expect(errorMessage(c)).toBeTruthy();
    expect(errorMessage(101)).toBe(errorMessage(150));
  });
});

describe('useIsMusicPlaying', () => {
  it('is true only while the player reports playing', async () => {
    const { renderHook, act } = await import('@testing-library/react');
    const { useIsMusicPlaying } = await import('./hooks');
    const { result } = renderHook(() => useIsMusicPlaying());
    expect(result.current).toBe(false);
    act(() => s().handleStatus('playing'));
    expect(result.current).toBe(true);
    act(() => s().handleStatus('paused'));
    expect(result.current).toBe(false);
  });
});
