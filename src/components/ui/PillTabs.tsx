import { cn } from './cn';

export interface PillTab<T extends string> {
  value: T;
  label: string;
  /** Shorter label for small screens. */
  shortLabel?: string;
}

interface PillTabsProps<T extends string> {
  tabs: PillTab<T>[];
  value: T;
  onChange: (value: T) => void;
  ariaLabel: string;
  className?: string;
}

/** Segmented pill tabs (radiogroup semantics, arrow-key friendly via native buttons). */
export function PillTabs<T extends string>({ tabs, value, onChange, ariaLabel, className }: PillTabsProps<T>) {
  return (
    <div role="tablist" aria-label={ariaLabel} className={cn('glass inline-flex rounded-full p-1', className)}>
      {tabs.map((t) => {
        const selected = t.value === value;
        return (
          <button
            key={t.value}
            type="button"
            role="tab"
            aria-selected={selected}
            onClick={() => onChange(t.value)}
            className={cn(
              'min-h-9 rounded-full px-4 text-sm font-medium transition-colors duration-300',
              selected ? 'bg-accent-soft text-accent' : 'text-text-muted hover:text-text',
            )}
          >
            {t.shortLabel ? (
              <>
                <span className="sm:hidden">{t.shortLabel}</span>
                <span className="hidden sm:inline">{t.label}</span>
              </>
            ) : (
              t.label
            )}
          </button>
        );
      })}
    </div>
  );
}
