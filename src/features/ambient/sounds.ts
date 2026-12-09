import { CloudLightning, CloudRain, Coffee, Flame, Keyboard, Trees, Waves, Wind, type LucideIcon } from 'lucide-react';

export const SOUND_IDS = ['rain', 'thunder', 'wind', 'forest', 'campfire', 'ocean', 'cafe', 'keyboard'] as const;
export type SoundId = (typeof SOUND_IDS)[number];

export interface SoundDef {
  id: SoundId;
  label: string;
  icon: LucideIcon;
  /** Content-hashed URL of the loop (see ./audio/CREDITS.md). */
  file: string;
  /** Initial track volume, 0–100. */
  defaultVolume: number;
}

/**
 * Bundled through Vite so each file gets a content hash in its name (assets/rain-<hash>.mp3).
 * Swapping a file therefore changes its URL, and long-lived browser caches never serve a stale
 * sound. (The old fixed /sounds/<id>.mp3 URLs were cached as immutable and kept old audio.)
 */
const SOUND_FILES = import.meta.glob<string>('./audio/*.mp3', { eager: true, query: '?url', import: 'default' });

function soundUrl(id: string): string {
  const url = SOUND_FILES[`./audio/${id}.mp3`];
  if (!url) throw new Error(`Missing ambient sound file: ${id}.mp3`);
  return url;
}

/** The 8 ambient loops (PRD F3.1), in display order. */
export const SOUNDS: readonly SoundDef[] = [
  { id: 'rain', label: 'Rain', icon: CloudRain, file: soundUrl('rain'), defaultVolume: 70 },
  { id: 'thunder', label: 'Thunder', icon: CloudLightning, file: soundUrl('thunder'), defaultVolume: 25 },
  { id: 'wind', label: 'Wind', icon: Wind, file: soundUrl('wind'), defaultVolume: 40 },
  { id: 'forest', label: 'Forest & Birds', icon: Trees, file: soundUrl('forest'), defaultVolume: 55 },
  { id: 'campfire', label: 'Campfire', icon: Flame, file: soundUrl('campfire'), defaultVolume: 60 },
  { id: 'ocean', label: 'Ocean Waves', icon: Waves, file: soundUrl('ocean'), defaultVolume: 50 },
  { id: 'cafe', label: 'Café', icon: Coffee, file: soundUrl('cafe'), defaultVolume: 45 },
  { id: 'keyboard', label: 'Keyboard', icon: Keyboard, file: soundUrl('keyboard'), defaultVolume: 35 },
];

export const SOUND_BY_ID = Object.fromEntries(SOUNDS.map((s) => [s.id, s])) as Record<SoundId, SoundDef>;
