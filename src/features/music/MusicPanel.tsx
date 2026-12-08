import { useEffect, useState, type FormEvent } from 'react';
import { ListMusic, Loader2, Pause, Play, Search, SkipBack, SkipForward, Volume2, VolumeX } from 'lucide-react';
import { Button, cn, IconButton, Slider, TextInput } from '../../components/ui';
import { isIOS } from '../../shared/platform';
import { useUiStore } from '../../shared/uiStore';
import { CURATED_STREAMS, curatedIndex, curatedToSource, thumbnailUrl } from './curatedStreams';
import { Equalizer } from './Equalizer';
import { canSkip, useMusicStore } from './musicStore';
import { parseYoutubeUrl } from './parseYoutubeUrl';
import { isActivelyPlaying } from './selectors';
import type { MusicSource, SearchResult } from './types';
import { useYoutubeSearch } from './useYoutubeSearch';

export const INVALID_LINK = 'That doesn’t look like a YouTube link.';

function sourceThumb(s: MusicSource): string | null {
  return s.videoId ? thumbnailUrl(s.videoId) : null;
}

function LiveBadge({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full bg-red-700/90 px-2 py-0.5 font-mono text-[10px] font-medium tracking-wider text-white',
        className,
      )}
    >
      <span aria-hidden className="size-1.5 rounded-full bg-white" />
      LIVE
    </span>
  );
}

function NowPlayingCard() {
  const source = useMusicStore((s) => s.source);
  const status = useMusicStore((s) => s.status);
  const thumb = sourceThumb(source);
  const curated = CURATED_STREAMS[curatedIndex(source)];
  const title = source.title ?? curated?.title ?? (source.kind === 'playlist' ? 'YouTube playlist' : 'YouTube video');
  const statusText =
    status === 'playing' ? 'Playing' : status === 'loading' || status === 'buffering' ? 'Loading…' : 'Paused';

  return (
    <section
      aria-label="Now playing"
      className="flex items-center gap-4 rounded-card border border-border bg-track/40 p-3 md:flex-col md:items-stretch md:border-0 md:bg-transparent md:p-0"
    >
      <div className="relative aspect-video w-28 shrink-0 overflow-hidden rounded-xl bg-track md:w-full md:rounded-card">
        {thumb ? (
          <img src={thumb} alt="" className="size-full object-cover" loading="lazy" />
        ) : (
          <ListMusic aria-hidden className="absolute inset-0 m-auto size-8 text-text-muted" />
        )}
        {source.isLive && <LiveBadge className="absolute top-2 left-2 hidden md:inline-flex" />}
      </div>
      <div className="min-w-0 flex-1">
        <p className="line-clamp-2 font-bold leading-snug text-text">{title}</p>
        <p className="mt-1 flex items-center gap-2 text-sm text-text-muted">
          {source.channel && <span className="truncate">{source.channel}</span>}
          {source.isLive && <LiveBadge className="md:hidden" />}
          <span className="sr-only" aria-live="polite">
            {statusText}
          </span>
        </p>
      </div>
    </section>
  );
}

function Controls() {
  const playing = useMusicStore(isActivelyPlaying);
  const loading = useMusicStore((s) => s.wantsPlay && (s.status === 'loading' || s.status === 'buffering'));
  const skippable = useMusicStore((s) => canSkip(s.source));
  const { togglePlay, next, prev } = useMusicStore.getState();

  return (
    <div className="flex items-center justify-center gap-6">
      <IconButton label="Previous" onClick={prev} disabled={!skippable}>
        <SkipBack className="size-5" />
      </IconButton>
      <button
        type="button"
        onClick={togglePlay}
        aria-label={playing ? 'Pause music' : 'Play music'}
        title={playing ? 'Pause' : 'Play'}
        className="relative inline-flex size-14 items-center justify-center rounded-full bg-accent text-canvas shadow-glow transition-all duration-300 ease-(--ease-spring) hover:scale-105 hover:bg-accent-dim active:scale-95"
      >
        {playing ? <Pause className="size-6 fill-current" /> : <Play className="ml-0.5 size-6 fill-current" />}
        {loading && <Loader2 aria-hidden className="absolute -inset-1 size-16 animate-spin text-accent/50" strokeWidth={1} />}
      </button>
      <IconButton label="Next" onClick={next} disabled={!skippable}>
        <SkipForward className="size-5" />
      </IconButton>
    </div>
  );
}

function VolumeRow() {
  const volume = useMusicStore((s) => s.volume);
  const muted = useMusicStore((s) => s.muted);
  const { setVolume, toggleMute } = useMusicStore.getState();
  const [ios] = useState(isIOS);

  if (ios) {
    return (
      <p className="flex items-center justify-center gap-2 text-sm text-text-muted">
        <Volume2 aria-hidden className="size-4" />
        Use your device volume buttons
      </p>
    );
  }
  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        onClick={toggleMute}
        aria-label={muted ? 'Unmute music' : 'Mute music'}
        aria-pressed={muted}
        title={muted ? 'Unmute (M)' : 'Mute (M)'}
        className="inline-flex size-11 shrink-0 items-center justify-center rounded-full text-text-muted transition-colors hover:text-text"
      >
        {muted || volume === 0 ? <VolumeX className="size-5" /> : <Volume2 className="size-5" />}
      </button>
      <Slider label="Music volume" value={muted ? 0 : volume} onChange={setVolume} showValue className="flex-1" />
    </div>
  );
}

