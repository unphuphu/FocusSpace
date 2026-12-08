import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as yt from './youtubePlayer';
import type { YTNamespace, YTPlayer } from './youtubePlayer';

/** Fake YT.Player — we never touch the real iframe. */
type Opts = ConstructorParameters<YTNamespace['Player']>[1];
type FakeApi = Record<string, ReturnType<typeof vi.fn>> & YTPlayer;

function makeFakeYT() {
  const instances: Array<{ el: HTMLElement; opts: Opts; api: FakeApi }> = [];
  class Player {
    constructor(el: HTMLElement, opts: Opts) {
      const api = {
        playVideo: vi.fn(),
        pauseVideo: vi.fn(),
        loadVideoById: vi.fn(),
        cueVideoById: vi.fn(),
        loadPlaylist: vi.fn(),
        cuePlaylist: vi.fn(),
        nextVideo: vi.fn(),
        previousVideo: vi.fn(),
        playVideoAt: vi.fn(),
        getPlaylist: vi.fn(() => ['v1aaaaaaaaa', 'v2bbbbbbbbb']),
        setVolume: vi.fn(),
        mute: vi.fn(),
        unMute: vi.fn(),
        getVideoData: vi.fn(() => ({ video_id: 'v1aaaaaaaaa', title: 'Title', author: 'Chan', isLive: true })),
      };
      Object.assign(this, api);
      instances.push({ el, opts, api: api as unknown as FakeApi });
    }
  }
  return { YT: { Player } as unknown as YTNamespace, instances };
}

const flush = () => new Promise((r) => setTimeout(r, 0));
const video = { kind: 'video', videoId: 'v1aaaaaaaaa' } as const;
const playlist = { kind: 'playlist', listId: 'PLlistlistlist', videoId: 'v2bbbbbbbbb' } as const;
const events = { onStatus: vi.fn(), onMeta: vi.fn(), onError: vi.fn() };

beforeEach(() => {
  yt.__resetForTests();
  yt.setPlayerEvents(events);
  vi.clearAllMocks();
});
afterEach(() => {
  delete window.YT;
  delete window.onYouTubeIframeAPIReady;
  document.head.querySelectorAll('script').forEach((s) => s.remove());
  document.body.innerHTML = '';
});

async function ready(fake = makeFakeYT()) {
  window.YT = fake.YT;
  const host = document.createElement('div');
  document.body.appendChild(host);
  yt.attachHost(host);
  return { fake, host };
}

describe('loadYouTubeApi', () => {
  it('injects the iframe_api script once and resolves on ready', async () => {
    const prev = vi.fn();
    window.onYouTubeIframeAPIReady = prev;
    const p1 = yt.loadYouTubeApi();
    const p2 = yt.loadYouTubeApi();
    expect(p1).toBe(p2);
    const scripts = document.head.querySelectorAll(`script[src="${yt.API_SRC}"]`);
    expect(scripts).toHaveLength(1);
    const fake = makeFakeYT();
    window.YT = fake.YT;
    window.onYouTubeIframeAPIReady!();
    await expect(p1).resolves.toBe(fake.YT);
    expect(prev).toHaveBeenCalled();
  });

  it('can retry after a script error and reports -1 to the store', async () => {
    yt.load(video, true);
    const script = document.head.querySelector('script')!;
    script.dispatchEvent(new Event('error'));
    await flush();
    expect(events.onError).toHaveBeenCalledWith(-1);
    expect(document.head.querySelector('script')).toBeNull();
    void yt.loadYouTubeApi();
    expect(document.head.querySelectorAll('script')).toHaveLength(1);
  });

  it('does not inject anything until needed', () => {
    expect(document.head.querySelector('script')).toBeNull();
  });
});

