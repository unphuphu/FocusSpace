/**
 * Web Audio engine for the ambient mixer (TECH_ARCHITECTURE §4.3, ADR-4). No React.
 *
 *   AudioContext
 *     └── masterGain ── destination
 *           ├── gain[rain]  ← MediaElementSource ← <audio loop src="rain.mp3">
 *           └── ...
 *
 * Sounds are streamed by `<audio>` elements (like the reference site), not decoded into
 * AudioBuffers: the source files are long, full-quality MP3s (up to 10 min) and decoding
 * them would need hundreds of MB of RAM. Volume still goes through Web Audio GainNodes,
 * because `HTMLMediaElement.volume` is read-only on iOS.
 *
 * The engine is declarative: callers hand it the desired mix with `apply()` and it
 * diffs against what is playing. The AudioContext is only created/resumed from
 * `unlock()`, which must run inside a user gesture (autoplay policy, iOS).
 */

export type MixTrack = { on: boolean; volume: number };
export interface MixState {
  sounds: Record<string, MixTrack>;
  /** 0–100 */
  master: number;
  muted: boolean;
}

export interface EngineListener {
  onLoading?: (id: string, loading: boolean) => void;
  /** `null` clears a previous error. */
  onError?: (id: string, message: string | null) => void;
}

export interface EngineOptions {
  createContext?: () => AudioContext;
  /** Creates the streaming element for a URL. Default: `new Audio(url)`. */
  createMedia?: (url: string) => HTMLAudioElement;
  /** Resolves a sound id to its URL. */
  resolveUrl: (id: string) => string;
  /** Extra attempts after a failed load. */
  retries?: number;
  retryDelayMs?: number;
  /** Event target for the one-shot "first gesture" unlock listener. */
  gestureTarget?: Pick<EventTarget, 'addEventListener' | 'removeEventListener'> | null;
}

/** Time constant for `setTargetAtTime` (seconds): smooth, click-free changes. */
export const RAMP_TIME_CONSTANT = 0.05;
const STOP_DELAY_S = 0.3;
const GESTURE_EVENTS = ['pointerdown', 'pointerup', 'touchend', 'keydown'] as const;

const clamp01 = (v: number) => (Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : 0);

/** Perceptual curve: slider value 0–100 → gain v² (v in 0..1). */
export function perceptualGain(volume: number): number {
  const v = clamp01(volume / 100);
  return v * v;
}

/** Gain applied on the master bus. Mute-all ≡ master 0. */
export function masterGainValue(master: number, muted: boolean): number {
  return muted ? 0 : perceptualGain(master);
}

/** Effective output gain of one track = track × master (both perceptual). */
export function effectiveGain(track: MixTrack, master: number, muted: boolean): number {
  return track.on ? perceptualGain(track.volume) * masterGainValue(master, muted) : 0;
}

interface Track {
  gain: GainNode;
  playing: boolean;
  stopTimer: ReturnType<typeof setTimeout> | null;
}

interface Media {
  el: HTMLAudioElement;
  /** MediaElementSource can only be created once per element; made on first play. */
  node: MediaElementAudioSourceNode | null;
}

function defaultMedia(url: string): HTMLAudioElement {
  const el = new Audio();
  el.preload = 'auto';
  el.src = url;
  return el;
}

function defaultContext(): AudioContext {
  const Ctor =
    globalThis.AudioContext ?? (globalThis as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) throw new Error('Web Audio API not supported');
  return new Ctor();
}

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

