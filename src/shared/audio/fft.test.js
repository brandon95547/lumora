import { describe, expect, it } from 'vitest';
import { spectrumAt } from './fft.js';

const RATE = 48000;
const tone = (hz, level) => {
  const samples = Float32Array.from({ length: RATE }, (_, i) => level * Math.sin((2 * Math.PI * hz * i) / RATE));
  return { numberOfChannels: 1, sampleRate: RATE, getChannelData: () => samples };
};

describe('spectrumAt', () => {
  it('finds a tone at its frequency, at its strength', () => {
    const spectrum = spectrumAt(tone(1000, 0.5), 0.5);
    const loudest = spectrum.indexOf(Math.max(...spectrum));
    expect((loudest * RATE) / 4096).toBeCloseTo(1000, -1.5);
    expect(spectrum[loudest]).toBeGreaterThan(0.35);
    expect(spectrum[loudest]).toBeLessThan(0.55);
  });

  it('is silent before the sound', () => {
    expect(Math.max(...spectrumAt(tone(1000, 0.5), -1))).toBe(0);
  });
});
