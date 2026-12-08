import { cn } from './cn';

interface ToggleProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  disabled?: boolean;
  className?: string;
}

/** Switch: off = white 10% track, on = mint track with dark knob. 44px touch target. */
export function Toggle({ checked, onChange, label, disabled, className }: ToggleProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn('group inline-flex h-11 w-12 shrink-0 items-center justify-center disabled:opacity-40', className)}
    >
      <span
        className={cn(
          'relative h-6 w-11 rounded-full border transition-colors duration-300',
          checked ? 'border-accent bg-accent' : 'border-border bg-track',
        )}
      >
        <span
          className={cn(
            'absolute top-0.5 left-0.5 size-[18px] rounded-full transition-transform duration-300 ease-(--ease-spring)',
            checked ? 'translate-x-5 bg-canvas' : 'bg-text-muted',
          )}
        />
      </span>
    </button>
  );
}
