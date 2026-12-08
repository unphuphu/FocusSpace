import { useEffect } from 'react';
import { useUiStore } from '../shared/uiStore';

/** Registry so features can plug actions in without the app importing their internals. */
type ShortcutAction = () => void;
const actions: Partial<Record<'toggleTimer' | 'resetTimer' | 'muteAll', ShortcutAction[]>> = {};

export function registerShortcut(name: keyof typeof actions, fn: ShortcutAction): () => void {
  (actions[name] ??= []).push(fn);
  return () => {
    actions[name] = actions[name]?.filter((f) => f !== fn);
  };
}

function isTyping(t: EventTarget | null): boolean {
  const el = t as HTMLElement | null;
  if (!el) return false;
  return el.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName);
}

/** Space start/pause · R reset · M mute all · Z zen · Esc close/exit zen (PRD F6.3). */
export function useKeyboardShortcuts(): void {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || isTyping(e.target)) return;
      const ui = useUiStore.getState();
      const run = (name: keyof typeof actions) => actions[name]?.forEach((f) => f());
      switch (e.key) {
        case ' ':
          if ((e.target as HTMLElement)?.tagName === 'BUTTON') return; // let buttons handle Space
          e.preventDefault();
          run('toggleTimer');
          break;
        case 'r':
        case 'R':
          run('resetTimer');
          break;
        case 'm':
        case 'M':
          run('muteAll');
          break;
        case 'z':
        case 'Z':
          ui.toggleZen();
          break;
        case 'Escape':
          if (ui.zen) ui.setZen(false);
          else if (ui.activePanel) ui.closePanel();
          break;
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
}
