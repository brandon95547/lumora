// Marble Walk: the staff lies on a marble floor and runs on ahead. Glass balls, one for each hand or one
// for every note, hop along it from note to note, landing as each sounds, while the floor, the staff and
// the notes travel past underneath, as if the balls were walking across the floor. Ghosts fly across
// the stage, and now and then the floor heats up under a faint mist (haunt.js). As the song builds
// the balls catch fire, and big chords send a beam of light up through them (blaze.js).
import { burst, held } from '../envelope.js';
import { litColor } from '../palettes.js';
import { glowSprite, sphereSprite } from '../sprites.js';
import { onPlane } from '../view.js';
import { ballPlace, beamAt, beamsOf, drawBallFire, drawBeam, fireAt } from './blaze.js';
import { ballAt, ballsAt, bouncePath } from './bounce.js';
import { drawAccidental, drawGlow, drawLedgers, drawRing, drawSpot, scrollPlacement } from './common.js';
import { FLOOR_RIG } from './floor.js';
import { drawGhosts, drawHeat, drawMist, heatAt } from './haunt.js';

const HANDS = ['left', 'right'];

/** Both hands' balls at t, each with its hand's landings and its radius (smaller when chords fill out). */
function handBalls(scene, t, everyNote) {
  const r = scene.layout.radius * (everyNote ? 1 : 1.35);
  return HANDS.flatMap((hand) => {
    const landings = bouncePath(scene, hand, everyNote);
    return ballsAt(landings, t, scene.layout).map((ball) => ({ ...ball, hand, landings, r }));
  });
}

/** The ball, its glow, and a short trail of where it just was. Off the floor, so it shows in the polish. */
function drawBall(ctx, scene, t, palette, view, ball) {
  const { layout } = scene;
  const { r } = ball;
  const x = layout.playheadX + ball.dx;
  const color = litColor(palette, ball.note);
  const point = ({ y, dx, height }) => {
    const x = layout.playheadX + dx;
    if (view.depth) return view.project(x, y, -(height + r));
    // From straight above, a hop shows as the ball rising toward the eye: larger, and off its shadow.
    const p = view.project(x, y - height * 0.45);
    return { ...p, s: 1 + height / (layout.space * 14) };
  };
  ctx.globalCompositeOperation = palette.blend;
  for (let k = 5; k >= 1; k--) {
    const past = ballAt(ball.landings, t - k * 0.025, layout, ball.lane);
    const p = past && point(past);
    if (!p) continue;
    const size = r * 3 * p.s * (1 - k / 7);
    ctx.globalAlpha = 0.16 * (1 - k / 6) * p.fog * view.opacity;
    ctx.drawImage(glowSprite(color), p.x - size / 2, p.y - size / 2, size, size);
  }
  const place = ballPlace(layout, ball.landings, ball.lane, r, t);
  drawBallFire(ctx, view, place, t, fireAt(scene, t), r, color, palette);
  const p = point(ball);
  if (!p) return;
  const a = p.fog * view.opacity;
  const glow = r * 5 * p.s;
  ctx.globalAlpha = 0.5 * a;
  ctx.drawImage(glowSprite(color), p.x - glow / 2, p.y - glow / 2, glow, glow);
  ctx.globalCompositeOperation = 'source-over';
  const size = 2 * r * p.s;
  ctx.globalAlpha = a;
  ctx.drawImage(sphereSprite(color), p.x - size / 2, p.y - size / 2, size, size);
  // One beam a hand, through its melody or bass ball.
  const beam = ball.lead ? beamAt(beamsOf(scene, ball.hand), t) : 0;
  drawBeam(ctx, view, layout, palette, [x, ball.y, -(ball.height + r * 1.8)], r, color, beam);
}

/** The ball's shadow on the floor: tight and dark on landing, wide and faint at the top of a hop. */
function drawShadow(ctx, scene, view, ball) {
  const { layout } = scene;
  const x = layout.playheadX + ball.dx;
  const lift = Math.min(1, ball.height / (layout.space * 6));
  const r = ball.r * (0.96 + 0.74 * lift);
  const p = view.project(x, ball.y);
  if (!p) return;
  ctx.save();
  if (onPlane(ctx, view, x, ball.y)) {
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
    g.addColorStop(0, 'rgba(0, 0, 0, 0.55)');
    g.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.globalAlpha = (0.85 - 0.6 * lift) * p.fog * view.opacity;
    ctx.fillStyle = g;
    ctx.fillRect(-r, -r, 2 * r, 2 * r);
  }
  ctx.restore();
}

export const marbleWalk = {
  id: 'marble-walk',
  name: 'Marble Walk',
  description: 'Glass balls hop along a marble floor, catching fire as the song builds; ghosts drift by.',
  everyNoteChoice: true, // a ball for each hand, or one for every note
  rig: FLOOR_RIG,
  draw(ctx, scene, t, palette, view, everyNote) {
    const { layout } = scene;
    const r = layout.radius;
    const heat = heatAt(scene, t);
    drawHeat(ctx, view, layout, palette, heat);
    const { notes } = scrollPlacement(scene, t, view);
    for (const { note, x, alpha } of notes) {
      if (alpha <= 0) continue;
      const color = litColor(palette, note);
      const played = t >= note.start;
      const ink = played ? color : palette.idle;
      drawLedgers(ctx, view, layout, note, x, palette.staff, alpha);
      drawAccidental(ctx, view, layout, note, x, ink, alpha * (played ? 0.9 : 0.7));
      if (!played) {
        drawRing(ctx, view, x, note.y, r * 0.86, r * 0.22, palette.idle, alpha);
        continue;
      }
      const b = burst(note, t);
      const on = held(note, t);
      drawGlow(ctx, view, palette, x, note.y, r * (3.5 + 5 * b), color, alpha * (0.3 + 0.7 * Math.max(b, on * 0.45)));
      drawSpot(ctx, view, x, note.y, r * (0.9 + 0.3 * b), color, alpha * (0.5 + 0.5 * Math.max(on, b)));
    }
    drawMist(ctx, view, layout, t, heat);
    const balls = handBalls(scene, t, everyNote);
    for (const ball of balls) drawShadow(ctx, scene, view, ball);
    // The nearer ball last, so it passes in front.
    const depth = (ball) => (view.depth ? view.depthOf(layout.playheadX + ball.dx, ball.y, -ball.height) : 0);
    for (const ball of balls.sort((a, b) => depth(b) - depth(a))) drawBall(ctx, scene, t, palette, view, ball);
    drawGhosts(ctx, view, layout, palette, scene, t);
  },
  /** Only what is off the floor (the balls and ghosts), for its reflection. */
  drawRaised(ctx, scene, t, palette, view, everyNote) {
    for (const ball of handBalls(scene, t, everyNote)) drawBall(ctx, scene, t, palette, view, ball);
    drawGhosts(ctx, view, scene.layout, palette, scene, t);
  },
};
