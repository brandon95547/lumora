// The Wave view's bands: the range of hearing split into lettered stretches, an octave or so each,
// so a part of the sound can be named ("the light ball should follow G"). Grouped into bass, mids
// and highs.

export const BANDS = [
  { id: 'A', from: 20, to: 40, group: 'Bass' },
  { id: 'B', from: 40, to: 80, group: 'Bass' },
  { id: 'C', from: 80, to: 160, group: 'Bass' },
  { id: 'D', from: 160, to: 250, group: 'Bass' },
  { id: 'E', from: 250, to: 400, group: 'Mids' },
  { id: 'F', from: 400, to: 630, group: 'Mids' },
  { id: 'G', from: 630, to: 1000, group: 'Mids' },
  { id: 'H', from: 1000, to: 1600, group: 'Mids' },
  { id: 'I', from: 1600, to: 2500, group: 'Mids' },
  { id: 'J', from: 2500, to: 4000, group: 'Highs' },
  { id: 'K', from: 4000, to: 6300, group: 'Highs' },
  { id: 'L', from: 6300, to: 10000, group: 'Highs' },
  { id: 'M', from: 10000, to: 16000, group: 'Highs' },
  { id: 'N', from: 16000, to: 20000, group: 'Highs' },
];

export const LOWEST = BANDS[0].from;
export const HIGHEST = BANDS.at(-1).to;

/** "80 Hz", "1.6 kHz". */
export const hz = (f) => (f >= 1000 ? `${+(f / 1000).toFixed(1)} kHz` : `${f} Hz`);

/** How loud each band is in a spectrum (strengths `binHz` apart), in dB below full scale. */
export function bandLevels(spectrum, binHz) {
  return BANDS.map((band) => {
    let peak = 0;
    const from = Math.max(1, Math.floor(band.from / binHz));
    const to = Math.min(spectrum.length - 1, Math.ceil(band.to / binHz));
    for (let b = from; b <= to; b++) peak = Math.max(peak, spectrum[b]);
    return 20 * Math.log10(peak + 1e-9);
  });
}
