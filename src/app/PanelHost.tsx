import type { ReactNode } from 'react';
import { Sheet } from '../components/ui';
import { AmbientPanel } from '../features/ambient/AmbientPanel';
import { CustomizePanel } from '../features/background/CustomizePanel';
import { MusicPanel } from '../features/music/MusicPanel';
import { TodoPanel } from '../features/todo/TodoPanel';
import { useUiStore, type PanelId } from '../shared/uiStore';
import { dockButtonId } from './Dock';

const PANELS: Record<PanelId, { title: string; body: ReactNode }> = {
  music: { title: 'Music', body: <MusicPanel /> },
  ambient: { title: 'Ambient Sounds', body: <AmbientPanel /> },
  tasks: { title: 'Today', body: <TodoPanel /> },
  customize: { title: 'Customize', body: <CustomizePanel /> },
};

/** Renders every panel (kept mounted for state), only the active one is open. */
export function PanelHost() {
  const active = useUiStore((s) => s.activePanel);
  const close = useUiStore((s) => s.closePanel);
  return (
    <>
      {(Object.keys(PANELS) as PanelId[]).map((id) => (
        <Sheet key={id} open={active === id} onClose={close} title={PANELS[id].title} returnFocusId={dockButtonId(id)}>
          {PANELS[id].body}
        </Sheet>
      ))}
    </>
  );
}
