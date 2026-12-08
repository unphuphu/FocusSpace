import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { cn } from './cn';

type Size = 'sm' | 'md' | 'lg';
const SIZE: Record<Size, string> = { sm: 'size-11', md: 'size-12', lg: 'size-14' };

interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** Required: icon-only buttons need an accessible name. */
  label: string;
  size?: Size;
  active?: boolean;
  /** Small mint dot (e.g. audio playing). */
  indicator?: boolean;
  children: ReactNode;
}

/** Circular ghost icon button (touch target ≥ 44px). */
export function IconButton({ label, size = 'sm', active, indicator, className, children, ...rest }: IconButtonProps) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={cn(
        'relative inline-flex shrink-0 items-center justify-center rounded-full border transition-all duration-300 ease-(--ease-spring)',
        'hover:scale-105 active:scale-95 disabled:opacity-40 disabled:hover:scale-100',
        active
          ? 'border-accent/30 bg-accent-soft text-accent shadow-glow-sm'
          : 'border-border bg-track text-text-muted hover:text-text',
        SIZE[size],
        className,
      )}
      {...rest}
    >
      {children}
      {indicator && (
        <span aria-hidden className="absolute top-1.5 right-1.5 size-2 rounded-full bg-accent shadow-glow-sm" />
      )}
    </button>
  );
}
