import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AudioContext, type AudioContextValue } from './AudioContext';
import { createSuspenseAudioEngine } from './audioEngine';
import type { AmbientTensionLevel, AudioEngine, SoundEffectId } from './types';

export interface AudioProviderProps {
  readonly initialVolume?: number;
  readonly initialMuted?: boolean;
  readonly children: ReactNode;
}

/**
 * Session-scoped audio provider (no persistent localStorage writes for guests).
 * Unlocks Web Audio cleanly on first user gesture and starts restrained ambient bed
 * only when the player toggles it on or begins playing.
 */
export function AudioProvider({
  initialVolume = 0.45,
  initialMuted = false,
  children,
}: AudioProviderProps) {
  const engineRef = useRef<AudioEngine | null>(null);
  const available = useMemo(() => {
    if (typeof window === 'undefined') return false;
    const w = window as unknown as {
      AudioContext?: unknown;
      webkitAudioContext?: unknown;
    };
    return Boolean(w.AudioContext ?? w.webkitAudioContext);
  }, []);

  const [muted, setMuted] = useState(initialMuted);
  const [volume, setVolumeState] = useState(initialVolume);
  const [ambientActive, setAmbientActive] = useState(false);

  const getEngine = useCallback(() => {
    if (engineRef.current === null) {
      engineRef.current = createSuspenseAudioEngine(initialVolume, initialMuted);
    }
    return engineRef.current;
  }, [initialVolume, initialMuted]);

  useEffect(() => {
    return () => {
      engineRef.current?.dispose();
      engineRef.current = null;
    };
  }, []);

  const toggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      const engine = getEngine();
      engine.unlock();
      engine.setMuted(next);
      return next;
    });
  }, [getEngine]);

  const setVolume = useCallback(
    (nextVolume: number) => {
      const clamped = Math.max(0, Math.min(1, nextVolume));
      setVolumeState(clamped);
      const engine = getEngine();
      engine.unlock();
      engine.setVolume(clamped);
      if (clamped > 0) {
        setMuted((prev) => {
          if (prev) engine.setMuted(false);
          return false;
        });
      }
    },
    [getEngine],
  );

  const toggleAmbient = useCallback(() => {
    const engine = getEngine();
    engine.unlock();
    setAmbientActive((prev) => {
      const next = !prev;
      if (next) {
        engine.startAmbient();
      } else {
        engine.stopAmbient();
      }
      return next;
    });
  }, [getEngine]);

  const setTension = useCallback((level: AmbientTensionLevel) => {
    engineRef.current?.setTension(level);
  }, []);

  const playSfx = useCallback(
    (id: SoundEffectId) => {
      getEngine().playSfx(id);
    },
    [getEngine],
  );

  const value = useMemo<AudioContextValue>(
    () => ({
      settings: { muted, volume, ambientActive, available },
      toggleMute,
      setVolume,
      toggleAmbient,
      setTension,
      playSfx,
    }),
    [
      muted,
      volume,
      ambientActive,
      available,
      toggleMute,
      setVolume,
      toggleAmbient,
      setTension,
      playSfx,
    ],
  );

  return <AudioContext.Provider value={value}>{children}</AudioContext.Provider>;
}
