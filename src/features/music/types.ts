/** A playable YouTube source (TECH_ARCHITECTURE §4.2). `channel`/`isLive` are optional display metadata. */
export type MusicSource =
  | { kind: 'video'; videoId: string; title?: string; channel?: string; isLive?: boolean }
  | { kind: 'playlist'; listId: string; videoId?: string; title?: string; channel?: string; isLive?: boolean };

export type PlayerStatus = 'idle' | 'loading' | 'playing' | 'paused' | 'buffering' | 'ended';

export interface SearchResult {
  videoId: string;
  title: string;
  channel: string;
  thumbnail: string;
  isLive: boolean;
}
