type AudioContextConstructor = typeof AudioContext;

function createContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Constructor = window.AudioContext ?? (window as typeof window & { webkitAudioContext?: AudioContextConstructor }).webkitAudioContext;
  if (!Constructor) return null;
  try { return new Constructor(); } catch { return null; }
}

function noiseBuffer(context: AudioContext, duration: number): AudioBuffer {
  const buffer = context.createBuffer(1, Math.ceil(context.sampleRate * duration), context.sampleRate);
  const data = buffer.getChannelData(0);
  for (let index = 0; index < data.length; index += 1) data[index] = Math.random() * 2 - 1;
  return buffer;
}

export function playGlassShatter(): void {
  const context = createContext();
  if (!context) return;
  const now = context.currentTime;
  const source = context.createBufferSource();
  const highpass = context.createBiquadFilter();
  const gain = context.createGain();
  source.buffer = noiseBuffer(context, .48);
  highpass.type = 'highpass'; highpass.frequency.value = 1500;
  gain.gain.setValueAtTime(.0001, now); gain.gain.exponentialRampToValueAtTime(.28, now + .012); gain.gain.exponentialRampToValueAtTime(.0001, now + .46);
  source.connect(highpass).connect(gain).connect(context.destination);
  source.start(now);
  [2800, 4100, 5300].forEach((frequency, index) => {
    const oscillator = context.createOscillator();
    const shardGain = context.createGain();
    oscillator.type = 'triangle'; oscillator.frequency.setValueAtTime(frequency, now); oscillator.frequency.exponentialRampToValueAtTime(frequency * .62, now + .18);
    shardGain.gain.setValueAtTime(.12 - index * .02, now + index * .018); shardGain.gain.exponentialRampToValueAtTime(.0001, now + .22 + index * .04);
    oscillator.connect(shardGain).connect(context.destination); oscillator.start(now + index * .018); oscillator.stop(now + .3);
  });
  window.setTimeout(() => void context.close(), 800);
}

export function playExteriorGust(): void {
  const context = createContext();
  if (!context) return;
  const now = context.currentTime;
  const source = context.createBufferSource();
  const filter = context.createBiquadFilter();
  const gain = context.createGain();
  source.buffer = noiseBuffer(context, 1.45);
  filter.type = 'lowpass'; filter.frequency.setValueAtTime(900, now); filter.frequency.exponentialRampToValueAtTime(260, now + 1.35);
  gain.gain.setValueAtTime(.0001, now); gain.gain.exponentialRampToValueAtTime(.13, now + .24); gain.gain.exponentialRampToValueAtTime(.0001, now + 1.4);
  source.connect(filter).connect(gain).connect(context.destination); source.start(now);
  const thunder = context.createOscillator(); const thunderGain = context.createGain();
  thunder.type = 'sine'; thunder.frequency.setValueAtTime(72, now + .2); thunder.frequency.exponentialRampToValueAtTime(38, now + 1.15);
  thunderGain.gain.setValueAtTime(.0001, now); thunderGain.gain.exponentialRampToValueAtTime(.09, now + .26); thunderGain.gain.exponentialRampToValueAtTime(.0001, now + 1.3);
  thunder.connect(thunderGain).connect(context.destination); thunder.start(now); thunder.stop(now + 1.4);
  window.setTimeout(() => void context.close(), 1800);
}

export function playBurnerIgnition(): void {
  const context = createContext();
  if (!context) return;
  const now = context.currentTime;
  const flame = context.createOscillator();
  const flameGain = context.createGain();
  flame.type = 'sine';
  flame.frequency.setValueAtTime(118, now);
  flame.frequency.exponentialRampToValueAtTime(240, now + .18);
  flameGain.gain.setValueAtTime(.0001, now);
  flameGain.gain.exponentialRampToValueAtTime(.08, now + .035);
  flameGain.gain.exponentialRampToValueAtTime(.0001, now + .42);
  flame.connect(flameGain).connect(context.destination);
  flame.start(now); flame.stop(now + .45);
  window.setTimeout(() => void context.close(), 650);
}

export function playDoorMechanism(): void {
  const context = createContext();
  if (!context) return;
  const now = context.currentTime;
  [84, 63, 47].forEach((frequency, index) => {
    const gear = context.createOscillator();
    const gain = context.createGain();
    gear.type = index === 0 ? 'sawtooth' : 'square';
    gear.frequency.setValueAtTime(frequency, now + index * .12);
    gear.frequency.exponentialRampToValueAtTime(frequency * .72, now + .52 + index * .12);
    gain.gain.setValueAtTime(.0001, now + index * .12);
    gain.gain.exponentialRampToValueAtTime(.045, now + .035 + index * .12);
    gain.gain.exponentialRampToValueAtTime(.0001, now + .5 + index * .12);
    gear.connect(gain).connect(context.destination);
    gear.start(now + index * .12); gear.stop(now + .62 + index * .12);
  });
  window.setTimeout(() => void context.close(), 1100);
}
