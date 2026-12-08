import { act, fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { LOAD_ERRORS, useBackgroundStore } from './backgroundStore';
import { CustomizePanel } from './CustomizePanel';

vi.mock('../pomodoro/TimerSettings', () => ({
  TimerSettings: () => <div data-testid="timer-settings" />,
}));

const initial = useBackgroundStore.getState();
beforeEach(() => useBackgroundStore.setState(initial, true));

describe('CustomizePanel', () => {
  it('shows Background tab by default and switches to Timer', () => {
    render(<CustomizePanel />);
    expect(screen.getByRole('tab', { name: 'Background' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getAllByRole('button', { pressed: false }).length).toBeGreaterThan(0);
    expect(screen.queryByTestId('timer-settings')).toBeNull();
    fireEvent.click(screen.getByRole('tab', { name: 'Timer' }));
    expect(screen.getByTestId('timer-settings')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Ocean background' })).toBeNull();
  });

  it('renders 8 lazy thumbnails and marks the clicked scene pressed', () => {
    const { container } = render(<CustomizePanel />);
    const imgs = container.querySelectorAll('img[loading="lazy"]');
    expect(imgs).toHaveLength(8);
    expect(screen.getByRole('button', { name: 'Pine Forest background' })).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(screen.getByRole('button', { name: 'Ocean background' }));
    expect(screen.getByRole('button', { name: 'Ocean background' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: 'Pine Forest background' })).toHaveAttribute('aria-pressed', 'false');
    expect(useBackgroundStore.getState().sceneId).toBe('ocean');
  });

  it('validates and applies a custom URL, deselecting scenes', () => {
    render(<CustomizePanel />);
    const input = screen.getByRole('textbox', { name: 'Custom image URL' });
    fireEvent.change(input, { target: { value: 'http://example.com/a.jpg' } });
    fireEvent.click(screen.getByRole('button', { name: 'Apply' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Only https://');
    expect(useBackgroundStore.getState().customUrl).toBeNull();

    fireEvent.change(input, { target: { value: 'https://example.com/a.jpg' } });
    expect(screen.getByRole('alert')).toHaveTextContent('');
    fireEvent.click(screen.getByRole('button', { name: 'Apply' }));
    expect(useBackgroundStore.getState().customUrl).toBe('https://example.com/a.jpg');
    expect(screen.queryAllByRole('button', { pressed: true })).toHaveLength(0);
  });

  it('shows the load error from the store', () => {
    render(<CustomizePanel />);
    act(() => useBackgroundStore.setState({ error: LOAD_ERRORS.custom }));
    expect(screen.getByRole('alert')).toHaveTextContent('Couldn’t load that image — keeping the current background.');
    fireEvent.change(screen.getByRole('textbox', { name: 'Custom image URL' }), { target: { value: 'x' } });
    expect(useBackgroundStore.getState().error).toBeNull();
  });

  it('updates overlay via the slider', () => {
    render(<CustomizePanel />);
    const slider = screen.getByRole('slider', { name: 'Overlay darkness' });
    expect(slider).toHaveAttribute('max', '70');
    fireEvent.change(slider, { target: { value: '40' } });
    expect(useBackgroundStore.getState().overlay).toBe(40);
    expect(screen.getByText('40%')).toBeInTheDocument();
  });

  it('reset asks for confirmation before clearing data', () => {
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
    localStorage.setItem('fs:todo', '{}');
    render(<CustomizePanel />);
    fireEvent.click(screen.getByRole('button', { name: 'Reset all settings' }));
    expect(confirm).toHaveBeenCalledWith('Reset all FocusSpace settings and tasks?');
    expect(localStorage.getItem('fs:todo')).toBe('{}');
    confirm.mockRestore();
  });
});
