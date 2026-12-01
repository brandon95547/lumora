import { describe, expect, it } from 'vitest';
import { BANDS, bandLevels } from './bands.js';

describe('BANDS', () => {
  it('cover the range of hearing without gaps', () => {
    for (let i = 1; i < BANDS.length; i++) expect(BANDS[i].from).toBe(BANDS[i - 1].to);
  });

  it('put a tone in its band', () => {
    const binHz = 10;
    const spectrum = new Float32Array(2400);
    spectrum[70] = 0.5; // 700 Hz
    const levels = bandLevels(spectrum, binHz);
    const loudest = BANDS[levels.indexOf(Math.max(...levels))];
    expect(loudest.id).toBe('G');
  });
});
