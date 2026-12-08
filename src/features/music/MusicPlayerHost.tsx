import { useEffect, useRef } from 'react';
import { Pause, Play } from 'lucide-react';
import { cn } from '../../components/ui';
import { registerShortcut } from '../../app/useKeyboardShortcuts';
import { Equalizer } from './Equalizer';
import { isActivelyPlaying } from './selectors';
import { useMusicStore } from './musicStore';
import { attachHost } from './youtubePlayer';

/** Always mounted: hidden YouTube iframe host + "Now playing" chip. */
export function MusicPlayerHost() {
  const hostRef = useRef<HTMLDivElement>(null);
  const title = useMusicStore((s) => s.source.title);
  const playing = useMusicStore(isActivelyPlaying);
  const reallyPlaying = useMusicStore((s) => s.status === 'playing');
  const togglePlay = useMusicStore((s) => s.togglePlay);

  useEffect(() => (hostRef.current ? attachHost(hostRef.current) : undefined), []);
  useEffect(() => registerShortcut('muteAll', () => useMusicStore.getState().toggleMute()), []);

  return (
    <>
      {/* Off-screen, not display:none — some browsers stop playback for hidden iframes. */}
      <div
        ref={hostRef}
        aria-hidden
        className="pointer-events-none fixed -top-[10px] -left-[10px] size-px overflow-hidden opacity-0"
      />
      {title && (
        <div
          className={cn(
            'glass fixed z-20 flex max-w-[calc(100%-2rem)] items-center gap-2.5 rounded-full py-1 pr-1 pl-3.5 text-sm',
            'left-1/2 -translate-x-1/2 bottom-[calc(max(16px,env(safe-area-inset-bottom))+76px)]',
            'md:bottom-8 md:left-6 md:max-w-xs md:translate-x-0',
            'short:hidden',
          )}
        >
          <Equalizer playing={reallyPlaying} className={cn(!reallyPlaying && 'opacity-50')} />
          <span className="min-w-0 flex-1 truncate text-text" title={title}>
            <span className="sr-only">Now playing: </span>
            {title}
          </span>
          <button
            type="button"
            onClick={togglePlay}
            aria-label={playing ? 'Pause music' : 'Play music'}
            title={playing ? 'Pause music' : 'Play music'}
            className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-track text-text transition-transform duration-300 ease-(--ease-spring) hover:scale-105 hover:text-accent active:scale-95"
          >
            {playing ? <Pause className="size-4" /> : <Play className="size-4" />}
          </button>
        </div>
      )}
    </>
  );
}
