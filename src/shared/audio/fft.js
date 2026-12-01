// The fast Fourier transform: a stretch of sound into the strength of each frequency in it. Shared by
// Doomsday's reading of the music's lines and the Wave view of what is playing.

const turns = new Map(); // per size: cos and sin of every step round the circle it needs

function turnsOf(n) {
  if (!turns.has(n)) {
    const angle = (k) => (-2 * Math.PI * k) / n;
    turns.set(n, {
      cos: Float32Array.from({ length: n / 2 }, (_, k) => Math.cos(angle(k))),
      sin: Float32Array.from({ length: n / 2 }, (_, k) => Math.sin(angle(k))),
    });
  }
  return turns.get(n);
}

/** An in-place radix-2 FFT of `re` and `im` (their length a power of two). */
export function fft(re, im) {
  const n = re.length;
  const { cos, sin } = turnsOf(n);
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
        const cr = cos[k * stride];
        const ci = sin[k * stride];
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

const windows = new Map();

/** The Hann window of a size: tapers a stretch's ends so it doesn't smear across frequencies. */
export function hann(n) {
  if (!windows.has(n))
    windows.set(
      n,
      Float32Array.from({ length: n }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / n)),
    );
  return windows.get(n);
}

/**
 * The spectrum of an AudioBuffer around time `t`: the strength (0 silence, 1 full scale) of each of
 * `size / 2` frequencies, `sampleRate / size` Hz apart, the channels mixed to one.
 */
export function spectrumAt(buffer, t, size = 4096) {
  const re = new Float32Array(size);
  const im = new Float32Array(size);
  const window = hann(size);
  const start = Math.round(t * buffer.sampleRate) - size / 2;
  const channels = Array.from({ length: buffer.numberOfChannels }, (_, c) => buffer.getChannelData(c));
  for (let i = 0; i < size; i++) {
    let sum = 0;
    for (const c of channels) sum += c[start + i] || 0;
    re[i] = (sum / channels.length) * window[i];
  }
  fft(re, im);
  // A full-scale sine reads 1: the window halves it, and it is split between two halves of the FFT.
  const scale = 4 / size;
  return Float32Array.from({ length: size / 2 }, (_, b) => Math.sqrt(re[b] * re[b] + im[b] * im[b]) * scale);
}
