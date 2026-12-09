import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  createAudioEngine,
  effectiveGain,
  masterGainValue,
  perceptualGain,
  RAMP_TIME_CONSTANT,
  type MixState,
} from './audioEngine';

/* ---------- minimal Web Audio mocks ---------- */
class FakeParam {
  value = 0;
  setTargetAtTime = vi.fn((v: number) => {
    this.value = v;
    return this;
  });
}
class FakeNode {
  connect = vi.fn();
  disconnect = vi.fn();
}
class FakeGain extends FakeNode {
  gain = new FakeParam();
}
/** Stand-in for <audio>: becomes ready (or errors) asynchronously. */
class FakeMedia extends EventTarget {
  loop = false;
  readyState = 0;
  error: { message: string } | null = null;
  play = vi.fn(async () => {});
  pause = vi.fn();
  constructor(
    public src: string,
    fail: string | null,
  ) {
    super();
    setTimeout(() => {
      if (fail !== null) {
        this.error = { message: fail };
        this.dispatchEvent(new Event('error'));
      } else {
        this.readyState = 4;
        this.dispatchEvent(new Event('canplaythrough'));
      }
    }, 0);
  }
}
class FakeCtx {
  state: 'running' | 'suspended' | 'closed' = 'running';
  currentTime = 1;
  destination = {};
  sources: FakeNode[] = [];
  createGain = () => new FakeGain();
  createMediaElementSource = vi.fn(() => {
    const s = new FakeNode();
    this.sources.push(s);
    return s;
  });
  resume = vi.fn(async () => {
    this.state = 'running';
  });
  suspend = vi.fn(async () => {
    this.state = 'suspended';
  });
  close = vi.fn(async () => {
    this.state = 'closed';
  });
}

const flush = async () => {
  for (let i = 0; i < 10; i++) await new Promise((r) => setTimeout(r, 0));
};

function mix(sounds: MixState['sounds'], master = 100, muted = false): MixState {
  return { sounds, master, muted };
}

function setup(failWith: () => string | null = () => null) {
  const ctx = new FakeCtx();
  const target = new EventTarget();
  const medias: FakeMedia[] = [];
  const createMedia = vi.fn((url: string) => {
    const m = new FakeMedia(url, failWith());
    medias.push(m);
    return m as unknown as HTMLAudioElement;
  });
  const createContext = vi.fn(() => ctx as unknown as AudioContext);
  const engine = createAudioEngine({
    createContext,
    createMedia,
    resolveUrl: (id) => `/sounds/${id}.mp3`,
    retries: 1,
    retryDelayMs: 0,
    gestureTarget: target,
  });
  const onLoading = vi.fn();
  const onError = vi.fn();
  engine.setListener({ onLoading, onError });
  return { ctx, target, createMedia, medias, createContext, engine, onLoading, onError };
}

describe('gain math', () => {
  it('uses a perceptual v² curve on 0–100 values', () => {
    expect(perceptualGain(0)).toBe(0);
    expect(perceptualGain(50)).toBeCloseTo(0.25);
    expect(perceptualGain(100)).toBe(1);
    expect(perceptualGain(150)).toBe(1);
    expect(perceptualGain(-10)).toBe(0);
    expect(perceptualGain(Number.NaN)).toBe(0);
  });

  it('effective volume = track × master, mute ≡ master 0', () => {
    expect(effectiveGain({ on: true, volume: 50 }, 100, false)).toBeCloseTo(0.25);
    expect(effectiveGain({ on: true, volume: 50 }, 50, false)).toBeCloseTo(0.0625);
    expect(effectiveGain({ on: true, volume: 100 }, 80, true)).toBe(0);
    expect(effectiveGain({ on: false, volume: 100 }, 100, false)).toBe(0);
    expect(masterGainValue(80, false)).toBeCloseTo(0.64);
    expect(masterGainValue(80, true)).toBe(0);
  });
});

