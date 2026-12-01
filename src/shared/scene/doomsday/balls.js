// Doomsday's balls: a dark one moved by the sound's low end and a light one by its high end, flying
// ahead of us down the storm's tunnel and circling each other, faster the louder it gets. Both shine
// with a heavenly light (the dark one as the sun does in an eclipse), lighting the clouds round them;
// each swells, blazes and pushes out with its end of the sound. Every hit in an end throws off a smaller ball of its kind,
// which spirals away down the tunnel and into the light at its end.
import { noise } from '../envelope.js';
import { glowSprite, mixColors, sphereSprite, withAlpha } from '../sprites.js';
import { PORTAL, RADIUS } from './tunnel.js';

const LEAD = 24; // how far ahead the two balls fly
const THROWN_LIFE = 2.4; // seconds a thrown ball takes to reach the portal
const DARK = '#110c1a';
const LIGHT = '#f3efff';

/** Where a lead ball is, `d` ahead, and its world radius: `side` 0 the dark ball, 1 the light. */
function leadOf(heard, side) {
  const level = side ? heard.high : heard.low;
  const angle = heard.spin + side * Math.PI;
  const orbit = RADIUS * (0.2 + 0.22 * heard.full) * (1 + 0.5 * level);
  return {
    d: LEAD + 3 * Math.sin(heard.spin * 0.5 + side * Math.PI) - 5 * level,
    angle,
    orbit,
    radius: (side ? 0.8 : 0.95) * (1 + 0.6 * level),
    level,
  };
}

/** A ball thrown off at `hit`, `age` seconds on: from where its lead ball was, spiraling into the portal. */
function thrownAt(start, hit, age, side) {
  const u = Math.min(1, age / THROWN_LIFE);
  const e = u * u * (3 - 2 * u);
  return {
    d: start.d + (PORTAL - start.d) * e,
    angle: start.angle + (side ? -1 : 1) * 4 * e,
    orbit: start.orbit * (1 - e) ** 1.2,
    radius: 0.35 + 0.45 * hit.strength,
    u,
  };
}

/** A soft light `k` radii across, centered on the ball. */
function bloom(ctx, p, r, k, color, alpha) {
  if (alpha <= 0.01) return;
  ctx.globalAlpha = Math.min(1, alpha);
  ctx.drawImage(glowSprite(color), p.x - r * k, p.y - r * k, r * 2 * k, r * 2 * k);
}

/** Shafts of light streaming out all round, slowly turning and flickering, longer as the sound swells. */
function drawRays(ctx, p, r, color, level, alpha, t, seed) {
  const count = 14;
  for (let k = 0; k < count; k++) {
    const angle = (k / count) * Math.PI * 2 + t * 0.25 * (seed ? -1 : 1) + noise(k, seed + 90) * 0.3;
    const flicker = 0.7 + 0.3 * Math.sin(t * (2 + 3 * noise(k, seed + 91)) + k);
    const length = r * (3.5 + 5 * noise(k, seed + 92)) * (1 + 0.8 * level) * flicker;
    const width = r * (0.12 + 0.18 * noise(k, seed + 93));
    const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
    const g = ctx.createLinearGradient(p.x, p.y, p.x + cos * length, p.y + sin * length);
    g.addColorStop(0, withAlpha(color, 0.9));
    g.addColorStop(1, withAlpha(color, 0));
    ctx.globalAlpha = Math.min(1, alpha * (0.35 + 0.45 * level));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(p.x - sin * width, p.y + cos * width);
    ctx.lineTo(p.x + cos * length, p.y + sin * length);
    ctx.lineTo(p.x + sin * width, p.y - cos * width);
    ctx.closePath();
    ctx.fill();
  }
}

/** A thin ring of light round the ball, like a halo. */
function halo(ctx, p, r, k, color, alpha, width) {
  ctx.globalAlpha = Math.min(1, alpha);
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(1, r * width);
  ctx.beginPath();
  ctx.arc(p.x, p.y, r * k, 0, Math.PI * 2);
  ctx.stroke();
}

/** A star's glint across the ball: long thin spikes of light, the level and the side, fading out. */
function glint(ctx, p, r, color, alpha, length) {
  for (const [dx, dy, reach] of [
    [1, 0, length],
    [0, 1, length * 0.6],
  ]) {
    const g = ctx.createLinearGradient(p.x - dx * reach, p.y - dy * reach, p.x + dx * reach, p.y + dy * reach);
    g.addColorStop(0, withAlpha(color, 0));
    g.addColorStop(0.5, withAlpha(color, 1));
    g.addColorStop(1, withAlpha(color, 0));
    ctx.globalAlpha = Math.min(1, alpha);
    ctx.strokeStyle = g;
    ctx.lineWidth = Math.max(1, r * 0.08);
    ctx.beginPath();
    ctx.moveTo(p.x - dx * reach, p.y - dy * reach);
    ctx.lineTo(p.x + dx * reach, p.y + dy * reach);
    ctx.stroke();
  }
}

/**
 * The dark ball, like the sun eclipsed: a black sphere with a blazing corona of light streaming from
 * behind it, a burning rim and a jewel of light turning round its edge. `grand` for the lead ball.
 */
