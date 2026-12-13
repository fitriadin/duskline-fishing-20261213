// Procedural harbor audio: waves, casts, splashes, bites and the reel.
// No audio files; every sound is synthesized with WebAudio on first input.

let ctx = null;
let master = null;
let muted = false;
let reelNodes = null;

export function initAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.5;
  master.connect(ctx.destination);
  startWaves();
}

export function setMuted(value) {
  muted = value;
  if (master) master.gain.value = muted ? 0 : 0.5;
  return muted;
}
export function isMuted() { return muted; }

function noiseBuffer(seconds = 2) {
  const buffer = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return buffer;
}

// A slow wash of filtered noise, swelling like water against the posts.
function startWaves() {
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer(4);
  src.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 420;
  const gain = ctx.createGain();
  gain.gain.value = 0.05;
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.11;
  const lfoGain = ctx.createGain();
  lfoGain.gain.value = 0.028;
  lfo.connect(lfoGain).connect(gain.gain);
  src.connect(filter).connect(gain).connect(master);
  src.start();
  lfo.start();
}

function tone(freq, dur, { type = 'sine', gain = 0.16, slideTo = null, delay = 0 } = {}) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noiseBurst(dur, { freq = 900, gain = 0.2, type = 'bandpass', slideTo = null } = {}) {
  if (!ctx) return;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer(Math.max(0.2, dur));
  const filter = ctx.createBiquadFilter();
  filter.type = type;
  filter.frequency.setValueAtTime(freq, ctx.currentTime);
  if (slideTo) filter.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(gain, ctx.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
  src.connect(filter).connect(g).connect(master);
  src.start();
  src.stop(ctx.currentTime + dur + 0.05);
}

export const sfx = {
  cast() { noiseBurst(0.45, { freq: 500, slideTo: 2400, gain: 0.13 }); },
  splash(big = false) {
    noiseBurst(big ? 0.5 : 0.3, { freq: 1100, slideTo: 380, gain: big ? 0.3 : 0.18, type: 'lowpass' });
    tone(big ? 210 : 300, 0.22, { slideTo: 90, gain: 0.10 });
  },
  nibble() { tone(660, 0.09, { slideTo: 440, gain: 0.07 }); },
  bite() {
    tone(880, 0.16, { type: 'triangle', gain: 0.2 });
    tone(1320, 0.22, { type: 'triangle', gain: 0.16, delay: 0.09 });
    noiseBurst(0.25, { freq: 1400, slideTo: 500, gain: 0.16, type: 'lowpass' });
  },
  hook() { tone(520, 0.18, { type: 'triangle', slideTo: 980, gain: 0.18 }); },
  miss() { tone(340, 0.3, { slideTo: 180, gain: 0.12 }); },
  snap() {
    noiseBurst(0.12, { freq: 3200, gain: 0.24, type: 'highpass' });
    tone(180, 0.4, { slideTo: 70, gain: 0.14 });
  },
  coin() {
    tone(1180, 0.12, { type: 'triangle', gain: 0.14 });
    tone(1760, 0.2, { type: 'triangle', gain: 0.12, delay: 0.07 });
  },
  buy() { sfx.coin(); tone(880, 0.18, { type: 'triangle', gain: 0.1, delay: 0.14 }); },
  catchJingle(rare = false) {
    const notes = rare ? [523, 659, 784, 1046, 1318] : [523, 659, 784, 1046];
    notes.forEach((n, i) => tone(n, 0.34, { type: 'triangle', gain: 0.15, delay: i * 0.1 }));
  },
  dayEnd(win) {
    const notes = win ? [392, 523, 659, 784, 1046] : [392, 370, 330, 262];
    notes.forEach((n, i) => tone(n, 0.5, { type: 'triangle', gain: 0.14, delay: i * 0.16 }));
  },
  ui() { tone(740, 0.07, { type: 'triangle', gain: 0.06 }); },
};

// The reel clicks while winding; pitch follows tension so danger is audible.
export function setReelSound(on, tension = 0) {
  if (!ctx) return;
  if (on && !reelNodes) {
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer(2);
    src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 2600;
    filter.Q.value = 6;
    const gain = ctx.createGain();
    gain.gain.value = 0.045;
    const chop = ctx.createOscillator();
    chop.type = 'square';
    chop.frequency.value = 16;
    const chopGain = ctx.createGain();
    chopGain.gain.value = 0.03;
    chop.connect(chopGain).connect(gain.gain);
    src.connect(filter).connect(gain).connect(master);
    src.start();
    chop.start();
    reelNodes = { src, chop, filter, gain };
  }
  if (reelNodes) {
    reelNodes.filter.frequency.value = 2200 + tension * 14;
    reelNodes.chop.frequency.value = 13 + tension * 0.09;
    if (!on) {
      const nodes = reelNodes;
      reelNodes = null;
      nodes.gain.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.08);
      setTimeout(() => { try { nodes.src.stop(); nodes.chop.stop(); } catch { /* already stopped */ } }, 140);
    }
  }
}
