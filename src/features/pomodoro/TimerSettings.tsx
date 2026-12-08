import { Minus, Plus } from 'lucide-react';
import { useState } from 'react';
import { Toggle } from '../../components/ui';
import {
  notificationPermission,
  requestNotificationPermission,
  type NotifyPermission,
} from './notify';
import { LIMITS, useTimerSettingsStore, type NumericSetting } from './settingsStore';

interface StepperProps {
  setting: NumericSetting;
  label: string;
  /** Accessible name for the value, e.g. "Focus duration". */
  name: string;
  unit?: string;
  compact?: boolean;
}

function Stepper({ setting, label, name, unit, compact }: StepperProps) {
  const value = useTimerSettingsStore((s) => s[setting]);
  const setNumber = useTimerSettingsStore((s) => s.setNumber);
  const [min, max] = LIMITS[setting];
  const btn =
    'inline-flex size-11 shrink-0 items-center justify-center rounded-full text-text-muted transition-colors hover:text-accent disabled:opacity-30 disabled:hover:text-text-muted';

  const controls = (
    <div className="flex items-center" role="group" aria-label={name}>
      <button
        type="button"
        className={btn}
        aria-label={`Decrease ${name}`}
        disabled={value <= min}
        onClick={() => setNumber(setting, value - 1)}
      >
        <span className="inline-flex size-7 items-center justify-center rounded-full bg-accent-soft/50">
          <Minus className="size-4" aria-hidden />
        </span>
      </button>
      <output
        aria-live="polite"
        className="w-6 text-center font-mono text-sm font-semibold text-accent"
      >
        {value}
      </output>
      <button
        type="button"
        className={btn}
        aria-label={`Increase ${name}`}
        disabled={value >= max}
        onClick={() => setNumber(setting, value + 1)}
      >
        <span className="inline-flex size-7 items-center justify-center rounded-full bg-accent-soft/50">
          <Plus className="size-4" aria-hidden />
        </span>
      </button>
    </div>
  );

  if (compact) {
    return (
      <div className="flex flex-col items-center rounded-(--radius-field) border border-border bg-track/40 py-2">
        <span className="text-xs font-medium text-text-muted">{label}</span>
        {controls}
        {unit && <span className="font-mono text-[10px] text-text-muted/80">{unit}</span>}
      </div>
    );
  }
  return (
    <div className="flex items-center justify-between rounded-(--radius-field) border border-border bg-track/40 py-1 pr-1 pl-3.5">
      <span className="text-sm font-medium text-text">{label}</span>
      {controls}
    </div>
  );
}

function ToggleRow({
  label,
  checked,
  onChange,
  hint,
}: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
  hint?: string;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <div className="flex flex-col">
        <span className="text-sm font-medium text-text">{label}</span>
        {hint && <span className="text-xs text-danger">{hint}</span>}
      </div>
      <Toggle label={label} checked={checked} onChange={onChange} />
    </div>
  );
}

/** Customize panel → Timer tab (PRD F1.5, F1.8, F6.1). */
export function TimerSettings() {
  const interval = useTimerSettingsStore((s) => s.longBreakInterval);
  const autoStart = useTimerSettingsStore((s) => s.autoStart);
  const sound = useTimerSettingsStore((s) => s.sound);
  const notifications = useTimerSettingsStore((s) => s.notifications);
  const { setAutoStart, setSound, setNotifications } = useTimerSettingsStore.getState();
  const [permission, setPermission] = useState<NotifyPermission>(notificationPermission);

  const onNotifications = async (on: boolean) => {
    setNotifications(on);
    if (!on) return;
    const result = await requestNotificationPermission();
    setPermission(result);
    if (result === 'denied' || result === 'unsupported') setNotifications(false);
  };

  const notifyHint =
    permission === 'denied'
      ? 'Blocked in browser settings'
      : permission === 'unsupported'
        ? 'Not supported in this browser'
        : undefined;

  return (
    <section aria-labelledby="timer-settings-heading" className="space-y-4">
      <h3 id="timer-settings-heading" className="label-caps">
        Timer
      </h3>
      <div className="grid grid-cols-3 gap-2.5">
        <Stepper compact setting="focusMin" label="Focus" name="Focus minutes" unit="min" />
        <Stepper
          compact
          setting="shortBreakMin"
          label="Short"
          name="Short break minutes"
          unit="min"
        />
        <Stepper compact setting="longBreakMin" label="Long" name="Long break minutes" unit="min" />
      </div>
      <Stepper
        setting="longBreakInterval"
        label={`Long break after ${interval} sessions`}
        name="Sessions before long break"
      />
      <div className="space-y-1 pt-1">
        <ToggleRow label="Auto-start next session" checked={autoStart} onChange={setAutoStart} />
        <ToggleRow label="Sound alert" checked={sound} onChange={setSound} />
        <ToggleRow
          label="Desktop notifications"
          checked={notifications && permission !== 'denied' && permission !== 'unsupported'}
          onChange={(v) => void onNotifications(v)}
          hint={notifyHint}
        />
      </div>
    </section>
  );
}