function ResultRow({ r, onPick }: { r: SearchResult; onPick: (r: SearchResult) => void }) {
  return (
    <li>
      <button
        type="button"
        onClick={() => onPick(r)}
        className="flex w-full items-center gap-3 rounded-xl p-2 text-left transition-colors hover:bg-track"
      >
        <img src={r.thumbnail} alt="" width={64} height={36} loading="lazy" className="h-9 w-16 shrink-0 rounded-md bg-track object-cover" />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-medium text-text">{r.title}</span>
          <span className="flex items-center gap-2 text-xs text-text-muted">
            <span className="truncate">{r.channel}</span>
            {r.isLive && <LiveBadge />}
          </span>
        </span>
      </button>
    </li>
  );
}

function SearchSection() {
  const [query, setQuery] = useState('');
  const { state, search, reset } = useYoutubeSearch();
  const playSource = useMusicStore((s) => s.playSource);

  const pick = (r: SearchResult) =>
    playSource({ kind: 'video', videoId: r.videoId, title: r.title, channel: r.channel, isLive: r.isLive });

  return (
    <div className="space-y-2">
      <TextInput
        label="Search YouTube"
        type="search"
        placeholder="Search YouTube…"
        enterKeyHint="search"
        icon={<Search className="size-4" />}
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          if (!e.target.value) reset();
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            search(query);
          }
        }}
      />
      <div aria-live="polite">
        {state.status === 'loading' && (
          <p className="flex items-center gap-2 px-1 text-sm text-text-muted">
            <Loader2 aria-hidden className="size-4 animate-spin" /> Searching…
          </p>
        )}
        {state.status === 'error' && <p className="px-1 text-sm text-danger">{state.message}</p>}
        {state.status === 'success' && state.results.length === 0 && (
          <p className="px-1 text-sm text-text-muted">No results for “{state.query}”.</p>
        )}
        {state.status === 'success' && state.results.length > 0 && (
          <ul aria-label="Search results" className="space-y-1">
            {state.results.map((r) => (
              <ResultRow key={r.videoId} r={r} onPick={pick} />
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

function CuratedList() {
  const activeIdx = useMusicStore((s) => curatedIndex(s.source));
  const playing = useMusicStore((s) => s.status === 'playing');
  const playSource = useMusicStore((s) => s.playSource);

  return (
    <section aria-labelledby="music-curated" className="space-y-2">
      <h3 id="music-curated" className="label-caps">
        Curated streams
      </h3>
      <ul className="space-y-2">
        {CURATED_STREAMS.map((s, i) => {
          const active = i === activeIdx;
          return (
            <li key={s.videoId}>
              <button
                type="button"
                aria-current={active ? 'true' : undefined}
                onClick={() => (active ? useMusicStore.getState().togglePlay() : playSource(curatedToSource(s)))}
                className={cn(
                  'flex w-full items-center gap-3 rounded-card border p-2 pr-4 text-left transition-colors',
                  active
                    ? 'border-accent/40 bg-accent-faint text-accent'
                    : 'border-border bg-track/40 text-text hover:border-border-strong',
                )}
              >
                <img
                  src={thumbnailUrl(s.videoId)}
                  alt=""
                  loading="lazy"
                  className="size-10 shrink-0 rounded-full bg-track object-cover"
                />
                <span className="min-w-0 flex-1 truncate font-medium">{s.name}</span>
                {active ? (
                  <Equalizer playing={playing} />
                ) : (
                  <Play aria-hidden className="size-4 text-text-muted" />
                )}
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function PasteLink() {
  const [value, setValue] = useState('');
  const [error, setError] = useState<string | null>(null);
  const playSource = useMusicStore((s) => s.playSource);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const source = parseYoutubeUrl(value);
    if (!source) {
      setError(INVALID_LINK);
      return;
    }
    setError(null);
    setValue('');
    playSource(source);
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-1.5 border-t border-border pt-4">
      <div className="flex items-center gap-2">
        <TextInput
          label="Paste a YouTube link"
          placeholder="Paste a YouTube link"
          inputMode="url"
          autoComplete="off"
          value={value}
          aria-invalid={!!error}
          aria-describedby={error ? 'music-link-error' : undefined}
          onChange={(e) => {
            setValue(e.target.value);
            if (error) setError(null);
          }}
          className="flex-1"
        />
        <Button type="submit" disabled={!value.trim()}>
          Play
        </Button>
      </div>
      {error && (
        <p id="music-link-error" role="alert" className="px-1 text-sm text-danger">
          {error}
        </p>
      )}
    </form>
  );
}

function ErrorBanner() {
  const error = useMusicStore((s) => s.error);
  if (!error) return null;
  return (
    <p role="alert" className="rounded-field border border-danger/30 bg-danger/10 px-3 py-2 text-sm text-danger">
      {error}
    </p>
  );
}

/** Body of the "Music" sheet (PRD F2, designs D3 / M2). */
export function MusicPanel() {
  const open = useUiStore((s) => s.activePanel === 'music');

  // Lazily create the YouTube player (source cued, no sound) the first time the panel opens.
  useEffect(() => {
    if (open) useMusicStore.getState().preload();
  }, [open]);

  return (
    <div className="space-y-5">
      <NowPlayingCard />
      <ErrorBanner />
      <Controls />
      <VolumeRow />
      <SearchSection />
      <CuratedList />
      <PasteLink />
    </div>
  );
}
