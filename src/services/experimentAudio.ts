import type { SoundIntensity, SoundStimulus } from '../engine/soundExperiment';

type AudioContextConstructor = typeof AudioContext;
let activeContext: AudioContext | null = null;

function createContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Constructor = window.AudioContext ?? (window as typeof window & { webkitAudioContext?: AudioContextConstructor }).webkitAudioContext;
  if (!Constructor) return null;
  try {
    activeContext?.close().catch(() => undefined);
    activeContext = new Constructor();
    return activeContext;
  } catch {
    activeContext = null;
    return null;
  }
}

function tone(context: AudioContext, frequency: number, start: number, duration: number, volume: number, type: OscillatorType = 'sine'): void {
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, start);
  gain.gain.setValueAtTime(.0001, start);
  gain.gain.exponentialRampToValueAtTime(Math.max(.0002, volume), start + .018);
  gain.gain.exponentialRampToValueAtTime(.0001, start + duration);
  oscillator.connect(gain).connect(context.destination);
  oscillator.start(start);
  oscillator.stop(start + duration + .02);
}

export function stopExperimentAudio(): void {
  const context = activeContext;
  activeContext = null;
  if (context) void context.close().catch(() => undefined);
}

export function playExperimentStimulus(stimulus: SoundStimulus, intensity: SoundIntensity): void {
  const context = createContext();
  if (!context) return;
  const now = context.currentTime + .01;
  const scale = intensity === 'strong' ? 1 : .62;
  if (stimulus === 'bell') {
    tone(context, 784, now, .9, .15 * scale, 'sine');
    tone(context, 1176, now + .006, .64, .09 * scale, 'triangle');
    tone(context, 1568, now + .012, .4, .045 * scale, 'sine');
  } else if (stimulus === 'music-box') {
    [659, 784, 988, 784].forEach((frequency, index) => tone(context, frequency, now + index * .18, .28, .075 * scale, 'triangle'));
  } else {
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    const filter = context.createBiquadFilter();
    oscillator.type = intensity === 'strong' ? 'sawtooth' : 'square';
    oscillator.frequency.setValueAtTime(intensity === 'strong' ? 54 : 42, now);
    oscillator.frequency.linearRampToValueAtTime(intensity === 'strong' ? 86 : 58, now + .72);
    filter.type = 'lowpass'; filter.frequency.value = intensity === 'strong' ? 430 : 250;
    gain.gain.setValueAtTime(.0001, now); gain.gain.exponentialRampToValueAtTime(.09 * scale, now + .08); gain.gain.exponentialRampToValueAtTime(.0001, now + .82);
    oscillator.connect(filter).connect(gain).connect(context.destination); oscillator.start(now); oscillator.stop(now + .86);
    [130, 260].forEach((frequency, index) => tone(context, frequency, now + .1 + index * .17, .24, .028 * scale, 'sine'));
  }
  window.setTimeout(() => {
    if (activeContext === context) stopExperimentAudio();
  }, 1200);
}

export function playExperimentReset(): void {
  const context = createContext();
  if (!context) return;
  const now = context.currentTime + .01;
  [96, 72, 118].forEach((frequency, index) => tone(context, frequency, now + index * .11, .18, .045, index === 1 ? 'square' : 'triangle'));
  window.setTimeout(() => {
    if (activeContext === context) stopExperimentAudio();
  }, 650);
}