describe('audioEngine', () => {
  let t: ReturnType<typeof setup>;
  beforeEach(() => {
    t = setup();
  });

  it('does not create the AudioContext before a gesture, then starts restored sounds on first pointerdown', async () => {
    t.engine.apply(mix({ rain: { on: true, volume: 100 } }));
    expect(t.createContext).not.toHaveBeenCalled();
    expect(t.engine.gestureArmed).toBe(true);

    t.target.dispatchEvent(new Event('pointerdown'));
    expect(t.createContext).toHaveBeenCalledTimes(1);
    await flush();
    expect(t.engine.isPlaying('rain')).toBe(true);
    expect(t.engine.gestureArmed).toBe(false);
    const el = t.medias[0]!;
    expect(el.loop).toBe(true);
    expect(el.play).toHaveBeenCalled();
    expect(t.ctx.sources[0]!.connect).toHaveBeenCalledWith(t.engine.trackGain('rain'));
  });

  it('resumes a suspended context on unlock when sounds are on', async () => {
    t.engine.unlock();
    t.ctx.state = 'suspended';
    t.engine.apply(mix({ rain: { on: true, volume: 50 } }));
    expect(t.ctx.resume).toHaveBeenCalled();
    t.ctx.state = 'suspended';
    t.engine.unlock();
    await flush();
    expect(t.ctx.state).toBe('running');
  });

  it('lazy-loads each sound once and reuses its element and source node', async () => {
    t.engine.unlock();
    t.engine.apply(mix({ rain: { on: true, volume: 50 }, wind: { on: false, volume: 50 } }));
    // concurrent request shares the in-flight promise
    void t.engine.load('rain');
    await flush();
    expect(t.createMedia).toHaveBeenCalledTimes(1);
    expect(t.createMedia).toHaveBeenCalledWith('/sounds/rain.mp3');
    expect(t.engine.isLoaded('wind')).toBe(false);
    expect(t.onLoading).toHaveBeenCalledWith('rain', true);
    expect(t.onLoading).toHaveBeenLastCalledWith('rain', false);

    t.engine.apply(mix({ rain: { on: false, volume: 50 } }));
    t.engine.apply(mix({ rain: { on: true, volume: 50 } }));
    await flush();
    expect(t.createMedia).toHaveBeenCalledTimes(1);
    // MediaElementSource may only be created once per element
    expect(t.ctx.createMediaElementSource).toHaveBeenCalledTimes(1);
    expect(t.medias[0]!.play).toHaveBeenCalledTimes(2);
  });

  it('returns null from load() before the context exists', async () => {
    await expect(t.engine.load('rain')).resolves.toBeNull();
    expect(t.createMedia).not.toHaveBeenCalled();
  });

  it('smoothly ramps track and master gains', async () => {
    t.engine.unlock();
    t.engine.apply(mix({ rain: { on: true, volume: 100 } }, 50));
    await flush();
    const g = t.engine.trackGain('rain') as unknown as FakeGain;
    expect(g.gain.setTargetAtTime).toHaveBeenLastCalledWith(1, 1, RAMP_TIME_CONSTANT);

    t.engine.apply(mix({ rain: { on: true, volume: 50 } }, 50));
    expect(g.gain.setTargetAtTime).toHaveBeenLastCalledWith(0.25, 1, RAMP_TIME_CONSTANT);
    const m = t.engine.masterGain as unknown as FakeGain;
    expect(m.gain.value).toBeCloseTo(0.25);

    t.engine.apply(mix({ rain: { on: true, volume: 50 } }, 50, true));
    expect(m.gain.value).toBe(0);
  });

  it('fades out and pauses when turned off, and suspends when nothing is on', async () => {
    vi.useFakeTimers();
    try {
      t.engine.unlock();
      t.engine.apply(mix({ rain: { on: true, volume: 80 } }));
      await vi.runAllTimersAsync();
      const el = t.medias[0]!;
      const g = t.engine.trackGain('rain') as unknown as FakeGain;
      t.engine.apply(mix({ rain: { on: false, volume: 80 } }));
      expect(g.gain.setTargetAtTime).toHaveBeenLastCalledWith(0, 1, RAMP_TIME_CONSTANT);
      expect(t.engine.isPlaying('rain')).toBe(false);
      expect(el.pause).not.toHaveBeenCalled();
      await vi.advanceTimersByTimeAsync(400);
      expect(el.pause).toHaveBeenCalled();
      expect(t.ctx.suspend).toHaveBeenCalled();
    } finally {
      vi.useRealTimers();
    }
  });

  it('does not pause a sound turned back on during the fade-out', async () => {
    vi.useFakeTimers();
    try {
      t.engine.unlock();
      t.engine.apply(mix({ rain: { on: true, volume: 80 } }));
      await vi.runAllTimersAsync();
      t.engine.apply(mix({ rain: { on: false, volume: 80 } }));
      t.engine.apply(mix({ rain: { on: true, volume: 80 } }));
      await vi.advanceTimersByTimeAsync(400);
      expect(t.medias[0]!.pause).not.toHaveBeenCalled();
      expect(t.engine.isPlaying('rain')).toBe(true);
    } finally {
      vi.useRealTimers();
    }
  });

  it('does not start a sound that was turned off while loading', async () => {
    t.engine.unlock();
    t.engine.apply(mix({ rain: { on: true, volume: 80 } }));
    t.engine.apply(mix({ rain: { on: false, volume: 80 } }));
    await flush();
    expect(t.engine.isLoaded('rain')).toBe(true);
    expect(t.engine.isPlaying('rain')).toBe(false);
  });

  it('retries a failed load, reports an error, and can load again later', async () => {
    let fail = true;
    t = setup(() => (fail ? 'offline' : null));
    t.engine.unlock();
    t.engine.apply(mix({ rain: { on: true, volume: 80 } }));
    await flush();
    expect(t.createMedia).toHaveBeenCalledTimes(2); // 1 try + 1 retry
    expect(t.onError).toHaveBeenLastCalledWith('rain', 'offline');
    expect(t.engine.isPlaying('rain')).toBe(false);

    fail = false;
    t.engine.apply(mix({ rain: { on: true, volume: 80 } }));
    await flush();
    expect(t.onError).toHaveBeenLastCalledWith('rain', null);
    expect(t.engine.isPlaying('rain')).toBe(true);
  });

  it('reports a media error without a message as a generic failure', async () => {
    t = setup(() => '');
    t.engine.unlock();
    t.engine.apply(mix({ rain: { on: true, volume: 80 } }));
    await flush();
    expect(t.onError).toHaveBeenLastCalledWith('rain', 'Failed to load sound');
  });

  it('is a no-op when Web Audio is unavailable', () => {
    const engine = createAudioEngine({
      createContext: () => {
        throw new Error('nope');
      },
      resolveUrl: (id) => id,
      gestureTarget: null,
    });
    expect(() => engine.unlock()).not.toThrow();
    expect(engine.context).toBeNull();
  });

  it('dispose stops everything and closes the context', async () => {
    t.engine.unlock();
    t.engine.apply(mix({ rain: { on: true, volume: 80 } }));
    await flush();
    t.engine.dispose();
    expect(t.medias[0]!.pause).toHaveBeenCalled();
    expect(t.ctx.sources[0]!.disconnect).toHaveBeenCalled();
    expect(t.ctx.close).toHaveBeenCalled();
    expect(t.engine.context).toBeNull();
  });
});
