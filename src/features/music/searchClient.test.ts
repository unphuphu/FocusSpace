import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { normalizeQuery, searchYoutube, SEARCH_UNAVAILABLE, SearchError } from './searchClient';

const fetchMock = vi.fn<typeof fetch>();
const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status });

beforeEach(() => vi.stubGlobal('fetch', fetchMock));
afterEach(() => {
  fetchMock.mockReset();
  vi.unstubAllGlobals();
});

describe('normalizeQuery', () => {
  it('trims, lowercases and collapses whitespace', () => {
    expect(normalizeQuery('  Rainy   JAZZ\t Café \n')).toBe('rainy jazz café');
    expect(normalizeQuery('a'.repeat(150))).toHaveLength(100);
  });
});

describe('searchYoutube', () => {
  it('calls the API with the normalised query and maps results', async () => {
    fetchMock.mockResolvedValue(
      json(200, {
        items: [
          { videoId: 'aaaaaaaaaaa', title: 'A', channel: 'C', thumbnail: 't', isLive: true },
          { videoId: 'bbbbbbbbbbb', title: 'B' },
          { nope: true },
        ],
      }),
    );
    const results = await searchYoutube('  Lofi  Beats ');
    expect(fetchMock.mock.calls[0]![0]).toBe('/api/youtube-search?q=lofi%20beats');
    expect(results).toEqual([
      { videoId: 'aaaaaaaaaaa', title: 'A', channel: 'C', thumbnail: 't', isLive: true },
      { videoId: 'bbbbbbbbbbb', title: 'B', channel: '', thumbnail: 'https://i.ytimg.com/vi/bbbbbbbbbbb/mqdefault.jpg', isLive: false },
    ]);
  });

  it('returns at most 10 results', async () => {
    const items = Array.from({ length: 15 }, (_, i) => ({ videoId: `v${i}`, title: `t${i}` }));
    fetchMock.mockResolvedValue(json(200, { items }));
    expect(await searchYoutube('lofi')).toHaveLength(10);
  });

  it('rejects too-short queries without a request', async () => {
    await expect(searchYoutube(' a ')).rejects.toBeInstanceOf(SearchError);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('shows the exact quota message on 429', async () => {
    fetchMock.mockResolvedValue(json(429, { error: 'QUOTA_EXCEEDED' }));
    await expect(searchYoutube('lofi')).rejects.toMatchObject({
      message: 'Search is temporarily unavailable — paste a YouTube link instead.',
      status: 429,
    });
  });

  it.each([
    ['502', () => json(502, { error: 'UPSTREAM_ERROR' })],
    ['bad json', () => new Response('<html>', { status: 200 })],
    ['missing items', () => json(200, {})],
  ])('falls back to the unavailable message on %s', async (_n, make) => {
    fetchMock.mockResolvedValue(make());
    await expect(searchYoutube('lofi')).rejects.toThrow(SEARCH_UNAVAILABLE);
  });

  it('maps network errors but rethrows aborts', async () => {
    fetchMock.mockRejectedValueOnce(new TypeError('Failed to fetch'));
    await expect(searchYoutube('lofi')).rejects.toThrow(SEARCH_UNAVAILABLE);
    fetchMock.mockRejectedValueOnce(new DOMException('aborted', 'AbortError'));
    await expect(searchYoutube('lofi')).rejects.toMatchObject({ name: 'AbortError' });
  });

  it('passes the abort signal through', async () => {
    fetchMock.mockResolvedValue(json(200, { items: [] }));
    const ctrl = new AbortController();
    await searchYoutube('lofi', ctrl.signal);
    expect(fetchMock.mock.calls[0]![1]).toEqual({ signal: ctrl.signal });
  });
});
