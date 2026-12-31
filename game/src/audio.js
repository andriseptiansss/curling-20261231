// Small WebAudio noises, made on the spot. No sound files anywhere.

let ctx = null;
let muted = false;
let sweepNode = null;

function ensure() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

export function toggleMute() {
  muted = !muted;
  if (muted) stopSweep();
  return muted;
}

export function isMuted() { return muted; }

// Granite clack. Louder hit, sharper click.
export function clack(strength) {
  if (muted) return;
  const ac = ensure();
  if (!ac) return;
  const t = ac.currentTime;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  const vol = Math.min(0.5, 0.08 + strength / 900);
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(1900 + Math.random() * 500, t);
  osc.frequency.exponentialRampToValueAtTime(700, t + 0.07);
  gain.gain.setValueAtTime(vol, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
  osc.connect(gain).connect(ac.destination);
  osc.start(t);
  osc.stop(t + 0.1);
}

export function releaseSound() {
  if (muted) return;
  const ac = ensure();
  if (!ac) return;
  const t = ac.currentTime;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(320, t);
  osc.frequency.exponentialRampToValueAtTime(180, t + 0.16);
  gain.gain.setValueAtTime(0.12, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
  osc.connect(gain).connect(ac.destination);
  osc.start(t);
  osc.stop(t + 0.2);
}

// Brush on ice: filtered noise while sweeping is held down.
export function startSweep() {
  if (muted || sweepNode) return;
  const ac = ensure();
  if (!ac) return;
  const len = ac.sampleRate;
  const buffer = ac.createBuffer(1, len, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  const src = ac.createBufferSource();
  src.buffer = buffer;
  src.loop = true;
  const filter = ac.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = 2600;
  filter.Q.value = 0.7;
  const gain = ac.createGain();
  gain.gain.value = 0.045;
  src.connect(filter).connect(gain).connect(ac.destination);
  src.start();
  sweepNode = { src, gain };
}

export function stopSweep() {
  if (!sweepNode || !ctx) return;
  const { src, gain } = sweepNode;
  sweepNode = null;
  gain.gain.linearRampToValueAtTime(0.001, ctx.currentTime + 0.08);
  src.stop(ctx.currentTime + 0.1);
}

export function scoreSound(good) {
  if (muted) return;
  const ac = ensure();
  if (!ac) return;
  const notes = good ? [523, 659, 784] : [392, 330, 262];
  notes.forEach((freq, i) => {
    const t = ac.currentTime + i * 0.13;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = 'sine';
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.14, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
    osc.connect(gain).connect(ac.destination);
    osc.start(t);
    osc.stop(t + 0.24);
  });
}
