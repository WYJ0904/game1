import { createContext } from 'react';
import type { AmbientTensionLevel, AudioSettings, SoundEffectId } from './types';

export interface AudioContextValue {
  readonly settings: AudioSettings;
  readonly toggleMute: () => void;
  readonly setVolume: (volume: number) => void;
  readonly toggleAmbient: () => void;
  readonly setTension: (level: AmbientTensionLevel) => void;
  readonly playSfx: (id: SoundEffectId) => void;
}

export const AudioContext = createContext<AudioContextValue | null>(null);
