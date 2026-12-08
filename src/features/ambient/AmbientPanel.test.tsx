import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { AmbientPanel } from './AmbientPanel';
import { DEFAULT_MASTER, defaultSounds, useAmbientStore } from './ambientStore';

describe('AmbientPanel', () => {
  beforeEach(() =>
    useAmbientStore.setState({
      sounds: defaultSounds(),
      master: DEFAULT_MASTER,
      muted: false,
      activePreset: null,
      loading: {},
      errors: {},
    }),
  );

  it('renders master, 3 presets and 8 sounds', () => {
    render(<AmbientPanel />);
    expect(screen.getByRole('slider', { name: 'Master volume' })).toHaveValue('80');
    expect(screen.getByRole('switch', { name: 'Mute all ambient sounds' })).toBeInTheDocument();
    expect(screen.getAllByRole('button', { pressed: false })).toHaveLength(3);
    expect(screen.getAllByRole('switch')).toHaveLength(9);
  });

  it('applies a preset and reflects it in the toggles', () => {
    render(<AmbientPanel />);
    fireEvent.click(screen.getByRole('button', { name: /Ocean Night/ }));
    expect(screen.getByRole('button', { name: /Ocean Night/ })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('switch', { name: 'Ocean Waves' })).toHaveAttribute('aria-checked', 'true');
    expect(screen.getByRole('switch', { name: 'Rain' })).toHaveAttribute('aria-checked', 'false');
  });

  it('disables a sound slider while it is off and enables it when toggled on', () => {
    render(<AmbientPanel />);
    const slider = screen.getByRole('slider', { name: 'Rain volume' });
    expect(slider).toBeDisabled();
    fireEvent.click(screen.getByRole('switch', { name: 'Rain' }));
    expect(slider).toBeEnabled();
    fireEvent.change(slider, { target: { value: '33' } });
    expect(useAmbientStore.getState().sounds.rain.volume).toBe(33);
  });

  it('shows loading and error states', () => {
    useAmbientStore.setState({ loading: { rain: true }, errors: { wind: 'HTTP 500' } });
    render(<AmbientPanel />);
    expect(screen.getByText('Loading…')).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent('Couldn’t load Wind');
  });

  it('mute all toggles the store', () => {
    render(<AmbientPanel />);
    fireEvent.click(screen.getByRole('switch', { name: 'Mute all ambient sounds' }));
    expect(useAmbientStore.getState().muted).toBe(true);
  });
});