export function createAudioEngine(opts: EngineOptions) {
  const createContext = opts.createContext ?? defaultContext;
  const createMedia = opts.createMedia ?? defaultMedia;
  const retries = opts.retries ?? 1;
  const retryDelayMs = opts.retryDelayMs ?? 800;
  const gestureTarget = opts.gestureTarget === undefined ? (typeof window !== 'undefined' ? window : null) : opts.gestureTarget;

  let ctx: AudioContext | null = null;
  let master: GainNode | null = null;
  const tracks = new Map<string, Track>();
  const media = new Map<string, Media>();
  const pending = new Map<string, Promise<Media | null>>();
  let desired: MixState | null = null;
  let listener: EngineListener = {};
  let gestureArmed = false;

  const anyOn = (s: MixState | null) => !!s && Object.values(s.sounds).some((t) => t.on);

  function ensureContext(): AudioContext | null {
    if (ctx) return ctx;
    try {
      ctx = createContext();
    } catch {
      return null;
    }
    master = ctx.createGain();
    master.gain.value = desired ? masterGainValue(desired.master, desired.muted) : 0;
    master.connect(ctx.destination);
    return ctx;
  }

  /** Create/resume the context. Call from a user gesture handler. */
  function unlock(): void {
    const c = ensureContext();
    if (!c) return;
    if (c.state === 'suspended' && anyOn(desired)) {
      void c
        .resume()
        .then(() => {
          if (c.state === 'running') disarmGesture();
        })
        .catch(() => {});
    } else {
      disarmGesture();
    }
    if (desired) apply(desired);
  }

  const onGesture = () => unlock();

  function armGesture(): void {
    if (gestureArmed || !gestureTarget) return;
    gestureArmed = true;
    GESTURE_EVENTS.forEach((e) => gestureTarget.addEventListener(e, onGesture, true));
  }

  function disarmGesture(): void {
    if (!gestureArmed || !gestureTarget) return;
    gestureArmed = false;
    GESTURE_EVENTS.forEach((e) => gestureTarget.removeEventListener(e, onGesture, true));
  }

  /** Resolves once the element can play through, rejects on a media error. */
  function waitReady(el: HTMLAudioElement): Promise<void> {
    return new Promise((resolve, reject) => {
      const done = (fn: () => void) => {
        el.removeEventListener('canplaythrough', onReady);
        el.removeEventListener('canplay', onReady);
        el.removeEventListener('error', onError);
        fn();
      };
      const onReady = () => done(resolve);
      const onError = () => done(() => reject(new Error(el.error?.message || 'Failed to load sound')));
      el.addEventListener('canplaythrough', onReady);
      el.addEventListener('canplay', onReady);
      el.addEventListener('error', onError);
      if (el.readyState >= 3) onReady();
    });
  }

  /** Lazy-load a sound once; concurrent callers share the same promise. Failed loads are not cached. */
  function load(id: string): Promise<Media | null> {
    const cached = media.get(id);
    if (cached) return Promise.resolve(cached);
    const inFlight = pending.get(id);
    if (inFlight) return inFlight;
    if (!ctx) return Promise.resolve(null);

    listener.onLoading?.(id, true);
    listener.onError?.(id, null);
    const p = (async () => {
      let lastErr: unknown;
      for (let attempt = 0; attempt <= retries; attempt++) {
        if (attempt > 0) await sleep(retryDelayMs);
        try {
          const el = createMedia(opts.resolveUrl(id));
          el.loop = true;
          await waitReady(el);
          const m: Media = { el, node: null };
          media.set(id, m);
          return m;
        } catch (e) {
          lastErr = e;
        }
      }
      listener.onError?.(id, lastErr instanceof Error ? lastErr.message : 'Failed to load sound');
      return null;
    })().finally(() => {
      pending.delete(id);
      listener.onLoading?.(id, false);
    });
    pending.set(id, p);
    return p;
  }

  function getTrack(id: string, c: AudioContext): Track {
    let t = tracks.get(id);
    if (!t) {
      const gain = c.createGain();
      gain.gain.value = 0;
      gain.connect(master!);
      t = { gain, playing: false, stopTimer: null };
      tracks.set(id, t);
    }
    return t;
  }

  function startSource(id: string, m: Media): void {
    const c = ctx;
    const want = desired?.sounds[id];
    if (!c || !want?.on) return;
    const t = getTrack(id, c);
    if (t.playing) return;
    if (t.stopTimer) {
      clearTimeout(t.stopTimer);
      t.stopTimer = null;
    }
    if (!m.node) {
      m.node = c.createMediaElementSource(m.el);
      m.node.connect(t.gain);
    }
    t.playing = true;
    // play() may reject (autoplay) or be missing a promise on old engines; never throw.
    void Promise.resolve()
      .then(() => m.el.play())
      .catch(() => {});
    t.gain.gain.setTargetAtTime(perceptualGain(want.volume), c.currentTime, RAMP_TIME_CONSTANT);
  }

  function stopSource(id: string, t: Track, c: AudioContext): void {
    if (!t.playing) return;
    t.playing = false;
    t.gain.gain.setTargetAtTime(0, c.currentTime, RAMP_TIME_CONSTANT);
    if (t.stopTimer) clearTimeout(t.stopTimer);
    t.stopTimer = setTimeout(() => {
      t.stopTimer = null;
      if (!t.playing) media.get(id)?.el.pause();
    }, STOP_DELAY_S * 1000);
  }

  /** Bring the audio graph in line with `state`. Safe to call before unlock (it just remembers). */
  function apply(state: MixState): void {
    desired = state;
    const c = ctx;
    if (!c) {
      if (anyOn(state)) armGesture();
      return;
    }
    if (c.state === 'suspended' && anyOn(state)) armGesture();
    master!.gain.setTargetAtTime(masterGainValue(state.master, state.muted), c.currentTime, RAMP_TIME_CONSTANT);

    for (const [id, want] of Object.entries(state.sounds)) {
      const t = tracks.get(id);
      if (want.on) {
        if (t?.playing) {
          t.gain.gain.setTargetAtTime(perceptualGain(want.volume), c.currentTime, RAMP_TIME_CONSTANT);
          continue;
        }
        const m = media.get(id);
        if (m) startSource(id, m);
        else void load(id).then((x) => x && startSource(id, x));
      } else if (t) {
        stopSource(id, t, c);
      }
    }

    if (!anyOn(state)) {
      if (c.state === 'running') void c.suspend().catch(() => {});
    } else if (c.state === 'suspended') {
      void c.resume().catch(() => {});
    }
  }

  return {
    unlock,
    apply,
    load,
    setListener(l: EngineListener) {
      listener = l;
    },
    /** Test/debug helpers. */
    get context() {
      return ctx;
    },
    isPlaying: (id: string) => !!tracks.get(id)?.playing,
    isLoaded: (id: string) => media.has(id),
    mediaElement: (id: string) => media.get(id)?.el ?? null,
    trackGain: (id: string) => tracks.get(id)?.gain ?? null,
    get masterGain() {
      return master;
    },
    get gestureArmed() {
      return gestureArmed;
    },
    dispose() {
      disarmGesture();
      tracks.forEach((t) => t.stopTimer && clearTimeout(t.stopTimer));
      tracks.clear();
      media.forEach((m) => {
        m.el.pause();
        m.node?.disconnect();
      });
      media.clear();
      void ctx?.close().catch(() => {});
      ctx = null;
      master = null;
    },
  };
}

export type AudioEngine = ReturnType<typeof createAudioEngine>;
