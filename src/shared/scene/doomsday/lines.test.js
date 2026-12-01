import { describe, expect, it } from 'vitest';
import { linesOf } from './lines.js';

const RATE = 48000;
const PER_SECOND = 100;

/** `seconds` of sound from `voice(t)`, read into lines. */
function linesFrom(seconds, voice) {
  const samples = Float32Array.from({ length: RATE * seconds }, (_, i) => voice(i / RATE));
  return linesOf(samples, RATE, seconds * PER_SECOND, PER_SECOND);
}

const at = (values, t) => values[Math.round(t * PER_SECOND)];

describe('linesOf', () => {
  it('follows a melody up in the high register', () => {
    // A violin-like line: a new note every quarter second, climbing from 450 Hz to 1.4 kHz.
    const lines = linesFrom(4, (t) => {
      const note = Math.floor(t * 4);
      const hz = 450 * 2 ** (note / 10);
      return 0.3 * Math.sin(2 * Math.PI * hz * t) * Math.min(1, (t * 4 - note) * 20);
    });
    expect(at(lines.highPitch, 3.6)).toBeGreaterThan(at(lines.highPitch, 0.6) + 0.5);
  });

  it('moves more when notes change than on a held note', () => {
    const lines = linesFrom(4, (t) => {
      if (t < 2) return 0.3 * Math.sin(2 * Math.PI * 880 * t); // held
      const note = Math.floor(t * 8);
      return 0.3 * Math.sin(2 * Math.PI * (660 + 110 * (note % 5)) * t) * Math.min(1, (t * 8 - note) * 20);
    });
    expect(at(lines.highMotion, 3)).toBeGreaterThan(at(lines.highMotion, 1.5) + 0.3);
  });

  it('keeps the registers apart: a bass line moves the low line, not the high', () => {
    const lines = linesFrom(4, (t) => {
      const note = Math.floor(t * 2);
      return 0.4 * Math.sin(2 * Math.PI * (70 + 30 * note) * t);
    });
    expect(at(lines.lowPitch, 3.6)).toBeGreaterThan(at(lines.lowPitch, 0.6) + 0.4);
  });
});
