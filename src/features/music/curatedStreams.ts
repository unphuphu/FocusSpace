import type { MusicSource } from './types';

export interface CuratedStream {
  /** Short display name. */
  name: string;
  videoId: string;
  /** Full YouTube title (from oEmbed). */
  title: string;
  channel: string;
  /** 24/7 live stream (shows the LIVE badge) vs. a regular video that ends. */
  isLive: boolean;
}

/**
 * Default list (PRD F2.1, R2) — the same videos as the reference site vibe-space-studio
 * (owner's request, 2026-12-09). Each id was checked embeddable via
 * https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=ID&format=json (200 + title).
 * First entry is the default. These are regular videos, not live streams: when one ends the
 * player moves on to the next; if one gets removed, onError advances to the next.
 */
export const CURATED_STREAMS: readonly CuratedStream[] = [
  { name: '1 A.M Study Session', videoId: 'lTRiuFIWV54', title: '1 A.M Study Session 📚 [lofi hip hop]', channel: 'Lofi Girl', isLive: false },
  { name: '2 A.M Study Session', videoId: 'wAPCSnAhhC8', title: '2 A.M Study Session 📚 [lofi hip hop]', channel: 'Lofi Girl', isLive: false },
  {
    name: 'Cozy Coffee Shop Jazz',
    videoId: 'NJuSStkIZBg',
    title: 'Rainy Jazz Cafe - Slow Jazz Music in Coffee Shop Ambience for Work, Study and Relaxation',
    channel: 'Coffee Shop Vibes',
    isLive: false,
  },
  { name: 'Jazz × Lofi Hip Hop', videoId: '-R0UYHS8A_A', title: 'Afternoon Jazz 🎷 [jazz lofi]', channel: 'Lofi Girl', isLive: false },
  {
    name: 'Rainy Day Jazz Café',
    videoId: 'c0_ejQQcrwI',
    title: 'Rainy Night Coffee Shop Ambience with Relaxing Jazz Music and Rain Sounds - 8 Hours',
    channel: 'Calmed By Nature',
    isLive: false,
  },
  {
    name: 'Meditation - Monoman',
    videoId: 'FjHGZj2IjBk',
    title: 'Meditation - Monoman .beautiful comment section peaceful relaxing soothing [Study Sleep Relax 💖]',
    channel: 'MONOMAN',
    isLive: false,
  },
];

/** Streams from the previous default list; a saved source pointing at one is reset to the new default. */
export const RETIRED_CURATED_IDS: ReadonlySet<string> = new Set([
  'rFZHOHl-L8A',
  'A8jDx9TLMQc',
  '4xDzrJKXOOY',
  'N0snMcR6aaA',
  'E_XmwjgRLz8',
  '-OekvEFm1lo',
]);

export const thumbnailUrl = (videoId: string) => `https://i.ytimg.com/vi/${videoId}/mqdefault.jpg`;

export function curatedToSource(stream: CuratedStream): MusicSource {
  return { kind: 'video', videoId: stream.videoId, title: stream.title, channel: stream.channel, isLive: stream.isLive };
}

export function defaultSource(): MusicSource {
  return curatedToSource(CURATED_STREAMS[0]!);
}

/** Index in CURATED_STREAMS, or -1 when the source isn't a curated stream. */
export function curatedIndex(source: MusicSource | null | undefined): number {
  if (!source || source.kind !== 'video') return -1;
  return CURATED_STREAMS.findIndex((s) => s.videoId === source.videoId);
}

/** Next (+1) / previous (-1) curated stream, wrapping around. */
export function adjacentCurated(index: number, dir: 1 | -1): CuratedStream {
  const n = CURATED_STREAMS.length;
  return CURATED_STREAMS[(((index + dir) % n) + n) % n]!;
}
