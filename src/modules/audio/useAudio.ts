import { useContext } from 'react';
import { AudioContext, type AudioContextValue } from './AudioContext';

const FALLBACK_AUDIO: AudioContextValue = {
  settings: { muted: true, volume: 0, ambientActive: false, available: false },
  toggleMute: () => {},
  setVolume: () => {},
  toggleAmbient: () => {},
  setTension: () => {},
  playSfx: () => {},
};

export function useAudio(): AudioContextValue {
  return useContext(AudioContext) ?? FALLBACK_AUDIO;
}
