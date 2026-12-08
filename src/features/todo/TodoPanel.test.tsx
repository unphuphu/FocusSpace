import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { localDateKey } from '../../shared/date';
import { formatDayLabel } from './formatDayLabel';
import { TodoPanel } from './TodoPanel';
import { useTodoStore } from './todoStore';

let mobile = false;
// jsdom has no matchMedia; stub it (mobile toggled per test).
function stubMatchMedia() {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: mobile,
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
}

beforeEach(() => {
  mobile = false;
  stubMatchMedia();
  useTodoStore.setState({ tasks: [], lastResetDate: localDateKey() });
});

describe('TodoPanel', () => {
  it('shows the empty state and footer', () => {
    render(<TodoPanel />);
    expect(screen.getByText('Plan your day — add your first task')).toBeInTheDocument();
    expect(screen.getByText(/Resets at midnight/)).toBeInTheDocument();
    expect(screen.getByText('0 of 0 completed · 0%')).toBeInTheDocument();
  });

  it('adds a task via Enter, checks it and updates progress', async () => {
    const user = userEvent.setup();
    render(<TodoPanel />);
    const input = screen.getByRole('textbox', { name: 'Add a task' });
    await user.type(input, 'Write spec{Enter}');
    await user.type(input, 'Read{Enter}');
    expect(input).toHaveValue('');
    expect(screen.getAllByRole('listitem')).toHaveLength(2);
    expect(screen.getByText('0 of 2 completed · 0%')).toBeInTheDocument();

    const box = screen.getByRole('checkbox', { name: 'Write spec' });
    await user.click(box);
    expect(box).toHaveAttribute('aria-checked', 'true');
    expect(screen.getByText('1 of 2 completed · 50%')).toBeInTheDocument();
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '50');
  });

  it('adds a repeating task with the + button and deletes it', async () => {
    const user = userEvent.setup();
    render(<TodoPanel />);
    const toggle = screen.getByRole('button', { name: 'Repeat daily' });
    await user.click(toggle);
    expect(toggle).toHaveAttribute('aria-pressed', 'true');
    await user.type(screen.getByRole('textbox', { name: 'Add a task' }), 'Stretch');
    await user.click(screen.getByRole('button', { name: 'Add task' }));
    expect(useTodoStore.getState().tasks[0]).toMatchObject({ title: 'Stretch', repeatDaily: true });
    expect(screen.getByRole('img', { name: 'Repeats daily' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Delete "Stretch"' }));
    expect(screen.queryByRole('listitem')).not.toBeInTheDocument();
  });

  it('edits inline on double-click; Esc cancels, Enter saves', async () => {
    const user = userEvent.setup();
    useTodoStore.getState().addTask('Old');
    render(<TodoPanel />);
    await user.dblClick(screen.getByText('Old'));
    const edit = screen.getByRole('textbox', { name: 'Edit task title' });
    await user.clear(edit);
    await user.type(edit, 'Nope{Escape}');
    expect(screen.getByText('Old')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Edit "Old"' }));
    const edit2 = screen.getByRole('textbox', { name: 'Edit task title' });
    await user.clear(edit2);
    await user.type(edit2, 'New{Enter}');
    expect(screen.getByText('New')).toBeInTheDocument();
  });

  it('tapping the title edits on mobile; blur saves', async () => {
    mobile = true;
    const user = userEvent.setup();
    useTodoStore.getState().addTask('Tap me');
    render(<TodoPanel />);
    await user.click(screen.getByText('Tap me'));
    const edit = screen.getByRole('textbox', { name: 'Edit task title' });
    expect(edit).toHaveFocus();
    await user.type(edit, '!');
    await user.tab();
    expect(useTodoStore.getState().tasks[0]?.title).toBe('Tap me!');
  });

  it('formats the day label', () => {
    expect(formatDayLabel('2026-12-08')).toBe('Tue, Dec 8');
  });
});
