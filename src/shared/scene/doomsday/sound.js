// What Doomsday hears: the song's sound read 100 times a second into how loud its low register
// (80–400 Hz, the dark ball's) and its high register (400 Hz–1.6 kHz, the light ball's) and the whole
// of it are, the moments each register is struck, and the line each register's moving sound draws
// (lines.js), which the balls trace. Worked out once per sound, from the samples themselves, so it follows a recording as closely as a MIDI song's
// own sound; reading it is a pure function of t.
import { HIGH, LOW, linesOf } from './lines.js';

export const RATE = 100; // readings a second
const ATTACK = 0.55; // how much of a rise an envelope takes each reading
const RELEASE = 0.09; // and of a fall
// Hz: the Wave view's bands G–H, where a melody's risen notes ring; the sun behind the clouds follows them.
const SUN = [630, 1600];
const SUN_FROM = 0.35; // the sun shows only once G–H is past this (0–1), on the risen notes, not every note
const SPEED = [34, 80]; // world units a second through the tunnel, quiet to loud
const BUILD = 1.5; // by the song's end we fly this much faster again (2.5 times the start)
const SWAY = [0.35, 2.2]; // radians a second a ball swings across the tunnel, still to busiest

/** A two-pole filter (RBJ's cookbook), low-pass or high-pass at `cut` Hz. */
function filter(input, rate, cut, high) {
  const w = (2 * Math.PI * cut) / rate;
  const alpha = Math.sin(w) / (2 * Math.SQRT1_2);
  const cos = Math.cos(w);
  const a0 = 1 + alpha;
  const b1 = (high ? -(1 + cos) : 1 - cos) / a0;
  const b0 = (high ? (1 + cos) / 2 : (1 - cos) / 2) / a0;
  const [a1, a2] = [(-2 * cos) / a0, (1 - alpha) / a0];
  const out = new Float32Array(input.length);
  let [x1, x2, y1, y2] = [0, 0, 0, 0];
  for (let i = 0; i < input.length; i++) {
    const x = input[i];
    const y = b0 * x + b1 * x1 + b0 * x2 - a1 * y1 - a2 * y2;
    [x2, x1, y2, y1] = [x1, x, y1, y];
    out[i] = y;
  }
  return out;
}

/** The loudness (RMS) of each reading's stretch of samples. */
function levels(samples, step, count) {
  const out = new Float32Array(count);
  for (let k = 0; k < count; k++) {
    let sum = 0;
    const end = Math.min(samples.length, (k + 1) * step);
    for (let i = k * step; i < end; i++) sum += samples[i] * samples[i];
    out[k] = Math.sqrt(sum / step);
  }
  return out;
}

/** Scaled so the song's loud moments (its 97th percentile) read as 1, whatever the mix's level. */
function normalized(values) {
  const sorted = [...values].filter((v) => v > 1e-5).sort((a, b) => a - b);
  const top = sorted[Math.floor(sorted.length * 0.97)] || 1;
  return values.map((v) => Math.min(1.25, v / top));
}

/** Rises fast and falls slowly (by default), as a light that follows the sound. */
function envelope(values, rise = ATTACK, fall = RELEASE) {
  const out = new Float32Array(values.length);
  let level = 0;
  for (let i = 0; i < values.length; i++) {
    level += (values[i] - level) * (values[i] > level ? rise : fall);
    out[i] = Math.min(1, level);
  }
  return out;
}

/**
 * The moments a band is struck: where its loudness jumps above what came just before (in log terms,
 * so a soft hit in a quiet passage counts), well over the jumps around it, at least `gap` apart.
 */
export function hitsOf(values, gap) {
  const jump = new Float32Array(values.length);
  for (let i = 0; i < values.length; i++) {
    // Silence before the song starts, so a hit on its first beat counts.
    const before = ((values[i - 1] ?? 0) + (values[i - 2] ?? 0) + (values[i - 3] ?? 0) + (values[i - 4] ?? 0)) / 4;
    jump[i] = Math.max(0, Math.log1p(30 * values[i]) - Math.log1p(30 * before));
  }
  const hits = [];
  const around = 50;
  let sum = 0;
  for (let i = 0; i < Math.min(values.length, around); i++) sum += jump[i];
  for (let i = 0; i < values.length; i++) {
    if (i + around < values.length) sum += jump[i + around];
    if (i - around - 1 >= 0) sum -= jump[i - around - 1];
    const mean = sum / (Math.min(values.length, i + around + 1) - Math.max(0, i - around));
    const peak = jump[i] >= Math.max(...jump.slice(Math.max(0, i - 4), i + 5));
    const time = i / RATE;
    // A jump counts only where the band is really sounding, not where a little of the other leaks in.
    if (!peak || values[i] < 0.15 || jump[i] < 0.25 + 1.5 * mean) continue;
    if (hits.length && time - hits[hits.length - 1].time < gap) continue;
    hits.push({ time, strength: Math.min(1, jump[i] / 1.2) });
  }
  return hits;
}