describe('player wrapper', () => {
  it('creates a nocookie player inside the host with the right vars and applies volume on ready', async () => {
    const { fake, host } = await ready();
    yt.setVolume(30);
    yt.setMuted(true);
    yt.preload(video);
    await flush();
    const inst = fake.instances[0]!;
    expect(host.contains(inst.el)).toBe(true);
    expect(inst.opts.host).toBe('https://www.youtube-nocookie.com');
    expect(inst.opts.playerVars).toMatchObject({ controls: 0, playsinline: 1, rel: 0, modestbranding: 1, disablekb: 1 });
    inst.opts.events.onReady({ target: inst.api, data: undefined });
    expect(inst.api.setVolume).toHaveBeenCalledWith(30);
    expect(inst.api.mute).toHaveBeenCalled();
    expect(inst.api.cueVideoById).toHaveBeenCalledWith('v1aaaaaaaaa');
    expect(inst.api.loadVideoById).not.toHaveBeenCalled();
    // second preload is a no-op
    yt.preload(video);
    expect(fake.instances).toHaveLength(1);
  });

  it('play() resumes the loaded source, or loads a new one', async () => {
    const { fake } = await ready();
    yt.play(video);
    expect(events.onStatus).toHaveBeenCalledWith('loading');
    await flush();
    const inst = fake.instances[0]!;
    inst.opts.events.onReady({ target: inst.api, data: undefined });
    expect(inst.api.loadVideoById).toHaveBeenCalledWith('v1aaaaaaaaa');
    yt.pause();
    expect(inst.api.pauseVideo).toHaveBeenCalled();
    yt.play(video);
    expect(inst.api.playVideo).toHaveBeenCalledOnce();
    yt.play(playlist);
    expect(inst.api.loadPlaylist).toHaveBeenCalledWith({ list: 'PLlistlistlist', listType: 'playlist' });
    yt.load({ kind: 'playlist', listId: 'PLother12345' }, false);
    expect(inst.api.cuePlaylist).toHaveBeenCalled();
    yt.next();
    yt.prev();
    expect(inst.api.nextVideo).toHaveBeenCalled();
    expect(inst.api.previousVideo).toHaveBeenCalled();
    yt.setVolume(10);
    yt.setMuted(false);
    expect(inst.api.setVolume).toHaveBeenLastCalledWith(10);
    expect(inst.api.unMute).toHaveBeenCalled();
  });

  it('forwards state, meta and errors; seeks to the requested playlist video', async () => {
    const { fake } = await ready();
    yt.load(playlist, true);
    await flush();
    const inst = fake.instances[0]!;
    inst.opts.events.onReady({ target: inst.api, data: undefined });
    const state = (data: number) => inst.opts.events.onStateChange({ target: inst.api, data });
    state(-1);
    expect(events.onStatus).toHaveBeenLastCalledWith('loading');
    state(3);
    expect(inst.api.playVideoAt).toHaveBeenCalledWith(1);
    expect(events.onStatus).toHaveBeenLastCalledWith('buffering');
    state(1);
    expect(inst.api.playVideoAt).toHaveBeenCalledOnce();
    expect(events.onStatus).toHaveBeenLastCalledWith('playing');
    expect(events.onMeta).toHaveBeenLastCalledWith({ videoId: 'v1aaaaaaaaa', title: 'Title', channel: 'Chan', isLive: true });
    state(2);
    expect(events.onStatus).toHaveBeenLastCalledWith('paused');
    state(0);
    expect(events.onStatus).toHaveBeenLastCalledWith('ended');
    state(5);
    expect(events.onStatus).toHaveBeenLastCalledWith('idle');
    yt.pause();
    state(-1);
    expect(events.onStatus).toHaveBeenLastCalledWith('idle');
    inst.opts.events.onError({ target: inst.api, data: 150 });
    expect(events.onError).toHaveBeenCalledWith(150);
  });

  it('falls back to document.body when no host is attached', async () => {
    const fake = makeFakeYT();
    window.YT = fake.YT;
    const host = document.createElement('div');
    const detach = yt.attachHost(host);
    detach();
    yt.preload(video);
    await flush();
    expect(fake.instances[0]!.el.parentElement).toBe(document.body);
  });
});
