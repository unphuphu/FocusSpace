import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { persistStorage, STORAGE_KEYS } from '../../shared/storage';
import { adjacentCurated, curatedIndex, curatedToSource, defaultSource, CURATED_STREAMS, RETIRED_CURATED_IDS } from './curatedStreams';
import { isActivelyPlaying } from './selectors';
import type { MusicSource, PlayerStatus } from './types';
import * as yt from './youtubePlayer';
import type { VideoMeta } from './youtubePlayer';

/** YouTube onError codes that mean "this source can't be played here". */
export const UNPLAYABLE_CODES = [2, 5, 100, 101, 150] as const;

export function errorMessage(code: number): string {
  switch (code) {
    case 2:
      return 'That video ID looks invalid.';
    case 5:
      return 'This video can’t be played in the browser player.';
    case 100:
      return 'This video was removed or is private.';
    case 101:
    case 150:
      return 'The owner doesn’t allow this video to be played outside YouTube.';
    case -1:
      return 'Couldn’t load the YouTube player. Check your connection or ad blocker.';
    default:
      return 'Playback failed. Try another stream.';
  }
}

/** Next/Prev are only meaningful for playlists and the curated list (PRD F2.6). */
export function canSkip(source: MusicSource): boolean {
  return source.kind === 'playlist' || curatedIndex(source) >= 0;
}

export const DEFAULT_VOLUME = 60;

interface PersistedMusic {
  source: MusicSource;
  volume: number;
  muted: boolean;
}

export interface MusicState extends PersistedMusic {
  status: PlayerStatus;
  error: string | null;
  /** User wants sound (pressed play) — used to auto-advance after errors. */
  wantsPlay: boolean;
  /** Consecutive curated-stream failures (stops cycling forever). */
  failStreak: number;

  /** Make sure the YouTube player exists with the current source cued (no sound). */
  preload: () => void;
  /** Switch source and play it immediately (user action). */
  playSource: (source: MusicSource) => void;
  play: () => void;
  pause: () => void;
  togglePlay: () => void;
  next: () => void;
  prev: () => void;
  setVolume: (volume: number) => void;
  setMuted: (muted: boolean) => void;
  toggleMute: () => void;
  clearError: () => void;

  /* player → store */
  handleStatus: (status: PlayerStatus) => void;
  handleMeta: (meta: VideoMeta) => void;
  handleError: (code: number) => void;
}

const clampVolume = (v: number) => Math.min(100, Math.max(0, Math.round(Number.isFinite(v) ? v : DEFAULT_VOLUME)));

function isValidSource(s: unknown): s is MusicSource {
  if (!s || typeof s !== 'object') return false;
  const o = s as Record<string, unknown>;
  if (o.kind === 'video') return typeof o.videoId === 'string';
  if (o.kind === 'playlist') return typeof o.listId === 'string';
  return false;
}

const isRetired = (s: MusicSource) => s.kind === 'video' && RETIRED_CURATED_IDS.has(s.videoId);

export const useMusicStore = create<MusicState>()(
  persist(
    (set, get) => {
      const skip = (dir: 1 | -1) => {
        const { source } = get();
        if (source.kind === 'playlist') {
          set({ wantsPlay: true, error: null });
          if (dir === 1) yt.next();
          else yt.prev();
          return;
        }
        const idx = curatedIndex(source);
        if (idx < 0) return;
        get().playSource(curatedToSource(adjacentCurated(idx, dir)));
      };

      return {
        source: defaultSource(),
        volume: DEFAULT_VOLUME,
        muted: false,
        status: 'idle',
        error: null,
        wantsPlay: false,
        failStreak: 0,

        preload: () => yt.preload(get().source),
        playSource: (source) => {
          set({ source, wantsPlay: true, error: null });
          yt.load(source, true);
        },
        play: () => {
          set({ wantsPlay: true, error: null });
          yt.play(get().source);
        },
        pause: () => {
          set({ wantsPlay: false });
          yt.pause();
        },
        togglePlay: () => {
          if (isActivelyPlaying(get())) get().pause();
          else get().play();
        },
        next: () => skip(1),
        prev: () => skip(-1),
        setVolume: (v) => {
          const volume = clampVolume(v);
          set({ volume });
          yt.setVolume(volume);
          if (get().muted && volume > 0) get().setMuted(false);
        },
        setMuted: (muted) => {
          set({ muted });
          yt.setMuted(muted);
        },
        toggleMute: () => get().setMuted(!get().muted),
        clearError: () => set({ error: null }),

        handleStatus: (status) => {
          set((s) => ({
            status,
            failStreak: status === 'playing' ? 0 : s.failStreak,
            error: status === 'playing' ? null : s.error,
          }));
          // Curated videos are not 24/7 streams: keep the music going with the next one.
          const { source, wantsPlay } = get();
          if (status === 'ended' && wantsPlay && curatedIndex(source) >= 0) skip(1);
        },
        handleMeta: (meta) =>
          set((s) => {
            const src = s.source;
            if (src.kind === 'video' && meta.videoId && meta.videoId !== src.videoId) return {};
            const next: MusicSource = { ...src };
            if (src.kind === 'playlist' && meta.videoId) (next as Extract<MusicSource, { kind: 'playlist' }>).videoId = meta.videoId;
            if (meta.title) next.title = meta.title;
            if (meta.channel) next.channel = meta.channel;
            if (meta.isLive !== undefined) next.isLive = meta.isLive;
            return { source: next };
          }),
        handleError: (code) => {
          const { source, wantsPlay, failStreak } = get();
          const idx = curatedIndex(source);
          const message = errorMessage(code);
          const fatal = (UNPLAYABLE_CODES as readonly number[]).includes(code);
          if (fatal && idx >= 0 && failStreak < CURATED_STREAMS.length - 1) {
            const nextStream = adjacentCurated(idx, 1);
            const nextSource = curatedToSource(nextStream);
            set({
              source: nextSource,
              failStreak: failStreak + 1,
              error: `${message} Switched to ${nextStream.name}.`,
            });
            yt.load(nextSource, wantsPlay);
            return;
          }
          set({ error: message, status: 'idle', wantsPlay: false });
        },
      };
    },
    {
      name: STORAGE_KEYS.music,
      storage: persistStorage,
      version: 1,
      partialize: (s): PersistedMusic => ({ source: s.source, volume: s.volume, muted: s.muted }),
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<PersistedMusic>;
        return {
          ...current,
          source: isValidSource(p.source) && !isRetired(p.source) ? p.source : current.source,
          volume: typeof p.volume === 'number' ? clampVolume(p.volume) : current.volume,
          muted: typeof p.muted === 'boolean' ? p.muted : current.muted,
        };
      },
    },
  ),
);

// Player events flow into the store.
yt.setPlayerEvents({
  onStatus: (s) => useMusicStore.getState().handleStatus(s),
  onMeta: (m) => useMusicStore.getState().handleMeta(m),
  onError: (c) => useMusicStore.getState().handleError(c),
});
// Keep the player's volume in sync with what was restored from storage.
yt.setVolume(useMusicStore.getState().volume);
yt.setMuted(useMusicStore.getState().muted);
