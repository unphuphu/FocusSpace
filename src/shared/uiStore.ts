import { create } from 'zustand';

export type PanelId = 'music' | 'ambient' | 'tasks' | 'customize';

interface UiState {
  activePanel: PanelId | null;
  zen: boolean;
  openPanel: (id: PanelId) => void;
  togglePanel: (id: PanelId) => void;
  closePanel: () => void;
  setZen: (zen: boolean) => void;
  toggleZen: () => void;
}

/** Only one panel open at a time (ADR-6). Not persisted. */
export const useUiStore = create<UiState>((set) => ({
  activePanel: null,
  zen: false,
  openPanel: (id) => set({ activePanel: id, zen: false }),
  togglePanel: (id) => set((s) => ({ activePanel: s.activePanel === id ? null : id, zen: false })),
  closePanel: () => set({ activePanel: null }),
  setZen: (zen) => set({ zen, activePanel: zen ? null : null }),
  toggleZen: () => set((s) => ({ zen: !s.zen, activePanel: null })),
}));
