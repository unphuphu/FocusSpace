import { useState, type FormEvent } from 'react';
import { Check } from 'lucide-react';
import { PillTabs, Slider, TextInput, cn, type PillTab } from '../../components/ui';
import { clearAllFocusSpaceData } from '../../shared/storage';
import { TimerSettings } from '../pomodoro/TimerSettings';
import { OVERLAY_MAX, OVERLAY_MIN, useBackgroundStore } from './backgroundStore';
import { validateCustomUrl } from './customUrl';
import { buildSceneUrl, SCENES, THUMB_HEIGHT, THUMB_WIDTH } from './scenes';

type CustomizeTab = 'background' | 'timer';

const TABS: PillTab<CustomizeTab>[] = [
  { value: 'background', label: 'Background' },
  { value: 'timer', label: 'Timer' },
];

/** Body of the "Customize" sheet: Background | Timer tabs (PRD F4, F6). */
export function CustomizePanel() {
  const [tab, setTab] = useState<CustomizeTab>('background');
  return (
    <div className="flex flex-col gap-6">
      <PillTabs tabs={TABS} value={tab} onChange={setTab} ariaLabel="Customize sections" className="w-full [&>button]:flex-1" />
      <div role="tabpanel" aria-label={tab === 'background' ? 'Background' : 'Timer'}>
        {tab === 'background' ? <BackgroundSettings /> : <TimerSettings />}
      </div>
    </div>
  );
}

function BackgroundSettings() {
  return (
    <div className="flex flex-col gap-6">
      <SceneGrid />
      <CustomUrlField />
      <OverlayField />
      <div className="flex flex-col items-start gap-3 border-t border-border pt-4">
        <p className="text-xs text-text-muted">
          Photos from{' '}
          <a
            href="https://unsplash.com/?utm_source=focusspace&utm_medium=referral"
            target="_blank"
            rel="noreferrer"
            className="underline underline-offset-2 hover:text-text"
          >
            Unsplash
          </a>
        </p>
        <ResetAllButton />
      </div>
    </div>
  );
}

function SceneGrid() {
  const sceneId = useBackgroundStore((s) => (s.customUrl ? null : s.sceneId));
  const selectScene = useBackgroundStore((s) => s.selectScene);
  return (
    <section aria-labelledby="fs-scenes-label" className="flex flex-col gap-3">
      <h3 id="fs-scenes-label" className="label-caps">
        Scenes
      </h3>
      <ul className="grid grid-cols-2 gap-3">
        {SCENES.map((scene) => {
          const selected = scene.id === sceneId;
          return (
            <li key={scene.id}>
              <button
                type="button"
                aria-pressed={selected}
                aria-label={`${scene.label} background`}
                onClick={() => selectScene(scene.id)}
                className="group flex w-full flex-col gap-1.5 text-left"
              >
                <span
                  className={cn(
                    'relative block aspect-[16/10] w-full overflow-hidden rounded-card bg-track ring-offset-0 transition-shadow duration-300',
                    selected ? 'ring-2 ring-accent' : 'ring-1 ring-border group-hover:ring-border-strong',
                  )}
                >
                  <img
                    src={buildSceneUrl(scene, THUMB_WIDTH, THUMB_HEIGHT)}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    width={THUMB_WIDTH}
                    height={THUMB_HEIGHT}
                    className="size-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  {selected && (
                    <span className="absolute top-2 right-2 grid size-6 place-items-center rounded-full bg-accent text-canvas shadow-glow-sm">
                      <Check className="size-4" strokeWidth={3} aria-hidden />
                    </span>
                  )}
                </span>
                <span className={cn('text-sm', selected ? 'text-accent' : 'text-text-muted group-hover:text-text')}>
                  {scene.label}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function CustomUrlField() {
  const customUrl = useBackgroundStore((s) => s.customUrl);
  const loadError = useBackgroundStore((s) => s.error);
  const applyCustomUrl = useBackgroundStore((s) => s.applyCustomUrl);
  const clearError = useBackgroundStore((s) => s.clearError);
  const [value, setValue] = useState(customUrl ?? '');
  const [validationError, setValidationError] = useState<string | null>(null);

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    const result = validateCustomUrl(value);
    if (!result.ok) {
      setValidationError(result.error);
      return;
    }
    setValidationError(null);
    applyCustomUrl(result.url);
  };

  const message = validationError ?? loadError;
  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-2">
      <label htmlFor="fs-custom-url" className="text-sm text-text-muted">
        Custom image URL
      </label>
      <div className="flex items-center gap-2">
        <TextInput
          id="fs-custom-url"
          label="Custom image URL"
          type="url"
          inputMode="url"
          autoComplete="off"
          spellCheck={false}
          placeholder="https://..."
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            setValidationError(null);
            if (loadError) clearError();
          }}
          aria-invalid={!!message}
          aria-describedby={message ? 'fs-custom-url-error' : undefined}
          className="min-w-0 flex-1"
        />
        <button
          type="submit"
          className="h-11 shrink-0 rounded-full bg-accent px-5 text-sm font-bold text-canvas shadow-glow transition-all duration-300 ease-(--ease-spring) hover:scale-105 hover:bg-accent-dim active:scale-95"
        >
          Apply
        </button>
      </div>
      <p id="fs-custom-url-error" role="alert" className="min-h-4 text-xs text-danger">
        {message}
      </p>
    </form>
  );
}

function OverlayField() {
  const overlay = useBackgroundStore((s) => s.overlay);
  const setOverlay = useBackgroundStore((s) => s.setOverlay);
  return (
    <div className="flex flex-col gap-1">
      <span className="text-sm text-text">Overlay darkness</span>
      <Slider label="Overlay darkness" value={overlay} onChange={setOverlay} min={OVERLAY_MIN} max={OVERLAY_MAX} showValue />
    </div>
  );
}

function ResetAllButton() {
  const onReset = () => {
    if (!window.confirm('Reset all FocusSpace settings and tasks?')) return;
    clearAllFocusSpaceData();
    window.location.reload();
  };
  return (
    <button type="button" onClick={onReset} className="text-xs font-medium text-danger hover:underline">
      Reset all settings
    </button>
  );
}
