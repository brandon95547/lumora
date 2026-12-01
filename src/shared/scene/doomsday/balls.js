// Doomsday's balls: a dark one moved by the sound's low end and a light one by its high end, flying
// ahead of us down the storm's tunnel and circling each other, faster the louder it gets. Each swells and
// pushes out with its end of the sound. Every hit in an end throws off a smaller ball of its kind,
// which spirals away down the tunnel and into the light at its end.
import { glowSprite, mixColors, sphereSprite } from '../sprites.js';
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

function drawDark(ctx, p, r, rim, level, alpha) {
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = alpha * (0.3 + 0.45 * level);
  ctx.drawImage(glowSprite(rim), p.x - r * 2.2, p.y - r * 2.2, r * 4.4, r * 4.4);
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = alpha;
  ctx.drawImage(sphereSprite(DARK), p.x - r, p.y - r, 2 * r, 2 * r);
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = alpha * (0.45 + 0.4 * level);
  ctx.strokeStyle = rim;
  ctx.lineWidth = Math.max(1, r * 0.09);
  ctx.beginPath();
  ctx.arc(p.x, p.y, r * 0.96, 0, Math.PI * 2);
  ctx.stroke();
}

function drawLight(ctx, p, r, tint, level, alpha) {
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = alpha * (0.45 + 0.5 * level);
  ctx.drawImage(glowSprite(tint), p.x - r * 3.2, p.y - r * 3.2, r * 6.4, r * 6.4);
  ctx.globalAlpha = alpha * 0.8;
  ctx.drawImage(glowSprite('#ffffff'), p.x - r * 1.6, p.y - r * 1.6, r * 3.2, r * 3.2);
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = alpha;
  ctx.drawImage(sphereSprite(LIGHT), p.x - r, p.y - r, 2 * r, 2 * r);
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
    balls.push({ ...lead, side, alpha: 1, trail: null });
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
    if (ball.side) drawLight(ctx, p, r, color, ball.level, ball.alpha);
    else drawDark(ctx, p, r, color, ball.level, ball.alpha);
  }
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 1;
}

export { THROWN_LIFE };
