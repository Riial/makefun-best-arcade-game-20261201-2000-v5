// Gamelan synth (WebAudio, no assets): pentatonic bronze tones for the
// beat, kills, and the gong. Juice is audio-tiered like game-feel: small
// ticks, medium kenong strikes, large gong on kills and night ends.
// Audio never touches the simulation.

let ctx = null;
let muted = false;

function ac() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; }
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

export function setMuted(m) { muted = m; }
export function isMuted() { return muted; }

// Pelog-ish scale (Hz ratios around 220).
const SCALE = [220, 246.9, 261.6, 293.7, 329.6, 392, 440];

function tone(freq, dur, gain, type = 'sine', slide = 0) {
  if (muted) return;
  const c = ac(); if (!c) return;
  const t = c.currentTime;
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t + dur);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(c.destination);
  osc.start(t); osc.stop(t + dur + 0.02);
  // Bronze shimmer: a quiet inharmonic partial.
  const osc2 = c.createOscillator();
  const g2 = c.createGain();
  osc2.type = 'sine';
  osc2.frequency.setValueAtTime(freq * 2.76, t);
  g2.gain.setValueAtTime(gain * 0.25, t);
  g2.gain.exponentialRampToValueAtTime(0.0001, t + dur * 0.6);
  osc2.connect(g2).connect(c.destination);
  osc2.start(t); osc2.stop(t + dur);
}

export function playBeat(strong) { tone(strong ? SCALE[0] : SCALE[2], 0.18, strong ? 0.10 : 0.05); }
export function playSwing() { tone(520, 0.09, 0.05, 'triangle', -260); }
export function playHit() { tone(SCALE[3], 0.16, 0.12); }
export function playKill(chain) { tone(SCALE[Math.min(6, chain)], 0.3, 0.16); tone(98, 0.5, 0.10); }
export function playHurt() { tone(146.8, 0.25, 0.14, 'sawtooth', -60); }
export function playGong() { tone(87.3, 1.1, 0.2); tone(130.8, 0.8, 0.1); }
export function playPickup() { tone(SCALE[5], 0.2, 0.12); tone(SCALE[6], 0.26, 0.1); }
export function playBlowout() { tone(392, 0.35, 0.1, 'triangle', -320); }
