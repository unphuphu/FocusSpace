import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { cn } from './cn';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'ghost' | 'danger-text';
  size?: 'sm' | 'md' | 'lg';
  children: ReactNode;
}

const VARIANT = {
  primary: 'bg-accent text-canvas font-bold shadow-glow hover:bg-accent-dim',
  ghost: 'bg-track text-text border border-border hover:border-border-strong',
  'danger-text': 'bg-transparent text-danger hover:underline',
};
const SIZE = { sm: 'h-9 px-4 text-sm', md: 'h-11 px-5 text-sm', lg: 'h-12 px-8 text-base' };

/** Pill button. */
export function Button({ variant = 'primary', size = 'md', className, children, ...rest }: ButtonProps) {
  return (
    <button
      type="button"
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-full font-medium transition-all duration-300 ease-(--ease-spring)',
        'hover:scale-105 active:scale-95 disabled:opacity-40 disabled:hover:scale-100',
        VARIANT[variant],
        SIZE[size],
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  );
}
