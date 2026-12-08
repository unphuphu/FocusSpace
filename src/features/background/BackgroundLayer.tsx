import { useEffect, useState } from 'react';
import { prefersReducedMotion } from '../../shared/platform';
import { effectiveOverlay, selectionSrc, useBackgroundStore } from './backgroundStore';
import { currentImageWidth } from './scenes';

const FADE_MS = 700;

/* Keyframes live with the component (TECH_ARCHITECTURE §4.4). */
const KEYFRAMES = `
@keyframes fs-kenburns {
  from { transform: scale(1) translate3d(0, 0, 0); }
  to { transform: scale(1.12) translate3d(-1.5%, -1%, 0); }
}
@keyframes fs-bg-fade-in {
  from { opacity: 0; }
  to { opacity: 1; }
}
`;

interface Layers {
  /** Image currently on top (fully visible once its fade ends). */
  front: string | null;
  /** Image underneath while the front one fades in. */
  back: string | null;
}

/** Full-bleed scene image + darkness overlay, behind everything (PRD F4). */
export function BackgroundLayer() {
  const [width] = useState(currentImageWidth);
  const [reducedMotion] = useState(prefersReducedMotion);
  const desired = useBackgroundStore((s) => selectionSrc(s, width));
  const overlay = useBackgroundStore(effectiveOverlay);
  const [layers, setLayers] = useState<Layers>({ front: null, back: null });

  // Preload the next image; swap only once it has loaded, otherwise keep the current one.
  useEffect(() => {
    if (!desired || desired === layers.front) return;
    let cancelled = false;
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      if (cancelled) return;
      setLayers((l) => ({ front: desired, back: l.front }));
      useBackgroundStore.getState().confirmLoaded();
    };
    img.onerror = () => {
      if (cancelled) return;
      useBackgroundStore.getState().reportLoadError();
    };
    img.src = desired;
    return () => {
      cancelled = true;
      img.onload = null;
      img.onerror = null;
    };
  }, [desired, layers.front]);

  // Remove the underlying layer once the fade-in has finished (timer is more reliable than animationend).
  useEffect(() => {
    if (!layers.back) return;
    const t = window.setTimeout(() => setLayers((l) => ({ ...l, back: null })), reducedMotion ? 0 : FADE_MS + 100);
    return () => window.clearTimeout(t);
  }, [layers.back, reducedMotion]);

  return (
    <div aria-hidden className="fixed inset-0 -z-10 overflow-hidden bg-linear-to-b from-canvas to-slate-800">
      <style>{KEYFRAMES}</style>
      <div
        data-testid="background-motion"
        className="absolute inset-0"
        style={
          reducedMotion
            ? undefined
            : { animation: 'fs-kenburns 50s ease-in-out infinite alternate', willChange: 'transform' }
        }
      >
        {layers.back && (
          <img src={layers.back} alt="" draggable={false} className="absolute inset-0 size-full object-cover" />
        )}
        {layers.front && (
          <img
            key={layers.front}
            src={layers.front}
            alt=""
            draggable={false}
            data-testid="background-image"
            className="absolute inset-0 size-full object-cover"
            style={reducedMotion ? undefined : { animation: `fs-bg-fade-in ${FADE_MS}ms ease-out both` }}
          />
        )}
      </div>
      <div
        data-testid="background-overlay"
        className="absolute inset-0 bg-black transition-opacity duration-300"
        style={{ opacity: overlay / 100 }}
      />
    </div>
  );
}
