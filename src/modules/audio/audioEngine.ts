import type { AmbientTensionLevel, AudioEngine, SoundEffectId } from './types';

/**
 * Original procedural suspense audio engine for Case Fracture (Task 18-B).
 *
 * - 100% original Web Audio API synthesis: zero external files, zero third-party music,
 *   zero voice acting, zero network requests.
 * - Restrained dark thriller palette: low D-minor sub drone, subtle room tone, sparse
 *   filtered harmonic swells, and crisp minimal UI foley.
 * - Graceful no-op when Web Audio API is unavailable (e.g., jsdom or muted environments).
 */

type AudioContextCtor = typeof AudioContext;

function getAudioContextCtor(): AudioContextCtor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    AudioContext?: AudioContextCtor;
    webkitAudioContext?: AudioContextCtor;
  };
  return w.AudioContext ?? w.webkitAudioContext ?? null;
}

const TENSION_PARAMS: Readonly<
  Record<
    AmbientTensionLevel,
    { readonly filterHz: number; readonly droneGain: number; readonly swellHz: number }
  >
> = {
  calm: { filterHz: 210, droneGain: 0.08, swellHz: 146.83 }, // D3
  investigation: { filterHz: 260, droneGain: 0.1, swellHz: 164.81 }, // E3
  forensic: { filterHz: 320, droneGain: 0.12, swellHz: 174.61 }, // F3
  closing: { filterHz: 190, droneGain: 0.09, swellHz: 130.81 }, // C3
};

