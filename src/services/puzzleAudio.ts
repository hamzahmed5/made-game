import type { PuzzleSolution, RelayOperation } from '../engine/environmentalPuzzle';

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

function tone(context: AudioContext, frequency: number, start: number, duration: number, volume: number, type: OscillatorType = 'triangle'): void {
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, start);
  gain.gain.setValueAtTime(.0001, start);
  gain.gain.exponentialRampToValueAtTime(Math.max(.0002, volume), start + .012);
  gain.gain.exponentialRampToValueAtTime(.0001, start + duration);
  oscillator.connect(gain).connect(context.destination);
  oscillator.start(start);
  oscillator.stop(start + duration + .02);
}

function closeLater(context: AudioContext, delay: number): void {
  window.setTimeout(() => { if (activeContext === context) stopPuzzleAudio(); }, delay);
}

export function stopPuzzleAudio(): void {
  const context = activeContext;
  activeContext = null;
  if (context) void context.close().catch(() => undefined);
}

export function playPuzzleImpact(): void {
  const context = createContext();
  if (!context) return;
  const now = context.currentTime + .01;
  tone(context, 62, now, .85, .16, 'sawtooth');
  tone(context, 38, now + .08, 1.1, .13, 'square');
  tone(context, 880, now + .02, .16, .055, 'square');
  tone(context, 1320, now + .12, .12, .035, 'square');
  closeLater(context, 1400);
}

export function playRelayOperation(operation: RelayOperation, correct: boolean): void {
  const context = createContext();
  if (!context) return;
  const now = context.currentTime + .01;
  if (!correct) {
    tone(context, 1180, now, .11, .07, 'square');
    tone(context, 420, now + .06, .24, .06, 'sawtooth');
    closeLater(context, 420);
    return;
  }
  const base = operation === 'ground-coil' ? 112 : operation === 'lock-brake' ? 84 : 138;
  tone(context, base, now, .24, .07, 'triangle');
  tone(context, base * 1.5, now + .08, .2, .045, 'square');
  closeLater(context, 440);
}

export function playPuzzleResolution(solution: PuzzleSolution): void {
  const context = createContext();
  if (!context) return;
  const now = context.currentTime + .01;
  if (solution === 'forceful-clearance') {
    [52, 39, 72, 46].forEach((frequency, index) => tone(context, frequency, now + index * .18, .5, .11, index % 2 ? 'square' : 'sawtooth'));
    tone(context, 820, now + .28, .18, .06, 'square');
  } else {
    [74, 88, 102, 118].forEach((frequency, index) => tone(context, frequency, now + index * .22, .32, .065, 'triangle'));
    tone(context, solution === 'cooperative-lift' ? 196 : 164, now + .58, .46, .045, 'sine');
  }
  closeLater(context, 1500);
}
