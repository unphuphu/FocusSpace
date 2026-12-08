import type { SearchResult } from './types';

export const SEARCH_UNAVAILABLE = 'Search is temporarily unavailable — paste a YouTube link instead.';
export const SEARCH_ENDPOINT = '/api/youtube-search';
export const MIN_QUERY = 2;
export const MAX_QUERY = 100;

/** Lowercase, trim, collapse whitespace — so the CDN caches one URL per query (TECH §7). */
export function normalizeQuery(q: string): string {
  return q.trim().toLowerCase().replace(/\s+/g, ' ').slice(0, MAX_QUERY);
}

export class SearchError extends Error {
  constructor(
    message: string,
    readonly status?: number,
  ) {
    super(message);
    this.name = 'SearchError';
  }
}

function isResult(x: unknown): x is SearchResult {
  if (!x || typeof x !== 'object') return false;
  const o = x as Record<string, unknown>;
  return typeof o.videoId === 'string' && typeof o.title === 'string';
}

/**
 * GET /api/youtube-search?q=… — throws SearchError (user-facing message) on failure,
 * rethrows AbortError untouched so callers can ignore cancelled requests.
 */
export async function searchYoutube(query: string, signal?: AbortSignal): Promise<SearchResult[]> {
  const q = normalizeQuery(query);
  if (q.length < MIN_QUERY) throw new SearchError('Type at least 2 characters.');
  let res: Response;
  try {
    res = await fetch(`${SEARCH_ENDPOINT}?q=${encodeURIComponent(q)}`, { signal });
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') throw err;
    throw new SearchError(SEARCH_UNAVAILABLE);
  }
  if (!res.ok) throw new SearchError(SEARCH_UNAVAILABLE, res.status);
  let body: unknown;
  try {
    body = await res.json();
  } catch {
    throw new SearchError(SEARCH_UNAVAILABLE, res.status);
  }
  const items = (body as { items?: unknown }).items;
  if (!Array.isArray(items)) throw new SearchError(SEARCH_UNAVAILABLE, res.status);
  return items.filter(isResult).slice(0, 10).map((r) => ({
    videoId: r.videoId,
    title: r.title,
    channel: typeof r.channel === 'string' ? r.channel : '',
    thumbnail: typeof r.thumbnail === 'string' && r.thumbnail ? r.thumbnail : `https://i.ytimg.com/vi/${r.videoId}/mqdefault.jpg`,
    isLive: r.isLive === true,
  }));
}
