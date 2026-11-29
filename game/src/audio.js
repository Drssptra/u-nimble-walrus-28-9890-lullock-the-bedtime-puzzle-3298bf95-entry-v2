// Soft sound, made in the browser: a slow lullaby pad and a chime when a
// star settles. No audio files, no network. The pad's volume follows the
// night's quiet, so the music fades as the scene dims.
import { clamp } from './random.js';

/** A slow, sleepy chord walk: C major pentatonic, one chord every 8 seconds. */
const CHORDS = [
  [261.63, 329.63, 392.0],
  [220.0, 261.63, 329.63],
  [174.61, 220.0, 261.63],
  [196.0, 246.94, 329.63],
];
const CHIME_NOTES = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];

export function createAudio() {
  return {
    context: null,
    master: null,
    padGain: null,
    oscillators: [],
    chordIndex: 0,
    nextChordAt: 0,
    muted: false,
    started: false,
  };
}

/** Start the audio graph on the first gesture (browsers need one). */
export function startAudio(audio) {
  if (audio.started) {
    if (audio.context && audio.context.state === 'suspended') void audio.context.resume();
    return;
  }
  try {
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return;
    const context = new Ctor();
    const master = context.createGain();
    master.gain.value = 0;
    master.connect(context.destination);
    const padGain = context.createGain();
    padGain.gain.value = 0.5;
    padGain.connect(master);
    audio.context = context;
    audio.master = master;
    audio.padGain = padGain;
    audio.oscillators = [];
    audio.started = true;
    audio.nextChordAt = context.currentTime + 0.1;
    setChord(audio, 0);
  } catch {
    // Sound is a kindness, never a requirement: silence is fine too.
  }
}

function setChord(audio, index) {
  if (!audio.context) return;
  const context = audio.context;
  const now = context.currentTime;
  for (const osc of audio.oscillators) {
    try {
      osc.gain.gain.linearRampToValueAtTime(0, now + 2.5);
      osc.oscillator.stop(now + 2.6);
    } catch {
      // An oscillator already stopped is nothing to worry about.
    }
  }
  audio.oscillators = [];
  for (const freq of CHORDS[index % CHORDS.length]) {
    const oscillator = context.createOscillator();
    oscillator.type = 'sine';
    oscillator.frequency.value = freq;
    const gain = context.createGain();
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(0.33, now + 2);
    oscillator.connect(gain);
    gain.connect(audio.padGain);
    oscillator.start(now);
    audio.oscillators.push({ oscillator, gain });
  }
  audio.chordIndex = index;
  audio.nextChordAt = now + 8;
}

/** A soft chime when a star settles home. */
export function playChime(audio, count) {
  if (!audio.started || !audio.context || audio.muted) return;
  try {
    const context = audio.context;
    const now = context.currentTime;
    const freq = CHIME_NOTES[count % CHIME_NOTES.length];
    const oscillator = context.createOscillator();
    oscillator.type = 'sine';
    oscillator.frequency.value = freq;
    const gain = context.createGain();
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(0.22, now + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 2.2);
    oscillator.connect(gain);
    gain.connect(audio.master);
    oscillator.start(now);
    oscillator.stop(now + 2.4);
  } catch {
    // A missed chime is fine; the night goes on.
  }
}

export function toggleMute(audio) {
  audio.muted = !audio.muted;
  return audio.muted;
}

/**
 * Each frame: walk the chords, and ease the master volume down as the night
 * quiets — the lullaby fades to a whisper by goodnight.
 */
export function updateAudio(audio, world) {
  if (!audio.started || !audio.context) return;
  const context = audio.context;
  if (context.currentTime >= audio.nextChordAt) {
    setChord(audio, audio.chordIndex + 1);
  }
  const target = audio.muted ? 0 : 0.14 * (1 - clamp(world.quiet, 0, 1) * 0.78);
  const now = context.currentTime;
  audio.master.gain.setTargetAtTime(target, now, 0.6);
}
