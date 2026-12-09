import { act, fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useKeyboardShortcuts } from '../../app/useKeyboardShortcuts';
import { useUiStore } from '../../shared/uiStore';
import { CURATED_STREAMS } from './curatedStreams';
import { useMusicStore } from './musicStore';
import { MusicPanel } from './MusicPanel';
import { MusicPlayerHost } from './MusicPlayerHost';

vi.mock('./youtubePlayer', () => ({
  setPlayerEvents: vi.fn(),
  attachHost: vi.fn(() => () => undefined),
  preload: vi.fn(),
  load: vi.fn(),
  play: vi.fn(),
  pause: vi.fn(),
  setVolume: vi.fn(),
  setMuted: vi.fn(),
  next: vi.fn(),
  prev: vi.fn(),
}));
const platform = vi.hoisted(() => ({ ios: false }));
vi.mock('../../shared/platform', () => ({ isIOS: () => platform.ios }));
const yt = await import('./youtubePlayer');

const initial = useMusicStore.getState();
const fetchMock = vi.fn<typeof fetch>();

beforeEach(() => {
  useMusicStore.setState(initial, true);
  platform.ios = false;
  vi.clearAllMocks();
  vi.stubGlobal('fetch', fetchMock);
});
afterEach(() => {
  fetchMock.mockReset();
  vi.unstubAllGlobals();
  useUiStore.setState({ activePanel: null });
});

describe('MusicPanel', () => {
  it('renders now playing, curated list and preloads only when opened', () => {
    render(<MusicPanel />);
    expect(screen.getByText(CURATED_STREAMS[0]!.title)).toBeInTheDocument();
    expect(screen.getAllByRole('listitem')).toHaveLength(CURATED_STREAMS.length);
    expect(screen.getByRole('button', { name: /1 A.M Study Session/ })).toHaveAttribute('aria-current', 'true');
    expect(yt.preload).not.toHaveBeenCalled();
    expect(yt.play).not.toHaveBeenCalled();
    act(() => useUiStore.setState({ activePanel: 'music' }));
    expect(yt.preload).toHaveBeenCalledOnce();
  });

  it('play button and curated rows drive the store', () => {
    render(<MusicPanel />);
    fireEvent.click(screen.getByRole('button', { name: 'Play music' }));
    expect(yt.play).toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: /2 A.M Study Session/ }));
    expect(useMusicStore.getState().source).toMatchObject({ videoId: CURATED_STREAMS[1]!.videoId });
    expect(screen.getByRole('button', { name: 'Next' })).toBeEnabled();
  });

  it('disables next/prev for a single pasted video and validates links', () => {
    render(<MusicPanel />);
    const input = screen.getByRole('textbox', { name: 'Paste a YouTube link' });
    fireEvent.change(input, { target: { value: 'https://vimeo.com/123' } });
    fireEvent.submit(input.closest('form')!);
    expect(screen.getByRole('alert')).toHaveTextContent('That doesn’t look like a YouTube link.');
    fireEvent.change(input, { target: { value: 'https://youtu.be/dQw4w9WgXcQ?si=x' } });
    expect(screen.queryByRole('alert')).toBeNull();
    fireEvent.submit(input.closest('form')!);
    expect(yt.load).toHaveBeenLastCalledWith({ kind: 'video', videoId: 'dQw4w9WgXcQ' }, true);
    expect(screen.getByRole('button', { name: 'Next' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Previous' })).toBeDisabled();
  });

  it('searches on Enter and plays a result on click', async () => {
    fetchMock.mockResolvedValue(
      new Response(
        JSON.stringify({ items: [{ videoId: 'aaaaaaaaaaa', title: 'Rainy Jazz', channel: 'Cafe', thumbnail: 't.jpg', isLive: false }] }),
      ),
    );
    render(<MusicPanel />);
    const search = screen.getByRole('searchbox', { name: 'Search YouTube' });
    fireEvent.change(search, { target: { value: '  Rainy  Jazz ' } });
    fireEvent.keyDown(search, { key: 'Enter' });
    expect(screen.getByText(/Searching/)).toBeInTheDocument();
    const result = await screen.findByRole('button', { name: /Rainy Jazz/ });
    expect(fetchMock.mock.calls[0]![0]).toBe('/api/youtube-search?q=rainy%20jazz');
    fireEvent.click(result);
    expect(yt.load).toHaveBeenLastCalledWith(
      { kind: 'video', videoId: 'aaaaaaaaaaa', title: 'Rainy Jazz', channel: 'Cafe', isLive: false },
      true,
    );
  });

  it('shows empty and quota states', async () => {
    fetchMock.mockResolvedValueOnce(new Response(JSON.stringify({ items: [] })));
    fetchMock.mockResolvedValueOnce(new Response(JSON.stringify({ error: 'QUOTA_EXCEEDED' }), { status: 429 }));
    render(<MusicPanel />);
    const search = screen.getByRole('searchbox', { name: 'Search YouTube' });
    fireEvent.change(search, { target: { value: 'zzzz' } });
    fireEvent.keyDown(search, { key: 'Enter' });
    expect(await screen.findByText('No results for “zzzz”.')).toBeInTheDocument();
    fireEvent.keyDown(search, { key: 'Enter' });
    expect(
      await screen.findByText('Search is temporarily unavailable — paste a YouTube link instead.'),
    ).toBeInTheDocument();
    fireEvent.change(search, { target: { value: '' } });
    await waitFor(() => expect(screen.queryByText(/temporarily unavailable/)).toBeNull());
  });

  it('shows the volume slider + mute, or the iOS note', () => {
    const { unmount } = render(<MusicPanel />);
    fireEvent.change(screen.getByRole('slider', { name: 'Music volume' }), { target: { value: '25' } });
    expect(useMusicStore.getState().volume).toBe(25);
    fireEvent.click(screen.getByRole('button', { name: 'Mute music' }));
    expect(useMusicStore.getState().muted).toBe(true);
    unmount();
    platform.ios = true;
    render(<MusicPanel />);
    expect(screen.queryByRole('slider')).toBeNull();
    expect(screen.getByText('Use your device volume buttons')).toBeInTheDocument();
  });

  it('shows player errors', () => {
    render(<MusicPanel />);
    act(() => useMusicStore.setState({ error: 'Nope' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Nope');
  });
});

describe('MusicPlayerHost', () => {
  it('renders a hidden host and the now-playing chip', () => {
    const { container } = render(<MusicPlayerHost />);
    const host = container.querySelector('[aria-hidden="true"]');
    expect(host).not.toHaveStyle({ display: 'none' });
    expect(yt.attachHost).toHaveBeenCalled();
    expect(screen.getByText(CURATED_STREAMS[0]!.title)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Play music' }));
    expect(yt.play).toHaveBeenCalled();
    act(() => useMusicStore.setState({ status: 'playing' }));
    expect(screen.getByRole('button', { name: 'Pause music' })).toBeInTheDocument();
  });

  it('M toggles music mute via the shortcut registry', () => {
    render(<MusicPlayerHost />);
    renderHook(() => useKeyboardShortcuts());
    fireEvent.keyDown(window, { key: 'm' });
    expect(useMusicStore.getState().muted).toBe(true);
    fireEvent.keyDown(window, { key: 'M' });
    expect(useMusicStore.getState().muted).toBe(false);
  });

  it('hides the chip when the source has no title', () => {
    useMusicStore.setState({ source: { kind: 'video', videoId: 'dQw4w9WgXcQ' } });
    render(<MusicPlayerHost />);
    expect(screen.queryByRole('button', { name: /music/ })).toBeNull();
  });
});
