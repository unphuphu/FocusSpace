import { cn } from '../components/ui';
import { BackgroundLayer } from '../features/background/BackgroundLayer';
import { MusicPlayerHost } from '../features/music/MusicPlayerHost';
import { PomodoroTimer } from '../features/pomodoro/PomodoroTimer';
import { useUiStore } from '../shared/uiStore';
import { Dock } from './Dock';
import { Header } from './Header';
import { PanelHost } from './PanelHost';
import { useKeyboardShortcuts } from './useKeyboardShortcuts';

export function App() {
  const zen = useUiStore((s) => s.zen);
  const panelOpen = useUiStore((s) => s.activePanel !== null);
  useKeyboardShortcuts();

  return (
    <div className="relative flex h-dvh flex-col overflow-hidden">
      <BackgroundLayer />
      <div className={cn('transition-opacity duration-500', zen && 'pointer-events-none opacity-0')}>
        <Header />
      </div>
      <main
        className={cn(
          'relative z-10 flex flex-1 items-center justify-center px-4 pb-28 transition-transform duration-500 ease-(--ease-spring) md:pb-32',
          panelOpen && 'md:-translate-x-[200px] lg:-translate-x-[220px]',
          'short:!pb-0 short:pr-20',
        )}
      >
        <div className="short:scale-[0.62] short:-my-16">
          <PomodoroTimer />
        </div>
      </main>
      <div className={cn('transition-opacity duration-500', zen && 'pointer-events-none opacity-0')}>
        <Dock />
        <MusicPlayerHost />
      </div>
      <PanelHost />
      {zen && (
        <button
          type="button"
          aria-label="Exit Zen mode"
          onClick={() => useUiStore.getState().setZen(false)}
          className="fixed inset-0 z-0 cursor-default"
        />
      )}
    </div>
  );
}
