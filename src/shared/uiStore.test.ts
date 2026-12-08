import { beforeEach, describe, expect, it } from 'vitest';
import { useUiStore } from './uiStore';

describe('uiStore', () => {
  beforeEach(() => useUiStore.setState({ activePanel: null, zen: false }));

  it('opens only one panel at a time', () => {
    useUiStore.getState().openPanel('music');
    useUiStore.getState().openPanel('tasks');
    expect(useUiStore.getState().activePanel).toBe('tasks');
  });

  it('toggles the same panel closed', () => {
    useUiStore.getState().togglePanel('ambient');
    useUiStore.getState().togglePanel('ambient');
    expect(useUiStore.getState().activePanel).toBeNull();
  });

  it('entering zen closes panels', () => {
    useUiStore.getState().openPanel('music');
    useUiStore.getState().toggleZen();
    expect(useUiStore.getState()).toMatchObject({ zen: true, activePanel: null });
  });
});
