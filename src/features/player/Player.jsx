// The live preview: the animation drawn at the song's current time, and the transport under it. The
// title can be dragged up or down on it (or moved with the arrow keys once the preview has focus).
// Wave covers it with the spectrum of what is playing (Wave.jsx).
import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { Button } from '../../shared/ui/Button.jsx';
import { clock } from '../../shared/ui/time.js';
import { usePlayback } from './usePlayback.js';

const TICK_MS = 100; // how often the time readout updates
const Wave = lazy(() => import('./Wave.jsx')); // loaded the first time it is opened
const STEP = 0.01; // of the frame's height, an arrow key's move of the title (Shift: five times)

/**
 * Dragging the title: `band` is where it is now (its top and bottom in the frame's pixels, or null
 * with no title), `height` the frame's; `onMove(share)` sets its top as a share of the height,
 * kept inside the frame.
 */
function useTitleDrag(canvas, band, height, onMove) {
  const grab = useRef(null); // while dragging: how far below the title's top it was taken hold of
  const room = band ? [height * 0.02, height * 0.98 - (band.bottom - band.top)] : [0, height];
  const moveTo = (top) => onMove(Math.max(room[0], Math.min(room[1], top)) / height);
  const frameY = (e) => {
    const box = canvas.current.getBoundingClientRect();
    return ((e.clientY - box.top) / box.height) * height;
  };
  const over = (y) => band && y >= band.top - height * 0.01 && y <= band.bottom + height * 0.01;
  return {
    onPointerDown(e) {
      const y = frameY(e);
      if (!over(y)) return;
      grab.current = y - band.top;
      e.currentTarget.setPointerCapture(e.pointerId);
      e.currentTarget.style.cursor = 'grabbing';
    },
    onPointerMove(e) {
      const y = frameY(e);
      if (grab.current !== null) moveTo(y - grab.current);
      else e.currentTarget.style.cursor = over(y) ? 'grab' : '';
    },
    onPointerUp(e) {
      grab.current = null;
      e.currentTarget.style.cursor = over(frameY(e)) ? 'grab' : '';
    },
    onKeyDown(e) {
      if (!band || (e.key !== 'ArrowUp' && e.key !== 'ArrowDown')) return;
      e.preventDefault();
      const step = height * STEP * (e.shiftKey ? 5 : 1);
      moveTo(band.top + (e.key === 'ArrowUp' ? -step : step));
    },
  };
}

export function Player({ audio, scene, draw, titleBand, onTitleMove }) {
  const canvas = useRef(null);
  const { playing, play, pause, seek, time } = usePlayback(audio);
  const [now, setNow] = useState(0);
  const [wave, setWave] = useState(false); // the Wave view over the stage
  const { width, height } = scene.layout;
  const duration = scene.duration;
  const drag = useTitleDrag(canvas, titleBand, height, onTitleMove);

  // Draw every frame while playing, and once whenever anything else changes.
  useEffect(() => {
    const el = canvas.current;
    const ctx = el.getContext('2d', { alpha: false });
    let frame = 0;
    let lastTick = 0;
    let lastSize = '';
    const paint = (stamp) => {
      const box = el.getBoundingClientRect();
      const scale = Math.min(1, (box.width * devicePixelRatio) / width);
      const size = `${Math.round(width * scale)}x${Math.round(height * scale)}`;
      if (size !== lastSize) {
        el.width = Math.round(width * scale);
        el.height = Math.round(height * scale);
        lastSize = size;
      }
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      const t = time();
      draw(ctx, t);
      if (stamp - lastTick > TICK_MS) {
        lastTick = stamp;
        setNow(t);
      }
      if (playing) frame = requestAnimationFrame(paint);
    };
    frame = requestAnimationFrame(paint);
    const resize = new ResizeObserver(() => !playing && requestAnimationFrame(paint));
    resize.observe(el);
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
    };
  }, [playing, draw, time, width, height]);

  // Space plays and pauses, unless typing in a field.
  useEffect(() => {
    const onKey = (e) => {
      if (e.code !== 'Space' || e.target.closest('input, textarea, select, button')) return;
      e.preventDefault();
      if (playing) pause();
      else play();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [playing, play, pause]);

  const portrait = height > width;
  return (
    <div className="flex flex-col items-center gap-4">
      <div className="relative">
        <canvas
          ref={canvas}
          aria-label={
            titleBand
              ? 'Animation preview. Drag the title up or down, or use the up and down arrow keys here.'
              : 'Animation preview'
          }
          role="img"
          tabIndex={titleBand ? 0 : undefined}
          {...drag}
          className={`block touch-none rounded-2xl bg-black shadow-2xl shadow-black/60 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent ${portrait ? 'h-[min(72vh,52rem)] w-auto' : 'w-full'}`}
          style={{ aspectRatio: `${width} / ${height}` }}
        />
        {wave && (
          <Suspense fallback={null}>
            <Wave audio={audio} time={time} onClose={() => setWave(false)} />
          </Suspense>
        )}
      </div>
      <div className="flex w-full max-w-3xl items-center gap-3">
        <Button
          label={playing ? 'Pause' : 'Play'}
          icon={playing ? 'pause' : 'play'}
          variant="primary"
          hideLabel
          disabled={!audio}
          onClick={playing ? pause : play}
        />
        <span className="w-12 text-right text-sm tabular-nums text-muted">{clock(now)}</span>
        <input
          type="range"
          aria-label="Position in the song"
          min={0}
          max={duration || 1}
          step={0.01}
          value={Math.min(now, duration)}
          onChange={(e) => {
            const at = Number(e.target.value);
            seek(at);
            setNow(at);
            if (!playing) draw(canvas.current.getContext('2d'), at);
          }}
          className="h-2 flex-1 cursor-pointer accent-accent"
        />
        <span className="w-12 text-sm tabular-nums text-muted">{clock(duration)}</span>
        <Button
          label="Wave"
          icon="wave"
          variant={wave ? 'primary' : 'quiet'}
          aria-pressed={wave}
          onClick={() => setWave((on) => !on)}
        />
      </div>
    </div>
  );
}
