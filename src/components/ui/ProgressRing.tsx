import type { ReactNode } from 'react';
import { cn } from './cn';

interface ProgressRingProps {
  /** 0..1 remaining fraction. */
  progress: number;
  /** Diameter in px. */
  size: number;
  stroke?: number;
  breathing?: boolean;
  className?: string;
  children?: ReactNode;
}

/** Circular glass ring with SVG stroke-dashoffset progress. */
export function ProgressRing({ progress, size, stroke = 4, breathing, className, children }: ProgressRingProps) {
  const r = size / 2 - stroke * 2;
  const c = 2 * Math.PI * r;
  const p = Math.min(1, Math.max(0, progress));
  return (
    <div
      className={cn('glass relative flex items-center justify-center rounded-full', breathing && 'animate-breathe', className)}
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} className="absolute inset-0 -rotate-90" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--color-track)" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="var(--color-accent)"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - p)}
          style={{ transition: 'stroke-dashoffset 0.25s linear', filter: 'drop-shadow(0 0 6px rgb(107 251 154 / 0.45))' }}
        />
      </svg>
      <div className="relative z-10 flex flex-col items-center">{children}</div>
    </div>
  );
}