/**
 * A running total of `rate(level)`, the rate rising steadily by `build` over the song, so where the
 * tunnel has carried us is read straight at t.
 */
function accumulated(levels, [slow, fast], build = 0) {
  const out = new Float32Array(levels.length + 1);
  const last = Math.max(1, levels.length - 1);
  for (let i = 0; i < levels.length; i++) {
    const pace = (slow + (fast - slow) * levels[i]) * (1 + build * (i / last));
    out[i + 1] = out[i] + pace / RATE;
  }
  return out;
}

/** Reads a sound: an AudioBuffer, or anything with its numberOfChannels, sampleRate and getChannelData. */
export function analyzeSound(buffer) {
  const rate = buffer.sampleRate;
  const channels = Array.from({ length: buffer.numberOfChannels }, (_, c) => buffer.getChannelData(c));
  const mono = new Float32Array(channels[0].length);
  for (const c of channels) for (let i = 0; i < mono.length; i++) mono[i] += c[i] / channels.length;
  const step = Math.round(rate / RATE);
  const count = Math.ceil(mono.length / step);
  // Each ball's level and hits come from its own register, the same stretch its line is read from:
  // each edge filtered twice (24 dB an octave), so a loud note in the other register doesn't leak in.
  const edge = (input, cut, high) => filter(filter(input, rate, cut, high), rate, cut, high);
  const band = ([from, to]) => edge(edge(mono, from, true), to, false);
  const low = normalized(levels(band(LOW), step, count));
  const high = normalized(levels(band(HIGH), step, count));
  // The sun swells slowly (about half a second) and fades slower still, as light through cloud.
  const ringing = normalized(levels(band(SUN), step, count)).map((v) => Math.max(0, (v - SUN_FROM) / (1 - SUN_FROM)));
  const sun = envelope(ringing, 0.02, 0.008);
  const full = normalized(levels(mono, step, count));
  const loud = envelope(full);
  const lines = linesOf(mono, rate, count, RATE);
  return {
    ...lines,
    low: envelope(low),
    high: envelope(high),
    full: loud,
    sun,
    lowHits: hitsOf(low, 0.14),
    highHits: hitsOf(high, 0.1),
    travel: accumulated(loud, SPEED, BUILD),
    lowSway: accumulated(lines.lowMotion, SWAY),
    highSway: accumulated(lines.highMotion, SWAY),
  };
}

const sounds = new WeakMap();

/** The sound's reading, worked out the first time it is asked for. */
export function soundOf(buffer) {
  if (!sounds.has(buffer)) sounds.set(buffer, analyzeSound(buffer));
  return sounds.get(buffer);
}

/** A reading at t, between the two nearest. */
function at(values, t) {
  const x = Math.max(0, Math.min(values.length - 1, t * RATE));
  const i = Math.floor(x);
  const next = values[Math.min(values.length - 1, i + 1)];
  return values[i] + (next - values[i]) * (x - i);
}

/**
 * Everything heard at t: `low`, `high` and `full` 0–1; `sun`, how much G–H's risen notes ring
 * (0–1); how far we have `travel`led; and each register's line, its `pitch` and `motion` 0–1 and how
 * far its ball has swung (`sway`).
 */
export function soundAt(sound, t) {
  if (!sound || t < 0) {
    // Before the song (or while there is no sound yet), carried on at the quiet speed, so nothing
    // jumps as it starts.
    const sway = SWAY[0] * t;
    return {
      low: 0,
      sun: 0,
      high: 0,
      full: 0,
      travel: SPEED[0] * t,
      lowPitch: 0.3,
      highPitch: 0.6,
      lowMotion: 0,
      highMotion: 0,
      lowSway: sway,
      highSway: sway,
    };
  }
  return {
    low: at(sound.low, t),
    sun: at(sound.sun, t),
    high: at(sound.high, t),
    full: at(sound.full, t),
    travel: at(sound.travel, t),
    lowPitch: at(sound.lowPitch, t),
    highPitch: at(sound.highPitch, t),
    lowMotion: at(sound.lowMotion, t),
    highMotion: at(sound.highMotion, t),
    lowSway: at(sound.lowSway, t),
    highSway: at(sound.highSway, t),
  };
}

/** The hits between two times (none when there is no sound). */
export const hitsBetween = (hits, from, to) => (hits ?? []).filter((h) => h.time >= from && h.time <= to);
