import { useMusicStore } from './musicStore';

/** True while YouTube is playing (dock indicator). */
export function useIsMusicPlaying(): boolean {
  return useMusicStore((s) => s.status === 'playing');
}
