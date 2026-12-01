import { describe, expect, it } from 'vitest';
import { analyzeSound, soundAt } from './sound.js';

const RATE = 48000;
const attack = (i) => Math.min(1, i / (RATE * 0.01)); // a 10 ms rise, as an instrument's note has

/** Four seconds: a bass note at 1 s and 3 s (120 Hz, the dark ball's), a high one at 2 s (1 kHz, the light ball's). */
function testSound() {
  const samples = new Float32Array(RATE * 4);
  for (const start of [1, 3]) {
    for (let i = 0; i < RATE * 0.3; i++) {
      samples[start * RATE + i] +=
        0.8 * Math.sin((2 * Math.PI * 120 * i) / RATE) * Math.exp(-i / (RATE * 0.08)) * attack(i);
    }
  }
  for (let i = 0; i < RATE * 0.2; i++) {
    samples[2 * RATE + i] += 0.5 * Math.sin((2 * Math.PI * 1000 * i) / RATE) * Math.exp(-i / (RATE * 0.05)) * attack(i);
  }
  return { numberOfChannels: 1, sampleRate: RATE, getChannelData: () => samples };
}

const sound = analyzeSound(testSound());
const near = (hits, time) => hits.some((h) => Math.abs(h.time - time) < 0.05);

describe('analyzeSound', () => {
  it('hears the bass notes in the low register, and only there', () => {
    expect(near(sound.lowHits, 1)).toBe(true);
    expect(near(sound.lowHits, 3)).toBe(true);
    expect(near(sound.lowHits, 2)).toBe(false);
    expect(near(sound.highHits, 1)).toBe(false);
  });

  it('hears the high note in the high register', () => {
    expect(near(sound.highHits, 2)).toBe(true);
  });

  it('shines the sun on the high note (G–H) and not on the bass', () => {
    expect(soundAt(sound, 2.15).sun).toBeGreaterThan(0.05);
    expect(soundAt(sound, 1.15).sun).toBe(0);
  });

  it('follows the sound: loud on a hit, quiet in the silence between', () => {
    expect(soundAt(sound, 1.05).low).toBeGreaterThan(0.5);
    expect(soundAt(sound, 0.5).low).toBeLessThan(0.05);
    expect(soundAt(sound, 2.05).high).toBeGreaterThan(0.5);
  });

  it('always moves forward, faster when loud', () => {
    let last = -Infinity;
    for (let t = -1; t < 4; t += 0.1) {
      const { travel } = soundAt(sound, t);
      expect(travel).toBeGreaterThan(last);
      last = travel;
    }
    const pace = (t) => (soundAt(sound, t + 0.05).travel - soundAt(sound, t).travel) / 0.05;
    expect(pace(1.05)).toBeGreaterThan(pace(0.5));
  });

  it('flies faster as the song goes on, at the same loudness', () => {
    const pace = (t) => (soundAt(sound, t + 0.05).travel - soundAt(sound, t).travel) / 0.05;
    expect(pace(3.7)).toBeGreaterThan(pace(0.5) * 1.8); // both in silence
  });
});
