import type { HTMLAttributes } from 'react';
import { cn } from './cn';

interface GlassPanelProps extends HTMLAttributes<HTMLDivElement> {
  strong?: boolean;
}

export function GlassPanel({ strong, className, ...rest }: GlassPanelProps) {
  return <div className={cn(strong ? 'glass-strong' : 'glass', 'rounded-panel', className)} {...rest} />;
}
