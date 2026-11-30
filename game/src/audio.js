// Cinderwild: every sound is synthesised with WebAudio at play time. No audio
// files ship with the game, so the game stays a handful of static files.
let context = null;
let muted = false;

function audioContext() {
  if (context === null) {
    const AudioContextClass = window.AudioContext ?? window.webkitAudioContext;
    if (AudioContextClass === undefined) return null;
    context = new AudioContextClass();
  }
  if (context.state === 'suspended') void context.resume();
  return context;
}

/** Unlock audio from a user gesture; browsers refuse sound before one. */
export function unlockAudio() {
  audioContext();
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

export function isMuted() {
  return muted;
}

function tone({ frequency, endFrequency, duration, type, gain, delay = 0 }) {
  if (muted) return;
  const ctx = audioContext();
  if (ctx === null) return;
  const start = ctx.currentTime + delay;
  const oscillator = ctx.createOscillator();
  const envelope = ctx.createGain();
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, start);
  if (endFrequency !== undefined) oscillator.frequency.exponentialRampToValueAtTime(endFrequency, start + duration);
  envelope.gain.setValueAtTime(0.0001, start);
  envelope.gain.exponentialRampToValueAtTime(gain, start + 0.012);
  envelope.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  oscillator.connect(envelope);
  envelope.connect(ctx.destination);
  oscillator.start(start);
  oscillator.stop(start + duration + 0.05);
}

function noise({ duration, gain, delay = 0, lowpass = 1200 }) {
  if (muted) return;
  const ctx = audioContext();
  if (ctx === null) return;
  const start = ctx.currentTime + delay;
  const length = Math.max(1, Math.floor(ctx.sampleRate * duration));
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = lowpass;
  const envelope = ctx.createGain();
  envelope.gain.setValueAtTime(gain, start);
  envelope.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  source.connect(filter);
  filter.connect(envelope);
  envelope.connect(ctx.destination);
  source.start(start);
}

export const sounds = {
  chop() {
    noise({ duration: 0.08, gain: 0.25, lowpass: 900 });
    tone({ frequency: 180, endFrequency: 90, duration: 0.09, type: 'triangle', gain: 0.2 });
  },
  pickup() {
    tone({ frequency: 620, endFrequency: 940, duration: 0.1, type: 'sine', gain: 0.16 });
  },
  craft() {
    tone({ frequency: 523, duration: 0.1, type: 'sine', gain: 0.14 });
    tone({ frequency: 784, duration: 0.14, type: 'sine', gain: 0.14, delay: 0.09 });
  },
  build() {
    noise({ duration: 0.12, gain: 0.2, lowpass: 700 });
    tone({ frequency: 392, duration: 0.12, type: 'triangle', gain: 0.14, delay: 0.08 });
  },
  eat() {
    tone({ frequency: 300, endFrequency: 180, duration: 0.09, type: 'sine', gain: 0.16 });
    tone({ frequency: 260, endFrequency: 150, duration: 0.09, type: 'sine', gain: 0.14, delay: 0.11 });
  },
  hurt() {
    tone({ frequency: 140, endFrequency: 60, duration: 0.22, type: 'sawtooth', gain: 0.2 });
  },
  growl() {
    tone({ frequency: 75, endFrequency: 55, duration: 0.7, type: 'sawtooth', gain: 0.1 });
    tone({ frequency: 110, endFrequency: 82, duration: 0.5, type: 'sawtooth', gain: 0.06, delay: 0.1 });
  },
  wolfDie() {
    tone({ frequency: 320, endFrequency: 70, duration: 0.35, type: 'sawtooth', gain: 0.16 });
  },
  dawn() {
    tone({ frequency: 392, duration: 0.16, type: 'sine', gain: 0.12 });
    tone({ frequency: 523, duration: 0.2, type: 'sine', gain: 0.12, delay: 0.14 });
    tone({ frequency: 659, duration: 0.26, type: 'sine', gain: 0.12, delay: 0.28 });
  },
  click() {
    tone({ frequency: 880, duration: 0.05, type: 'sine', gain: 0.1 });
  },
};
