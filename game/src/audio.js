// EMBERFALL sound engine: every sound is synthesized with WebAudio.
// No audio files, no network. Created lazily on the first user gesture.

let audioContext = null;
let muted = false;
let masterGain = null;

export function ensureAudio() {
  if (audioContext) {
    if (audioContext.state === 'suspended') audioContext.resume();
    return;
  }
  try {
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return;
    audioContext = new Ctor();
    masterGain = audioContext.createGain();
    masterGain.gain.value = 0.32;
    masterGain.connect(audioContext.destination);
  } catch (_err) {
    audioContext = null;
  }
}

export function toggleMute() {
  muted = !muted;
  if (masterGain) masterGain.gain.value = muted ? 0 : 0.32;
  return muted;
}

export function isMuted() {
  return muted;
}

function blip(freqStart, freqEnd, duration, type, volume) {
  if (!audioContext || muted) return;
  try {
    const now = audioContext.currentTime;
    const osc = audioContext.createOscillator();
    const gain = audioContext.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqEnd), now + duration);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(masterGain);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  } catch (_err) {
    // Audio is cosmetic; never break the game loop over it.
  }
}

function noiseBurst(duration, volume, lowpass) {
  if (!audioContext || muted) return;
  try {
    const now = audioContext.currentTime;
    const length = Math.floor(audioContext.sampleRate * duration);
    const buffer = audioContext.createBuffer(1, length, audioContext.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    }
    const source = audioContext.createBufferSource();
    source.buffer = buffer;
    const filter = audioContext.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const gain = audioContext.createGain();
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(masterGain);
    source.start(now);
  } catch (_err) {
    // Audio is cosmetic; never break the game loop over it.
  }
}

export function playShootSound() {
  blip(880, 320, 0.07, 'square', 0.10);
}

export function playWispPopSound(kind) {
  if (kind === 'brute') {
    noiseBurst(0.35, 0.30, 900);
    blip(180, 40, 0.30, 'sawtooth', 0.20);
  } else if (kind === 'wisp') {
    noiseBurst(0.18, 0.20, 1600);
    blip(420, 90, 0.16, 'triangle', 0.16);
  } else {
    blip(660, 180, 0.10, 'triangle', 0.14);
  }
}

export function playLighthouseHitSound() {
  noiseBurst(0.4, 0.34, 700);
  blip(120, 45, 0.4, 'sawtooth', 0.26);
}

export function playPickupSound(kind) {
  if (kind === 'heart') {
    blip(523, 523, 0.09, 'sine', 0.18);
    setTimeout(() => blip(784, 784, 0.14, 'sine', 0.18), 90);
  } else {
    blip(520, 1040, 0.16, 'sine', 0.18);
  }
}

export function playWaveHornSound() {
  blip(196, 392, 0.45, 'triangle', 0.20);
  setTimeout(() => blip(262, 523, 0.4, 'triangle', 0.16), 160);
}

export function playGameOverSound() {
  blip(392, 392, 0.25, 'triangle', 0.20);
  setTimeout(() => blip(311, 311, 0.25, 'triangle', 0.20), 260);
  setTimeout(() => blip(233, 110, 0.7, 'triangle', 0.22), 520);
}
