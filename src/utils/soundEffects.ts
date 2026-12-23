export type SuccessSoundVariant = 'normal' | 'grand';

const SOUND_STORAGE_KEY = 'gobebas_sound_enabled_v1';

let sharedAudioCtx: AudioContext | null = null;
let sharedMasterOut: AudioNode | null = null;
let sharedNoiseBuffer: AudioBuffer | null = null;

type WindowWithWebkitAudio = Window & {
  AudioContext?: typeof AudioContext;
  webkitAudioContext?: typeof AudioContext;
};

export function isSoundEnabled(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    const raw = window.localStorage.getItem(SOUND_STORAGE_KEY);
    if (raw === 'false' || raw === '0') return false;
    return true;
  } catch {
    return true;
  }
}

export function setSoundEnabled(enabled: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SOUND_STORAGE_KEY, enabled ? 'true' : 'false');
  } catch {
    // Ignore storage quota / privacy mode errors cleanly
  }
}

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const win = window as WindowWithWebkitAudio;
  const AudioCtx = win.AudioContext || win.webkitAudioContext;
  if (!AudioCtx) return null;

  if (!sharedAudioCtx || sharedAudioCtx.state === 'closed') {
    try {
      sharedAudioCtx = new AudioCtx();
      sharedMasterOut = null;
      sharedNoiseBuffer = null;
    } catch {
      return null;
    }
  }
  return sharedAudioCtx;
}

function withActiveAudioContext(fn: (ctx: AudioContext) => void): void {
  if (!isSoundEnabled()) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    if (ctx.state === 'suspended') {
      void ctx
        .resume()
        .then(() => {
          try {
            fn(ctx);
          } catch {
            // Ignore audio scheduling errors cleanly
          }
        })
        .catch(() => {});
    } else {
      fn(ctx);
    }
  } catch {
    // Ignore browser autoplay / audio errors cleanly
  }
}

function createMasterOutput(ctx: AudioContext): AudioNode {
  if (sharedMasterOut) return sharedMasterOut;

  const masterGain = ctx.createGain();
  masterGain.gain.setValueAtTime(0.68, ctx.currentTime);
  masterGain.connect(ctx.destination);

  if (typeof ctx.createDynamicsCompressor === 'function') {
    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.setValueAtTime(-14, ctx.currentTime);
    compressor.knee.setValueAtTime(18, ctx.currentTime);
    compressor.ratio.setValueAtTime(4, ctx.currentTime);
    compressor.attack.setValueAtTime(0.004, ctx.currentTime);
    compressor.release.setValueAtTime(0.15, ctx.currentTime);
    compressor.connect(masterGain);
    sharedMasterOut = compressor;
    return compressor;
  }

  sharedMasterOut = masterGain;
  return masterGain;
}

function getNoiseBuffer(ctx: AudioContext): AudioBuffer | null {
  if (sharedNoiseBuffer && sharedNoiseBuffer.sampleRate === ctx.sampleRate) {
    return sharedNoiseBuffer;
  }
  if (typeof ctx.createBuffer !== 'function') return null;

  const length = Math.max(1, Math.floor(ctx.sampleRate * 0.08));
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const channel = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) {
    channel[i] = (Math.random() * 2 - 1) * (1 - i / length);
  }
  sharedNoiseBuffer = buffer;
  return buffer;
}

function scheduleChimeNote(
  ctx: AudioContext,
  output: AudioNode,
  freq: number,
  startTime: number,
  duration: number,
  peakGain: number,
): void {
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(3800, startTime);
  filter.Q.setValueAtTime(0.7, startTime);

  const env = ctx.createGain();
  env.gain.setValueAtTime(0.0001, startTime);
  env.gain.linearRampToValueAtTime(peakGain, startTime + 0.009);
  env.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

  const oscPrimary = ctx.createOscillator();
  oscPrimary.type = 'triangle';
  oscPrimary.frequency.setValueAtTime(freq, startTime);

  const oscHarmonic = ctx.createOscillator();
  oscHarmonic.type = 'sine';
  oscHarmonic.frequency.setValueAtTime(freq * 2, startTime);

  const harmonicGain = ctx.createGain();
  harmonicGain.gain.setValueAtTime(0.24, startTime);

  oscPrimary.connect(filter);
  oscHarmonic.connect(harmonicGain);
  harmonicGain.connect(filter);
  filter.connect(env);
  env.connect(output);

  oscPrimary.start(startTime);
  oscHarmonic.start(startTime);
  oscPrimary.stop(startTime + duration + 0.02);
  oscHarmonic.stop(startTime + duration + 0.02);
}

function scheduleConfettiPop(ctx: AudioContext, output: AudioNode, startTime: number): void {
  // Soft low-mid cannon pop
  const popOsc = ctx.createOscillator();
  popOsc.type = 'sine';
  popOsc.frequency.setValueAtTime(165, startTime);
  popOsc.frequency.exponentialRampToValueAtTime(52, startTime + 0.06);

  const popGain = ctx.createGain();
  popGain.gain.setValueAtTime(0.0001, startTime);
  popGain.gain.linearRampToValueAtTime(0.2, startTime + 0.004);
  popGain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.075);

  popOsc.connect(popGain);
  popGain.connect(output);
  popOsc.start(startTime);
  popOsc.stop(startTime + 0.085);

  // Subtle airy confetti burst
  const noiseBuffer = getNoiseBuffer(ctx);
  if (noiseBuffer) {
    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuffer;

    const bandpass = ctx.createBiquadFilter();
    bandpass.type = 'bandpass';
    bandpass.frequency.setValueAtTime(2200, startTime);
    bandpass.Q.setValueAtTime(1.3, startTime);

    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.0001, startTime);
    noiseGain.gain.linearRampToValueAtTime(0.075, startTime + 0.005);
    noiseGain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.055);

    noise.connect(bandpass);
    bandpass.connect(noiseGain);
    noiseGain.connect(output);
    noise.start(startTime);
    noise.stop(startTime + 0.065);
  }
}

