/**
 * Thin wrapper around the YouTube IFrame Player API (TECH_ARCHITECTURE §4.2).
 * - The API script is injected lazily (first panel open / first Play), never on page load.
 * - Uses youtube-nocookie.com (PRD F2.9).
 * - Events are forwarded to whoever called `setPlayerEvents` (the music store).
 */
import type { MusicSource, PlayerStatus } from './types';

/* ---------- Minimal YT typings (no @types package) ---------- */
interface YTVideoData {
  video_id?: string;
  title?: string;
  author?: string;
  isLive?: boolean;
}
interface YTPlaylistArgs {
  list: string;
  listType: 'playlist';
  index?: number;
}
export interface YTPlayer {
  playVideo(): void;
  pauseVideo(): void;
  loadVideoById(videoId: string): void;
  cueVideoById(videoId: string): void;
  loadPlaylist(args: YTPlaylistArgs): void;
  cuePlaylist(args: YTPlaylistArgs): void;
  nextVideo(): void;
  previousVideo(): void;
  playVideoAt(index: number): void;
  getPlaylist(): string[] | null;
  setVolume(volume: number): void;
  mute(): void;
  unMute(): void;
  getVideoData(): YTVideoData;
}
interface YTEvent<T = unknown> {
  target: YTPlayer;
  data: T;
}
interface YTPlayerOptions {
  host: string;
  width: number;
  height: number;
  playerVars: Record<string, number | string>;
  events: {
    onReady: (e: YTEvent) => void;
    onStateChange: (e: YTEvent<number>) => void;
    onError: (e: YTEvent<number>) => void;
  };
}
export interface YTNamespace {
  Player: new (el: HTMLElement, options: YTPlayerOptions) => YTPlayer;
}
declare global {
  interface Window {
    YT?: YTNamespace;
    onYouTubeIframeAPIReady?: () => void;
  }
}

/* ---------- Events ---------- */
export interface VideoMeta {
  videoId?: string;
  title?: string;
  channel?: string;
  isLive?: boolean;
}
export interface PlayerEvents {
  onStatus: (status: PlayerStatus) => void;
  onMeta: (meta: VideoMeta) => void;
  /** YouTube error code, or -1 when the API script failed to load. */
  onError: (code: number) => void;
}

export const API_SRC = 'https://www.youtube.com/iframe_api';
export const PLAYER_HOST = 'https://www.youtube-nocookie.com';
export const PLAYER_VARS = { controls: 0, playsinline: 1, rel: 0, modestbranding: 1, disablekb: 1 } as const;

let events: PlayerEvents | null = null;
let hostEl: HTMLElement | null = null;
let apiPromise: Promise<YTNamespace> | null = null;
let creating: Promise<YTPlayer> | null = null;
let player: YTPlayer | null = null;

let desired: { source: MusicSource; autoplay: boolean } | null = null;
let loadedKey: string | null = null;
let seekToVideoId: string | null = null;
let volume = 60;
let muted = false;

export function setPlayerEvents(e: PlayerEvents | null): void {
  events = e;
}

/** Where the iframe lives (MusicPlayerHost). */
export function attachHost(el: HTMLElement): () => void {
  hostEl = el;
  return () => {
    if (hostEl === el) hostEl = null;
  };
}

export const sourceKey = (s: MusicSource) => (s.kind === 'playlist' ? `list:${s.listId}` : `video:${s.videoId}`);

/** Injects the IFrame API script once; resolves with `window.YT`. */
export function loadYouTubeApi(): Promise<YTNamespace> {
  if (window.YT?.Player) return Promise.resolve(window.YT);
  apiPromise ??= new Promise<YTNamespace>((resolve, reject) => {
    const prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      prev?.();
      if (window.YT) resolve(window.YT);
    };
    const script = document.createElement('script');
    script.src = API_SRC;
    script.async = true;
    script.onerror = () => {
      apiPromise = null;
      script.remove();
      reject(new Error('YouTube API failed to load'));
    };
    document.head.appendChild(script);
  });
  return apiPromise;
}

