import { Coffee, Trees, Waves, type LucideIcon } from 'lucide-react';
import type { SoundId } from './sounds';

export interface Preset {
  id: string;
  label: string;
  icon: LucideIcon;
  /** Sounds turned on, with their volumes (0–100). Every other sound is turned off. */
  mix: Partial<Record<SoundId, number>>;
}

/** PRD F3.7. */
export const PRESETS: readonly Preset[] = [
  { id: 'rainy-cafe', label: 'Rainy Café', icon: Coffee, mix: { rain: 70, cafe: 45, thunder: 25 } },
  { id: 'forest-camp', label: 'Forest Camp', icon: Trees, mix: { forest: 60, campfire: 55, wind: 30 } },
  { id: 'ocean-night', label: 'Ocean Night', icon: Waves, mix: { ocean: 70, wind: 25 } },
];
