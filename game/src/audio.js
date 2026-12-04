// Senja Antariksa — tiny synthesised sound effects via WebAudio.
// No audio files: every blip, thrust rumble and chime is built here.
'use strict';

/** Lazily-created AudioContext, null until the first user gesture. */
let audioCtx = null;

/** Get (or build) the shared context; null when audio is unavailable. */
function getAudioContext() {
  if (audioCtx) return audioCtx;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    audioCtx = new AC();
    return audioCtx;
  } catch (err) {
    return null;
  }
}

/** Play one short oscillator note: frequency slide, gain envelope. */
function playTone(state, freqFrom, freqTo, duration, type, volume) {
  if (state.muted) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    if (ctx.state === 'suspended') ctx.resume();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const now = ctx.currentTime;
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freqFrom, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqTo), now + duration);
    gain.gain.setValueAtTime(volume || 0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  } catch (err) {
    // A failed blip must never break the game loop.
  }
}

/** Named effects the game triggers. */
const sfx = {
  /** UI click. */
  click(state) {
    playTone(state, 660, 520, 0.07, 'triangle', 0.06);
  },
  /** Ship takes off / jumps. */
  thrust(state) {
    playTone(state, 120, 420, 0.5, 'sawtooth', 0.05);
    playTone(state, 240, 880, 0.4, 'sine', 0.04);
  },
  /** Docking clunk. */
  dock(state) {
    playTone(state, 320, 180, 0.18, 'square', 0.05);
  },
  /** Ore mined / credits earned. */
  coin(state) {
    playTone(state, 880, 1320, 0.12, 'sine', 0.07);
  },
  /** Relic found — a little arpeggio. */
  relic(state) {
    playTone(state, 523, 523, 0.14, 'sine', 0.08);
    setTimeout(() => playTone(state, 659, 659, 0.14, 'sine', 0.08), 110);
    setTimeout(() => playTone(state, 784, 1046, 0.22, 'sine', 0.08), 220);
  },
  /** Hull damage / hazard alarm. */
  alarm(state) {
    playTone(state, 220, 110, 0.3, 'square', 0.06);
    setTimeout(() => playTone(state, 220, 110, 0.3, 'square', 0.06), 220);
  },
  /** Campaign complete fanfare. */
  fanfare(state) {
    const notes = [523, 659, 784, 1046];
    notes.forEach((n, i) => setTimeout(() => playTone(state, n, n, 0.25, 'triangle', 0.07), i * 130));
  },
};
