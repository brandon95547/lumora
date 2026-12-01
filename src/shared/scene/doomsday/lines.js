// The lines the music draws: in each register, where the sound is moving (a violin's melody, a
// running bass), not just where it is loud. The sound's spectrum is read 100 times a second, and in
// each register the pitches that just got louder (new notes, a bow's swell, vibrato) count most; their
// average pitch is that register's line, and how much is changing is its motion. Doomsday's balls
// trace these lines (balls.js).

const SIZE = 1024; // samples in each spectrum
const LOW = [55, 400]; // Hz: the low register (bass, cellos, the left hand)
const HIGH = [400, 6000]; // and the high (violins, voices, flutes, the melody)
const STILL = 0.15; // how much a held sound counts beside one that is changing
const EVERY = 2; // spectra are read every second reading and the ones between filled in, for speed

// The FFT's turns, worked out once: cos and sin of every step round the circle it needs.
const COS = Float32Array.from({ length: SIZE / 2 }, (_, k) => Math.cos((-2 * Math.PI * k) / SIZE));
const SIN = Float32Array.from({ length: SIZE / 2 }, (_, k) => Math.sin((-2 * Math.PI * k) / SIZE));

/** An in-place radix-2 FFT of `re` and `im`, SIZE long. */
function fft(re, im) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      let swap = re[i];
      re[i] = re[j];
      re[j] = swap;
      swap = im[i];
      im[i] = im[j];
      im[j] = swap;
    }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const half = len >> 1;
    const stride = n / len;
    for (let i = 0; i < n; i += len) {
      for (let k = 0; k < half; k++) {
        const cr = COS[k * stride];
        const ci = SIN[k * stride];
        const a = i + k;
        const b = a + half;
        const tr = re[b] * cr - im[b] * ci;
        const ti = re[b] * ci + im[b] * cr;
        re[b] = re[a] - tr;
        im[b] = im[a] - ti;
        re[a] += tr;
        im[a] += ti;
      }
    }
  }
}

/** The mono sound at about 24 kHz (averaged down), which reaches past the high register's top. */
function decimated(mono, rate) {
  const factor = Math.max(1, Math.floor(rate / 24000));
  const out = new Float32Array(Math.ceil(mono.length / factor));
  for (let i = 0; i < out.length; i++) {
    let sum = 0;
    for (let k = 0; k < factor; k++) sum += mono[i * factor + k] ?? 0;
    out[i] = sum / factor;
  }
  return { samples: out, rate: rate / factor };
}

/** Scaled to 0–1 between the song's own low and high points (5th and 95th percentiles). */
function spread(values) {
  const sorted = [...values].sort((a, b) => a - b);
  const lo = sorted[Math.floor(sorted.length * 0.05)] ?? 0;
  const hi = sorted[Math.floor(sorted.length * 0.95)] ?? 1;
  return values.map((v) => Math.max(0, Math.min(1, (v - lo) / (hi - lo || 1))));
}

/** Follows its input smoothly: `rise` and `fall` of the way each reading. */
function smoothed(values, rise, fall = rise) {
  const out = new Float32Array(values.length);
  let level = values[0] ?? 0;
  for (let i = 0; i < values.length; i++) {
    level += (values[i] - level) * (values[i] > level ? rise : fall);
    out[i] = level;
  }
  return out;
}

/**
 * The low and high registers' lines, `count` readings at `perSecond`: `lowPitch` and `highPitch`
 * (0 the register's lowest in this song, 1 its highest) and `lowMotion` and `highMotion` (0 still,
 * 1 the song's busiest).
 */
export function linesOf(mono, rate, count, perSecond) {
  const { samples, rate: r } = decimated(mono, rate);
  const hop = (r / perSecond) * EVERY;
  const read = Math.ceil(count / EVERY);
  const window = Float32Array.from({ length: SIZE }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / SIZE));
  const binOf = (hz) => Math.max(1, Math.round((hz * SIZE) / r));
  const registers = [LOW, HIGH].map(([from, to]) => ({
    from: binOf(from),
    to: Math.min(SIZE / 2 - 1, binOf(to)),
    pitch: new Float32Array(read),
    motion: new Float32Array(read),
  }));
  const octave = Float32Array.from({ length: SIZE / 2 }, (_, b) => Math.log2(Math.max(1, (b * r) / SIZE)));
  const re = new Float32Array(SIZE);
  const im = new Float32Array(SIZE);
  let before = new Float32Array(SIZE / 2);
  let now = new Float32Array(SIZE / 2);
  const top = Math.max(...registers.map((reg) => reg.to));
  for (let k = 0; k < read; k++) {
    const start = Math.round(k * hop) - SIZE / 2;
    for (let i = 0; i < SIZE; i++) {
      re[i] = (samples[start + i] || 0) * window[i];
      im[i] = 0;
    }
    fft(re, im);
    for (let b = 0; b <= top; b++) now[b] = Math.log1p(100 * Math.sqrt(re[b] * re[b] + im[b] * im[b]));
    for (const reg of registers) {
      let [weight, sum, moved] = [0, 0, 0];
      for (let b = reg.from; b <= reg.to; b++) {
        const change = Math.max(0, now[b] - before[b]);
        const w = change + STILL * now[b];
        weight += w;
        sum += w * octave[b];
        moved += change;
      }
      // In silence the line holds where it was.
      reg.pitch[k] = weight > 1e-3 ? sum / weight : k ? reg.pitch[k - 1] : octave[reg.from];
      reg.motion[k] = moved / (reg.to - reg.from + 1);
    }
    [before, now] = [now, before];
  }
  // Back to every reading, then smoothed (at the full rate, so the smoothing keeps its timing).
  const full = (values) =>
    Float32Array.from({ length: count }, (_, i) => {
      const x = i / EVERY;
      const j = Math.min(values.length - 1, Math.floor(x));
      const next = values[Math.min(values.length - 1, j + 1)];
      return values[j] + (next - values[j]) * (x - j);
    });
  const [low, high] = registers.map((reg) => ({
    pitch: smoothed(full(spread(reg.pitch)), 0.06),
    motion: smoothed(full(spread(reg.motion)), 0.4, 0.05),
  }));
  return { lowPitch: low.pitch, highPitch: high.pitch, lowMotion: low.motion, highMotion: high.motion };
}
