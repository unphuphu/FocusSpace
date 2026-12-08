import { CloudLightning, CloudRain, Coffee, Flame, Keyboard, Trees, Waves, Wind, type LucideIcon } from 'lucide-react';

export const SOUND_IDS = ['rain', 'thunder', 'wind', 'forest', 'campfire', 'ocean', 'cafe', 'keyboard'] as const;
export type SoundId = (typeof SOUND_IDS)[number];

export interface SoundDef {
  id: SoundId;
  label: string;
  icon: LucideIcon;
  /** Public URL of the seamless loop (see public/sounds/CREDITS.md). */
  file: string;
  /** Initial track volume, 0–100. */
  defaultVolume: number;
}

const soundUrl = (id: string) => `${import.meta.env.BASE_URL}sounds/${id}.mp3`;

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