/**
 * Plays a cheerful confetti-pop + ascending major chime when the user answers correctly.
 */
export function playSuccessSound(variant: SuccessSoundVariant = 'normal'): void {
  withActiveAudioContext((ctx) => {
    const output = createMasterOutput(ctx);
    const now = ctx.currentTime;

    scheduleConfettiPop(ctx, output, now);

    if (variant === 'grand') {
      // Bright 5-step fanfare arpeggio: C5 -> E5 -> G5 -> C6 -> E6 + warm chord shimmer
      const notes = [
        { freq: 523.25, delay: 0.02, dur: 0.25, gain: 0.16 },
        { freq: 659.25, delay: 0.08, dur: 0.25, gain: 0.17 },
        { freq: 783.99, delay: 0.14, dur: 0.27, gain: 0.18 },
        { freq: 1046.5, delay: 0.2, dur: 0.38, gain: 0.2 },
        { freq: 1318.51, delay: 0.27, dur: 0.56, gain: 0.21 },
      ];
      for (const n of notes) {
        scheduleChimeNote(ctx, output, n.freq, now + n.delay, n.dur, n.gain);
      }
      scheduleChimeNote(ctx, output, 523.25, now + 0.27, 0.5, 0.075);
      scheduleChimeNote(ctx, output, 783.99, now + 0.27, 0.5, 0.075);
    } else {
      // Crisp 4-step ascending chime: C5 -> E5 -> G5 -> C6
      const notes = [
        { freq: 523.25, delay: 0.02, dur: 0.22, gain: 0.16 },
        { freq: 659.25, delay: 0.085, dur: 0.23, gain: 0.17 },
        { freq: 783.99, delay: 0.15, dur: 0.25, gain: 0.18 },
        { freq: 1046.5, delay: 0.215, dur: 0.45, gain: 0.21 },
      ];
      for (const n of notes) {
        scheduleChimeNote(ctx, output, n.freq, now + n.delay, n.dur, n.gain);
      }
    }
  });
}

function scheduleSoftErrorTone(
  ctx: AudioContext,
  output: AudioNode,
  startFreq: number,
  endFreq: number,
  startTime: number,
  duration: number,
  peakGain: number,
  filterCutoffStart: number,
  filterCutoffEnd: number,
): void {
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(filterCutoffStart, startTime);
  filter.frequency.exponentialRampToValueAtTime(filterCutoffEnd, startTime + duration);
  filter.Q.setValueAtTime(0.8, startTime);

  const env = ctx.createGain();
  env.gain.setValueAtTime(0.0001, startTime);
  env.gain.linearRampToValueAtTime(peakGain, startTime + 0.012);
  env.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

  const oscTri = ctx.createOscillator();
  oscTri.type = 'triangle';
  oscTri.frequency.setValueAtTime(startFreq, startTime);
  oscTri.frequency.exponentialRampToValueAtTime(endFreq, startTime + duration * 0.9);

  const oscSine = ctx.createOscillator();
  oscSine.type = 'sine';
  oscSine.frequency.setValueAtTime(startFreq, startTime);
  oscSine.frequency.exponentialRampToValueAtTime(endFreq, startTime + duration * 0.9);

  const triGain = ctx.createGain();
  triGain.gain.setValueAtTime(0.55, startTime);

  const sineGain = ctx.createGain();
  sineGain.gain.setValueAtTime(0.65, startTime);

  oscTri.connect(triGain);
  oscSine.connect(sineGain);
  triGain.connect(filter);
  sineGain.connect(filter);
  filter.connect(env);
  env.connect(output);

  oscTri.start(startTime);
  oscSine.start(startTime);
  oscTri.stop(startTime + duration + 0.02);
  oscSine.stop(startTime + duration + 0.02);
}

/**
 * Plays a gentle, warm descending two-tone cue when an answer or test check fails.
 */
export function playErrorSound(): void {
  withActiveAudioContext((ctx) => {
    const output = createMasterOutput(ctx);
    const now = ctx.currentTime;

    // Warm, non-harsh descending marimba/synth cue (Eb4 -> D4, then Bb3 -> G3)
    scheduleSoftErrorTone(ctx, output, 311.13, 293.66, now, 0.125, 0.18, 950, 620);
    scheduleSoftErrorTone(ctx, output, 233.08, 196.0, now + 0.12, 0.27, 0.2, 780, 380);
  });
}

/**
 * Plays a brief single chime when the user unmutes sound effects.
 */
export function playSoundTogglePreview(): void {
  withActiveAudioContext((ctx) => {
    const output = createMasterOutput(ctx);
    scheduleChimeNote(ctx, output, 783.99, ctx.currentTime, 0.18, 0.15);
  });
}

export function resetAudioContextForTest(): void {
  sharedAudioCtx = null;
  sharedMasterOut = null;
  sharedNoiseBuffer = null;
}
