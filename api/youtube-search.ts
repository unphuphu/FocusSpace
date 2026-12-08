/**
 * GET /api/youtube-search?q=<query>  (TECH_ARCHITECTURE §7)
 * Proxies YouTube Data API v3 search so the key never reaches the browser.
 * Env: YOUTUBE_API_KEY.
 */
import type { VercelRequest, VercelResponse } from '@vercel/node';

export interface SearchItem {
  videoId: string;
  title: string;
  channel: string;
  thumbnail: string;
  isLive: boolean;
}

interface UpstreamItem {
  id?: { videoId?: string };
  snippet?: {
    title?: string;
    channelTitle?: string;
    liveBroadcastContent?: string;
    thumbnails?: Record<string, { url?: string } | undefined>;
  };
}

const UPSTREAM = 'https://www.googleapis.com/youtube/v3/search';
const CACHE = 'public, s-maxage=86400, stale-while-revalidate=3600';
const QUOTA_REASONS = new Set(['quotaExceeded', 'dailyLimitExceeded']);

const NAMED: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };

/** YouTube returns HTML-escaped titles ("Rock &amp; Roll", "&#39;"). */
export function decodeEntities(s: string): string {
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e: string) => {
    if (e[0] === '#') {
      const code = e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return Number.isFinite(code) && code >= 0 && code <= 0x10ffff ? String.fromCodePoint(code) : m;
    }
    return NAMED[e.toLowerCase()] ?? m;
  });
}

export function mapItems(items: UpstreamItem[]): SearchItem[] {
  const out: SearchItem[] = [];
  for (const it of items) {
    const videoId = it.id?.videoId;
    const sn = it.snippet;
    if (!videoId || !sn) continue;
    const t = sn.thumbnails ?? {};
    out.push({
      videoId,
      title: decodeEntities(sn.title ?? ''),
      channel: decodeEntities(sn.channelTitle ?? ''),
      thumbnail: t.medium?.url ?? t.default?.url ?? `https://i.ytimg.com/vi/${videoId}/mqdefault.jpg`,
      isLive: sn.liveBroadcastContent === 'live',
    });
  }
  return out.slice(0, 10);
}

async function isQuotaError(res: Response): Promise<boolean> {
  try {
    const body = (await res.json()) as { error?: { errors?: Array<{ reason?: string }> } };
    return !!body.error?.errors?.some((e) => !!e.reason && QUOTA_REASONS.has(e.reason));
  } catch {
    return false;
  }
}

export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    res.status(405).json({ error: 'METHOD_NOT_ALLOWED' });
    return;
  }

  const raw = req.query?.q;
  const q = (Array.isArray(raw) ? raw[0] : raw)?.trim() ?? '';
  if (q.length < 2 || q.length > 100) {
    res.status(400).json({ error: 'INVALID_QUERY' });
    return;
  }

  const key = process.env.YOUTUBE_API_KEY;
  if (!key) {
    res.status(500).json({ error: 'NOT_CONFIGURED' });
    return;
  }

  const params = new URLSearchParams({
    part: 'snippet',
    type: 'video',
    maxResults: '10',
    videoEmbeddable: 'true',
    safeSearch: 'moderate',
    q,
    key,
  });

  try {
    const upstream = await fetch(`${UPSTREAM}?${params.toString()}`, { headers: { Accept: 'application/json' } });
    if (!upstream.ok) {
      if (upstream.status === 403 && (await isQuotaError(upstream))) {
        res.status(429).json({ error: 'QUOTA_EXCEEDED' });
        return;
      }
      res.status(502).json({ error: 'UPSTREAM_ERROR' });
      return;
    }
    const data = (await upstream.json()) as { items?: UpstreamItem[] };
    const items = mapItems(Array.isArray(data.items) ? data.items : []);
    res.setHeader('Cache-Control', CACHE);
    res.status(200).json({ items });
  } catch {
    res.status(502).json({ error: 'UPSTREAM_ERROR' });
  }
}
