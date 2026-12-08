import type { MusicState } from './musicStore';

/** Playing, or loading/buffering because the user asked to play → show "Pause". */
export const isActivelyPlaying = (s: Pick<MusicState, 'status' | 'wantsPlay'>) =>
  s.status === 'playing' || ((s.status === 'loading' || s.status === 'buffering') && s.wantsPlay);
