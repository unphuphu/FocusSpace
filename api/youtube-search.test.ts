import type { VercelRequest, VercelResponse } from '@vercel/node';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import handler, { decodeEntities, mapItems } from './youtube-search';

interface FakeRes {
  statusCode: number;
  body: unknown;
  headers: Record<string, string>;
}

function call(method: string, query: Record<string, string | string[]> = {}) {
  const out: FakeRes = { statusCode: 200, body: undefined, headers: {} };
  const res = {
    setHeader(k: string, v: string) {
      out.headers[k.toLowerCase()] = v;
      return res;
    },
    status(code: number) {
      out.statusCode = code;
      return res;
    },
    json(body: unknown) {
      out.body = body;
      return res;
    },
  };
  const req = { method, query } as unknown as VercelRequest;
  return handler(req, res as unknown as VercelResponse).then(() => out);
}

const jsonResponse = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

const upstreamItem = (id: string, title: string, live = 'none') => ({
  id: { kind: 'youtube#video', videoId: id },
  snippet: {
    title,
    channelTitle: 'Chan &amp; Co',
    liveBroadcastContent: live,
    thumbnails: { default: { url: `d/${id}` }, medium: { url: `m/${id}` } },
  },
});

describe('api/youtube-search', () => {
  const fetchMock = vi.fn<typeof fetch>();

  beforeEach(() => {
    vi.stubGlobal('fetch', fetchMock);
    vi.stubEnv('YOUTUBE_API_KEY', 'SECRET_KEY_123');
  });
  afterEach(() => {
    fetchMock.mockReset();
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it('405 for non-GET', async () => {
    const r = await call('POST', { q: 'lofi' });
    expect(r.statusCode).toBe(405);
    expect(r.headers.allow).toBe('GET');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it.each([[{}], [{ q: '' }], [{ q: ' a ' }], [{ q: 'x'.repeat(101) }]])('400 for invalid query %j', async (query) => {
    const r = await call('GET', query);
    expect(r.statusCode).toBe(400);
    expect(r.body).toEqual({ error: 'INVALID_QUERY' });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('500 when the key is not configured', async () => {
    vi.stubEnv('YOUTUBE_API_KEY', '');
    const r = await call('GET', { q: 'lofi' });
    expect(r.statusCode).toBe(500);
    expect(r.body).toEqual({ error: 'NOT_CONFIGURED' });
  });

  it('200 maps upstream items, decodes entities and sets cache header', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse(200, {
        items: [
          upstreamItem('aaaaaaaaaaa', 'Rock &amp; Roll &#39;Live&#39; &quot;HD&quot;', 'live'),
          upstreamItem('bbbbbbbbbbb', 'Plain'),
          { id: { kind: 'youtube#channel' }, snippet: { title: 'skip me' } },
        ],
      }),
    );
    const r = await call('GET', { q: '  rainy jazz ' });
    expect(r.statusCode).toBe(200);
    expect(r.headers['cache-control']).toBe('public, s-maxage=86400, stale-while-revalidate=3600');
    expect(r.body).toEqual({
      items: [
        { videoId: 'aaaaaaaaaaa', title: 'Rock & Roll \'Live\' "HD"', channel: 'Chan & Co', thumbnail: 'm/aaaaaaaaaaa', isLive: true },
        { videoId: 'bbbbbbbbbbb', title: 'Plain', channel: 'Chan & Co', thumbnail: 'm/bbbbbbbbbbb', isLive: false },
      ],
    });
    const url = new URL(String(fetchMock.mock.calls[0]![0]));
    expect(url.origin + url.pathname).toBe('https://www.googleapis.com/youtube/v3/search');
    expect(Object.fromEntries(url.searchParams)).toEqual({
      part: 'snippet',
      type: 'video',
      maxResults: '10',
      videoEmbeddable: 'true',
      safeSearch: 'moderate',
      q: 'rainy jazz',
      key: 'SECRET_KEY_123',
    });
  });

  it('uses the first value when q is repeated, and handles missing items', async () => {
    fetchMock.mockResolvedValue(jsonResponse(200, {}));
    const r = await call('GET', { q: ['lofi', 'other'] });
    expect(r.statusCode).toBe(200);
    expect(r.body).toEqual({ items: [] });
  });

  it('429 when upstream quota is exceeded', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse(403, { error: { code: 403, message: 'quota key=SECRET_KEY_123', errors: [{ reason: 'quotaExceeded' }] } }),
    );
    const r = await call('GET', { q: 'lofi' });
    expect(r.statusCode).toBe(429);
    expect(r.body).toEqual({ error: 'QUOTA_EXCEEDED' });
    expect(JSON.stringify(r)).not.toContain('SECRET_KEY_123');
  });

  it('502 for other 403s, 5xx, bad JSON and network errors — never leaking upstream details', async () => {
    fetchMock
      .mockResolvedValueOnce(jsonResponse(403, { error: { errors: [{ reason: 'forbidden' }] } }))
      .mockResolvedValueOnce(new Response('not json', { status: 403 }))
      .mockResolvedValueOnce(jsonResponse(500, { error: 'boom SECRET_KEY_123' }))
      .mockResolvedValueOnce(new Response('<html>', { status: 200 }))
      .mockRejectedValueOnce(new Error('ECONNRESET SECRET_KEY_123'));
    for (let i = 0; i < 5; i++) {
      const r = await call('GET', { q: 'lofi' });
      expect(r.statusCode).toBe(502);
      expect(r.body).toEqual({ error: 'UPSTREAM_ERROR' });
      expect(JSON.stringify(r)).not.toContain('SECRET');
    }
  });
});

describe('helpers', () => {
  it('decodeEntities handles named, decimal, hex and unknown entities', () => {
    expect(decodeEntities('a &lt;b&gt; &#x1F3B7; &#127929; &bogus; &apos;')).toBe("a <b> 🎷 🎹 &bogus; '");
  });

  it('mapItems falls back to default / ytimg thumbnails and caps at 10', () => {
    const items = Array.from({ length: 12 }, (_, i) => ({
      id: { videoId: `vid${String(i).padStart(8, '0')}` },
      snippet: { title: 't', thumbnails: i === 0 ? { default: { url: 'd' } } : undefined },
    }));
    const out = mapItems(items);
    expect(out).toHaveLength(10);
    expect(out[0]!.thumbnail).toBe('d');
    expect(out[1]!.thumbnail).toBe('https://i.ytimg.com/vi/vid00000001/mqdefault.jpg');
    expect(out[1]!.channel).toBe('');
  });
});
