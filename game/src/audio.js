// The Ninth Lantern — synthesized sound. No audio files: every effect and the
// slow tower drone are oscillators and filtered noise shaped in WebAudio.
// Sound starts on the first user gesture (browser policy) and M mutes it.

let ctx = null;
let master = null;
let muted = false;
let droneNodes = null;

export function ensureAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.5;
  master.connect(ctx.destination);
  startDrone();
}

export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.5;
  return muted;
}
export function isMuted() { return muted; }

function tone(freq, dur, type = 'sine', vol = 0.2, slideTo = null, delay = 0) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
  gain.gain.setValueAtTime(vol, t0);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain).connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function noise(dur, vol = 0.15, freq = 1200, delay = 0) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const len = Math.max(1, (ctx.sampleRate * dur) | 0);
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = freq;
  const gain = ctx.createGain();
  gain.gain.value = vol;
  src.connect(filter).connect(gain).connect(master);
  src.start(t0);
}

// A low two-note drone with a slow bell every few seconds: the tower breathing.
function startDrone() {
  if (!ctx || droneNodes) return;
  const gain = ctx.createGain();
  gain.gain.value = 0.035;
  const oscA = ctx.createOscillator(); oscA.type = 'sine'; oscA.frequency.value = 73.4; // D2
  const oscB = ctx.createOscillator(); oscB.type = 'sine'; oscB.frequency.value = 110; // A2
  const lfo = ctx.createOscillator(); lfo.frequency.value = 0.07;
  const lfoGain = ctx.createGain(); lfoGain.gain.value = 0.015;
  lfo.connect(lfoGain).connect(gain.gain);
  oscA.connect(gain); oscB.connect(gain); gain.connect(master);
  oscA.start(); oscB.start(); lfo.start();
  droneNodes = { gain, oscA, oscB };
  const bell = () => {
    if (!ctx) return;
    tone(587.3, 2.4, 'sine', 0.028);
    tone(880, 1.8, 'sine', 0.014, null, 0.02);
    setTimeout(bell, 7000 + Math.random() * 6000);
  };
  setTimeout(bell, 2500);
}

export const sfx = {
  card() { noise(0.12, 0.1, 2400); tone(660, 0.08, 'triangle', 0.05, 880); },
  hit() { noise(0.16, 0.22, 700); tone(140, 0.18, 'square', 0.1, 60); },
  hurt() { tone(220, 0.25, 'sawtooth', 0.1, 90); noise(0.2, 0.12, 500); },
  block() { tone(320, 0.14, 'triangle', 0.14, 240); noise(0.08, 0.06, 1800); },
  ember() { noise(0.3, 0.1, 900); tone(440, 0.3, 'sine', 0.05, 660); },
  buff() { tone(523, 0.16, 'triangle', 0.09); tone(784, 0.22, 'triangle', 0.09, null, 0.09); },
  coin() { tone(1318, 0.1, 'square', 0.05); tone(1760, 0.18, 'square', 0.05, null, 0.07); },
  potion() { tone(392, 0.15, 'sine', 0.1, 587); tone(587, 0.2, 'sine', 0.08, 784, 0.1); },
  death() { tone(330, 0.7, 'sawtooth', 0.1, 55); noise(0.5, 0.14, 400); },
  victory() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.35, 'triangle', 0.1, null, i * 0.13)); },
  defeat() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.5, 'triangle', 0.1, null, i * 0.2)); },
  click() { tone(880, 0.05, 'triangle', 0.04); },
  turn() { tone(494, 0.12, 'triangle', 0.06); tone(659, 0.14, 'triangle', 0.06, null, 0.08); },
};
