// Wave: the spectrum of what is playing now, over the whole stage. The range of hearing is split into
// lettered bands (bands.js), grouped into bass, mids and highs, so a part of the sound can be named;
// the loudest band lights up, and the stretches Doomsday's dark and light balls follow are marked.
// Loaded the first time it is opened.
import { useEffect, useRef } from 'react';
import { spectrumAt } from '../../shared/audio/fft.js';
import { HIGH, LOW } from '../../shared/scene/doomsday/lines.js';
import { Button } from '../../shared/ui/Button.jsx';
import { BANDS, bandLevels, HIGHEST, hz, LOWEST } from './bands.js';

const SIZE = 4096; // samples per spectrum: about 12 Hz apart at 48 kHz, fine enough for the bass
const FLOOR = -84; // dB: the bottom of the view
const FALL = 0.88; // how much of the last frame's height a falling column keeps
const GROUPS = ['Bass', 'Mids', 'Highs'];
const BALLS = [
  { label: 'Dark ball', range: LOW },
  { label: 'Light ball', range: HIGH },
];

/** The ids of the bands a range of Hz covers: "B–E". */
const bandsOf = ([from, to]) => {
  const inside = BANDS.filter((b) => b.to > from && b.from < to);
  return `${inside[0].id}–${inside.at(-1).id}`;
};

/** Where a frequency sits across the view, 0–1, on the ear's scale (each octave the same width). */
const across = (f) => Math.log(f / LOWEST) / Math.log(HIGHEST / LOWEST);

/** Draws one frame of the view: the spectrum, the bands and their letters, the groups and the balls' stretches. */
function paint(ctx, w, h, spectrum, binHz, held, colors) {
  const top = 30; // the letters
  const bottom = h - 46; // the groups and the balls' stretches under the graph
  const graph = bottom - top;
  ctx.clearRect(0, 0, w, h);
  const levels = bandLevels(spectrum, binHz);
  const loudest = levels.indexOf(Math.max(...levels));

  // The bands: alternate shading, the loudest lit, a letter over each.
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  BANDS.forEach((band, i) => {
    const x0 = across(band.from) * w;
    const x1 = across(band.to) * w;
    if (i === loudest || i % 2) {
      ctx.globalAlpha = i === loudest ? 0.14 : 0.035;
      ctx.fillStyle = i === loudest ? colors.accent : colors.ink;
      ctx.fillRect(x0, top, x1 - x0, graph);
      ctx.globalAlpha = 1;
    }
    ctx.fillStyle = i === loudest ? colors.accent : colors.ink;
    ctx.font = `600 ${i === loudest ? 17 : 15}px system-ui, sans-serif`;
    ctx.fillText(band.id, (x0 + x1) / 2, top / 2);
  });

  // The spectrum: columns a few pixels wide, each the strongest frequency under it, falling slowly.
  const step = 3;
  ctx.fillStyle = colors.accent;
  for (let x = 0, k = 0; x < w; x += step, k++) {
    const f0 = LOWEST * (HIGHEST / LOWEST) ** (x / w);
    const f1 = LOWEST * (HIGHEST / LOWEST) ** ((x + step) / w);
    let peak = 0;
    for (let b = Math.floor(f0 / binHz); b <= Math.ceil(f1 / binHz); b++) peak = Math.max(peak, spectrum[b] ?? 0);
    const level = Math.max(0, 1 - (20 * Math.log10(peak + 1e-9)) / FLOOR);
    held[k] = Math.max(level, (held[k] ?? 0) * FALL);
    const height = held[k] * graph;
    ctx.globalAlpha = 0.35 + 0.65 * held[k];
    ctx.fillRect(x, bottom - height, step - 1, height);
  }
  ctx.globalAlpha = 1;

  // Bass, mids and highs under the graph.
  ctx.font = '500 13px system-ui, sans-serif';
  for (const group of GROUPS) {
    const inside = BANDS.filter((b) => b.group === group);
    const x0 = across(inside[0].from) * w;
    const x1 = across(inside.at(-1).to) * w;
    ctx.fillStyle = colors.line;
    ctx.fillRect(x0 + 2, bottom + 6, x1 - x0 - 4, 2);
    ctx.fillStyle = colors.muted;
    ctx.fillText(group, (x0 + x1) / 2, bottom + 18);
  }

  // The stretches Doomsday's balls follow.
  BALLS.forEach(({ range }, i) => {
    const x0 = across(range[0]) * w;
    const x1 = across(range[1]) * w;
    ctx.fillStyle = i ? colors.accent : colors.ink;
    ctx.globalAlpha = 0.55;
    ctx.fillRect(x0, bottom + 32 + i * 7, x1 - x0, 4);
  });
  ctx.globalAlpha = 1;
}

export default function Wave({ audio, time, onClose }) {
  const canvas = useRef(null);

  useEffect(() => {
    const el = canvas.current;
    const ctx = el.getContext('2d');
    const css = getComputedStyle(el);
    const token = (name) => css.getPropertyValue(name).trim();
    const colors = {
      accent: token('--color-accent'),
      ink: token('--color-ink'),
      muted: token('--color-muted'),
      line: token('--color-line-strong'),
    };
    const held = [];
    let frame = 0;
    const draw = () => {
      const box = el.getBoundingClientRect();
      const ratio = devicePixelRatio;
      if (el.width !== Math.round(box.width * ratio)) el.width = Math.round(box.width * ratio);
      if (el.height !== Math.round(box.height * ratio)) el.height = Math.round(box.height * ratio);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      const spectrum = audio ? spectrumAt(audio, time(), SIZE) : new Float32Array(SIZE / 2);
      paint(ctx, box.width, box.height, spectrum, (audio?.sampleRate ?? 48000) / SIZE, held, colors);
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [audio, time]);

  // Escape hides it, as the button does.
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <section
      aria-label="Wave: the sound playing now, by frequency"
      className="@container absolute inset-0 z-10 flex flex-col gap-3 overflow-y-auto rounded-2xl bg-canvas/95 p-3 @md:p-4"
    >
      <header className="flex items-start justify-between gap-3">
        <div>
          <h2 className="font-semibold">Wave</h2>
          <p className="text-caption text-faint">
            What is playing now, low to high. The brightest letter is the loudest band.
          </p>
        </div>
        <Button label="Hide the wave" icon="x" hideLabel onClick={onClose} />
      </header>
      <canvas ref={canvas} aria-hidden="true" className="min-h-44 w-full flex-1 shrink-0" />
      <dl className="grid grid-cols-2 gap-x-4 gap-y-0.5 text-caption @md:grid-cols-4 @3xl:grid-cols-7">
        {BANDS.map((band) => (
          <div key={band.id} className="flex gap-2 whitespace-nowrap">
            <dt className="w-4 font-semibold text-ink">{band.id}</dt>
            <dd className="text-muted">
              {hz(band.from)}–{hz(band.to)}
            </dd>
          </div>
        ))}
      </dl>
      <p className="text-caption text-faint">
        In Doomsday the dark ball follows {hz(LOW[0])}–{hz(LOW[1])} ({bandsOf(LOW)}, the white line under the graph) and
        the light ball {hz(HIGH[0])}–{hz(HIGH[1])} ({bandsOf(HIGH)}, the blue line).
      </p>
    </section>
  );
}
