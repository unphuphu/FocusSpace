import type { MusicSource } from './types';

const VIDEO_ID = /^[A-Za-z0-9_-]{11}$/;
const LIST_ID = /^[A-Za-z0-9_-]{10,64}$/;
const YT_HOSTS = new Set(['youtube.com', 'youtube-nocookie.com', 'youtu.be']);
/** Path prefixes whose next segment is the video id. */
const ID_PATHS = new Set(['live', 'shorts', 'embed', 'v', 'e']);

const validId = (id: string | null | undefined): id is string => !!id && VIDEO_ID.test(id);

function toUrl(input: string): URL | null {
  const withScheme = /^[a-z][a-z0-9+.-]*:\/\//i.test(input) ? input : `https://${input}`;
  try {
    const url = new URL(withScheme);
    return url.protocol === 'https:' || url.protocol === 'http:' ? url : null;
  } catch {
    return null;
  }
}

/**
 * Parses anything a user might paste (video/short/live/embed/playlist URLs on youtube.com,
 * m./music./www. subdomains, youtu.be, or a bare 11-char id) into a MusicSource.
 * Returns null for other hosts or garbage. Pure.
 */
export function parseYoutubeUrl(input: string): MusicSource | null {
  const raw = input.trim();
  if (!raw) return null;
  if (VIDEO_ID.test(raw)) return { kind: 'video', videoId: raw };
  if (/\s/.test(raw)) return null;

  const url = toUrl(raw);
  if (!url) return null;
  const host = url.hostname.toLowerCase().replace(/^(www|m|music)\./, '');
  if (!YT_HOSTS.has(host)) return null;

  const segments = url.pathname.split('/').filter(Boolean);
  let videoId: string | undefined;
  if (host === 'youtu.be') {
    videoId = segments[0];
  } else if (segments[0] === 'watch') {
    videoId = url.searchParams.get('v') ?? undefined;
  } else if (segments[0] && ID_PATHS.has(segments[0])) {
    videoId = segments[1];
  }
  if (videoId === 'videoseries') videoId = undefined;
  if (videoId !== undefined && !validId(videoId)) return null;

  const list = url.searchParams.get('list');
  // Auto-generated mixes ("RD…") can't be loaded as playlists by the IFrame API → play the video.
  const usableList = list && LIST_ID.test(list) && !(list.startsWith('RD') && videoId) ? list : null;
  if (usableList) {
    return videoId ? { kind: 'playlist', listId: usableList, videoId } : { kind: 'playlist', listId: usableList };
  }
  return videoId ? { kind: 'video', videoId } : null;
}
