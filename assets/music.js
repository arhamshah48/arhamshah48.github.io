// Makes every sound on the homepage. The notes are built from sine waves, so there are no audio files to load.
import { BARS, CHORDS, SECONDS_PER_BEAT } from './song.js';

// Each part of a sound is [multiple of the pitch, loudness, seconds until it fades]. All of them start softly and ring out.
const VOICES = {
  marimba: [[1, 1, 0.6], [4, 0.2, 0.12], [10, 0.03, 0.05]],
  piano: [[1, 1, 1.1], [2, 0.22, 0.6], [3, 0.08, 0.35], [7, 0.02, 0.08]],
  vibes: [[1, 1, 1.4], [4, 0.1, 0.5]],
  chords: [[1, 1, 0.5], [2, 0.15, 0.3]],
  bass: [[1, 1, 0.55], [2, 0.5, 0.35], [3, 0.2, 0.2]]
};
const LEADS = ['marimba', 'piano', 'vibes']; // The melody changes instrument from section to section.
const SCALE = [0, 2, 4, 5, 7, 9, 11]; // The white keys of a piano, counted from C.
const SWING = 0.12; // Notes between two beats come a little late, which gives the tune its bounce.

export const whiteKey = (pitch) => SCALE.indexOf(pitch % 12);
const keyPitch = (key) => 72 + 12 * Math.floor(key / 7) + SCALE[key % 7];

export function playNote(ctx, out, voice, pitch, at, loudness) {
  const frequency = 440 * 2 ** ((pitch - 69) / 12);
  for (const [multiple, level, fade] of VOICES[voice]) {
    const tone = ctx.createOscillator(), volume = ctx.createGain();
    tone.frequency.value = frequency * multiple;
    volume.gain.setValueAtTime(0, at);
    volume.gain.linearRampToValueAtTime(loudness * level, at + 0.006);
    volume.gain.setTargetAtTime(0, at + 0.006, fade / 3);
    tone.connect(volume).connect(out);
    tone.start(at);
    tone.stop(at + fade * 2);
  }
}

// A short puff of noise: a finger snap or the brush of a drum.
function playNoise(ctx, out, noise, pitch, at, fade, loudness) {
  const source = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), volume = ctx.createGain();
  source.buffer = noise;
  filter.type = 'bandpass';
  filter.frequency.value = pitch;
  volume.gain.setValueAtTime(loudness, at);
  volume.gain.setTargetAtTime(0, at, fade / 3);
  source.connect(filter).connect(volume).connect(out);
  source.start(at, Math.random() * 0.5);
  source.stop(at + fade * 2);
}

export function playBar(ctx, out, noise, bar, at, lead) {
  const { chords, melody } = BARS[bar % BARS.length];
  const when = (beat) => at + (beat + (beat % 1 ? SWING : 0)) * SECONDS_PER_BEAT;
  melody.forEach(([pitch, beat]) => playNote(ctx, out, lead, pitch, when(beat), beat % 1 ? 0.15 : 0.18));
  [0, 2].forEach((beat, half) => {
    const [[root, fifth], notes] = CHORDS[chords[half] || chords[0]];
    const change = chords.length > 1 || half === 0;
    playNote(ctx, out, 'bass', change ? root : fifth, when(beat), 0.2);
    playNote(ctx, out, 'bass', change ? fifth : root, when(beat + 1.5), 0.1);
    notes.forEach((pitch) => playNote(ctx, out, 'chords', pitch, when(beat + (half ? 0.5 : 1.5)), 0.045));
  });
  [1, 3].forEach((beat) => playNoise(ctx, out, noise, 1900, when(beat), 0.09, 0.16));
  for (let beat = 0; beat < 4; beat += 0.5) playNoise(ctx, out, noise, 7000, when(beat), 0.05, beat % 1 ? 0.035 : 0.02);
  return melody.map(([pitch, beat]) => [pitch, when(beat)]);
}

