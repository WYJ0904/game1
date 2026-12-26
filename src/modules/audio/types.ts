export type SoundEffectId =
  | 'click'
  | 'pin'
  | 'unpin'
  | 'reveal'
  | 'match'
  | 'insufficient'
  | 'transition'
  | 'stamp'
  | 'ending_false'
  | 'ending_true';

export type AmbientTensionLevel = 'calm' | 'investigation' | 'forensic' | 'closing';

export interface AudioSettings {
  readonly muted: boolean;
  /** Master gain in range [0, 1]. */
  readonly volume: number;
  readonly ambientActive: boolean;
  readonly available: boolean;
}

export interface AudioEngine {
  readonly isAvailable: () => boolean;
  readonly unlock: () => void;
  readonly setVolume: (volume: number) => void;
  readonly setMuted: (muted: boolean) => void;
  readonly setTension: (level: AmbientTensionLevel) => void;
  readonly startAmbient: () => void;
  readonly stopAmbient: () => void;
  readonly playSfx: (id: SoundEffectId) => void;
  readonly dispose: () => void;
}
