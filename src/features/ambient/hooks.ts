import { useEffect } from 'react';
import { isAmbientActive, useAmbientStore } from './ambientStore';
import { bindAmbientEngine } from './engineBinding';

export { useAmbientStore } from './ambientStore';

/** True while ≥1 ambient sound is on, not muted and master > 0 (dock indicator). */
export function useIsAmbientActive(): boolean {
  return useAmbientStore(isAmbientActive);
}

/** Binds the store to the Web Audio engine for the lifetime of the calling component. */
export function useAmbientEngine(): void {
  useEffect(() => bindAmbientEngine(), []);
}
