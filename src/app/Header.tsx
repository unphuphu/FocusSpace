import { Maximize2, Settings } from 'lucide-react';
import { IconButton } from '../components/ui';
import { useUiStore } from '../shared/uiStore';

export function Header() {
  const toggleZen = useUiStore((s) => s.toggleZen);
  const openPanel = useUiStore((s) => s.openPanel);
  return (
    <header className="relative z-20 mx-auto flex h-14 w-full max-w-7xl items-center justify-between px-4 pt-[env(safe-area-inset-top)] md:h-18 md:px-8 short:!h-12">
      <h1 className="text-[22px] font-bold tracking-[-0.03em] text-accent md:text-[28px]">FocusSpace</h1>
      <div className="flex items-center gap-2">
        <IconButton label="Zen mode (Z)" onClick={toggleZen}>
          <Maximize2 className="size-5" />
        </IconButton>
        <IconButton label="Settings" onClick={() => openPanel('customize')}>
          <Settings className="size-5" />
        </IconButton>
      </div>
    </header>
  );
}
