import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { BackgroundLayer } from './BackgroundLayer';
import { LOAD_ERRORS, useBackgroundStore } from './backgroundStore';

class FakeImage {
  static instances: FakeImage[] = [];
  onload: (() => void) | null = null;
  onerror: (() => void) | null = null;
  decoding = '';
  src = '';
  constructor() {
    FakeImage.instances.push(this);
  }
}
const last = () => FakeImage.instances[FakeImage.instances.length - 1]!;

const initial = useBackgroundStore.getState();
beforeEach(() => {
  useBackgroundStore.setState(initial, true);
  FakeImage.instances = [];
  vi.stubGlobal('Image', FakeImage);
});
afterEach(() => vi.unstubAllGlobals());

describe('BackgroundLayer', () => {
  it('shows the gradient until the image preloads, then swaps', () => {
    render(<BackgroundLayer />);
    expect(screen.queryByTestId('background-image')).toBeNull();
    expect(last().src).toContain('photo-1511497584788-876760111969');
    act(() => last().onload?.());
    expect(screen.getByTestId('background-image')).toHaveAttribute('src', last().src);
    expect(screen.getByTestId('background-overlay')).toHaveStyle({ opacity: '0.25' });
    expect(screen.getByTestId('background-motion').style.animation).toContain('fs-kenburns');
  });

  it('crossfades to a new scene and drops the old layer after the fade', () => {
    vi.useFakeTimers();
    const { container } = render(<BackgroundLayer />);
    act(() => last().onload?.());
    act(() => useBackgroundStore.getState().selectScene('ocean'));
    expect(container.querySelectorAll('img')).toHaveLength(1);
    act(() => last().onload?.());
    expect(container.querySelectorAll('img')).toHaveLength(2);
    expect(useBackgroundStore.getState().previous).toBeNull();
    act(() => vi.advanceTimersByTime(800));
    expect(container.querySelectorAll('img')).toHaveLength(1);
    expect(screen.getByTestId('background-image').getAttribute('src')).toContain('1414609245224');
    vi.useRealTimers();
  });

  it('keeps the current image and reports an error when the new one fails', () => {
    render(<BackgroundLayer />);
    act(() => last().onload?.());
    const firstSrc = screen.getByTestId('background-image').getAttribute('src');
    act(() => useBackgroundStore.getState().applyCustomUrl('https://example.com/broken.jpg'));
    act(() => last().onerror?.());
    expect(screen.getByTestId('background-image')).toHaveAttribute('src', firstSrc);
    expect(useBackgroundStore.getState()).toMatchObject({ sceneId: 'pine-forest', error: LOAD_ERRORS.custom });
  });

  it('applies the per-scene minimum overlay', () => {
    useBackgroundStore.setState({ sceneId: 'beach', overlay: 0 });
    render(<BackgroundLayer />);
    expect(screen.getByTestId('background-overlay')).toHaveStyle({ opacity: '0.35' });
  });

  it('disables Ken Burns with prefers-reduced-motion', () => {
    vi.stubGlobal('matchMedia', (q: string) => ({ matches: q.includes('reduce'), addEventListener() {}, removeEventListener() {} }));
    render(<BackgroundLayer />);
    expect(screen.getByTestId('background-motion').style.animation).toBe('');
  });
});
