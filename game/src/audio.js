// WebAudio synth only — engine drone, wind, chimes. No audio assets.
let ctx = null, master = null, engineOsc = null, engineGain = null, windGain = null;
export let muted = false;

export function initAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = muted ? 0 : 0.5;
    master.connect(ctx.destination);
    engineOsc = ctx.createOscillator(); engineOsc.type = 'sawtooth';
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 420;
    engineGain = ctx.createGain(); engineGain.gain.value = 0;
    engineOsc.connect(lp).connect(engineGain).connect(master);
    engineOsc.start();
    const len = ctx.sampleRate * 2, buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const noise = ctx.createBufferSource(); noise.buffer = buf; noise.loop = true;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 900; bp.Q.value = 0.6;
    windGain = ctx.createGain(); windGain.gain.value = 0;
    noise.connect(bp).connect(windGain).connect(master);
    noise.start();
  } catch { ctx = null; }
}

export function engineSound(throttle, speed, flying) {
  if (!ctx) return;
  const t = ctx.currentTime;
  engineOsc.frequency.setTargetAtTime(52 + throttle * 88 + speed * 0.35, t, 0.08);
  engineGain.gain.setTargetAtTime(flying ? 0.028 + throttle * 0.05 : 0, t, 0.12);
  windGain.gain.setTargetAtTime(flying ? Math.min(0.09, speed / 900) : 0, t, 0.15);
}

function tone(freq, dur, type = 'sine', vol = 0.16, when = 0, slide = 0) {
  if (!ctx || muted) return;
  const t = ctx.currentTime + when;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(master); o.start(t); o.stop(t + dur + 0.02);
}

export const sfx = {
  click: () => tone(660, 0.07, 'triangle', 0.1),
  ring: () => { tone(880, 0.22, 'sine', 0.2); tone(1318, 0.34, 'sine', 0.16, 0.09); },
  miss: () => tone(220, 0.25, 'triangle', 0.12, 0, -70),
  parcel: () => { tone(1046, 0.16, 'sine', 0.16); tone(1568, 0.24, 'sine', 0.12, 0.08); },
  drop: () => tone(520, 0.3, 'sine', 0.08, 0, -260),
  scrape: () => tone(90, 0.32, 'sawtooth', 0.22, 0, -40),
  dry: () => { tone(392, 0.18, 'square', 0.08); tone(392, 0.18, 'square', 0.08, 0.24); },
  crash: () => tone(140, 0.8, 'sawtooth', 0.26, 0, -105),
  landed: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.34, 'triangle', 0.16, i * 0.13)),
};

export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.5;
  return muted;
}
