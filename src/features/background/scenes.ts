/**
 * Built-in background scenes (PRD F4.1). Photos are served by the Unsplash CDN
 * (Unsplash License: free to use; credit is courteous, not required).
 *
 * Every photo id below was verified to return HTTP 200 `image/jpeg` at
 * w=400/1080/1920/2560 on 2026-12-08.
 *
 * `minOverlay` (percent): measured centre-region luminance was too high for
 * white text at 4.5:1 with the default 25% overlay, so the effective overlay is
 * `max(overlay, minOverlay)` for those scenes.
 */
export type SceneId =
  | 'pine-forest'
  | 'ocean'
  | 'mountains'
  | 'beach'
  | 'rainy-window'
  | 'cozy-cafe'
  | 'cozy-room'
  | 'city-night';

export interface Scene {
  id: SceneId;
  label: string;
  /** Unsplash CDN id, i.e. the part after `photo-`. */
  photoId: string;
  /** Photographer credit when known; otherwise credited generically to Unsplash. */
  credit?: { name: string; profileUrl: string };
  /** Minimum overlay darkness in percent (0–70) for very bright photos. */
  minOverlay?: number;
}

export const SCENES: readonly Scene[] = [
  { id: 'pine-forest', label: 'Pine Forest', photoId: '1511497584788-876760111969' },
  { id: 'ocean', label: 'Ocean', photoId: '1414609245224-afa02bfb3fda' },
  {
    id: 'mountains',
    label: 'Mountains',
    photoId: '1506905925346-21bda4d32df4',
    credit: { name: 'Benjamin Voros', profileUrl: 'https://unsplash.com/@vorosbenisop' },
  },
  { id: 'beach', label: 'Beach', photoId: '1473116763249-2faaef81ccda', minOverlay: 35 },
  { id: 'rainy-window', label: 'Rainy Window', photoId: '1515694346937-94d85e41e6f0', minOverlay: 20 },
  { id: 'cozy-cafe', label: 'Cozy Café', photoId: '1501339847302-ac426a4a7cbb' },
  { id: 'cozy-room', label: 'Cozy Room', photoId: '1617104678098-de229db51175' },
  { id: 'city-night', label: 'City Night', photoId: '1536599018102-9f803c140fc1' },
];

export const DEFAULT_SCENE_ID: SceneId = 'pine-forest';

/** Thumbnail size for the scene grid (16:10). */
export const THUMB_WIDTH = 400;
export const THUMB_HEIGHT = 250;

/** Responsive background widths (TECH_ARCHITECTURE §4.4). */
export const IMAGE_WIDTHS = [1080, 1920, 2560] as const;
export type ImageWidth = (typeof IMAGE_WIDTHS)[number];

export function isSceneId(value: unknown): value is SceneId {
  return typeof value === 'string' && SCENES.some((s) => s.id === value);
}

export function getScene(id: SceneId): Scene {
  // SCENES contains every SceneId, so the fallback is unreachable in practice.
  return SCENES.find((s) => s.id === id) ?? (SCENES[0] as Scene);
}

/** Unsplash CDN URL for a scene at the given width (and optional cropped height). */
export function buildSceneUrl(scene: Pick<Scene, 'photoId'>, width: number, height?: number): string {
  const h = height ? `&h=${height}` : '';
  return `https://images.unsplash.com/photo-${scene.photoId}?auto=format&fit=crop&q=75&w=${width}${h}`;
}

/** Smallest standard width that covers the physical viewport width. */
export function pickImageWidth(viewportWidth: number, devicePixelRatio = 1): ImageWidth {
  const dpr = Number.isFinite(devicePixelRatio) && devicePixelRatio > 0 ? devicePixelRatio : 1;
  const px = viewportWidth * dpr;
  if (px <= 1080) return 1080;
  if (px <= 1920) return 1920;
  return 2560;
}

/** Width for the current window (1920 when there is no window, e.g. SSR/tests). */
export function currentImageWidth(): ImageWidth {
  if (typeof window === 'undefined') return 1920;
  return pickImageWidth(window.innerWidth, window.devicePixelRatio);
}
