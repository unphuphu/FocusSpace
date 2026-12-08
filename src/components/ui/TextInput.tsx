import { forwardRef, type InputHTMLAttributes, type ReactNode } from 'react';
import { cn } from './cn';

interface TextInputProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  icon?: ReactNode;
}

/** Field: radius 10px, white 10% fill, 44px+ tall. `label` is used as aria-label. */
export const TextInput = forwardRef<HTMLInputElement, TextInputProps>(function TextInput(
  { label, icon, className, ...rest },
  ref,
) {
  return (
    <div className={cn('relative flex items-center', className)}>
      {icon && <span className="pointer-events-none absolute left-3 text-text-muted">{icon}</span>}
      <input
        ref={ref}
        aria-label={label}
        className={cn(
          'h-11 w-full rounded-field border border-border bg-track px-3 text-sm text-text placeholder:text-text-muted/70',
          'transition-colors focus:border-accent/60 focus:outline-none',
          !!icon && 'pl-10',
        )}
        {...rest}
      />
    </div>
  );
});
