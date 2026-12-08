import { LoaderCircle } from 'lucide-react';
import { cn, Slider, Toggle } from '../../components/ui';
import { useAmbientStore } from './ambientStore';
import { ambientEngine } from './engineBinding';
import { useAmbientEngine } from './hooks';
import { PRESETS } from './presets';
import { SOUNDS, type SoundDef } from './sounds';

/** Create/resume the AudioContext — only ever from a user gesture (autoplay policy, iOS). */
const unlock = () => ambientEngine.unlock();

/** Body of the "Ambient Sounds" sheet (PRD F3, designs D4 / M3). */
export function AmbientPanel() {
  useAmbientEngine();
  return (
    <div className="flex flex-col gap-5" onPointerDownCapture={unlock} onKeyDownCapture={unlock}>
      <MasterRow />
      <PresetChips />
      <section aria-labelledby="ambient-sounds-label" className="flex flex-col gap-3">
        <h3 id="ambient-sounds-label" className="label-caps">
          Sounds
        </h3>
        <ul className="flex flex-col gap-2">
          {SOUNDS.map((s) => (
            <SoundRow key={s.id} sound={s} />
          ))}
        </ul>
      </section>
    </div>
  );
}

function MasterRow() {
  const master = useAmbientStore((s) => s.master);
  const muted = useAmbientStore((s) => s.muted);
  const setMaster = useAmbientStore((s) => s.setMaster);
  const setMuted = useAmbientStore((s) => s.setMuted);
  return (
    <div className="flex items-center gap-3 rounded-card border border-border bg-white/[0.03] py-1 pr-1 pl-4">
      <span className="shrink-0 text-sm font-medium">Master</span>
      <Slider label="Master volume" value={master} onChange={setMaster} showValue className="min-w-0 flex-1" />
      <span aria-hidden className="h-6 w-px shrink-0 bg-border" />
      <span className="shrink-0 text-sm font-medium text-text-muted">Mute all</span>
      <Toggle
        label="Mute all ambient sounds"
        checked={muted}
        onChange={(m) => {
          unlock();
          setMuted(m);
        }}
        className="-ml-2"
      />
    </div>
  );
}

function PresetChips() {
  const active = useAmbientStore((s) => s.activePreset);
  const applyPreset = useAmbientStore((s) => s.applyPreset);
  return (
    <section aria-labelledby="ambient-presets-label" className="flex flex-col gap-3">
      <h3 id="ambient-presets-label" className="label-caps">
        Presets
      </h3>
      <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 [scrollbar-width:none]">
        {PRESETS.map((p) => {
          const isActive = active === p.id;
          const Icon = p.icon;
          return (
            <button
              key={p.id}
              type="button"
              aria-pressed={isActive}
              onClick={() => {
                unlock();
                applyPreset(p.id);
              }}
              className={cn(
                'inline-flex h-11 shrink-0 items-center gap-2 rounded-full border px-4 text-sm font-medium whitespace-nowrap transition-colors',
                isActive
                  ? 'border-accent/40 bg-accent-soft text-accent'
                  : 'border-border bg-white/[0.04] text-text hover:border-border-strong',
              )}
            >
              <Icon aria-hidden className="size-4" />
              {p.label}
            </button>
          );
        })}
      </div>
    </section>
  );
}

function SoundRow({ sound }: { sound: SoundDef }) {
  const state = useAmbientStore((s) => s.sounds[sound.id]);
  const loading = useAmbientStore((s) => !!s.loading[sound.id]);
  const error = useAmbientStore((s) => s.errors[sound.id]);
  const setVolume = useAmbientStore((s) => s.setVolume);
  const setSoundOn = useAmbientStore((s) => s.setSoundOn);
  const Icon = sound.icon;
  const on = state.on;

  return (
    <li
      aria-busy={loading || undefined}
      className={cn(
        'flex min-h-16 items-center gap-3 rounded-card border py-2 pr-1 pl-3 transition-colors duration-300',
        on ? 'border-accent/25 bg-accent-faint' : 'border-border bg-white/[0.02]',
      )}
    >
      <span
        aria-hidden
        className={cn(
          'grid size-11 shrink-0 place-items-center rounded-full transition-colors duration-300',
          on ? 'bg-accent-soft text-accent' : 'bg-white/5 text-text-muted',
        )}
      >
        {loading ? <LoaderCircle className="size-5 animate-spin" /> : <Icon className="size-5" />}
      </span>
      <div className="min-w-0 flex-1">
        <div className={cn('flex items-center gap-2 text-sm font-medium', on ? 'text-text' : 'text-text-muted')}>
          <span className="truncate">{sound.label}</span>
          {loading && <span className="text-xs font-normal text-text-muted">Loading…</span>}
        </div>
        <Slider
          label={`${sound.label} volume`}
          value={state.volume}
          onChange={(v) => setVolume(sound.id, v)}
          disabled={!on}
          showValue
          className={cn('-mt-0.5', !on && 'opacity-70')}
        />
        {error && (
          <p role="alert" className="text-xs text-danger">
            Couldn’t load {sound.label}. Toggle on to retry.
          </p>
        )}
      </div>
      <Toggle
        label={sound.label}
        checked={on}
        onChange={(next) => {
          unlock();
          setSoundOn(sound.id, next);
        }}
      />
    </li>
  );
}
