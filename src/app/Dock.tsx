import { AudioWaveform, Image, ListChecks, Music } from 'lucide-react';
import type { ComponentType } from 'react';
import { cn } from '../components/ui';
import { useIsAmbientActive } from '../features/ambient/hooks';
import { useIsMusicPlaying } from '../features/music/hooks';
import { useUiStore, type PanelId } from '../shared/uiStore';

interface DockItem {
  id: PanelId;
  label: string;
  short: string;
  Icon: ComponentType<{ className?: string }>;
}

const ITEMS: DockItem[] = [
  { id: 'music', label: 'Music', short: 'Music', Icon: Music },
  { id: 'ambient', label: 'Ambient sounds', short: 'Ambient', Icon: AudioWaveform },
  { id: 'tasks', label: 'Tasks', short: 'Tasks', Icon: ListChecks },
  { id: 'customize', label: 'Scene & settings', short: 'Scene', Icon: Image },
];

export const dockButtonId = (id: PanelId) => `dock-${id}`;

export function Dock() {
  const active = useUiStore((s) => s.activePanel);
  const toggle = useUiStore((s) => s.togglePanel);
  const music = useIsMusicPlaying();
  const ambient = useIsAmbientActive();
  const indicator: Partial<Record<PanelId, boolean>> = { music, ambient };

  return (
    <nav
      aria-label="Panels"
      className={cn(
        'glass fixed z-20 flex items-center justify-around rounded-full shadow-dock',
        'inset-x-4 bottom-[max(16px,env(safe-area-inset-bottom))] px-2 py-2',
        'md:inset-x-auto md:bottom-8 md:left-1/2 md:-translate-x-1/2 md:gap-3 md:px-4 md:py-3',
        'short:!inset-x-auto short:!top-1/2 short:!right-[max(12px,env(safe-area-inset-right))] short:!bottom-auto short:!left-auto short:!translate-x-0 short:-translate-y-1/2 short:flex-col short:!gap-1 short:!px-1.5 short:!py-2',
      )}
    >
      {ITEMS.map(({ id, label, short, Icon }) => {
        const isActive = active === id;
        return (
          <button
            key={id}
            id={dockButtonId(id)}
            type="button"
            aria-label={label}
            aria-pressed={isActive}
            title={label}
            onClick={() => toggle(id)}
            className={cn(
              'relative flex min-h-11 min-w-14 flex-col items-center justify-center gap-0.5 rounded-full transition-all duration-300 ease-(--ease-spring)',
              'hover:scale-110 active:scale-95 md:size-14 short:!size-12',
              isActive ? 'bg-accent-soft text-accent shadow-glow-sm' : 'text-text-muted hover:text-text',
            )}
          >
            <Icon className="size-5 md:size-6" />
            <span className="text-[10px] font-medium md:hidden short:hidden">{short}</span>
            {indicator[id] && (
              <span aria-hidden className="absolute top-1 right-3 size-2 rounded-full bg-accent shadow-glow-sm md:right-2" />
            )}
          </button>
        );
      })}
    </nav>
  );
}
