/**
 * Web Audio engine for the ambient mixer (TECH_ARCHITECTURE §4.3, ADR-4). No React.
 *
 *   AudioContext
 *     └── masterGain ── destination
 *           ├── gain[rain]  ← AudioBufferSourceNode(loop) ...
 *           └── ...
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
  fetchFn?: (url: string) => Promise<Response>;
  /** Resolves a sound id to its URL. */
  resolveUrl: (id: string) => string;
  /** Extra attempts after a failed fetch/decode. */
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
  source: AudioBufferSourceNode | null;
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
  const fetchFn = opts.fetchFn ?? ((url: string) => fetch(url));
  const retries = opts.retries ?? 1;
  const retryDelayMs = opts.retryDelayMs ?? 800;
  const gestureTarget = opts.gestureTarget === undefined ? (typeof window !== 'undefined' ? window : null) : opts.gestureTarget;

  let ctx: AudioContext | null = null;
  let master: GainNode | null = null;
  const tracks = new Map<string, Track>();
  const buffers = new Map<string, AudioBuffer>();
  const pending = new Map<string, Promise<AudioBuffer | null>>();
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

  async function fetchAndDecode(id: string, c: AudioContext): Promise<AudioBuffer> {
    const res = await fetchFn(opts.resolveUrl(id));
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.arrayBuffer();
    return c.decodeAudioData(data);
  }

  /** Lazy-load a sound once; concurrent callers share the same promise. Failed loads are not cached. */
  function load(id: string): Promise<AudioBuffer | null> {
    const cached = buffers.get(id);
    if (cached) return Promise.resolve(cached);
    const inFlight = pending.get(id);
    if (inFlight) return inFlight;
    const c = ctx;
    if (!c) return Promise.resolve(null);

    listener.onLoading?.(id, true);
    listener.onError?.(id, null);
    const p = (async () => {
      let lastErr: unknown;
      for (let attempt = 0; attempt <= retries; attempt++) {
        if (attempt > 0) await sleep(retryDelayMs);
        try {
          const buf = await fetchAndDecode(id, c);
          buffers.set(id, buf);
          return buf;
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
      t = { gain, source: null };
      tracks.set(id, t);
    }
    return t;
  }

  function startSource(id: string, buf: AudioBuffer): void {
    const c = ctx;
    const want = desired?.sounds[id];
    if (!c || !want?.on) return;
    const t = getTrack(id, c);
    if (t.source) return;
    const src = c.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    src.connect(t.gain);
    src.start();
    t.source = src;
    t.gain.gain.setTargetAtTime(perceptualGain(want.volume), c.currentTime, RAMP_TIME_CONSTANT);
  }

  function stopSource(t: Track, c: AudioContext): void {
    const src = t.source;
    if (!src) return;
    t.source = null;
    t.gain.gain.setTargetAtTime(0, c.currentTime, RAMP_TIME_CONSTANT);
    src.onended = () => src.disconnect();
    try {
      src.stop(c.currentTime + STOP_DELAY_S);
    } catch {
      /* already stopped */
    }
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
        if (t?.source) {
          t.gain.gain.setTargetAtTime(perceptualGain(want.volume), c.currentTime, RAMP_TIME_CONSTANT);
          continue;
        }
        const buf = buffers.get(id);
        if (buf) startSource(id, buf);
        else void load(id).then((b) => b && startSource(id, b));
      } else if (t) {
        stopSource(t, c);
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
    isPlaying: (id: string) => !!tracks.get(id)?.source,
    isLoaded: (id: string) => buffers.has(id),
    trackGain: (id: string) => tracks.get(id)?.gain ?? null,
    get masterGain() {
      return master;
    },
    get gestureArmed() {
      return gestureArmed;
    },
    dispose() {
      disarmGesture();
      tracks.forEach((t) => ctx && stopSource(t, ctx));
      tracks.clear();
      void ctx?.close().catch(() => {});
      ctx = null;
      master = null;
    },
  };
}

export type AudioEngine = ReturnType<typeof createAudioEngine>;
