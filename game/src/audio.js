// All sound is synthesized live with WebAudio — no audio files, no network.
// Each game action has its own short voice: plant, water, harvest, coin,
// a day-end arpeggio and a soft error buzz.

let ctx = null;
let muted = false;

function ac() {
  if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

export function setMuted(m) {
  muted = m;
}

/** A short sine blip that slides from f0 to f1. */
function blip(f0, f1, dur, vol = 0.12, when = 0) {
  if (muted) return;
  try {
    const a = ac();
    const t = a.currentTime + when;
    const o = a.createOscillator();
    const g = a.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(a.destination);
    o.start(t);
    o.stop(t + dur + 0.02);
  } catch {
    // Audio is decoration; a blocked context must never break the game.
  }
}

/** Filtered noise burst — the pour of the watering can. */
function pour() {
  if (muted) return;
  try {
    const a = ac();
    const t = a.currentTime;
    const len = Math.floor(a.sampleRate * 0.22);
    const buf = a.createBuffer(1, len, a.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = a.createBufferSource();
    src.buffer = buf;
    const f = a.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = 1200;
    const g = a.createGain();
    g.gain.setValueAtTime(0.14, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
    src.connect(f).connect(g).connect(a.destination);
    src.start(t);
  } catch {
    // See blip.
  }
}

export const sfx = {
  plant() { blip(320, 520, 0.12); },
  water() { pour(); },
  harvest() { blip(520, 880, 0.1); blip(880, 1320, 0.12, 0.1, 0.07); },
  coin() { blip(990, 990, 0.08, 0.1); blip(1320, 1320, 0.14, 0.1, 0.08); },
  day() { [523, 659, 784, 1047].forEach((f, i) => blip(f, f, 0.14, 0.1, i * 0.09)); },
  error() { blip(180, 120, 0.18, 0.1); },
  click() { blip(700, 700, 0.05, 0.07); },
};