function mount(): HTMLElement {
  const parent = hostEl ?? document.body;
  const el = document.createElement('div');
  parent.appendChild(el);
  return el;
}

function mapState(state: number): PlayerStatus {
  switch (state) {
    case 0:
      return 'ended';
    case 1:
      return 'playing';
    case 2:
      return 'paused';
    case 3:
      return 'buffering';
    case -1:
      return desired?.autoplay ? 'loading' : 'idle';
    default:
      return 'idle'; // 5 = cued
  }
}

function emitMeta(p: YTPlayer): void {
  const d = p.getVideoData();
  if (!d) return;
  events?.onMeta({ videoId: d.video_id || undefined, title: d.title || undefined, channel: d.author || undefined, isLive: d.isLive });
}

function apply(p: YTPlayer, source: MusicSource, autoplay: boolean): void {
  loadedKey = sourceKey(source);
  if (source.kind === 'video') {
    seekToVideoId = null;
    if (autoplay) p.loadVideoById(source.videoId);
    else p.cueVideoById(source.videoId);
  } else {
    seekToVideoId = source.videoId ?? null;
    const args: YTPlaylistArgs = { list: source.listId, listType: 'playlist' };
    if (autoplay) p.loadPlaylist(args);
    else p.cuePlaylist(args);
  }
  if (autoplay) events?.onStatus('loading');
}

function ensurePlayer(): Promise<YTPlayer> {
  if (player) return Promise.resolve(player);
  creating ??= loadYouTubeApi()
    .then(
      (YT) =>
        new Promise<YTPlayer>((resolve) => {
          new YT.Player(mount(), {
            host: PLAYER_HOST,
            width: 1,
            height: 1,
            playerVars: { ...PLAYER_VARS, origin: window.location.origin },
            events: {
              onReady: (e) => {
                player = e.target;
                player.setVolume(volume);
                if (muted) player.mute();
                if (desired) apply(player, desired.source, desired.autoplay);
                resolve(player);
              },
              onStateChange: (e) => {
                const p = e.target;
                if (seekToVideoId && (e.data === 1 || e.data === 5 || e.data === 3)) {
                  const idx = p.getPlaylist()?.indexOf(seekToVideoId) ?? -1;
                  seekToVideoId = null;
                  if (idx > 0 && e.data !== 5) p.playVideoAt(idx);
                }
                events?.onStatus(mapState(e.data));
                if (e.data === 1 || e.data === 3 || e.data === 5) emitMeta(p);
              },
              onError: (e) => events?.onError(e.data),
            },
          });
        }),
    )
    .catch((err: unknown) => {
      creating = null;
      events?.onError(-1);
      throw err;
    });
  return creating;
}

/** Load a source. autoplay=false only cues it (no sound until Play). */
export function load(source: MusicSource, autoplay: boolean): void {
  desired = { source, autoplay };
  if (player) apply(player, source, autoplay);
  else {
    if (autoplay) events?.onStatus('loading');
    ensurePlayer().catch(() => undefined);
  }
}

/** Create the player early (panel opened) with the source cued, so Play is instant. */
export function preload(source: MusicSource): void {
  if (player || creating) return;
  load(source, false);
}

export function play(source: MusicSource): void {
  if (player && loadedKey === sourceKey(source)) {
    desired = { source, autoplay: true };
    player.playVideo();
  } else load(source, true);
}

export function pause(): void {
  if (desired) desired = { ...desired, autoplay: false };
  player?.pauseVideo();
}

export function setVolume(v: number): void {
  volume = v;
  player?.setVolume(v);
}

export function setMuted(m: boolean): void {
  muted = m;
  if (m) player?.mute();
  else player?.unMute();
}

export function next(): void {
  player?.nextVideo();
}

export function prev(): void {
  player?.previousVideo();
}

/** Test helper: forget all module state. */
export function __resetForTests(): void {
  events = null;
  hostEl = null;
  apiPromise = null;
  creating = null;
  player = null;
  desired = null;
  loadedKey = null;
  seekToVideoId = null;
  volume = 60;
  muted = false;
}