export function createSuspenseAudioEngine(
  initialVolume = 0.5,
  initialMuted = false,
): AudioEngine {
  let ctx: AudioContext | null = null;
  let masterGain: GainNode | null = null;
  let ambientBus: GainNode | null = null;
  let ambientFilter: BiquadFilterNode | null = null;
  let droneOscA: OscillatorNode | null = null;
  let droneOscB: OscillatorNode | null = null;
  let noiseSource: AudioBufferSourceNode | null = null;
  let swellTimer: ReturnType<typeof setInterval> | null = null;

  let volume = Math.max(0, Math.min(1, initialVolume));
  let muted = initialMuted;
  let ambientRunning = false;
  let tension: AmbientTensionLevel = 'calm';
  let disposed = false;

  function ensureContext(): AudioContext | null {
    if (disposed) return null;
    if (ctx) return ctx;
    const Ctor = getAudioContextCtor();
    if (!Ctor) return null;
    try {
      ctx = new Ctor();
      masterGain = ctx.createGain();
      masterGain.gain.value = muted ? 0 : volume;
      masterGain.connect(ctx.destination);
      return ctx;
    } catch {
      ctx = null;
      masterGain = null;
      return null;
    }
  }

  function applyMasterGain() {
    if (!ctx || !masterGain) return;
    const target = muted ? 0 : volume;
    try {
      const now = ctx.currentTime;
      masterGain.gain.cancelScheduledValues(now);
      masterGain.gain.setTargetAtTime(target, now, 0.04);
    } catch {
      masterGain.gain.value = target;
    }
  }

  function triggerHarmonicSwell() {
    if (!ctx || !ambientBus || !ambientRunning || muted || volume <= 0.01) return;
    try {
      const now = ctx.currentTime;
      const baseHz = TENSION_PARAMS[tension].swellHz;
      // Sparse restrained minor-second / fifth cinematic pulse
      const noteChoices = [baseHz, baseHz * 1.5, baseHz * 1.1892]; // root, fifth, minor third
      const freq = noteChoices[Math.floor(Math.random() * noteChoices.length)] ?? baseHz;

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const filter = ctx.createBiquadFilter();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(TENSION_PARAMS[tension].filterHz * 2.1, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.032, now + 2.2);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 6.4);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ambientBus);

      osc.start(now);
      osc.stop(now + 6.6);
    } catch {
      // Ignore audio scheduling errors safely.
    }
  }

  function startAmbient() {
    if (ambientRunning || disposed) return;
    const ac = ensureContext();
    if (!ac || !masterGain) return;
    if (ac.state === 'suspended') {
      void ac.resume().catch(() => {});
    }

    try {
      const now = ac.currentTime;
      const params = TENSION_PARAMS[tension];

      ambientBus = ac.createGain();
      ambientBus.gain.setValueAtTime(0.0001, now);
      ambientBus.gain.linearRampToValueAtTime(1, now + 1.8);
      ambientBus.connect(masterGain);

      ambientFilter = ac.createBiquadFilter();
      ambientFilter.type = 'lowpass';
      ambientFilter.frequency.setValueAtTime(params.filterHz, now);
      ambientFilter.Q.value = 0.7;
      ambientFilter.connect(ambientBus);

      // Warm dark D-minor fifth drone (D2 + A2 slightly detuned for subtle movement)
      const droneGain = ac.createGain();
      droneGain.gain.value = params.droneGain;
      droneGain.connect(ambientFilter);

      droneOscA = ac.createOscillator();
      droneOscA.type = 'triangle';
      droneOscA.frequency.value = 73.42; // D2
      droneOscA.connect(droneGain);
      droneOscA.start(now);

      droneOscB = ac.createOscillator();
      droneOscB.type = 'sine';
      droneOscB.frequency.value = 110.15; // A2 + gentle beating
      droneOscB.connect(droneGain);
      droneOscB.start(now);

      // Subtle filtered room-tone bed (short looping brown/pink noise buffer)
      const sampleRate = ac.sampleRate || 44100;
      const bufLen = sampleRate * 3;
      const noiseBuf = ac.createBuffer(1, bufLen, sampleRate);
      const data = noiseBuf.getChannelData(0);
      let lastOut = 0;
      for (let i = 0; i < bufLen; i += 1) {
        const white = Math.random() * 2 - 1;
        lastOut = (lastOut + 0.02 * white) / 1.02;
        data[i] = lastOut * 0.6;
      }

      const noiseGain = ac.createGain();
      noiseGain.gain.value = 0.028;
      noiseSource = ac.createBufferSource();
      noiseSource.buffer = noiseBuf;
      noiseSource.loop = true;
      noiseSource.connect(noiseGain);
      noiseGain.connect(ambientFilter);
      noiseSource.start(now);

      ambientRunning = true;
      swellTimer = setInterval(triggerHarmonicSwell, 9500);
    } catch {
      ambientRunning = false;
    }
  }

  function stopAmbient() {
    if (swellTimer !== null) {
      clearInterval(swellTimer);
      swellTimer = null;
    }
    try {
      droneOscA?.stop();
      droneOscB?.stop();
      noiseSource?.stop();
    } catch {
      // Ignore stop errors if already stopped.
    }
    droneOscA = null;
    droneOscB = null;
    noiseSource = null;
    ambientFilter = null;
    ambientBus = null;
    ambientRunning = false;
  }

  function playTone({
    freq,
    endFreq,
    type = 'sine',
    duration = 0.14,
    gainPeak = 0.08,
    delay = 0,
    filterHz = 1600,
  }: {
    freq: number;
    endFreq?: number;
    type?: OscillatorType;
    duration?: number;
    gainPeak?: number;
    delay?: number;
    filterHz?: number;
  }) {
    if (disposed || muted || volume <= 0.01) return;
    const ac = ensureContext();
    if (!ac || !masterGain) return;
    if (ac.state === 'suspended') {
      void ac.resume().catch(() => {});
    }
    try {
      const start = ac.currentTime + delay;
      const osc = ac.createOscillator();
      const filter = ac.createBiquadFilter();
      const gain = ac.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(freq, start);
      if (endFreq !== undefined) {
        osc.frequency.exponentialRampToValueAtTime(
          Math.max(20, endFreq),
          start + duration,
        );
      }

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(filterHz, start);

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(gainPeak, start + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(masterGain);

      osc.start(start);
      osc.stop(start + duration + 0.02);
    } catch {
      // Never block UI on audio errors.
    }
  }

  function playSfx(id: SoundEffectId) {
    switch (id) {
      case 'click':
        playTone({
          freq: 520,
          endFreq: 260,
          type: 'triangle',
          duration: 0.055,
          gainPeak: 0.045,
          filterHz: 1100,
        });
        break;
      case 'pin':
        playTone({
          freq: 392,
          endFreq: 523.25,
          type: 'triangle',
          duration: 0.11,
          gainPeak: 0.06,
          filterHz: 1400,
        });
        break;
      case 'unpin':
        playTone({
          freq: 349.23,
          endFreq: 246.94,
          type: 'triangle',
          duration: 0.09,
          gainPeak: 0.05,
          filterHz: 950,
        });
        break;
      case 'reveal':
        playTone({
          freq: 293.66,
          type: 'sine',
          duration: 0.28,
          gainPeak: 0.055,
          filterHz: 900,
        });
        playTone({
          freq: 440,
          type: 'sine',
          duration: 0.36,
          gainPeak: 0.04,
          delay: 0.07,
          filterHz: 1100,
        });
        break;
      case 'match':
        // Restrained resonant deduction confirmation chord (D3 -> A3 -> F4)
        playTone({
          freq: 146.83,
          type: 'triangle',
          duration: 0.55,
          gainPeak: 0.08,
          filterHz: 850,
        });
        playTone({
          freq: 220,
          type: 'sine',
          duration: 0.6,
          gainPeak: 0.06,
          delay: 0.06,
          filterHz: 1200,
        });
        playTone({
          freq: 349.23,
          type: 'sine',
          duration: 0.65,
          gainPeak: 0.045,
          delay: 0.14,
          filterHz: 1400,
        });
        break;
      case 'insufficient':
        // Muted low double tap — non-punitive, calm
        playTone({
          freq: 196,
          endFreq: 164.81,
          type: 'triangle',
          duration: 0.13,
          gainPeak: 0.055,
          filterHz: 600,
        });
        playTone({
          freq: 155.56,
          endFreq: 130.81,
          type: 'triangle',
          duration: 0.18,
          gainPeak: 0.045,
          delay: 0.1,
          filterHz: 520,
        });
        break;
      case 'transition':
        playTone({
          freq: 110,
          endFreq: 82.41,
          type: 'sine',
          duration: 0.42,
          gainPeak: 0.06,
          filterHz: 420,
        });
        break;
      case 'stamp':
        playTone({
          freq: 130.81,
          endFreq: 55,
          type: 'triangle',
          duration: 0.18,
          gainPeak: 0.11,
          filterHz: 480,
        });
        break;
      case 'ending_false':
        playTone({
          freq: 146.83,
          type: 'sine',
          duration: 0.9,
          gainPeak: 0.07,
          filterHz: 650,
        });
        playTone({
          freq: 155.56,
          type: 'sine',
          duration: 1.1,
          gainPeak: 0.045,
          delay: 0.25,
          filterHz: 580,
        });
        break;
      case 'ending_true':
        // Open, quiet resolution (D3 -> A3 -> D4)
        playTone({
          freq: 146.83,
          type: 'sine',
          duration: 1.1,
          gainPeak: 0.075,
          filterHz: 950,
        });
        playTone({
          freq: 220,
          type: 'sine',
          duration: 1.2,
          gainPeak: 0.055,
          delay: 0.18,
          filterHz: 1200,
        });
        playTone({
          freq: 293.66,
          type: 'sine',
          duration: 1.4,
          gainPeak: 0.05,
          delay: 0.36,
          filterHz: 1500,
        });
        break;
    }
  }

  return {
    isAvailable: () => getAudioContextCtor() !== null,
    unlock: () => {
      const ac = ensureContext();
      if (ac && ac.state === 'suspended') {
        void ac.resume().catch(() => {});
      }
    },
    setVolume: (next: number) => {
      volume = Math.max(0, Math.min(1, Number.isFinite(next) ? next : 0.5));
      applyMasterGain();
    },
    setMuted: (next: boolean) => {
      muted = Boolean(next);
      applyMasterGain();
    },
    setTension: (level: AmbientTensionLevel) => {
      tension = level;
      if (ctx && ambientFilter) {
        try {
          ambientFilter.frequency.setTargetAtTime(
            TENSION_PARAMS[level].filterHz,
            ctx.currentTime,
            0.6,
          );
        } catch {
          // Ignore parameter ramp error.
        }
      }
    },
    startAmbient,
    stopAmbient,
    playSfx,
    dispose: () => {
      disposed = true;
      stopAmbient();
      if (ctx) {
        void ctx.close().catch(() => {});
        ctx = null;
      }
      masterGain = null;
    },
  };
}