// Everything passes through a gentle filter and a small room, so nothing sounds sharp.
export function makeRoom(ctx) {
  const input = ctx.createGain(), soften = ctx.createBiquadFilter(), room = ctx.createConvolver(), wet = ctx.createGain();
  const limit = ctx.createDynamicsCompressor(), master = ctx.createGain();
  const echo = ctx.createBuffer(2, ctx.sampleRate, ctx.sampleRate);
  for (const side of [0, 1]) {
    const samples = echo.getChannelData(side);
    for (let i = 0; i < samples.length; i += 1) samples[i] = (Math.random() * 2 - 1) * Math.exp(-6 * i / samples.length);
  }
  soften.type = 'lowpass';
  soften.frequency.value = 5200;
  room.buffer = echo;
  wet.gain.value = 0.18;
  limit.threshold.value = -14;
  master.gain.value = 0.7;
  input.connect(soften).connect(limit).connect(master).connect(ctx.destination);
  soften.connect(room).connect(wet).connect(limit);
  return { input, noise: echo };
}

// The tune starts with the first key a visitor plays, because browsers allow no sound before that.
export function createMusic({ section, onNote, onStart }) {
  let ctx, room, tune, clock, bar = 0, nextAt = 0, lead, on = true, hushed = false;

  function wake() {
    if (!ctx) {
      ctx = new AudioContext();
      room = makeRoom(ctx);
    }
    if (ctx.state !== 'running') ctx.resume();
  }

  function schedule() {
    if (ctx.state !== 'running') return;
    if (nextAt < ctx.currentTime) nextAt = ctx.currentTime + 0.1; // The browser was busy or the tab was hidden.
    if (nextAt > ctx.currentTime + 0.4) return;
    if (bar % 4 === 0) lead = LEADS[section() % LEADS.length];
    playBar(ctx, tune, room.noise, bar, nextAt, lead).forEach(([pitch, at]) =>
      setTimeout(() => { if (clock) onNote(pitch); }, (at - ctx.currentTime) * 1000));
    nextAt += 4 * SECONDS_PER_BEAT;
    bar += 1;
  }

  function start(delay) {
    if (clock) return;
    tune = ctx.createGain();
    tune.gain.value = 0.6; // Quieter than the keys, so it stays in the background.
    tune.connect(room.input);
    nextAt = ctx.currentTime + delay;
    bar = 0;
    clock = setInterval(schedule, 100);
    onStart();
  }

  function stop() {
    clearInterval(clock);
    clock = null;
    if (tune) tune.gain.setTargetAtTime(0, ctx.currentTime, 0.05);
  }

  function phrase(voice, pitches, gap, loudness) {
    if (!on) return;
    wake();
    pitches.forEach((pitch, i) => playNote(ctx, room.input, voice, pitch, ctx.currentTime + 0.02 + i * gap, loudness));
  }

  function rest() {
    if (clock) ctx[hushed || document.hidden ? 'suspend' : 'resume']();
  }
  document.addEventListener('visibilitychange', rest);

  return {
    // A key plays its own note. The first one adds the rest of its chord, and then the tune comes in.
    key(index) {
      if (!on) return;
      phrase('piano', (clock ? [0, 7] : [0, 2, index === 6 ? 5 : 4, 7]).map((step) => keyPitch(index + step)), clock ? 0.06 : 0.09, 0.15);
      start(1);
    },
    right: () => phrase('marimba', [72, 76, 79, 84], 0.08, 0.16),
    wrong: () => phrase('marimba', [64, 60], 0.17, 0.16),
    finish: () => phrase('piano', [60, 64, 67, 72, 76, 79, 84], 0.07, 0.14),
    // The classic view is silent. The tune goes on where it was once the visitor comes back.
    hush(quiet) { hushed = quiet; rest(); },
    toggle() {
      on = !on;
      if (on) { wake(); start(0.1); } else stop();
      return on;
    }
  };
}
