/** Short, soft two-note chime synthesized with Web Audio (no audio file). */

type AudioCtor = typeof AudioContext;
let ctx: AudioContext | null = null;

function getContext(): AudioContext | null {
  if (ctx) return ctx;
  const g = globalThis as unknown as { AudioContext?: AudioCtor; webkitAudioContext?: AudioCtor };
  const Ctor = g.AudioContext ?? g.webkitAudioContext;
  if (!Ctor) return null;
  try {
    ctx = new Ctor();
  } catch {
    return null;
  }
  return ctx;
}

/**
 * Create/resume the AudioContext from a user gesture (Start button) so the chime can
 * play later even if the browser's autoplay policy would otherwise block it.
 */
export function unlockAudio(): void {
  const c = getContext();
  if (c && c.state === 'suspended') void c.resume().catch(() => undefined);
}

/** E5 → A5, sine, gentle attack and ~1s exponential decay each. */
export function playChime(): void {
  const c = getContext();
  if (!c) return;
  try {
    if (c.state === 'suspended') void c.resume().catch(() => undefined);
    const t0 = c.currentTime + 0.02;
    const notes: Array<[freq: number, offset: number]> = [
      [659.25, 0],
      [880, 0.28],
    ];
    for (const [freq, offset] of notes) {
      const start = t0 + offset;
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(0.22, start + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 1.1);
      osc.connect(gain);
      gain.connect(c.destination);
      osc.start(start);
      osc.stop(start + 1.15);
    }
  } catch {
    /* audio is best-effort */
  }
}

/** Test helper: forget the cached AudioContext. */
export function __resetChimeForTests(): void {
  ctx = null;
}
