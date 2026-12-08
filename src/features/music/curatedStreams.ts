import type { MusicSource } from './types';

export interface CuratedStream {
  /** Short display name. */
  name: string;
  videoId: string;
  /** Full YouTube title (from oEmbed). */
  title: string;
  channel: string;
}

/**
 * Hand-picked 24/7 streams (PRD F2.1, R2). Easy to edit: each id was checked embeddable via
 * https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=ID&format=json (200 + title).
 * First entry is the default. If one gets removed, the player's onError advances to the next.
 */
export const CURATED_STREAMS: readonly CuratedStream[] = [
  { name: 'Lofi Girl', videoId: 'rFZHOHl-L8A', title: 'lofi hip hop radio 📚 beats to relax/study to', channel: 'Lofi Girl' },
  { name: 'Jazz Café', videoId: 'A8jDx9TLMQc', title: 'relaxing jazz music 🌹 cozy radio to study/chill to', channel: 'Lofi Girl' },
  { name: 'Synthwave Radio', videoId: '4xDzrJKXOOY', title: 'synthwave radio 🌌 beats to chill/game to', channel: 'Lofi Girl' },
  { name: 'Piano Radio', videoId: 'N0snMcR6aaA', title: 'relaxing piano radio 🎹 calm music to focus to', channel: 'Lofi Girl' },
  { name: 'Chill Guitar', videoId: 'E_XmwjgRLz8', title: 'chill guitar radio 🎸 music to study/relax to', channel: 'Lofi Girl' },
  { name: 'Gentle Rain', videoId: '-OekvEFm1lo', title: 'gentle rain ambience 🌧 cozy sound to chill to', channel: 'Lofi Girl' },
];

export const thumbnailUrl = (videoId: string) => `https://i.ytimg.com/vi/${videoId}/mqdefault.jpg`;

export function curatedToSource(stream: CuratedStream): MusicSource {
  return { kind: 'video', videoId: stream.videoId, title: stream.title, channel: stream.channel, isLive: true };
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