function drawDark(ctx, p, r, rim, level, alpha, t, grand) {
  const corona = mixColors(rim, '#ffffff', 0.35);
  ctx.globalCompositeOperation = 'lighter';
  bloom(ctx, p, r, 9 * (1 + 0.4 * level), rim, alpha * (0.14 + 0.18 * level)); // light cast round it
  bloom(ctx, p, r, 2.6, corona, alpha * (0.6 + 0.4 * level));
  if (grand) {
    drawRays(ctx, p, r, corona, level, alpha, t, 0);
    halo(ctx, p, r, 1.9 + 0.2 * level, corona, alpha * (0.25 + 0.35 * level), 0.04);
  }
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = alpha;
  ctx.drawImage(sphereSprite(DARK), p.x - r, p.y - r, 2 * r, 2 * r);
  ctx.globalCompositeOperation = 'lighter';
  halo(ctx, p, r, 0.97, '#ffffff', alpha * (0.55 + 0.4 * level), 0.07);
  halo(ctx, p, r, 1.05, corona, alpha * 0.6, 0.14);
  // A jewel of light on the rim, turning slowly round it.
  const turn = t * 0.6;
  const jewel = { x: p.x + Math.cos(turn) * r, y: p.y + Math.sin(turn) * r };
  bloom(ctx, jewel, r, 0.9, '#ffffff', alpha * (0.6 + 0.4 * level));
  if (grand) glint(ctx, jewel, r, '#ffffff', alpha * (0.5 + 0.4 * level), r * (2.5 + 2 * level));
}

/**
 * The light ball, radiant: a white-hot heart in a golden bloom, light streaming from it all round,
 * a halo, and a star's glint across it. `grand` for the lead ball.
 */
function drawLight(ctx, p, r, tint, level, alpha, t, grand) {
  const gold = mixColors(tint, '#fff1c8', 0.55);
  ctx.globalCompositeOperation = 'lighter';
  bloom(ctx, p, r, 11 * (1 + 0.4 * level), gold, alpha * (0.16 + 0.2 * level)); // light cast round it
  bloom(ctx, p, r, 4, gold, alpha * (0.55 + 0.4 * level));
  if (grand) {
    drawRays(ctx, p, r, gold, level, alpha, t, 1);
    halo(ctx, p, r, 2.1 + 0.3 * level, gold, alpha * (0.3 + 0.4 * level), 0.05);
    halo(ctx, p, r, 2.9 + 0.4 * level, gold, alpha * (0.12 + 0.2 * level), 0.03);
  }
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = alpha;
  ctx.drawImage(sphereSprite(LIGHT), p.x - r, p.y - r, 2 * r, 2 * r);
  ctx.globalCompositeOperation = 'lighter';
  bloom(ctx, p, r, 1.5, '#ffffff', alpha * (0.75 + 0.25 * level)); // it shines, not just reflects
  glint(ctx, p, r, '#ffffff', alpha * (0.55 + 0.45 * level), r * (grand ? 5 + 4 * level : 2.5));
}

/**
 * Both lead balls and every thrown ball still in flight. `heardAt(time)` is the sound at a time;
 * `hits` the low and high ends' hits in the last THROWN_LIFE seconds.
 */
export function drawBalls(ctx, view, palette, t, heardAt, { low, high }, colors) {
  const balls = [];
  const heard = heardAt(t);
  for (const side of [0, 1]) {
    const lead = leadOf(heard, side);
    balls.push({ ...lead, side, alpha: 1, trail: null, grand: true });
    for (const hit of side ? high : low) {
      const age = t - hit.time;
      if (age < 0 || age > THROWN_LIFE) continue;
      const start = leadOf(heardAt(hit.time), side);
      const now = thrownAt(start, hit, age, side);
      const before = thrownAt(start, hit, Math.max(0, age - 0.08), side);
      balls.push({ ...now, side, level: hit.strength, alpha: 1 - now.u ** 3, trail: before });
    }
  }
  // Farthest first, so nearer balls pass in front.
  balls.sort((a, b) => b.d - a.d);
  for (const ball of balls) {
    const p = view.project(...view.place(ball.d, ball.angle, ball.orbit));
    if (!p) continue;
    const color = ball.side ? colors.light : colors.dark;
    if (ball.trail) {
      const q = view.project(...view.place(ball.trail.d, ball.trail.angle, ball.trail.orbit));
      if (q) {
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = 0.6 * ball.alpha;
        ctx.strokeStyle = ball.side ? mixColors(color, '#ffffff', 0.4) : color;
        ctx.lineCap = 'round';
        ctx.lineWidth = Math.max(1, ball.radius * p.s * 0.7);
        ctx.beginPath();
        ctx.moveTo(q.x, q.y);
        ctx.lineTo(p.x, p.y);
        ctx.stroke();
      }
    }
    const r = Math.max(1.5, ball.radius * p.s);
    if (ball.side) drawLight(ctx, p, r, color, ball.level, ball.alpha, t, ball.grand);
    else drawDark(ctx, p, r, color, ball.level, ball.alpha, t, ball.grand);
  }
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 1;
}

export { THROWN_LIFE };
